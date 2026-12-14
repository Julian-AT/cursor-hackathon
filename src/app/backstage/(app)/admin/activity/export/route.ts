import { staffViewer } from "@/lib/access";
import { activityCsvRows, activityExport, parseActivityFilters } from "@/lib/admin/activity";
import { toCsv } from "@/lib/judging/csv";

/** The Activity log with the page's filters (kind, actor, q, range; not the page), newest first. */
export async function GET(request: Request): Promise<Response> {
  if (!(await staffViewer({ evaluation: ["manage"] }))) return new Response("Not allowed", { status: 403 });
  const filters = parseActivityFilters(new URL(request.url).searchParams);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  return new Response(toCsv(activityCsvRows(await activityExport(filters))), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="activity-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
