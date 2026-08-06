interface NameParts {
  first_name: string;
  last_name: string;
  preferred_name?: string | null;
}

/** "Marc Webb" if a preferred name is set, else "Marcus Webb". */
export function displayName(person: NameParts): string {
  const first = person.preferred_name?.trim() || person.first_name;
  return `${first} ${person.last_name}`.trim();
}

export function initials(person: NameParts): string {
  const first = person.preferred_name?.trim() || person.first_name;
  return `${first[0] ?? ""}${person.last_name[0] ?? ""}`.toUpperCase();
}
