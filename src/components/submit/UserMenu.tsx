"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function UserMenu({ name }: { name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const signOut = () =>
    startTransition(async () => {
      await authClient.signOut();
      router.refresh();
    });

  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground">
      <span className="min-w-0 truncate">
        Signed in as <span className="text-foreground">{name}</span>
      </span>
      <Button variant="link" size="xs" onClick={signOut} disabled={pending} className="text-muted-foreground hover:text-foreground">
        Sign out
      </Button>
    </div>
  );
}
