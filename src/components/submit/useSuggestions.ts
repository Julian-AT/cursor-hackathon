"use client";

import { useEffect, useRef, useState } from "react";
import { SUGGEST_ENDPOINT, type Suggestions } from "@/lib/submission/suggestions";

function isEmpty(suggestions: Suggestions): boolean {
  return Object.keys(suggestions).length === 0;
}

/**
 * Streams suggested answers for the fixed questions once per repo (newline-delimited JSON, latest line wins) and
 * starts over when the repo changes. Pass the repo as soon as it is picked, before the pick is saved: the server
 * overlaps its GitHub lookups with the save. Suggestions are optional: failures leave whatever arrived so far.
 */
export function useSuggestions(repo: string | null, initial: Suggestions): Suggestions {
  // GitHub names are case-insensitive, and a pasted name may differ in case from the saved one.
  const repoFullName = repo?.toLowerCase() ?? null;
  const [trackedRepo, setTrackedRepo] = useState(repoFullName);
  const [suggestions, setSuggestions] = useState<Suggestions>(initial);
  // The running request, kept in a ref so React's dev double-invoke of effects neither repeats nor aborts it.
  const running = useRef<{ repo: string; controller: AbortController } | null>(
    repoFullName && !isEmpty(initial) ? { repo: repoFullName, controller: new AbortController() } : null,
  );

  if (trackedRepo !== repoFullName) {
    setTrackedRepo(repoFullName);
    setSuggestions({});
  }

  useEffect(() => {
    if (!repoFullName || running.current?.repo === repoFullName) return;
    running.current?.controller.abort();
    const controller = new AbortController();
    running.current = { repo: repoFullName, controller };
    const apply = (next: Suggestions) => {
      if (running.current?.controller === controller) setSuggestions(next);
    };

    const stream = async () => {
      const res = await fetch(SUGGEST_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo: repoFullName }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(`suggest: HTTP ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = done ? "" : (lines.pop() ?? "");
        const latest = lines.filter((line) => line.trim()).at(-1);
        if (latest) apply(JSON.parse(latest) as Suggestions);
        if (done) return;
      }
    };

    stream().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.warn("[suggest]", error);
    });
  }, [repoFullName]);

  return suggestions;
}
