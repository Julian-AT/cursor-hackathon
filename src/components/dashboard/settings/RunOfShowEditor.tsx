"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { resetRunOfShow, saveRunOfShow } from "@/app/backstage/(app)/admin/settings/actions";
import { ConfirmDialog, Outcome, useAction } from "@/components/dashboard/Actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { SCHEDULE_DETAIL_MAX, SCHEDULE_MAX_ITEMS, SCHEDULE_TITLE_MAX, type ScheduleItem, viennaIso, viennaParts } from "@/lib/schedule";

interface Row {
  id: string;
  date: string;
  clock: string;
  title: string;
  detail: string;
}

function toRow(item: ScheduleItem): Row {
  return { id: item.id, ...viennaParts(new Date(item.time)), title: item.title, detail: item.detail ?? "" };
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Add, edit, reorder and remove run-of-show items; Save sends the whole list. */
export function RunOfShowEditor({ items, isDefault }: { items: readonly ScheduleItem[]; isDefault: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => items.map(toRow));
  const { pending, result, run } = useAction();

  const update = (index: number, patch: Partial<Row>) => setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const add = () =>
    setRows((current) => {
      const last = current.at(-1);
      return [...current, { id: crypto.randomUUID().slice(0, 8), date: last?.date ?? "2026-12-18", clock: last?.clock ?? "18:00", title: "", detail: "" }];
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = rows.map((row) => ({ id: row.id, time: viennaIso(row.date, row.clock) ?? "", title: row.title, detail: row.detail }));
    run(() => saveRunOfShow(payload));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="hidden grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1.4fr)_6.5rem] gap-2 text-xs text-muted-foreground md:grid">
        <span>Time</span>
        <span>Title</span>
        <span>Detail</span>
      </div>
      <ol aria-label="Run of show items" className="-mt-2 flex flex-col gap-3 md:gap-2">
        {rows.map((row, index) => {
          const label = row.title || `Item ${index + 1}`;
          return (
            <li
              key={row.id}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 rounded-lg border border-border p-3 md:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1.4fr)_6.5rem] md:items-center md:rounded-none md:border-0 md:p-0"
            >
              <Input type="time" required aria-label={`${label}: time`} value={row.clock} onChange={(event) => update(index, { clock: event.target.value })} className="num" />
              <div className="flex items-center justify-end gap-0.5 md:order-last">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => setRows((current) => move(current, index, index - 1))}>
                  <ArrowUpIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${label} down`}
                  disabled={index === rows.length - 1}
                  onClick={() => setRows((current) => move(current, index, index + 1))}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${label}`}
                  disabled={rows.length === 1}
                  onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                >
                  <Trash2Icon />
                </Button>
              </div>
              <Input
                required
                aria-label={`${label}: title`}
                placeholder="Title"
                maxLength={SCHEDULE_TITLE_MAX}
                value={row.title}
                onChange={(event) => update(index, { title: event.target.value })}
                className="col-span-2 md:col-span-1"
              />
              <Input
                aria-label={`${label}: detail`}
                placeholder="Detail (optional)"
                maxLength={SCHEDULE_DETAIL_MAX}
                value={row.detail}
                onChange={(event) => update(index, { detail: event.target.value })}
                className="col-span-2 md:col-span-1"
              />
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={add} disabled={rows.length >= SCHEDULE_MAX_ITEMS}>
          <PlusIcon data-icon="inline-start" />
          Add item
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Save run of show
        </Button>
        {isDefault ? null : (
          <span className="ml-auto">
            <ConfirmDialog
              action={resetRunOfShow}
              label="Reset to default"
              title="Reset the run of show?"
              consequence="Every edit is replaced by the planned day."
              variant="ghost"
              destructive
            />
          </span>
        )}
      </div>
      <Outcome result={result} />
    </form>
  );
}
