"use client";

import { GitBranchIcon, LinkIcon, SearchIcon } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { chooseRepo, type ChooseRepoResult, listMyRepos, listRepoLanguages } from "@/app/submit/actions";
import { Combobox, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { InputGroupAddon } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { filterRepos, parseRepoInput, type Repo } from "@/lib/github";
import { timeAgo } from "@/lib/time-ago";
import { cn } from "@/lib/utils";
import { LanguageAvatars } from "./LanguageAvatars";
import { QuestionShell } from "./QuestionShell";

const LIST_BOX = "h-[min(320px,36dvh)] rounded-lg border border-input bg-input/30";
const SKELETON_WIDTHS = ["w-2/5", "w-1/2", "w-1/3", "w-[45%]", "w-1/4", "w-[55%]", "w-[38%]"];

interface Choice {
  fullName: string;
  repo: Repo | null;
}


function failureMessage(result: Exclude<ChooseRepoResult, { ok: true }>): string {
  switch (result.reason) {
    case "closed":
      return "Submissions closed at 18:00.";
    case "signed-out":
      return "Your GitHub session expired. Sign out and sign in again.";
    case "invalid":
      return "That doesn't look like a GitHub repo. Use owner/repo or a github.com link.";
    case "not-found":
      return "We couldn't find that repo. Check the name and that it's public.";
    case "private":
      return "That repo is private. Make it public to submit it.";
    case "taken":
      return `@${result.by} already submitted this repo. Ask them to add you as a teammate.`;
  }
}

interface RepoStepProps {
  /** Server-fetched on first visit; loaded on demand when switching repo mid-flow. */
  repos?: readonly Repo[];
  current: string | null;
  /** Called with the repo the moment it's picked (null when the pick fails), before the save finishes. */
  onPicking?: (fullName: string | null) => void;
  onChosen?: () => void;
}

/** A searchable list of the user's public repos, plus "use this link" for repos owned by a teammate or an org. */
export function RepoStep({ repos: initialRepos, current, onPicking, onChosen }: RepoStepProps) {
  const [repos, setRepos] = useState<readonly Repo[] | null>(initialRepos ?? null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [languages, setLanguages] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (repos) return;
    let live = true;
    listMyRepos().then((loaded) => live && setRepos(loaded));
    return () => {
      live = false;
    };
  }, [repos]);

  // The list shows each repo's main language at once; the top three arrive a moment later (one GraphQL call).
  useEffect(() => {
    if (!repos?.length) return;
    let live = true;
    listRepoLanguages(repos.map((repo) => repo.nodeId)).then((loaded) => live && setLanguages(loaded));
    return () => {
      live = false;
    };
  }, [repos]);

  const choices = useMemo<Choice[]>(() => {
    const matches: Choice[] = filterRepos(repos ?? [], query).map((repo) => ({ fullName: repo.fullName, repo }));
    const pasted = parseRepoInput(query);
    const listed = pasted && repos?.some((repo) => repo.fullName.toLowerCase() === pasted.toLowerCase());
    return pasted && !listed ? [{ fullName: pasted, repo: null }, ...matches] : matches;
  }, [repos, query]);

  // Rows show just the repo name; the owner only where two repos share a name.
  const sharedNames = useMemo(() => {
    const seen = new Set<string>();
    const shared = new Set<string>();
    for (const repo of repos ?? []) {
      const name = repo.fullName.split("/")[1].toLowerCase();
      if (seen.has(name)) shared.add(name);
      seen.add(name);
    }
    return shared;
  }, [repos]);
  const label = (fullName: string) => {
    const [owner, name] = fullName.split("/");
    return sharedNames.has(name.toLowerCase()) ? `${owner}/${name}` : name;
  };
  const now = new Date();

  const choose = (choice: Choice | null) => {
    if (!choice || pending) return;
    setError(null);
    onPicking?.(choice.fullName);
    startTransition(async () => {
      const result = await chooseRepo(choice.fullName);
      if (result.ok) onChosen?.();
      else {
        onPicking?.(null);
        setError(failureMessage(result));
      }
    });
  };

  return (
    <QuestionShell
      id="repo-question"
      prompt="Which repo are you submitting?"
      help={
        current ? (
          <>
            Currently <span className="text-foreground">{current}</span>. Pick another to switch: your answers stay, the questions about
            your code are asked again.
          </>
        ) : (
          "Public repos only, one submission per team. A teammate's or an org's repo? Paste its GitHub link."
        )
      }
      error={error}
    >
      <Combobox
        inline
        open
        items={choices}
        filteredItems={choices}
        inputValue={query}
        onInputValueChange={setQuery}
        value={null}
        onValueChange={choose}
        itemToStringLabel={(choice: Choice) => choice.fullName}
        isItemEqualToValue={(a: Choice, b: Choice) => a.fullName === b.fullName}
        autoHighlight
      >
        <div className="flex flex-col gap-2">
          <ComboboxInput
            aria-labelledby="repo-question"
            placeholder="Search your repos or paste a GitHub link"
            disabled={pending}
            autoFocus
            showTrigger={false}
            className="h-10 w-full"
          >
            <InputGroupAddon>
              {pending ? <Spinner /> : <SearchIcon />}
            </InputGroupAddon>
          </ComboboxInput>
          {repos ? null : (
            <div aria-hidden="true" className={cn(LIST_BOX, "flex flex-col gap-1 overflow-hidden p-1")}>
              {SKELETON_WIDTHS.map((width) => (
                <div key={width} className="flex h-9 items-center gap-2.5 px-2.5">
                  <Skeleton className="size-4 rounded-sm bg-foreground/10" />
                  <Skeleton className={cn("h-3.5 bg-foreground/10", width)} />
                  <Skeleton className="ml-auto size-6 rounded-full bg-foreground/10" />
                </div>
              ))}
            </div>
          )}
          <ComboboxList className={cn(LIST_BOX, "max-h-none", !repos && "hidden")}>
            {(choice: Choice) => (
              <ComboboxItem key={choice.fullName} value={choice} title={choice.fullName} className="gap-2.5 py-2 pl-2.5">
                {choice.repo ? <GitBranchIcon className="text-muted-foreground" /> : <LinkIcon className="text-muted-foreground" />}
                {choice.repo ? (
                  <span className="min-w-0 flex-1 truncate">
                    {label(choice.repo.fullName)}
                    {choice.repo.pushedAt ? (
                      // The age is computed at render, so server and client can disagree by a minute.
                      <span suppressHydrationWarning className="text-muted-foreground">
                        {" · "}
                        {timeAgo(new Date(choice.repo.pushedAt), now)}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    Use <span className="text-foreground">{choice.fullName}</span>
                  </span>
                )}
                {choice.repo ? <LanguageAvatars languages={languages[choice.repo.nodeId] ?? choice.repo.languages} /> : null}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxEmpty className="flex justify-start px-1 text-left empty:hidden">
            {repos ? "No public repo matches. Paste the GitHub link if a teammate or an org owns it." : null}
          </ComboboxEmpty>
          <p role="status" aria-live="polite" className="sr-only">
            {pending ? "Checking the repo on GitHub…" : repos ? "" : "Loading your repos…"}
          </p>
        </div>
      </Combobox>
    </QuestionShell>
  );
}
