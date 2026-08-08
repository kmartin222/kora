import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AdminCompanyPage() {
  return (
    <PageContainer title="Company Settings" description="Details every driver, mechanic, and dispatcher operates under">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Company profile</CardTitle>
          <CardDescription>Visible on inspection PDFs and driver-facing screens.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="company-name">Company name</Label>
            <Input id="company-name" defaultValue="Sample Street Sweeping Co." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="company-slug">Company code</Label>
            <Input id="company-slug" defaultValue="sample-sweeping" disabled />
          </div>
        </CardContent>
      </Card>

      <Button disabled className="w-fit">
        Save changes
      </Button>
    </PageContainer>
  );
}

export { AdminCompanyPage };
