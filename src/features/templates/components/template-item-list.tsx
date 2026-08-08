import {
  ArrowDownIcon,
  ArrowUpIcon,
  CameraIcon,
  GripVerticalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react";
import * as React from "react";
import { ConfirmDialog } from "@/components/domain/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TemplateItemFormDialog } from "@/features/templates/components/template-item-form-dialog";
import { useDeleteTemplateItem, useReorderTemplateItems } from "@/features/templates/hooks/use-templates";
import { SEVERITY_BADGE_VARIANT } from "@/features/templates/severity-badge";
import { TEMPLATE_ITEM_TYPE_LABELS } from "@/types/domain";
import type { InspectionTemplateItem } from "@/types/database";
import { cn } from "@/lib/utils";

interface TemplateItemListProps {
  templateId: string;
  items: InspectionTemplateItem[];
  canEdit: boolean;
}

/** The administrator's ordered checklist editor: native HTML5 drag-and-drop
 * to reorder top-level items (with up/down buttons as an accessible,
 * keyboard-operable equivalent — dragging alone isn't), grouped by section,
 * with each item's conditional follow-up questions nested underneath it. */
function TemplateItemList({ templateId, items, canEdit }: TemplateItemListProps) {
  const [order, setOrder] = React.useState<string[]>([]);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [editItem, setEditItem] = React.useState<InspectionTemplateItem | null>(null);
  const [deleteItem, setDeleteItem] = React.useState<InspectionTemplateItem | null>(null);

  const reorder = useReorderTemplateItems(templateId);
  const deleteMutation = useDeleteTemplateItem(templateId);

  const topLevel = React.useMemo(() => items.filter((i) => !i.conditional_parent_item_id), [items]);
  const childrenByParent = React.useMemo(() => {
    const map = new Map<string, InspectionTemplateItem[]>();
    for (const item of items) {
      if (!item.conditional_parent_item_id) continue;
      const list = map.get(item.conditional_parent_item_id) ?? [];
      list.push(item);
      map.set(item.conditional_parent_item_id, list);
    }
    return map;
  }, [items]);

  React.useEffect(() => {
    const nextOrder = topLevel.map((i) => i.id);
    queueMicrotask(() => setOrder(nextOrder));
  }, [topLevel]);

  const orderedItems = React.useMemo(
    () => order.map((id) => topLevel.find((i) => i.id === id)).filter((i): i is InspectionTemplateItem => !!i),
    [order, topLevel],
  );

  function move(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setOrder(next);
    reorder.mutate(next);
  }

  return (
    <div className="space-y-3">
      {orderedItems.length === 0 ? (
        <p className="rounded-lg border-2 border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          No checklist items yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {orderedItems.map((item, index) => (
            <li key={item.id}>
              <div
                draggable={canEdit}
                onDragStart={() => setDragId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!dragId || dragId === item.id) return;
                  const fromIndex = order.indexOf(dragId);
                  const toIndex = order.indexOf(item.id);
                  if (fromIndex === -1 || toIndex === -1) return;
                  move(fromIndex, toIndex);
                  setDragId(null);
                }}
                onDragEnd={() => setDragId(null)}
                className={cn(
                  "flex items-start gap-2 rounded-lg border border-border bg-card p-3 shadow-sm",
                  dragId === item.id && "opacity-50",
                )}
              >
                {canEdit && <GripVerticalIcon className="mt-1 size-4 shrink-0 cursor-grab text-muted-foreground" />}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.section && <Badge variant="outline">{item.section}</Badge>}
                    <span className="text-sm font-semibold text-foreground">{item.label}</span>
                    <Badge variant="secondary">{TEMPLATE_ITEM_TYPE_LABELS[item.item_type]}</Badge>
                    {item.is_required && <Badge variant="outline">Required</Badge>}
                    <Badge variant={SEVERITY_BADGE_VARIANT[item.severity]}>{item.severity}</Badge>
                    {item.requires_photo && <CameraIcon className="size-3.5 text-muted-foreground" />}
                    {item.requires_video && <VideoIcon className="size-3.5 text-muted-foreground" />}
                    {item.auto_creates_defect && <Badge variant="warning">Auto-defect</Badge>}
                    {item.triggers_out_of_service && <Badge variant="destructive">Out-of-service trigger</Badge>}
                  </div>
                  {item.instructions && <p className="text-xs text-muted-foreground">{item.instructions}</p>}

                  {(childrenByParent.get(item.id) ?? []).map((child) => (
                    <div key={child.id} className="ml-4 flex items-center gap-2 border-l-2 border-border pl-3 text-xs">
                      <span className="text-muted-foreground">
                        If <span className="font-medium text-foreground">{child.conditional_trigger_value}</span> →
                      </span>
                      <span className="font-medium text-foreground">{child.label}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {TEMPLATE_ITEM_TYPE_LABELS[child.item_type]}
                      </Badge>
                      {canEdit && (
                        <div className="ml-auto flex gap-1">
                          <Button size="icon" variant="ghost" className="size-6" onClick={() => setEditItem(child)} aria-label="Edit follow-up">
                            <PencilIcon className="size-3" />
                          </Button>
                          <Button size="icon" variant="ghost" className="size-6" onClick={() => setDeleteItem(child)} aria-label="Delete follow-up">
                            <Trash2Icon className="size-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {canEdit && (
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <div className="flex gap-0.5">
                      <Button size="icon" variant="ghost" className="size-7" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label="Move up">
                        <ArrowUpIcon className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        disabled={index === orderedItems.length - 1}
                        onClick={() => move(index, index + 1)}
                        aria-label="Move down"
                      >
                        <ArrowDownIcon className="size-3.5" />
                      </Button>
                    </div>
                    <div className="flex gap-0.5">
                      <Button size="icon" variant="ghost" className="size-7" onClick={() => setEditItem(item)} aria-label="Edit item">
                        <PencilIcon className="size-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="size-7" onClick={() => setDeleteItem(item)} aria-label="Delete item">
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
          <PlusIcon />
          Add checklist item
        </Button>
      )}

      <TemplateItemFormDialog open={addOpen} onOpenChange={setAddOpen} templateId={templateId} items={items} nextSortOrder={topLevel.length + 1} />
      {editItem && (
        <TemplateItemFormDialog
          open={!!editItem}
          onOpenChange={(open) => !open && setEditItem(null)}
          templateId={templateId}
          items={items}
          nextSortOrder={editItem.sort_order}
          existingItem={editItem}
        />
      )}
      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        title="Remove this checklist item?"
        description="It will no longer appear on new inspections. Historical inspections that already used it are unaffected."
        confirmLabel="Remove item"
        destructive
        onConfirm={async () => {
          if (deleteItem) await deleteMutation.mutateAsync(deleteItem.id);
        }}
      />
    </div>
  );
}

export { TemplateItemList };
