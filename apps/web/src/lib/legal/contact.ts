/**
 * Contact happens on GitHub. All six locales point to the same public
 * issue form and describe what to leave out before opening it.
 */

import type { ContactPage } from "./types";
import { REPO_URL, type LocaleCode } from "../config";

export const SUGGEST_TOOL_URL = `${REPO_URL}/issues/new?template=suggest-tool.yml`;

const LAST_UPDATED = "2026-12-27";

const en: ContactPage = {
  title: "Contact — ooligo",
  description:
    "Suggest a tool for editorial review, report an error or ask a question in a public GitHub issue.",
  heading: "Contact",
  lastUpdated: LAST_UPDATED,
  lead: "GitHub issues are public. Omit personal details, credentials and confidential data.",
  sections: [
    {
      heading: "Suggest a tool",
      body: [
        "Describe a use case and your relationship to the vendor. Link to the product, prices and limits on free use. Skip affiliate links.",
        "Editorial review is independent. Listing isn’t guaranteed. Advertising is separate.",
      ],
    },
  ],
  suggestToolLabel: "Suggest a tool on GitHub →",
  otherRequests: "For bugs, corrections and questions, check existing issues first. You can also propose a change in a pull request.",
  githubLinkLabel: "Browse GitHub issues →",
};

const es: ContactPage = {
  title: "Contacto — ooligo",
  description:
    "Propón una herramienta para revisión editorial, informa de un error o haz una pregunta en un issue público de GitHub.",
  heading: "Contacto",
  lastUpdated: LAST_UPDATED,
  lead: "Los issues de GitHub son públicos. Omite datos personales, credenciales e información confidencial.",
  sections: [
    {
      heading: "Proponer una herramienta",
      body: [
        "Indica un uso y tu relación con el proveedor. Enlaza el producto, sus precios y los límites del plan gratuito. Evita enlaces de afiliados.",
        "La revisión editorial es independiente. No se garantiza la inclusión. La publicidad se gestiona aparte.",
      ],
    },
  ],
  suggestToolLabel: "Proponer una herramienta en GitHub (formulario en inglés) →",
  otherRequests: "Para errores, correcciones y preguntas, consulta primero los issues existentes. También puedes proponer un cambio mediante un pull request.",
  githubLinkLabel: "Ver los issues de GitHub →",
};

const ptBR: ContactPage = {
  title: "Contato — ooligo",
  description:
    "Sugira uma ferramenta para avaliação editorial, informe um erro ou faça uma pergunta em uma issue pública no GitHub.",
  heading: "Contato",
  lastUpdated: LAST_UPDATED,
  lead: "As issues do GitHub são públicas. Omita dados pessoais, credenciais e informações confidenciais.",
  sections: [
    {
      heading: "Sugerir uma ferramenta",
      body: [
        "Informe um caso de uso e sua relação com o fornecedor. Inclua links oficiais do produto, preços e limites gratuitos. Evite links de afiliados.",
        "A avaliação editorial é independente. A inclusão não é garantida. A publicidade é tratada à parte.",
      ],
    },
  ],
  suggestToolLabel: "Sugerir uma ferramenta no GitHub (formulário em inglês) →",
  otherRequests: "Para relatar erros, pedir correções ou tirar dúvidas, consulte primeiro as issues existentes. Você também pode propor mudanças com um pull request.",
  githubLinkLabel: "Ver as issues no GitHub →",
};

const ja: ContactPage = {
  title: "お問い合わせ — ooligo",
  description:
    "GitHubの公開Issueで、掲載候補のツールの提案、不具合の報告、質問ができます。",
  heading: "お問い合わせ",
  lastUpdated: LAST_UPDATED,
  lead: "GitHubのIssueは公開されます。個人情報、認証情報、機密情報は記載しないでください。",
  sections: [
    {
      heading: "ツールを提案する",
      body: [
        "用途と提供元との関係を記載し、製品、料金、無料枠の制限がわかる公式ページへのリンクを添えてください。アフィリエイトリンクはご遠慮ください。",
        "編集部が独自に検討します。掲載の保証はありません。広告は別扱いです。",
      ],
    },
  ],
  suggestToolLabel: "GitHubでツールを提案する（英語フォーム）→",
  otherRequests: "不具合の報告、訂正、質問の前に既存のIssueをご確認ください。プルリクエストで修正を提案することもできます。",
  githubLinkLabel: "GitHubのIssue一覧を見る →",
};

const fr: ContactPage = {
  title: "Contact — ooligo",
  description:
    "Proposez un outil à la rédaction, signalez une erreur ou posez une question dans une issue publique sur GitHub.",
  heading: "Contact",
  lastUpdated: LAST_UPDATED,
  lead: "Les issues GitHub sont publiques. Évitez les données personnelles, les identifiants et les informations confidentielles.",
  sections: [
    {
      heading: "Proposer un outil",
      body: [
        "Décrivez un usage et vos liens avec l’éditeur. Ajoutez les liens officiels du produit, des tarifs et des limites de l’offre gratuite. Évitez les liens d’affiliation.",
        "La rédaction décide en toute indépendance. La publication n’est pas garantie. La publicité est gérée à part.",
      ],
    },
  ],
  suggestToolLabel: "Proposer un outil sur GitHub (formulaire en anglais) →",
  otherRequests: "Pour les bugs, corrections ou questions, consultez d’abord les issues existantes. Vous pouvez aussi proposer une modification par pull request.",
  githubLinkLabel: "Voir les issues GitHub →",
};

const de: ContactPage = {
  title: "Kontakt — ooligo",
  description:
    "Schlagen Sie ein Tool zur redaktionellen Prüfung vor, melden Sie einen Fehler oder stellen Sie eine Frage in einem öffentlichen GitHub-Issue.",
  heading: "Kontakt",
  lastUpdated: LAST_UPDATED,
  lead: "GitHub-Issues sind öffentlich. Lassen Sie persönliche Daten, Zugangsdaten und Vertrauliches weg.",
  sections: [
    {
      heading: "Ein Tool vorschlagen",
      body: [
        "Nennen Sie einen Anwendungsfall und Ihre Beziehung zum Anbieter. Verlinken Sie Produkt, Preise und Grenzen der kostenlosen Nutzung. Keine Affiliate-Links.",
        "Die Redaktion entscheidet unabhängig. Eine Aufnahme ist nicht garantiert. Werbung wird getrennt behandelt.",
      ],
    },
  ],
  suggestToolLabel: "Tool auf GitHub vorschlagen (Formular auf Englisch) →",
  otherRequests: "Prüfen Sie bei Fehlern, Korrekturen und Fragen zuerst die vorhandenen Issues. Sie können Änderungen auch per Pull Request vorschlagen.",
  githubLinkLabel: "GitHub-Issues ansehen →",
};

export const contactByLocale: Partial<Record<LocaleCode, ContactPage>> & { en: ContactPage } = {
  en,
  es,
  "pt-BR": ptBR,
  ja,
  fr,
  de,
};
