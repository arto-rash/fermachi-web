import { logoutAction } from "@/app/login/actions";

export function LogoutButton({ label = "Sign out" }: { label?: string }) {
  return (
    <form action={logoutAction}>
      <button type="submit" className="btn btn-outline btn-sm" title={label}>
        {label}
      </button>
    </form>
  );
}
