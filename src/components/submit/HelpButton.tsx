"use client";

import { LifeBuoyIcon } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useState, useTransition } from "react";
import { cancelHelp, getHelpState, type HelpResult, type HelpState, requestHelp } from "@/app/submit/help-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { HELP_LOCATION_MAX, HELP_MESSAGE_MAX, helpStatusLine, waitLabel } from "@/lib/help/rules";
import { cn } from "@/lib/utils";

const POLL_MS = 15_000;
const TICK_MS = 30_000;

/** Keeps the team's help state fresh while the tab is visible; stops for visitors who aren't signed in. */
function useHelpState() {
  const [state, setState] = useState<HelpState | null>(null);
  const refresh = useCallback(() => {
    // A failed poll keeps the last known state; the next one tries again.
    getHelpState().then(setState, () => undefined);
  }, []);
  const signedOut = state !== null && !state.eligible && !state.signedIn;

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (signedOut) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, signedOut]);

  return { state, setState };
}

function useNow(ms: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(timer);
  }, [ms]);
  return now;
}

/**
 * "Get help" for teams with a submission: asks a mentor to come by, then shows where the request stands until a mentor
 * closes it. Renders nothing for visitors who can't ask.
 */
export function HelpButton() {
  const { state, setState } = useHelpState();
  const now = useNow(TICK_MS);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!state?.eligible) return null;
  const request = state.request;
  const since = request ? new Date(request.createdAt) : null;

  const apply = (result: HelpResult, onOk: () => void) => {
    if (!result.ok) return setError(result.error);
    setState(result.state);
    setError(null);
    onOk();
  };

  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    start(async () =>
      apply(await requestHelp(message, location), () => {
        setMessage("");
        setLocation("");
      }),
    );
  };

  const cancel = () => start(async () => apply(await cancelHelp(), () => setOpen(false)));

  // The submit flow answers letters, digits, arrows and Enter on `window`; typing here must not pick an answer behind the dialog.
  const keepKeys = (event: KeyboardEvent) => {
    if (event.key !== "Escape") event.stopPropagation();
  };
  const keepPress = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") event.stopPropagation();
  };
  const status = request && since ? helpStatusLine({ ...request, createdAt: since }, now) : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(null);
      }}
    >
      <DialogTrigger
        onKeyDown={keepPress}
        aria-label={status ?? undefined}
        render={
          <Button variant={request ? "outline" : "ghost"} size="sm" className={cn("max-w-44 min-w-0", request?.status === "claimed" && "text-v-accent")} />
        }
      >
        {request ? (
          <span aria-hidden="true" className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full rounded-full bg-current opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2 rounded-full bg-current" />
          </span>
        ) : (
          <LifeBuoyIcon data-icon="inline-start" />
        )}
        {!request || !since ? (
          "Get help"
        ) : (
          <span aria-hidden="true" className="truncate">
            <span className="sm:hidden">{request.status === "claimed" ? "On the way" : waitLabel(since, now)}</span>
            <span className="hidden sm:inline">{request.status === "claimed" ? status : `Waiting · ${waitLabel(since, now)}`}</span>
          </span>
        )}
      </DialogTrigger>
      <DialogContent className="dark font-sans sm:max-w-md" onKeyDown={keepKeys}>
        {request && since ? (
          <div className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>{request.status === "claimed" ? "Help is on the way" : "You're in the queue"}</DialogTitle>
              <DialogDescription className="num">{status}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1 rounded-lg border border-border p-3 text-sm">
              <p className="break-words">{request.message}</p>
              {request.location ? <p className="text-muted-foreground">{request.location}</p> : null}
            </div>
            {error ? <FieldError>{error}</FieldError> : null}
            <DialogFooter>
              <Button variant="ghost" disabled={pending} onClick={cancel}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Cancel request
              </Button>
              <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={ask} className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle>Get help from a mentor</DialogTitle>
              <DialogDescription>A mentor comes to your team. Say what you&apos;re stuck on so the right person comes.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="help-message">What are you stuck on?</FieldLabel>
              <Textarea
                id="help-message"
                required
                autoFocus
                rows={3}
                maxLength={HELP_MESSAGE_MAX}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="e.g. our agent loops on tool calls"
              />
              <FieldDescription className="num text-right">
                {message.length}/{HELP_MESSAGE_MAX}
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="help-location">Where do you sit?</FieldLabel>
              <Input
                id="help-location"
                maxLength={HELP_LOCATION_MAX}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Optional, e.g. by the window, table 12"
              />
            </Field>
            {error ? <FieldError>{error}</FieldError> : null}
            <DialogFooter>
              <DialogClose render={<Button variant="ghost" type="button" />}>Cancel</DialogClose>
              <Button type="submit" disabled={pending || !message.trim()}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Ask a mentor
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
