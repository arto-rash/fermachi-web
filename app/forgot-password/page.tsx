import { redirect } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { LocaleToggle } from "@/components/LocaleToggle";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const dynamic = "force-dynamic";

// Public: a signed-out member is exactly who needs this.
export default async function ForgotPasswordPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRoles(user.roles));

  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute top-4 right-4">
        <LocaleToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <BrandMark size={40} />
        </div>
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
