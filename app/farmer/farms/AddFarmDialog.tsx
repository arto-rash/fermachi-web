"use client";

// Thin wrapper kept for backwards compatibility. The create + edit flows now
// live in FarmDialog; rendering it with no `farm` prop is the "add" flow.
import { FarmDialog } from "./FarmDialog";

export function AddFarmDialog() {
  return <FarmDialog />;
}
