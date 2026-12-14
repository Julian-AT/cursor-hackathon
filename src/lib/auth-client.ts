import { adminClient, magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "@/lib/roles";

export const authClient = createAuthClient({
  plugins: [adminClient({ ac, roles }), magicLinkClient()],
});
