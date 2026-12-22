import CupForm from "@/components/CupForm";
import { FormShell, PageHeader } from "@/components/ui";
import { getCupFormOptions } from "@/lib/cups";
import { toDateTimeInput } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function NewCupPage() {
  const options = await getCupFormOptions();
  return (
    <FormShell>
      <PageHeader back="/outside-cups" title="Log a café cup" />
      <CupForm {...options} initial={{
        location: "", locationNote: "", method: "", beanId: "", overallScore: null, notes: "",
        visitedAt: toDateTimeInput(new Date()),
      }} />
    </FormShell>
  );
}
