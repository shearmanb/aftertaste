import { notFound } from "next/navigation";
import BrewForm from "@/components/brew/BrewForm";
import { FormShell, PageHeader } from "@/components/ui";
import { getBrewFormOptions, getEditBrewValues } from "@/lib/brews";

export const dynamic = "force-dynamic";

export default async function EditBrewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [options, initial] = await Promise.all([getBrewFormOptions(), getEditBrewValues(id)]);
  if (!initial) notFound();
  return (
    <FormShell>
      <PageHeader back={`/brew/${id}`} title="Edit brew" />
      <BrewForm initial={initial} options={options} brewId={id} />
    </FormShell>
  );
}
