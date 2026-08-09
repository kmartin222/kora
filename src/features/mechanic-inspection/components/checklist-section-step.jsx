import { Card, CardContent } from "@/components/ui/card";
import { InspectionProgressBar } from "@/components/domain/inspection-progress-bar";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { ChecklistItemRow } from "@/features/mechanic-inspection/components/checklist-item-row";
import { countAnswered, findResponse } from "@/features/mechanic-inspection/lib/utils";

function ChecklistSectionStep({
  section,
  sectionIndex,
  sectionCount,
  responses,
  photos,
  onSaveResponse,
  onUploadPhoto,
  onItemAction,
  onBack,
  onContinue,
  continueLabel,
}) {
  const answeredCount = countAnswered(section.items, responses);
  const flaggedCount = section.items.filter((i) => {
    const r = findResponse(responses, i.itemId);
    return r && (r.result === "fail" || r.result === "restricted");
  }).length;
  const allAnswered = answeredCount === section.items.length;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Section {sectionIndex + 1} of {sectionCount} · {section.label}
        </p>
        <InspectionProgressBar completed={answeredCount} total={section.items.length} flaggedCount={flaggedCount} />
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {section.items.map((item) => (
            <ChecklistItemRow
              key={item.itemId}
              item={item}
              response={findResponse(responses, item.itemId)}
              photoCount={photos.filter((p) => p.itemId === item.itemId).length}
              onSave={onSaveResponse}
              onUploadPhoto={(itemId, file) => onUploadPhoto(itemId, file)}
              onItemAction={onItemAction}
            />
          ))}
        </CardContent>
      </Card>

      <WizardFooter onBack={onBack} onContinue={onContinue} continueLabel={continueLabel} continueDisabled={!allAnswered} />
      {!allAnswered && <p className="text-center text-xs text-muted-foreground">Answer every item in this section to continue.</p>}
    </div>
  );
}

export { ChecklistSectionStep };
