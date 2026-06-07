/**
 * True when the user's message clearly asks for a newly generated visual
 * (not merely discussing photos/images in general).
 */
export function userExplicitlyRequestedGeneratedImage(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  // Skip attachment placeholders — user shared a file, not asked for AI art.
  if (/^📷|^📄/.test(t)) return false;

  const lower = t.toLowerCase();

  const patterns: RegExp[] = [
    /\b(show me|can you show me|could you show me)\s+(a\s+|an\s+)?(picture|image|diagram|illustration|drawing|sketch)\b/i,
    /\b(draw|sketch|illustrate)\s+(me\s+)?(a\s+|an\s+)?/i,
    /\b(generate|create)\s+(a\s+|an\s+)?(image|picture|diagram|illustration|drawing)\b/i,
    /\b(send|give)\s+me\s+(a\s+|an\s+)?(picture|image|diagram|illustration|drawing)\b/i,
    /\bwhat\s+(does|do)\s+[\s\S]{1,160}\s+look\s+like\b/i,
    /\b(screenshot|screen\s*shot)[- ]style\b/i,
    /\bvisual\s+(example|aid|guide|help)\b/i,
    /\bdiagram\s+(of|for|showing)\b/i,
  ];

  return patterns.some((re) => re.test(lower));
}
