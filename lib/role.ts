import type { User } from "./api-types";

/**
 * One role per account (the app shows only that role's screens):
 * - "owner": has tractors (may drive them too);
 * - "driver": drives other people's tractors;
 * - "farmer": orders tractor work. Accounts that were only sellers count as
 *   farmers while the marketplace is off.
 * The same rule lives in the app (lib/core/role.dart).
 */
export type Role = "farmer" | "owner" | "driver";

export function roleOf(u: Pick<User, "is_tractor_owner" | "is_operator"> | null | undefined): Role {
  if (u?.is_tractor_owner) return "owner";
  if (u?.is_operator) return "driver";
  return "farmer";
}

/** The PATCH /auth/profile body that makes `role` the account's only role. */
export function roleFlags(role: Role): Partial<Pick<User, "is_farmer" | "is_seller" | "is_tractor_owner" | "is_operator">> {
  switch (role) {
    case "farmer":
      return { is_farmer: true, is_seller: false, is_tractor_owner: false, is_operator: false };
    // An owner's driving side is set by the owner form ("I drive it myself").
    case "owner":
      return { is_tractor_owner: true, is_farmer: false, is_seller: false };
    case "driver":
      return { is_operator: true, is_tractor_owner: false, is_farmer: false, is_seller: false };
  }
}

/** Approved for this role's work (farmers need no approval). */
export function roleApproved(u: Pick<User, "owner_status" | "operator_status" | "is_tractor_owner" | "is_operator">): boolean {
  const r = roleOf(u);
  if (r === "owner") return u.owner_status === "approved";
  if (r === "driver") return u.operator_status === "approved";
  return true;
}
