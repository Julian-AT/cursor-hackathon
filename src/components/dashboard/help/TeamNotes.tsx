import { EmptyLine } from "@/components/dashboard/EmptyLine";
import { TeamNoteForm } from "@/components/dashboard/help/TeamNoteForm";
import { RelativeTime } from "@/components/dashboard/RelativeTime";
import { Section } from "@/components/dashboard/Section";
import { can, requireStaff } from "@/lib/access";
import { teamNotes } from "@/lib/help/queries";

/** Staff notes on a team, newest first, with a form for those who may write them. The team never sees these. */
export async function TeamNotes({ submissionId }: { submissionId: string }) {
  const viewer = await requireStaff({ note: ["read"] });
  const notes = await teamNotes(submissionId);
  const now = new Date();
  return (
    <Section title="Notes" meta={notes.length || undefined} description="For staff only; the team never sees them.">
      <div className="flex flex-col gap-4">
        {can(viewer, { note: ["write"] }) ? <TeamNoteForm submissionId={submissionId} /> : null}
        {notes.length === 0 ? (
          <EmptyLine>No notes yet.</EmptyLine>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {notes.map((note) => (
              <li key={note.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <p className="text-xs text-muted-foreground">
                  <span className="text-foreground">{note.authorName ?? "Former staff"}</span> · <RelativeTime date={note.createdAt} now={now} />
                </p>
                <p className="text-sm break-words whitespace-pre-wrap">{note.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
