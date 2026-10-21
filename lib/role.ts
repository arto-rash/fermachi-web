import type { User } from "./api-types";

/**
 * One role per account (the app shows only that role's screens):
 * - "owner": the tractor side, "Traktor sahibi". Owner and driver are one
 *   account type in the app (21 Oct 2026); sign-up still asks which, and
 *   keeps it as data (`is_tractor_owner` / `is_operator`);
 * - "farmer": orders tractor work. Accounts that were only sellers count as
 *   farmers while the marketplace is off.
 * The same rule lives in the app (lib/core/role.dart).
 */
export type Role = "farmer" | "owner";

export function roleOf(u: Pick<User, "is_tractor_owner" | "is_operator"> | null | undefined): Role {
  return u?.is_tractor_owner || u?.is_operator ? "owner" : "farmer";
}

/** The PATCH /auth/profile body that makes `role` the account's only role. */
export function roleFlags(role: Role): Partial<Pick<User, "is_farmer" | "is_seller" | "is_tractor_owner" | "is_operator">> {
  switch (role) {
    case "farmer":
      return { is_farmer: true, is_seller: false, is_tractor_owner: false, is_operator: false };
    // An owner's driving side is set by the owner form ("I drive it myself").
    case "owner":
      return { is_tractor_owner: true, is_farmer: false, is_seller: false };
  }
}

/** Approved for this role's work (farmers need no approval). Either form counts for the tractor side. */
export function roleApproved(u: Pick<User, "owner_status" | "operator_status" | "is_tractor_owner" | "is_operator">): boolean {
  if (roleOf(u) === "farmer") return true;
  return u.owner_status === "approved" || u.operator_status === "approved";
}
