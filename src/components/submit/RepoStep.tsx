"use client";

import { GitBranchIcon, LinkIcon, SearchIcon } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { chooseRepo, type ChooseRepoResult, listMyRepos, listRepoLanguages } from "@/app/submit/actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Combobox, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { InputGroupAddon } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { defaultScope, filterRepos, inScope, parseRepoInput, type Repo, type RepoPicker, type RepoScope, repoScopes } from "@/lib/github";
import { timeAgo } from "@/lib/time-ago";
import { cn } from "@/lib/utils";
import { LanguageAvatars, LanguageAvatarsSkeleton } from "./LanguageAvatars";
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
    case "judged":
      return "Your project is already with the judges, so the repo can't change. Ask an organiser.";
  }
}

interface RepoStepProps {
  /** Server-fetched on first visit; loaded on demand when switching repo mid-flow. */
  picker?: RepoPicker;
  current: string | null;
  /** Called with the repo the moment it's picked (null when the pick fails), before the save finishes. */
  onPicking?: (fullName: string | null) => void;
  onChosen?: () => void;
}

/**
 * A searchable list of the user's public repos, one account or org at a time, plus "use this link" for repos the
 * list doesn't show (a teammate's, or an org that limits app access).
 */
export function RepoStep({ picker: initialPicker, current, onPicking, onChosen }: RepoStepProps) {
  const [picker, setPicker] = useState<RepoPicker | null>(initialPicker ?? null);
  const [query, setQuery] = useState("");
  const [chosenScope, setChosenScope] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  /** Null until the top languages arrive; rows show skeletons until then. */
  const [languages, setLanguages] = useState<Record<string, string[]> | null>(null);

  useEffect(() => {
    if (picker) return;
    let live = true;
    listMyRepos().then((loaded) => live && setPicker(loaded));
    return () => {
      live = false;
    };
  }, [picker]);

  const allRepos = picker?.repos ?? null;
  const scopes = useMemo(() => (picker ? repoScopes(picker.repos, picker.viewer) : []), [picker]);
  const scope = chosenScope ?? defaultScope(scopes, current);
  const repos = useMemo(() => allRepos?.filter((repo) => inScope(repo, scope)) ?? null, [allRepos, scope]);

  // The top three languages arrive a moment after the list (one GraphQL call); a failed call falls back to the main one.
  useEffect(() => {
    if (!allRepos?.length) return;
    let live = true;
    listRepoLanguages(allRepos.map((repo) => repo.nodeId))
      .catch(() => ({}))
      .then((loaded) => live && setLanguages(loaded));
    return () => {
      live = false;
    };
  }, [allRepos]);

  const choices = useMemo<Choice[]>(() => {
    const matches: Choice[] = filterRepos(repos ?? [], query).map((repo) => ({ fullName: repo.fullName, repo }));
    const pasted = parseRepoInput(query);
    const listed = pasted && repos?.some((repo) => repo.fullName.toLowerCase() === pasted.toLowerCase());
    return pasted && !listed ? [{ fullName: pasted, repo: null }, ...matches] : matches;
  }, [repos, query]);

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
          <div className="flex gap-2">
            <ScopeSelect scopes={scopes} loading={!picker} value={scope} onChange={setChosenScope} disabled={pending} />
            {picker ? (
              <ComboboxInput
                aria-labelledby="repo-question"
                placeholder="Search or paste a GitHub link"
                disabled={pending}
                autoFocus
                showTrigger={false}
                className="h-10 min-w-0 flex-1"
              >
                <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
              </ComboboxInput>
            ) : (
              <Skeleton aria-hidden="true" className="h-10 min-w-0 flex-1 rounded-lg bg-foreground/10" />
            )}
          </div>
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
              <ComboboxItem key={choice.fullName} value={choice} title={choice.fullName} className="gap-2.5 px-2.5 py-2">
                {choice.repo ? <GitBranchIcon className="text-muted-foreground" /> : <LinkIcon className="text-muted-foreground" />}
                {choice.repo ? (
                  <span className="min-w-0 flex-1 truncate">
                    {choice.repo.fullName.split("/")[1]}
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
                {!choice.repo ? null : languages ? (
                  <LanguageAvatars languages={languages[choice.repo.nodeId] ?? choice.repo.languages} />
                ) : (
                  <LanguageAvatarsSkeleton />
                )}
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

/** The account or org whose repos are listed, shown as its GitHub avatar and login. */
function ScopeSelect({
  scopes,
  loading,
  value,
  onChange,
  disabled,
}: {
  scopes: readonly RepoScope[];
  loading: boolean;
  value: string | null;
  onChange: (login: string) => void;
  disabled: boolean;
}) {
  if (!scopes.length) {
    if (!loading) return null;
    return <Skeleton aria-hidden="true" className="h-10 w-[clamp(7rem,30%,11rem)] shrink-0 rounded-lg bg-foreground/10" />;
  }
  const avatarOf = (login: string) => scopes.find((scope) => scope.login === login)?.avatarUrl;
  return (
    <Select value={value} onValueChange={(next) => next && onChange(next)} disabled={disabled}>
      <SelectTrigger aria-label="Account or organization" className="h-10 w-[clamp(7rem,30%,11rem)] shrink-0 data-[size=default]:h-10">
        <SelectValue className="min-w-0">
          {(login: string | null) => (login ? <ScopeLabel login={login} avatarUrl={avatarOf(login)} /> : null)}
        </SelectValue>
      </SelectTrigger>
      {/* The popup is portalled to <body>, outside the page's .dark wrapper, so it carries the theme itself. */}
      <SelectContent alignItemWithTrigger={false} align="start" className="dark min-w-[var(--anchor-width)] p-1 font-sans">
        {scopes.map((scope) => (
          <SelectItem key={scope.login} value={scope.login} className="py-1.5">
            <ScopeLabel login={scope.login} avatarUrl={scope.avatarUrl} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ScopeLabel({ login, avatarUrl }: { login: string; avatarUrl?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="sm" className="size-5">
        {avatarUrl ? <AvatarImage src={`${avatarUrl}${avatarUrl.includes("?") ? "&" : "?"}s=40`} alt="" /> : null}
        <AvatarFallback className="text-[9px]">{login.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="truncate">{login}</span>
    </span>
  );
}
