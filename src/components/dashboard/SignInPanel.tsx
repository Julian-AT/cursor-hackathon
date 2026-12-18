"use client";

import { type FormEvent, useState } from "react";
import { EYEBROW, HEADING } from "@/components/submit/styles";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

/** Lucide has no brand marks; this is GitHub's mark (simple-icons path). */
function GithubMark(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/** The sign-in page sends a signed-in viewer on to their home, so judges reach Scoring rather than Now. */
const SIGNED_IN = "/backstage/sign-in";

const LINK_ERRORS: Record<string, string> = {
  INVALID_TOKEN: "That sign-in link isn't valid any more. Ask for a new one.",
  EXPIRED_TOKEN: "That sign-in link has expired. Ask for a new one.",
  new_user_signup_disabled: "There's no staff account for that email. Ask an organiser to add you.",
};

type EmailState = "idle" | "sending" | "sent" | "failed";

export function SignInPanel({ error }: { error: string | null }) {
  const [githubPending, setGithubPending] = useState(false);
  const [githubFailed, setGithubFailed] = useState(false);
  const [email, setEmail] = useState("");
  const [emailState, setEmailState] = useState<EmailState>("idle");

  const signInWithGithub = async () => {
    setGithubPending(true);
    setGithubFailed(false);
    const { error: failure } = await authClient.signIn.social({ provider: "github", callbackURL: SIGNED_IN });
    if (!failure) return;
    setGithubPending(false);
    setGithubFailed(true);
  };

  const sendLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailState("sending");
    const { error: failure } = await authClient.signIn.magicLink({
      email: email.trim(),
      callbackURL: SIGNED_IN,
      errorCallbackURL: "/backstage/sign-in",
    });
    setEmailState(failure ? "failed" : "sent");
  };

  return (
    <section aria-labelledby="sign-in-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className={EYEBROW}>Backstage</p>
        <h1 id="sign-in-heading" className={HEADING}>
          Sign in
        </h1>
        <p className="text-base text-muted-foreground">Backstage is for organisers, judges, mentors and crew.</p>
        {error ? <FieldError>{(Object.hasOwn(LINK_ERRORS, error) && LINK_ERRORS[error]) || "Sign-in didn't work. Try again."}</FieldError> : null}
      </div>

      {emailState === "sent" ? (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-base text-foreground">Check your inbox.</p>
          <p className="text-sm text-muted-foreground">
            If {email.trim()} belongs to a staff account, a sign-in link is on its way. It works once and expires in 15 minutes.
          </p>
          <Button variant="link" size="sm" className="self-start px-0" onClick={() => setEmailState("idle")}>
            Use another email
          </Button>
        </div>
      ) : (
        <form onSubmit={sendLink} className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor="staff-email">Email</FieldLabel>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="staff-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="sm:flex-1"
              />
              <Button type="submit" disabled={emailState === "sending"}>
                {emailState === "sending" ? <Spinner data-icon="inline-start" /> : null}
                Email me a link
              </Button>
            </div>
          </Field>
          <FieldError>{emailState === "failed" ? "We couldn't send the link. Try again in a minute." : null}</FieldError>
        </form>
      )}

      <div className="flex flex-col gap-1">
        <Button variant="link" size="sm" onClick={signInWithGithub} disabled={githubPending} className="self-start px-0 text-muted-foreground">
          {githubPending ? <Spinner data-icon="inline-start" /> : <GithubMark data-icon="inline-start" />}
          {githubPending ? "Opening GitHub…" : "Use GitHub instead"}
        </Button>
        <FieldError>{githubFailed ? "GitHub sign-in didn't start. Try again." : null}</FieldError>
      </div>
    </section>
  );
}
