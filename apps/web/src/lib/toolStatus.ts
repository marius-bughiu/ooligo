import type { LocaleCode } from "./config";

type Tool = {
  locale: string;
  slug: string;
  vendor_status?: string;
  superseded_by?: string;
};

const labels = {
  en: {
    profile: "Historical profile", retired: "Product discontinued", closed: "Closed to new customers",
    retiring: "Being phased out", standalone: "No longer sold separately",
    successor: "Successor", alternative: "Alternative to compare",
  },
  es: {
    profile: "Ficha histórica", retired: "Producto retirado", closed: "No admite nuevos clientes",
    retiring: "En proceso de retirada", standalone: "Ya no se vende por separado",
    successor: "Producto sucesor", alternative: "Alternativa para comparar",
  },
  "pt-BR": {
    profile: "Perfil histórico", retired: "Produto descontinuado", closed: "Não aceita novos clientes",
    retiring: "Em fase de descontinuação", standalone: "Não é mais vendido separadamente",
    successor: "Produto sucessor", alternative: "Alternativa para comparar",
  },
  de: {
    profile: "Früheres Angebot", retired: "Produkt eingestellt", closed: "Für Neukunden nicht mehr erhältlich",
    retiring: "Wird schrittweise eingestellt", standalone: "Nicht mehr separat erhältlich",
    successor: "Nachfolgeprodukt", alternative: "Alternative zum Vergleich",
  },
  fr: {
    profile: "Fiche historique", retired: "Produit arrêté", closed: "Indisponible pour les nouveaux clients",
    retiring: "Retrait progressif", standalone: "N’est plus vendu séparément",
    successor: "Produit successeur", alternative: "Alternative à comparer",
  },
  ja: {
    profile: "過去の製品情報", retired: "提供終了", closed: "新規受付終了",
    retiring: "段階的に提供終了", standalone: "単体での販売終了",
    successor: "後継製品", alternative: "比較候補",
  },
} satisfies Record<LocaleCode, Record<string, string>>;

// Only reviewed sunset entries are historical. The profiles distinguish a
// completed shutdown from a transition or an end to new sales (e.g. Taleo).
const retired = new Set(["casetext", "delighted", "fetcher", "koala", "lawgeex"]);
export function sunsetStatus(tool: Tool, locale: LocaleCode) {
  if (tool.vendor_status !== "sunset") return;
  const copy = labels[locale];
  if (retired.has(tool.slug)) return copy.retired;
  if (tool.slug === "drift") return copy.retiring;
  if (tool.slug === "plum") return copy.standalone;
  return copy.closed;
}

// superseded_by can also be an editorial alternative (Koala → Common Room).
// Reserve "successor" for the two explicit transitions in the reviewed profiles.
export function historicalProfile<T extends Tool & { name: string }>(
  tool: Tool, locale: LocaleCode, entries: readonly { data: T }[],
) {
  const status = sunsetStatus(tool, locale);
  if (!status) return;
  const other = entries.find(({ data }) => data.locale === locale && data.slug === tool.superseded_by
    && data.slug !== tool.slug && data.vendor_status !== "sunset")?.data;
  const successor = (tool.slug === "casetext" && other?.slug === "thomson-reuters-cocounsel")
    || (tool.slug === "drift" && other?.slug === "1mind");
  const copy = labels[locale];
  return {
    status, label: copy.profile,
    link: other && { label: successor ? copy.successor : copy.alternative, name: other.name, href: `/${locale}/tools/${other.slug}/` },
  };
}
