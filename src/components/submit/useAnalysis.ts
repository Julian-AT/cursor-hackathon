"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAnalysis, skipAnalysis } from "@/app/submit/actions";
import { ANALYSIS_STALE_MS, type AnalysisView } from "@/lib/submission/analysis";

const POLL_MS = 2000;
/** Give up waiting client-side once the server would treat the run as dead too. */
const CLIENT_TIMEOUT_MS = ANALYSIS_STALE_MS;

async function startAnalysis(): Promise<AnalysisView> {
  const res = await fetch("/api/submission/analyze", { method: "POST" });
  if (!res.ok) throw new Error(`analyze: HTTP ${res.status}`);
  return (await res.json()) as AnalysisView;
}

/**
 * Starts the repo analysis for the chosen repo (once per repo and attempt), polls it every 2s while it runs
 * (paused in hidden tabs) and restarts when the repo changes. `failed` means the request itself failed or timed
 * out on the client; a server-side failure arrives as `view.status === "failed"` with fallback questions.
 */
export function useAnalysis(repoFullName: string | null, initial: AnalysisView) {
  const [trackedRepo, setTrackedRepo] = useState(repoFullName);
  const [view, setView] = useState<AnalysisView>(initial);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const startedFor = useRef<string | null>(null);
  const waitingSince = useRef<number | null>(null);

  if (trackedRepo !== repoFullName) {
    setTrackedRepo(repoFullName);
    setView({ status: "idle" });
    setFailed(false);
  }

  const repoRef = useRef(repoFullName);
  useEffect(() => {
    repoRef.current = repoFullName;
  }, [repoFullName]);

  // Results are applied only if they still belong to the repo they were requested for.
  // A late "running" (e.g. the first start request returning after a skip) never replaces questions already shown.
  const apply = useCallback((repo: string, next: AnalysisView) => {
    setView((prev) => (repo !== repoRef.current || (next.status === "running" && (prev.status === "ready" || prev.status === "failed")) ? prev : next));
  }, []);
  const fail = useCallback((repo: string) => {
    if (repo === repoRef.current) setFailed(true);
  }, []);

  useEffect(() => {
    if (!repoFullName || view.status !== "idle" || failed) return;
    // The ref survives React's dev double-invoke of effects, so the POST fires once per repo and attempt.
    const key = `${repoFullName}#${attempt}`;
    if (startedFor.current === key) return;
    startedFor.current = key;
    startAnalysis().then(
      // "idle" here means the server didn't start a run (deadline passed, or the claim was lost to a repo switch).
      (next) => (next.status === "idle" ? fail(repoFullName) : apply(repoFullName, next)),
      () => fail(repoFullName),
    );
  }, [repoFullName, view.status, failed, attempt, apply, fail]);

  useEffect(() => {
    if (!repoFullName || view.status !== "running" || failed) {
      waitingSince.current = null;
      return;
    }
    waitingSince.current ??= Date.now();
    let inFlight = false;
    const poll = () => {
      if (document.hidden || inFlight) return;
      inFlight = true;
      getAnalysis().then(
        (next) => {
          inFlight = false;
          // A run that vanished server-side (stale or cleared) needs an explicit retry, not a silent restart loop.
          // The timeout is checked after fetching, so a tab that was hidden for a while still picks up a finished run.
          const timedOut = waitingSince.current !== null && Date.now() - waitingSince.current > CLIENT_TIMEOUT_MS;
          if (next.status === "idle" || (next.status === "running" && timedOut)) fail(repoFullName);
          else apply(repoFullName, next);
        },
        () => {
          inFlight = false;
          fail(repoFullName);
        },
      );
    };
    const timer = window.setInterval(poll, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [repoFullName, view.status, failed, apply, fail]);

  const retry = useCallback(() => {
    waitingSince.current = null;
    setView({ status: "idle" });
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  /** Gives up on the repo analysis and moves on with the general questions; false when the server refused. */
  const skip = useCallback(async (): Promise<boolean> => {
    const repo = repoRef.current;
    if (!repo) return false;
    const next = await skipAnalysis(repo);
    if (next.status !== "ready" && next.status !== "failed") return false;
    waitingSince.current = null;
    setFailed(false);
    apply(repo, next);
    return true;
  }, [apply]);

  return { view, failed, retry, skip };
}
