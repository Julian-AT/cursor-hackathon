import type { Metadata } from "next";
import { EyeIcon } from "lucide-react";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/dashboard/PageHeader";
import { ResultsView } from "@/components/results/ResultsView";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
        <Alert role="status">
          <EyeIcon />
          <AlertTitle className="flex flex-wrap items-center gap-2">
            What Publish would show now
            {state.results ? <Badge>Another version is live</Badge> : <Badge variant="outline">Not public</Badge>}
          </AlertTitle>
          {ready.blocker || ready.summary ? <AlertDescription>{ready.blocker ?? `${ready.summary}; these scores aren't in the preview.`}</AlertDescription> : null}
        </Alert>
        <ResultsView results={results} prizes={state.prizes} />
      </PageBody>
    </>
  );
}
