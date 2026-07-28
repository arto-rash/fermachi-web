import { redirect } from "next/navigation";
import { getCurrentUser, homeForRoles } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Root() {
  const user = await getCurrentUser();
  // A visitor with no account lands in the marketplace, not on a login wall:
  // they can see what the product is before being asked for a phone number.
  if (!user) redirect("/marketplace");
  redirect(homeForRoles(user.roles));
}
