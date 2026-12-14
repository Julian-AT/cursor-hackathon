import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { ResultsView } from "@/components/results/ResultsView";
import { buttonVariants } from "@/components/ui/button-variants";
import { requireStaff } from "@/lib/access";
import { currentResults } from "@/lib/judging/board";

export const metadata: Metadata = { title: "Preview" };

/** Exactly what "Publish" would put on /results right now, for admins only. */
export default async function PreviewPage() {
  await requireStaff({ results: ["publish"] });
  const { results, ready, state } = await currentResults();

  return (
    <>
      <PageHeader
        title="Preview"
        meta={state.results ? "a different version is live on /results" : "not public"}
        actions={
          <>
            <Link href="/backstage/mc" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              MC sheet
            </Link>
            <Link href="/backstage/reveal" className={buttonVariants({ size: "sm" })}>
              Reveal
            </Link>
          </>
        }
      />
      <PageBody className="max-w-4xl">
        {ready.blocker || ready.summary ? <p className="text-sm text-muted-foreground">{ready.blocker ?? `${ready.summary}; these scores aren't in the preview.`}</p> : null}
        <ResultsView results={results} />
      </PageBody>
    </>
  );
}
