"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Item, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { deadlineDay } from "@/lib/event-settings";
import { clockVienna } from "@/lib/vienna-time";
import { EnterHint } from "./EnterHint";
import { EYEBROW, HEADING } from "./styles";

export const STEPS = ["Pick your team's public repo", "Answer seven questions about the project", "Three or four about how you built it with Grok Build"] as const;

/** Lucide has no brand marks; this is GitHub's mark (simple-icons path). */
function GithubMark(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function SignInScreen({ deadline }: { deadline: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const signIn = useCallback(async () => {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signIn.social({ provider: "github", callbackURL: "/submit" });
    if (!error) return;
    setPending(false);
    setFailed(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || pending) return;
      if (event.target instanceof HTMLElement && event.target.closest("a, button, input, textarea")) return;
      void signIn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, signIn]);

  return (
    <section aria-labelledby="sign-in-heading" className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>Submit your project</p>
        <h1 id="sign-in-heading" className={HEADING}>
          Show us what you built.
        </h1>
        <p className="text-base text-muted-foreground">About ten short questions, five minutes.</p>
      </div>
      <ItemGroup className="gap-1">
        {STEPS.map((step, i) => (
          <Item key={step} size="sm" className="px-0 py-1.5">
            <ItemMedia className="w-4 text-sm text-muted-foreground tabular-nums">{i + 1}</ItemMedia>
            <ItemContent>
              <ItemTitle className="text-base font-normal">{step}</ItemTitle>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Button size="lg" onClick={signIn} disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : <GithubMark data-icon="inline-start" />}
            {pending ? "Opening GitHub…" : "Continue with GitHub"}
          </Button>
          <EnterHint />
        </div>
        <FieldError>{failed ? "GitHub sign-in didn't start. Try again." : null}</FieldError>
      </div>
      <p className="max-w-[52ch] text-sm text-muted-foreground">
        One submission per team, open until {clockVienna(new Date(deadline))} on {deadlineDay(deadline)}. GitHub asks for your public profile and email, never for
        access to private code.
      </p>
    </section>
  );
}
