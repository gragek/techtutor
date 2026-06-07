/** Lightweight keyword hints for scam / urgency patterns (not moderation). */

const SCAM_PATTERNS: RegExp[] = [
  /\bgift\s*card/i,
  /\bwire\s+transfer/i,
  /\bremote\s+access/i,
  /\banydesk\b/i,
  /\bteamviewer\b/i,
  /\bmicrosoft\s+(called|support|tech)/i,
  /\bsocial\s+security\b/i,
  /\bbank\s+code/i,
  /\bone[- ]time\s+password\b/i,
  /\botp\b/i,
  /\bverify\s+your\s+account/i,
  /\burgent(ly)?\b.*\b(pay|send|transfer)/i,
  /\birs\b.*\b(owe|call)/i,
];

export function detectScamConcern(text: string): boolean {
  const t = text.trim();
  if (t.length < 8) return false;
  return SCAM_PATTERNS.some((re) => re.test(t));
}
