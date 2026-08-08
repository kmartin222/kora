import { CameraIcon, LoaderCircleIcon, MessageSquarePlusIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SaveResponseInput } from "@/features/pretrip/api/pretrip";
import { cn } from "@/lib/utils";
import type { InspectionMedia, InspectionResponse, InspectionTemplateItem } from "@/types/database";
import type { CheckResult, Severity } from "@/types/domain";
import { SEVERITIES } from "@/types/domain";

const RESULT_LABEL: Record<CheckResult, string> = { pass: "Pass", fail: "Fail", not_applicable: "N/A" };
const SEVERITY_LABEL: Record<Severity, string> = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };

interface ChecklistItemRowProps {
  item: InspectionTemplateItem;
  response: InspectionResponse | undefined;
  media: InspectionMedia[];
  indent?: boolean;
  onSave: (input: Omit<SaveResponseInput, "inspectionId" | "companyId" | "templateItemId">) => Promise<InspectionResponse>;
  onUploadPhoto: (file: File, responseId: string) => Promise<void>;
}

/** One checklist item: response controls appropriate to its item_type, plus
 * the notes/photo/severity affordances every response type must support per
 * the spec. Local state is the source of truth for this item's fields —
 * every save sends the complete row (saveResponse's upsert overwrites
 * whatever fields it's given), so partial saves would otherwise wipe
 * sibling fields like a previously-recorded result. */
function ChecklistItemRow({ item, response, media, indent, onSave, onUploadPhoto }: ChecklistItemRowProps) {
  const [result, setResult] = React.useState<CheckResult | null>(response?.result ?? null);
  const [booleanValue, setBooleanValue] = React.useState<boolean | null>(response?.boolean_value ?? null);
  const [numericValue, setNumericValue] = React.useState(response?.numeric_value != null ? String(response.numeric_value) : "");
  const [textValue, setTextValue] = React.useState(response?.text_value ?? "");
  const [notes, setNotes] = React.useState(response?.notes ?? "");
  const [notesOpen, setNotesOpen] = React.useState(!!response?.notes);
  const [severity, setSeverity] = React.useState<Severity | null>(response?.severity ?? null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const responseId = response?.id;
  const photoCount = media.filter((m) => m.response_id === responseId).length;
  const isFailing = (item.item_type === "pass_fail_na" && result === "fail") || (item.item_type === "yes_no" && booleanValue === false);
  const effectiveSeverity = severity ?? item.severity;

  async function commit(patch: {
    result?: CheckResult | null;
    booleanValue?: boolean | null;
    numericValue?: number | null;
    textValue?: string | null;
    notes?: string | null;
    severity?: Severity | null;
  }) {
    setIsSaving(true);
    try {
      await onSave({
        result: "result" in patch ? patch.result : result,
        booleanValue: "booleanValue" in patch ? patch.booleanValue : booleanValue,
        numericValue: "numericValue" in patch ? patch.numericValue : numericValue.trim() === "" ? null : Number(numericValue),
        textValue: "textValue" in patch ? patch.textValue : textValue || null,
        notes: "notes" in patch ? patch.notes : notes || null,
        severity: "severity" in patch ? patch.severity : severity,
      });
    } catch (err) {
      toast.error(`Couldn't save "${item.label}"`, { description: err instanceof Error ? err.message : undefined });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResult(next: CheckResult) {
    setResult(next);
    if (next !== "fail") setSeverity(null);
    await commit({ result: next, severity: next === "fail" ? severity : null });
  }

  async function handleBoolean(next: boolean) {
    setBooleanValue(next);
    if (next !== false) setSeverity(null);
    await commit({ booleanValue: next, severity: next === false ? severity : null });
  }

  async function handleSeverityOverride(next: Severity) {
    setSeverity(next);
    await commit({ severity: next });
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let currentResponseId = responseId;
    setIsUploading(true);
    try {
      if (!currentResponseId) {
        const saved = await onSave({ result, booleanValue, numericValue: numericValue.trim() === "" ? null : Number(numericValue), textValue: textValue || null, notes: notes || null, severity });
        currentResponseId = saved.id;
      }
      await onUploadPhoto(file, currentResponseId);
    } catch (err) {
      toast.error("Couldn't attach photo", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className={cn("space-y-2.5 p-4", indent && "ml-4 border-l-2 border-border bg-muted/30")}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">{item.label}</p>
          {item.instructions && <p className="text-xs text-muted-foreground">{item.instructions}</p>}
        </div>

        {item.item_type === "pass_fail_na" && (
          <div className="flex gap-1.5" role="group" aria-label={`${item.label} result`}>
            {(["pass", "fail", "not_applicable"] as const).map((r) => (
              <Button
                key={r}
                type="button"
                size="sm"
                variant={result === r ? (r === "fail" ? "destructive" : "default") : "outline"}
                onClick={() => void handleResult(r)}
                disabled={isSaving}
                aria-pressed={result === r}
              >
                {RESULT_LABEL[r]}
              </Button>
            ))}
          </div>
        )}

        {item.item_type === "yes_no" && (
          <div className="flex gap-1.5" role="group" aria-label={`${item.label} answer`}>
            <Button type="button" size="sm" variant={booleanValue === true ? "default" : "outline"} onClick={() => void handleBoolean(true)} disabled={isSaving}>
              Yes
            </Button>
            <Button type="button" size="sm" variant={booleanValue === false ? "destructive" : "outline"} onClick={() => void handleBoolean(false)} disabled={isSaving}>
              No
            </Button>
          </div>
        )}

        {item.item_type === "numeric" && (
          <Input
            type="number"
            inputMode="decimal"
            value={numericValue}
            onChange={(e) => setNumericValue(e.target.value)}
            onBlur={() => void commit({ numericValue: numericValue.trim() === "" ? null : Number(numericValue) })}
            className="w-28"
            aria-label={item.label}
          />
        )}

        {item.item_type === "text" && (
          <Input
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onBlur={() => void commit({ textValue: textValue || null })}
            className="sm:w-64"
            aria-label={item.label}
          />
        )}
      </div>

      {isFailing && (
        <div className="flex flex-wrap items-center gap-1.5 pl-0.5">
          <span className="text-xs text-muted-foreground">Severity:</span>
          {SEVERITIES.map((s) => (
            <Badge
              key={s}
              variant={effectiveSeverity === s ? (s === "critical" || s === "high" ? "destructive" : "warning") : "outline"}
              className="cursor-pointer"
              onClick={() => void handleSeverityOverride(s)}
            >
              {SEVERITY_LABEL[s]}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pl-0.5">
        {!notesOpen && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setNotesOpen(true)}>
            <MessageSquarePlusIcon />
            Add note
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
          {isUploading ? <LoaderCircleIcon className="animate-spin" /> : <CameraIcon />}
          {photoCount > 0 ? `${photoCount} photo${photoCount === 1 ? "" : "s"}` : item.requires_photo ? "Photo required" : "Add photo"}
        </Button>
        <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handleFile(e)} />
      </div>

      {notesOpen && (
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => void commit({ notes: notes || null })}
          placeholder="Notes for the mechanic or supervisor…"
          rows={2}
        />
      )}
    </div>
  );
}

export { ChecklistItemRow };
