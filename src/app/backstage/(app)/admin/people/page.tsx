import { permanentRedirect } from "next/navigation";

/** People moved to Staff & Mentors › Access; old links and bookmarks keep working. */
export default async function PeopleMoved({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) if (typeof value === "string") params.set(key, value);
  const query = params.toString();
  permanentRedirect(`/backstage/staff/access${query ? `?${query}` : ""}`);
}
