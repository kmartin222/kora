-- RBAC helper functions used throughout RLS policies, plus the three
-- security-definer RPCs that mediate every way a membership can be created.
-- All are SECURITY DEFINER with a locked search_path so they can read
-- user_company_memberships / user_roles regardless of the calling user's own
-- RLS on those tables (avoiding recursive-policy problems) without being
-- hijackable via a manipulated search_path.

create or replace function is_platform_super_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from platform_admins
    where user_id = auth.uid() and revoked_at is null
  );
$$;

create or replace function auth_user_in_company(target_company_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from user_company_memberships
    where user_id = auth.uid()
      and company_id = target_company_id
      and status = 'active'
      and deleted_at is null
  ) or is_platform_super_admin();
$$;

create or replace function auth_user_role_in_company(target_company_id uuid)
returns user_role_code
language sql stable security definer set search_path = public
as $$
  select r.code
  from user_company_memberships m
  join user_roles r on r.id = m.role_id
  where m.user_id = auth.uid()
    and m.company_id = target_company_id
    and m.status = 'active'
    and m.deleted_at is null
  limit 1;
$$;

create or replace function auth_user_has_role(target_company_id uuid, roles user_role_code[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from user_company_memberships m
    join user_roles r on r.id = m.role_id
    where m.user_id = auth.uid()
      and m.company_id = target_company_id
      and m.status = 'active'
      and m.deleted_at is null
      and r.code = any(roles)
  ) or is_platform_super_admin();
$$;

-- The caller's own membership id in a company — used by RLS policies that
-- need to check "is this row mine" (e.g. a driver's own trip/inspection).
create or replace function auth_current_membership_id(target_company_id uuid)
returns uuid
language sql stable security definer set search_path = public
as $$
  select id
  from user_company_memberships
  where user_id = auth.uid()
    and company_id = target_company_id
    and status = 'active'
    and deleted_at is null
  limit 1;
$$;

grant execute on function is_platform_super_admin() to authenticated, anon;
grant execute on function auth_user_in_company(uuid) to authenticated, anon;
grant execute on function auth_user_role_in_company(uuid) to authenticated, anon;
grant execute on function auth_user_has_role(uuid, user_role_code[]) to authenticated, anon;
grant execute on function auth_current_membership_id(uuid) to authenticated, anon;

-- invite_employee -----------------------------------------------------------
-- Administrator-initiated invite. Returns the raw token exactly once (only
-- its SHA-256 hash is persisted) — the caller (an Edge Function using the
-- service role) is responsible for emailing it.

create or replace function invite_employee(p_company_id uuid, p_email text, p_role_code user_role_code)
returns table (invitation_id uuid, token text)
language plpgsql security definer set search_path = public
as $$
declare
  v_role_id uuid;
  v_token text;
begin
  if not auth_user_has_role(p_company_id, array['company_admin']::user_role_code[]) then
    raise exception 'not authorized to invite employees for this company';
  end if;

  select id into v_role_id from user_roles where code = p_role_code;
  if v_role_id is null then
    raise exception 'unknown role %', p_role_code;
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');

  insert into employee_invitations (company_id, email, role_id, token_hash, invited_by)
  values (p_company_id, lower(p_email), v_role_id, encode(digest(v_token, 'sha256'), 'hex'), auth.uid())
  returning id into invitation_id;

  token := v_token;
  return next;
end;
$$;

grant execute on function invite_employee(uuid, text, user_role_code) to authenticated;

-- accept_employee_invitation -------------------------------------------------
-- Called by the invited user once they're authenticated (Supabase's invite
-- flow creates the auth.users row and signs them in before this runs).
-- Because the admin already chose the role, acceptance activates the
-- membership immediately.

create or replace function accept_employee_invitation(p_token text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_invitation employee_invitations%rowtype;
  v_membership_id uuid;
  v_caller_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  select * into v_invitation
  from employee_invitations
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
  for update;

  if v_invitation.id is null then
    raise exception 'invitation not found';
  end if;
  if v_invitation.status <> 'pending' then
    raise exception 'invitation is no longer pending';
  end if;
  if v_invitation.expires_at < now() then
    update employee_invitations set status = 'expired' where id = v_invitation.id;
    raise exception 'invitation has expired';
  end if;
  if v_invitation.email <> v_caller_email then
    raise exception 'invitation email does not match the signed-in account';
  end if;

  insert into user_company_memberships (user_id, company_id, role_id, status, invited_by, approved_by, approved_at)
  values (auth.uid(), v_invitation.company_id, v_invitation.role_id, 'active', v_invitation.invited_by, v_invitation.invited_by, now())
  on conflict (user_id, company_id) where deleted_at is null
  do update set status = 'active', role_id = excluded.role_id, approved_by = excluded.approved_by, approved_at = now()
  returning id into v_membership_id;

  update employee_invitations
  set status = 'accepted', accepted_by = auth.uid(), accepted_at = now()
  where id = v_invitation.id;

  return v_membership_id;
end;
$$;

grant execute on function accept_employee_invitation(text) to authenticated;

-- redeem_company_invitation_code ---------------------------------------------
-- Self-service join request. Always lands the requester in
-- 'pending_approval' — a code can never grant access by itself, only ask for
-- it. An admin still has to approve the membership afterward.

create or replace function redeem_company_invitation_code(p_code text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_invite company_invitation_codes%rowtype;
  v_membership_id uuid;
begin
  select * into v_invite from company_invitation_codes where code = upper(p_code) for update;

  if v_invite.id is null or not v_invite.is_active then
    raise exception 'invitation code not found or inactive';
  end if;
  if v_invite.expires_at is not null and v_invite.expires_at < now() then
    raise exception 'invitation code has expired';
  end if;
  if v_invite.max_uses is not null and v_invite.use_count >= v_invite.max_uses then
    raise exception 'invitation code has reached its use limit';
  end if;

  insert into user_company_memberships (user_id, company_id, role_id, status)
  values (auth.uid(), v_invite.company_id, v_invite.default_role_id, 'pending_approval')
  on conflict (user_id, company_id) where deleted_at is null
  do update set status = 'pending_approval', role_id = excluded.role_id
  where user_company_memberships.status in ('rejected', 'terminated')
  returning id into v_membership_id;

  if v_membership_id is null then
    raise exception 'you already have a membership at this company';
  end if;

  update company_invitation_codes set use_count = use_count + 1 where id = v_invite.id;

  return v_membership_id;
end;
$$;

grant execute on function redeem_company_invitation_code(text) to authenticated;
