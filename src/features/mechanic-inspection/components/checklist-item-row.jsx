import { CameraIcon, ChevronDownIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ITEM_ACTIONS, RESULT_LABELS, SEVERITY_LABELS } from "@/features/mechanic-inspection/constants";
import { cn } from "@/lib/utils";

const RESULT_ORDER = ["pass", "fail", "restricted", "not_applicable"];
const SEVERITIES = ["low", "medium", "high", "critical"];

function ChecklistItemRow({ item, response, photoCount, onSave, onUploadPhoto, onItemAction }) {
  const [result, setResult] = React.useState(response?.result ?? null);
  const [notes, setNotes] = React.useState(response?.notes ?? "");
  const [diagnosticNotes, setDiagnosticNotes] = React.useState(response?.diagnosticNotes ?? "");
  const [recommendedAction, setRecommendedAction] = React.useState(response?.recommendedAction ?? "");
  const [severity, setSeverity] = React.useState(response?.severity ?? null);
  const [notesOpen, setNotesOpen] = React.useState(!!response?.notes || !!response?.diagnosticNotes);
  const [actionsOpen, setActionsOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const isFlagged = result === "fail" || result === "restricted";

  async function commit(patch) {
    setIsSaving(true);
    try {
      await onSave({ itemId: item.itemId, section: item.section, label: item.label, ...patch });
    } catch (err) {
      toast.error(`Couldn't save "${item.label}"`, { description: err.message });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResult(next) {
    setResult(next);
    if (next !== "fail" && next !== "restricted") {
      setSeverity(null);
      setActionsOpen(false);
    }
    await commit({ result: next, severity: next === "fail" || next === "restricted" ? severity : null });
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await onUploadPhoto(item.itemId, file);
    } catch (err) {
      toast.error("Couldn't attach photo", { description: err.message });
    }
  }

  async function handleAction(actionKey) {
    try {
      await onItemAction(item.itemId, actionKey, { description: notes || undefined, severity: severity || item.severity });
      toast.success(ITEM_ACTIONS.find((a) => a.key === actionKey)?.label ?? "Action applied");
    } catch (err) {
      toast.error("Couldn't apply that action", { description: err.message });
    }
  }

  return (
    <div className="space-y-2.5 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">{item.label}</p>
          {item.instructions && <p className="text-xs text-muted-foreground">{item.instructions}</p>}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${item.label} result`}>
          {RESULT_ORDER.map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={result === r ? (r === "fail" ? "destructive" : r === "restricted" ? "default" : "default") : "outline"}
              onClick={() => void handleResult(r)}
              disabled={isSaving}
              aria-pressed={result === r}
            >
              {RESULT_LABELS[r]}
            </Button>
          ))}
        </div>
      </div>

      {isFlagged && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Severity:</span>
          {SEVERITIES.map((s) => (
            <Badge
              key={s}
              variant={(severity ?? item.severity) === s ? (s === "critical" || s === "high" ? "destructive" : "warning") : "outline"}
              className="cursor-pointer"
              onClick={() => {
                setSeverity(s);
                void commit({ severity: s });
              }}
            >
              {SEVERITY_LABELS[s]}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setNotesOpen((v) => !v)}>
          {notesOpen ? "Hide notes" : "Notes & diagnosis"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()}>
          <CameraIcon />
          {photoCount > 0 ? `${photoCount} photo${photoCount === 1 ? "" : "s"}` : item.requiresPhoto ? "Photo required" : "Add photo"}
        </Button>
        <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handleFile(e)} />

        {isFlagged && (
          <div className="relative">
            <Button type="button" variant="outline" size="sm" onClick={() => setActionsOpen((v) => !v)}>
              Actions
              <ChevronDownIcon className={cn("transition-transform", actionsOpen && "rotate-180")} />
            </Button>
            {actionsOpen && (
              <div className="absolute top-full left-0 z-10 mt-1 w-56 rounded-md border border-border bg-popover p-1 shadow-md">
                {ITEM_ACTIONS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => {
                      setActionsOpen(false);
                      void handleAction(a.key);
                    }}
                    className="block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {notesOpen && (
        <div className="space-y-2">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => void commit({ notes })}
            placeholder="Notes…"
            rows={2}
          />
          <Textarea
            value={diagnosticNotes}
            onChange={(e) => setDiagnosticNotes(e.target.value)}
            onBlur={() => void commit({ diagnosticNotes })}
            placeholder="Diagnostic notes…"
            rows={2}
          />
          <Input
            value={recommendedAction}
            onChange={(e) => setRecommendedAction(e.target.value)}
            onBlur={() => void commit({ recommendedAction })}
            placeholder="Recommended action…"
          />
        </div>
      )}
    </div>
  );
}

export { ChecklistItemRow };
