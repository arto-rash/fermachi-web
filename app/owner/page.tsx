import { redirect } from "next/navigation";

// The seller dashboard has been merged into the single unified member dashboard
// at /farmer. Keep this index reachable but send it to the combined view.
export default function OwnerIndex() {
  redirect("/farmer");
}
