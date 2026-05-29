import { redirect } from "next/navigation";
import { getCurrentUser, homeForRoles } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Root() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect(homeForRoles(user.roles));
}
