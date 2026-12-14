import { staffViewer } from "@/lib/access";
import { ADMIN_USER_IDS } from "@/lib/auth";
import { toCsv } from "@/lib/judging/csv";
import { filterParticipants, loadParticipants, parseParticipantFilters, participantsCsvRows } from "@/lib/participants";

/** The participants list as CSV for admins, with the page's search and filters (`q`, `track`, `status`). */
export async function GET(request: Request): Promise<Response> {
  if (!(await staffViewer({ evaluation: ["manage"] }))) return new Response("Not allowed", { status: 403 });
  const filters = parseParticipantFilters(Object.fromEntries(new URL(request.url).searchParams));
  const rows = filterParticipants(await loadParticipants(ADMIN_USER_IDS), filters);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  return new Response(toCsv(participantsCsvRows(rows)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="participants-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
