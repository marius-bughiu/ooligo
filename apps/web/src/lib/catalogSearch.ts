// Normalize names once when the directory loads. Keep script-specific marks
// such as Japanese dakuten. Only fold accents attached to Latin letters.
export function catalogText(text: string): string {
  return text.normalize("NFKC").toLowerCase().normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC").replace(/[\s\p{Pd}_]+/gu, " ").trim();
}

export function catalogMatcher(query: string) {
  const words = catalogText(query).split(" ");
  return (key: string) => words.every((word) => key.includes(word));
}

export function catalogFocusTarget<T extends { name: string }>(visible: readonly T[], query: string): T | undefined {
  const name = catalogText(query);
  if (!name || visible.length < 2) return visible[0];
  const exact = visible.filter(row => catalogText(row.name) === name);
  return exact.length === 1 ? exact[0] : visible[0];
}

// Task phrases have to describe one actual tag. Joining tags to the category
// would turn "customer-success" + "health-scoring" into "customer health scoring".
// Order matters too (speech-to-text and text-to-speech are different tasks).
export function catalogTaskMatcher(
  rows: readonly { name: string; tasks: string[] }[],
  vocabulary: Record<string, readonly string[]>,
) {
  const phrases = new Map<string, { tag: string; label: string; localized: boolean }>();
  const key = (text: string) => catalogText(text).replaceAll("’", "'");
  for (const tag of new Set(rows.flatMap(row => row.tasks))) {
    const labels = Object.hasOwn(vocabulary, tag) ? vocabulary[tag] : [];
    const task = { tag, label: labels[0] ?? tag.replaceAll("-", " "), localized: !!labels.length };
    for (const phrase of [tag, ...labels]) phrases.set(key(phrase), task);
  }
  // An exact tool name (e.g. Merge or Outreach) keeps its original results.
  for (const row of rows) phrases.delete(key(row.name));
  return (query: string) => phrases.get(key(query));
}
