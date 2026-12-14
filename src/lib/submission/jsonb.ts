import { type SQL, sql } from "drizzle-orm";

/**
 * A jsonb path as a bound text array. A `'{ai,answers,id}'` literal would read an AI question id of `null`
 * as SQL NULL, and `jsonb_set` returns NULL for such a path.
 */
export function jsonbPath(keys: readonly string[]): SQL {
  return sql`ARRAY[${sql.join(
    keys.map((key) => sql`${key}`),
    sql`, `,
  )}]::text[]`;
}
