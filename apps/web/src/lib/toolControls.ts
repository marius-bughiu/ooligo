import type { CollectionEntry } from "astro:content";
import type { LocaleCode } from "./config";

type Controls = {
  visit: (name: string) => string;
  siteAndPricing: string;
  siteAndDetails: string;
  priceLink: string;
  quoteLink: string;
  affiliate: string;
  pricing: string;
  score: string;
  native: string;
  mcp: string;
  api: string;
  yes: string;
  no: string;
  breakdown: string;
  dimensions: Record<"ux" | "ai_quality" | "pricing_value" | "integrations", string>;
  month: string;
  models: Record<"free" | "freemium" | "flat" | "usage-based" | "custom", string>;
};

export function toolDetailsLabel(
  labels: Pick<Controls, "siteAndPricing" | "siteAndDetails">,
  tool: Pick<CollectionEntry<"tools">["data"],
    "vendor_status" | "pricing_url" | "pricing_action" | "pricing_model" | "pricing_starts_at">,
) {
  if (tool.vendor_status === "sunset" || tool.vendor_status === "pre-launch") return;
  // Some pricing URLs lead to a contact form. Only name pricing when the
  // profile itself also lists a starting amount or a free option.
  const hasPrice = tool.pricing_starts_at != null || tool.pricing_model === "free" || tool.pricing_model === "freemium";
  return hasPrice && tool.pricing_url && tool.pricing_action !== "quote" && tool.pricing_model !== "custom"
    ? labels.siteAndPricing
    : labels.siteAndDetails;
}

// The link destination determines the action. A custom plan can still have a public pricing table.
export function pricingLinkLabel(labels: Pick<Controls, "priceLink" | "quoteLink">, action?: "view" | "quote") {
  return action === "quote" ? labels.quoteLink : labels.priceLink;
}

// Keep the whole action translatable, including the position of the tool name.
export const toolControls = {
  en: {
    siteAndPricing: "Official site and pricing", siteAndDetails: "Official site and details",
    quoteLink: "Request a quote",
    visit: (name) => `Visit ${name}`,
    priceLink: "View pricing", affiliate: "Affiliate link supports ooligo",
    pricing: "Pricing", score: "ooligo score", native: "AI-native", mcp: "MCP server", api: "Public API",
    yes: "Yes", no: "No", breakdown: "Score breakdown",
    dimensions: { ux: "UX", ai_quality: "AI quality", pricing_value: "Value for money", integrations: "Integrations" },
    month: "mo", models: { free: "free", freemium: "freemium", flat: "flat rate", "usage-based": "usage-based", custom: "custom" },
  },
  es: {
    siteAndPricing: "Sitio oficial y precios", siteAndDetails: "Sitio oficial y detalles",
    quoteLink: "Solicitar cotización",
    visit: (name) => `Visitar ${name}`,
    priceLink: "Ver precios", affiliate: "Este enlace de afiliado apoya a ooligo",
    pricing: "Precios", score: "Puntaje de ooligo", native: "IA nativa", mcp: "Servidor MCP", api: "API pública",
    yes: "Sí", no: "No", breakdown: "Desglose del puntaje",
    dimensions: { ux: "UX", ai_quality: "Calidad de la IA", pricing_value: "Calidad-precio", integrations: "Integraciones" },
    month: "mes", models: { free: "gratis", freemium: "freemium", flat: "tarifa fija", "usage-based": "por uso", custom: "a medida" },
  },
  "pt-BR": {
    siteAndPricing: "Site oficial e preços", siteAndDetails: "Site oficial e detalhes",
    quoteLink: "Pedir cotação",
    visit: (name) => `Visitar ${name}`,
    priceLink: "Ver preços", affiliate: "Este link de afiliado apoia a ooligo",
    pricing: "Preços", score: "Nota da ooligo", native: "IA nativa", mcp: "Servidor MCP", api: "API pública",
    yes: "Sim", no: "Não", breakdown: "Detalhes da nota",
    dimensions: { ux: "UX", ai_quality: "Qualidade da IA", pricing_value: "Custo-benefício", integrations: "Integrações" },
    month: "mês", models: { free: "grátis", freemium: "freemium", flat: "preço fixo", "usage-based": "por uso", custom: "sob consulta" },
  },
  fr: {
    siteAndPricing: "Site officiel et tarifs", siteAndDetails: "Site officiel et détails",
    quoteLink: "Demander un devis",
    visit: (name) => `Accéder à ${name}`,
    priceLink: "Voir les tarifs", affiliate: "Ce lien d’affiliation soutient ooligo",
    pricing: "Tarifs", score: "Note ooligo", native: "IA native", mcp: "Serveur MCP", api: "API publique",
    yes: "Oui", no: "Non", breakdown: "Détail de la note",
    dimensions: { ux: "UX", ai_quality: "Qualité de l’IA", pricing_value: "Qualité-prix", integrations: "Intégrations" },
    month: "mois", models: { free: "gratuit", freemium: "freemium", flat: "forfait", "usage-based": "à l’usage", custom: "sur devis" },
  },
  de: {
    siteAndPricing: "Offizielle Website und Preise", siteAndDetails: "Offizielle Website und Details",
    quoteLink: "Angebot anfordern",
    visit: (name) => `Zu ${name}`,
    priceLink: "Preise ansehen", affiliate: "Dieser Affiliate-Link unterstützt ooligo",
    pricing: "Preise", score: "ooligo-Wertung", native: "KI-nativ", mcp: "MCP-Server", api: "Öffentliche API",
    yes: "Ja", no: "Nein", breakdown: "Wertung im Detail",
    dimensions: { ux: "UX", ai_quality: "KI-Qualität", pricing_value: "Preis-Leistung", integrations: "Integrationen" },
    month: "Monat", models: { free: "kostenlos", freemium: "Freemium", flat: "Festpreis", "usage-based": "nach Verbrauch", custom: "auf Anfrage" },
  },
  ja: {
    siteAndPricing: "公式サイトと料金", siteAndDetails: "公式サイトと詳細",
    quoteLink: "見積もりを依頼",
    visit: (name) => `${name}のサイトを見る`,
    priceLink: "料金を見る", affiliate: "このアフィリエイトリンクはooligoの運営を支えています",
    pricing: "料金", score: "ooligoの評価", native: "AIネイティブ", mcp: "MCPサーバー", api: "公開API",
    yes: "はい", no: "いいえ", breakdown: "評価の内訳",
    dimensions: { ux: "UX", ai_quality: "AIの品質", pricing_value: "費用対効果", integrations: "外部連携" },
    month: "月", models: { free: "無料", freemium: "基本無料", flat: "定額制", "usage-based": "従量課金制", custom: "個別見積もり" },
  },
} satisfies Record<LocaleCode, Controls>;
