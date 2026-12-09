import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** The signed-in user's GitHub token, refreshed by Better Auth when it has expired. */
export const getGithubToken = cache(async (): Promise<string | null> => {
  const requestHeaders = await headers();
  const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
  const github = accounts.find((account) => account.providerId === "github");
  if (!github) return null;
  const { accessToken } = await auth.api.getAccessToken({ body: { accountId: github.id }, headers: requestHeaders });
  return accessToken ?? null;
});
