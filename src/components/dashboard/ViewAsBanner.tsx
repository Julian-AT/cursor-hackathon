"use client";

import { EyeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setViewAs } from "@/app/backstage/(app)/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** Shown on every page while previewing another role, with the way back; phones without the sidebar need it most. */
export function ViewAsBanner({ role }: { role: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const back = () =>
    startTransition(async () => {
      await setViewAs(null);
      router.push("/backstage");
      router.refresh();
    });
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm md:rounded-t-xl md:px-6">
      <EyeIcon aria-hidden="true" className="size-4 shrink-0 text-amber-400" />
      <span className="min-w-0 flex-1">
        Viewing Backstage as <strong className="font-medium">{role}</strong>: you see and can do only what a {role.toLowerCase()} can.
      </span>
      <Button size="xs" variant="outline" onClick={back} disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Back to your view
      </Button>
    </div>
  );
}
