/** What every backstage server action returns: an expected refusal is a result, not a thrown error. */
export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
