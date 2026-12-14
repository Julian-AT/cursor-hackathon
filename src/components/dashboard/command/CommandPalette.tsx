"use client";

import { CornerDownLeftIcon, FileTextIcon, FolderKanbanIcon, type LucideIcon, SearchIcon, UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { loadSearchIndex } from "@/app/backstage/(app)/search/actions";
import { type PaletteEntry, type PaletteGroup, type PalettePage, pageEntries, PALETTE_GROUPS, type SearchIndex, searchPalette } from "@/components/dashboard/command/search";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "backstage:command-palette";
/** Teams change rarely during the event; reopening within this reuses the last index. */
const FRESH_MS = 60_000;
const GROUP_ICONS: Record<PaletteGroup, LucideIcon> = { Pages: FileTextIcon, Teams: FolderKanbanIcon, Staff: UserIcon };

/** Opens the palette from anywhere, e.g. a button outside the component that mounts it. */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const noSubscribe = () => () => undefined;

/** "⌘" on Apple devices, "Ctrl" elsewhere; the server renders "⌘". */
function useModifierKey(): string {
  return useSyncExternalStore(
    noSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "⌘",
  );
}

/** The search field look-alike for the sidebar header: opens the palette and shows its shortcut. */
export function CommandPaletteTrigger({ className }: { className?: string }) {
  const mod = useModifierKey();
  return (
    <Button variant="outline" size="sm" onClick={openCommandPalette} className={cn("w-full justify-start gap-2 font-normal text-muted-foreground", className)}>
      <SearchIcon data-icon="inline-start" />
      <span className="flex-1 text-left">Search</span>
      <KbdGroup className="max-md:hidden">
        <Kbd>{mod}</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    </Button>
  );
}

/**
 * Search and jump: ⌘K / Ctrl+K or `openCommandPalette()` opens it. Lists the `pages` the viewer may open, and loads
 * teams and people from the server on first open (a judge gets only their own teams).
 */
export function CommandPalette({ pages }: { pages: PalettePage[] }) {
  const router = useRouter();
  const mod = useModifierKey();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, startLoading] = useTransition();
  const loadedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (entry: PaletteEntry) => `${id}-${entry.id}`;

  const show = useCallback(() => {
    setQuery("");
    setActive(0);
    setOpen(true);
    if (Date.now() - loadedAt.current < FRESH_MS) return;
    loadedAt.current = Date.now();
    startLoading(async () => {
      try {
        setIndex(await loadSearchIndex());
        setFailed(false);
      } catch (error) {
        console.error("[command palette] loading the search index failed", error);
        loadedAt.current = 0;
        setFailed(true);
      }
    });
  }, []);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (open) setOpen(false);
      else show();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, [open, show]);

  const entries = useMemo(() => [...pageEntries(pages), ...(index?.teams ?? []), ...(index?.staff ?? [])], [pages, index]);
  const results = useMemo(() => searchPalette(query, entries), [query, entries]);
  const current = results.length === 0 ? -1 : Math.min(active, results.length - 1);
  const activeEntry = current >= 0 ? results[current] : null;

  const activeId = activeEntry ? optionId(activeEntry) : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const go = (entry: PaletteEntry) => {
    setOpen(false);
    router.push(entry.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + results.length) % results.length);
    } else if (event.key === "Enter" && activeEntry && !event.nativeEvent.isComposing) {
      event.preventDefault();
      go(activeEntry);
    }
  };

  const groups = PALETTE_GROUPS.map((group) => ({ group, items: results.filter((entry) => entry.group === group) })).filter((g) => g.items.length > 0);
  const searching = query.trim() !== "";

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? show() : setOpen(false))}>
      <DialogContent
        showCloseButton={false}
        initialFocus={inputRef}
        className="dark top-[12dvh] translate-y-0 gap-0 overflow-hidden p-0 font-sans sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search Backstage</DialogTitle>
        <DialogDescription className="sr-only">Type to find a page{index?.teams.length ? ", a team" : ""}{index?.staff.length ? " or a person" : ""}; arrow keys move, Enter opens.</DialogDescription>
        <div className="border-b border-border p-2">
          <InputGroup className="h-10 border-0 dark:bg-transparent">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeId}
              aria-label="Search pages, teams and people"
              placeholder="Search pages and teams…"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="text-base md:text-sm"
            />
            {loading ? (
              <InputGroupAddon align="inline-end">
                <Spinner />
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </div>

        <div id={listId} role="listbox" aria-label="Results" className="max-h-[min(60dvh,26rem)] overflow-y-auto overscroll-contain p-2">
          {groups.map(({ group, items }) => {
            const Icon = GROUP_ICONS[group];
            return (
              <div key={group} role="group" aria-labelledby={`${id}-${group}`} className="not-first:mt-2">
                <div id={`${id}-${group}`} className="px-2 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">
                  {group}
                </div>
                {items.map((entry) => {
                  const selected = entry === activeEntry;
                  return (
                    <Item
                      key={entry.id}
                      id={optionId(entry)}
                      role="option"
                      aria-selected={selected}
                      size="xs"
                      onClick={() => go(entry)}
                      onMouseMove={() => setActive(results.indexOf(entry))}
                      className={cn("cursor-pointer flex-nowrap", selected && "bg-accent text-accent-foreground")}
                    >
                      <ItemMedia variant="icon" className="text-muted-foreground">
                        <Icon />
                      </ItemMedia>
                      <ItemContent className="min-w-0">
                        <ItemTitle className="w-full truncate">{entry.label}</ItemTitle>
                        {entry.hint ? <ItemDescription className="truncate">{entry.hint}</ItemDescription> : null}
                      </ItemContent>
                      {selected ? <CornerDownLeftIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground max-sm:hidden" /> : null}
                    </Item>
                  );
                })}
              </div>
            );
          })}
          {results.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">{loading ? "Loading teams…" : "No matches."}</p> : null}
          {failed ? <p className="px-2 py-2 text-xs text-muted-foreground">Teams couldn’t be loaded; pages still work. Reopen to try again.</p> : null}
          {!searching && !failed && results.length > 0 ? (
            <p className="px-2 pt-2 pb-1 text-xs text-muted-foreground">Type to search {index?.staff.length ? "teams and people" : "teams"}.</p>
          ) : null}
        </div>

        <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-xs text-muted-foreground max-sm:hidden">
          <span className="flex items-center gap-1.5">
            <KbdGroup>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
            </KbdGroup>
            to move
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            to open
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>esc</Kbd>
            to close
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <KbdGroup>
              <Kbd>{mod}</Kbd>
              <Kbd>K</Kbd>
            </KbdGroup>
            anywhere
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
