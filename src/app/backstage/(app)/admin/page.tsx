import { redirect } from "next/navigation";

/** The old admin overview is part of Now. */
export default function AdminPage() {
  redirect("/backstage");
}
