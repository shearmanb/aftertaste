import BrewForm from "@/components/brew/BrewForm";
import { FormShell, PageHeader } from "@/components/ui";
import { getBrewFormOptions, getNewBrewValues } from "@/lib/brews";

export const dynamic = "force-dynamic";

export default async function NewBrewPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const options = await getBrewFormOptions();
  const initial = await getNewBrewValues(from, options);
  return (
    <FormShell>
      <PageHeader back={from ? `/brew/${from}` : "/"} title={from ? "Brew again" : "New brew"}
        sub={initial.beanId ? from ? "Same setup, ready to tweak" : "Same setup as your last brew" : "Next time this is filled in for you"} />
      <BrewForm initial={initial} options={options} />
    </FormShell>
  );
}
