/** Title substrings used to highlight “start here” guides on Home. */
export const POPULAR_TOPIC_HINTS = [
  "wi-fi",
  "wifi",
  "email",
  "zoom",
  "password",
  "printer",
];

export function isPopularTopicTitle(title: string): boolean {
  const t = title.toLowerCase();
  return POPULAR_TOPIC_HINTS.some((hint) => t.includes(hint));
}
