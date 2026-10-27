"use client";

import { useT } from "@/components/LocaleProvider";

/**
 * The driving licence's series and number. Required, with a hint on where to
 * find it: nobody filled it in when it was a bare "Vəsiqə nömrəsi".
 */
export function LicenceNumberField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const o = useT().operatorSetup;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{o.licenceNumber}</span>
      <input
        className="input uppercase"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        maxLength={64}
        placeholder="AB 123456"
        autoCapitalize="characters"
      />
      <span className="mt-1 block text-xs text-[var(--muted)]">{o.licenceNumberHint}</span>
    </label>
  );
}
