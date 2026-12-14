"use client";

import { SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

const EVERYONE = "everyone";

/** Sets or clears one URL filter and goes back to page 1. */
function useFilterParam(key: string) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const set = (value: string | null) => {
    const query = new URLSearchParams(params.toString());
    query.delete("page");
    if (value) query.set(key, value);
    else query.delete(key);
    const qs = query.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { pending, set };
}

/** Who acted; the list holds everyone with at least one entry. */
export function ActorSelect({ actors, actor }: { actors: { id: string; name: string }[]; actor: string | null }) {
  const { pending, set } = useFilterParam("actor");
  const name = (id: string | null) => (!id || id === EVERYONE ? "Everyone" : (actors.find((a) => a.id === id)?.name ?? "Unknown account"));
  return (
    <Select value={actor ?? EVERYONE} onValueChange={(value) => set(value === EVERYONE ? null : value)}>
      <SelectTrigger aria-label="Who" className="w-full sm:w-44" disabled={pending}>
        <SelectValue>{name}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="dark max-h-80 p-1 font-sans">
        <SelectItem value={EVERYONE}>Everyone</SelectItem>
        {actors.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Debounced into `?q=`. Remount it (key) when the URL's q changes. */
export function ActivitySearch({ q }: { q: string }) {
  const { pending, set } = useFilterParam("q");
  const [text, setText] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (next: string) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(next.trim() || null), 300);
  };

  return (
    <InputGroup className="h-8 sm:w-64">
      <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
      <InputGroupInput type="search" aria-label="Search the log" placeholder="Team, email, reason" value={text} onChange={(event) => search(event.target.value)} />
    </InputGroup>
  );
}
