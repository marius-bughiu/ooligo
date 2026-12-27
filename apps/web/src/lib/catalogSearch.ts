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
