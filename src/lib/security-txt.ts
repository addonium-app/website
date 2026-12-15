// RFC 9116 security.txt. Expires is one year after the build date; the daily
// scheduled build keeps it fresh.

export function securityTxt(now: Date = new Date()): string {
  const expires = new Date(now);
  expires.setUTCFullYear(expires.getUTCFullYear() + 1);
  expires.setUTCHours(0, 0, 0, 0);

  return [
    "Contact: https://github.com/addonium-app/addonium/security/advisories/new",
    "Contact: mailto:security@addonium.app",
    `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, "Z")}`,
    "Preferred-Languages: en",
    "Canonical: https://addonium.app/.well-known/security.txt",
    "Policy: https://github.com/addonium-app/addonium/security/policy",
    "",
  ].join("\n");
}
