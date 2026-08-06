import type { LucideIcon } from "lucide-react";
import { HammerIcon } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/domain/empty-state";

interface PlaceholderPageProps {
  title: string;
  description?: string;
  comingNote: string;
  icon?: LucideIcon;
}

/**
 * Standard stand-in for a route whose workflow hasn't been built yet. Used
 * across the app so every unfinished screen looks intentional, not broken,
 * during this foundation phase.
 */
function PlaceholderPage({ title, description, comingNote, icon = HammerIcon }: PlaceholderPageProps) {
  return (
    <PageContainer title={title} description={description}>
      <EmptyState icon={icon} title="This workflow isn't built yet" description={comingNote} />
    </PageContainer>
  );
}

export { PlaceholderPage };
