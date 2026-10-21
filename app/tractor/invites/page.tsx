import { redirect } from "next/navigation";

/**
 * OFFERS (disabled): driver invites are off since 21 Oct 2026; the owner who
 * takes a job drives it. The list lived here (InviteList.tsx); restore it
 * from git history together with the API routes.
 */
export default function InvitesPage() {
  redirect("/tractor/jobs");
}
