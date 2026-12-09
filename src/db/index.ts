import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Preview builds have no DATABASE_URL; importing must not fail the build, so queries fail at runtime instead.
export const db = drizzle({ client: neon(process.env.DATABASE_URL ?? ""), schema });
