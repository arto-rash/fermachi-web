import type { Locale } from "./i18n";

// Every ISO 3166-1 alpha-2 region code. Display names are produced by the
// built-in Intl.DisplayNames, localized to the active UI language – so there is
// no hand-maintained name list to keep in sync.
export const COUNTRY_CODES = [
  "AD","AE","AF","AG","AI","AL","AM","AO","AR","AS","AT","AU","AW","AX","AZ",
  "BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BQ","BR",
  "BS","BT","BW","BY","BZ","CA","CC","CD","CF","CG","CH","CI","CK","CL","CM",
  "CN","CO","CR","CU","CV","CW","CX","CY","CZ","DE","DJ","DK","DM","DO","DZ",
  "EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB",
  "GD","GE","GF","GG","GH","GI","GL","GM","GN","GP","GQ","GR","GT","GU","GW",
  "GY","HK","HN","HR","HT","HU","ID","IE","IL","IM","IN","IO","IQ","IR","IS",
  "IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY",
  "KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD",
  "ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MQ","MR","MS","MT","MU",
  "MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR",
  "NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT",
  "PW","PY","QA","RE","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH",
  "SI","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD",
  "TG","TH","TJ","TK","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG",
  "US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","YE","YT","ZA",
  "ZM","ZW",
];

export const DEFAULT_COUNTRY = "az";

// Curated names where a runtime's CLDR is unreliable – e.g. some browsers return
// "Azerbaijani" for AZ in the `az` locale instead of "Azərbaycan". These win over
// Intl.DisplayNames and are identical on server and client (no hydration drift).
const NAME_OVERRIDES: Record<string, Record<string, string>> = {
  az: { AZ: "Azərbaycan" },
  en: { AZ: "Azerbaijan" },
  ru: { AZ: "Азербайджан" },
};

/** Localized country name for a code, via overrides then Intl.DisplayNames. */
export function countryName(code: string | null | undefined, locale: Locale = "az"): string {
  if (!code) return "";
  const up = code.toUpperCase();
  const override = NAME_OVERRIDES[locale]?.[up];
  if (override) return override;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(up) ?? up;
  } catch {
    return up;
  }
}

/** All countries with names localized to `locale`, sorted, Azerbaijan pinned first. */
export function localizedCountries(locale: Locale = "az"): { code: string; name: string }[] {
  let dn: Intl.DisplayNames | null = null;
  try {
    dn = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    dn = null;
  }
  const list = COUNTRY_CODES.map((c) => {
    let name = NAME_OVERRIDES[locale]?.[c] ?? c;
    if (name === c) {
      try {
        name = dn?.of(c) ?? c;
      } catch {
        name = c;
      }
    }
    return { code: c.toLowerCase(), name };
  });
  list.sort((a, b) => a.name.localeCompare(b.name, locale));
  const i = list.findIndex((c) => c.code === "az");
  if (i > 0) list.unshift(list.splice(i, 1)[0]);
  return list;
}

/** Regional-indicator flag emoji for an ISO alpha-2 code (e.g. "az" → 🇦🇿). */
export function flagEmoji(code: string | null | undefined): string {
  const up = (code ?? "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(up)) return "";
  return String.fromCodePoint(...[...up].map((c) => 127397 + c.charCodeAt(0)));
}
