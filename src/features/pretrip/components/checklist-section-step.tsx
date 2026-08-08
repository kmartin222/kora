import * as React from "react";
import { InspectionProgressBar } from "@/components/domain/inspection-progress-bar";
import { Card, CardContent } from "@/components/ui/card";
import { ChecklistItemRow } from "@/features/pretrip/components/checklist-item-row";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { SaveResponseInput } from "@/features/pretrip/api/pretrip";
import { conditionalChildrenOf, isItemAnswered, isItemApplicable, isResponseFailing, findResponse } from "@/features/pretrip/lib/utils";
import type { InspectionMedia, InspectionResponse, InspectionTemplateItem } from "@/types/database";

interface ChecklistSectionStepProps {
  sectionName: string;
  sectionIndex: number;
  sectionCount: number;
  items: InspectionTemplateItem[];
  allItems: InspectionTemplateItem[];
  responses: InspectionResponse[];
  media: InspectionMedia[];
  onSaveResponse: (templateItemId: string, patch: Omit<SaveResponseInput, "inspectionId" | "companyId" | "templateItemId">) => Promise<InspectionResponse>;
  onUploadPhoto: (file: File, responseId: string) => Promise<void>;
  onBack: () => void;
  onContinue: () => void;
  continueLabel: string;
}

function ChecklistSectionStep({
  sectionName,
  sectionIndex,
  sectionCount,
  items,
  allItems,
  responses,
  media,
  onSaveResponse,
  onUploadPhoto,
  onBack,
  onContinue,
  continueLabel,
}: ChecklistSectionStepProps) {
  const applicableItems = React.useMemo(() => {
    const rows: InspectionTemplateItem[] = [];
    for (const item of items) {
      rows.push(item);
      for (const child of conditionalChildrenOf(allItems, item.id)) {
        if (isItemApplicable(child, allItems, responses)) rows.push(child);
      }
    }
    return rows;
  }, [items, allItems, responses]);

  const answeredCount = applicableItems.filter((i) => isItemAnswered(i, responses)).length;
  const flaggedCount = applicableItems.filter((i) => isResponseFailing(i, findResponse(responses, i.id))).length;
  const allAnswered = answeredCount === applicableItems.length;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Section {sectionIndex + 1} of {sectionCount} · {sectionName}
        </p>
        <InspectionProgressBar completed={answeredCount} total={applicableItems.length} flaggedCount={flaggedCount} />
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {items.map((item) => (
            <React.Fragment key={item.id}>
              <ChecklistItemRow
                item={item}
                response={findResponse(responses, item.id)}
                media={media}
                onSave={(patch) => onSaveResponse(item.id, patch)}
                onUploadPhoto={onUploadPhoto}
              />
              {conditionalChildrenOf(allItems, item.id)
                .filter((child) => isItemApplicable(child, allItems, responses))
                .map((child) => (
                  <ChecklistItemRow
                    key={child.id}
                    item={child}
                    response={findResponse(responses, child.id)}
                    media={media}
                    indent
                    onSave={(patch) => onSaveResponse(child.id, patch)}
                    onUploadPhoto={onUploadPhoto}
                  />
                ))}
            </React.Fragment>
          ))}
        </CardContent>
      </Card>

      <WizardFooter
        onBack={onBack}
        onContinue={onContinue}
        continueLabel={continueLabel}
        continueDisabled={!allAnswered}
      />
      {!allAnswered && <p className="text-center text-xs text-muted-foreground">Answer every item in this section to continue.</p>}
    </div>
  );
}

export { ChecklistSectionStep };
