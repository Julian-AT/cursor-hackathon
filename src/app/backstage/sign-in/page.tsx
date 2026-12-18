import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInPanel } from "@/components/dashboard/SignInPanel";
import { SubmitShell } from "@/components/submit/SubmitShell";
import { getViewer } from "@/lib/access";
import { homeFor, isStaff } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Sign in to Backstage",
  robots: { index: false, follow: false },
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const viewer = await getViewer();
  if (viewer) redirect(isStaff(viewer.roles) ? homeFor(viewer.roles) : "/submit");
  const { error } = await searchParams;
  return (
    <SubmitShell>
      <SignInPanel error={typeof error === "string" ? error : null} />
    </SubmitShell>
  );
}
