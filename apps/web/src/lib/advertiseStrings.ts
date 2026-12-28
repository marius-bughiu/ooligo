/**
 * "Advertise" page prose, per locale.
 *
 * Sibling of lib/legal/* — chrome prose that ships in-repo rather than
 * routing through the MDX translation pipeline, because it's short, stable,
 * and needs to exist in every locale on day one.
 *
 * The inventory table on the page is rendered from AD_PLACEMENTS in
 * ~/lib/ads.ts; only the human-readable names live here. Adding a placement
 * means adding a row to that record and a name to each locale below.
 */

import type { AdPlacementId } from "./ads";
import type { LocaleCode } from "./config";

export interface AdvertiseFaq {
  q: string;
  a: string[];
}

export interface AdvertiseSection {
  heading: string;
  body: string[];
}

export interface AdvertisePlacementCopy {
  name: string;
  where: string;
  targeting: string;
}

export interface AdvertisePage {
  title: string;
  description: string;
  heading: string;
  lastUpdated: string;
  lead: string;

  inventoryHeading: string;
  inventoryIntro: string;
  colPlacement: string;
  colFormat: string;
  colWhere: string;
  colTargeting: string;
  colRate: string;
  rateOnRequest: string;
  viewOnTool: string;
  placements: Record<AdPlacementId, AdvertisePlacementCopy>;
  specHeading: string;
  specNote: string;

  sections: AdvertiseSection[];

  faqHeading: string;
  faqs: AdvertiseFaq[];

  timing: string;
  draftFields: [string, string, string, string, string];
  picker: {
    legend: string;
    page: string;
    blank: string;
    nextMonth: string;
    preview: string;
    note: string;
  };
  ctaHeading: string;
  ctaBody: string;
  copyEmail: string;
  copySuccess: string;
  copyError: string;
  webmail: {
    summary: string;
    instructions: string;
    subject: string;
    body: string;
    copySubject: string;
    copyBody: string;
    copied: string;
    manual: string;
  };
}

const LAST_UPDATED = "2026-12-28";

const en: AdvertisePage = {
  title: "Advertise — ooligo",
  description:
    "Static image placements on tool pages and vertical hubs, sold directly. Targeting by tool or by vertical. No ad network, no tracking.",
  heading: "Advertise on ooligo",
  lastUpdated: LAST_UPDATED,
  lead: "We sell a small number of static image placements directly. No auction, no ad network, no tracking pixel — an image we host and a link to your site.",

  inventoryHeading: "Inventory",
  inventoryIntro:
    "Two formats, one advertiser per slot. Ads do not rotate.",
  colPlacement: "Placement",
  colFormat: "Format",
  colWhere: "Where it runs",
  colTargeting: "Targeting",
  colRate: "Rate",
  rateOnRequest: "On request",
  viewOnTool: "Inspect the placement on a tool page",
  placements: {
    "tool-sidebar": {
      name: "Tool sidebar",
      where: "In a scrollable sidebar from 1,024 px wide. Below the review and specifications on narrower screens.",
      targeting: "By tool",
    },
    "vertical-banner": {
      name: "Vertical banner",
      where: "Band above the tool grid on a vertical hub",
      targeting: "By vertical",
    },
  },
  specHeading: "Creative spec",
  specNote:
    "Supply a 2x PNG, JPG, or SVG under 150 KB, plus the destination URL. No animation. The creative has to stay legible on a #0A0A0B background, and it can't imitate ooligo's own interface — labeled ads only.",

  sections: [
    {
      heading: "How targeting works",
      body: [
        "Choose a single tool page or every tool in a category. The slot follows the specifications. Use the example above to check its position on your screen.",
        "Vertical targeting puts a banner on a vertical hub — RevOps, Legal Ops, Recruiting. Hub traffic is broader and lands earlier in the evaluation than a tool page, so it reads as awareness rather than intercept.",
        "Either axis narrows by locale. ooligo publishes in English, Spanish, Portuguese, Japanese, French, and German, and a booking can run in all six or in one.",
      ],
    },
    {
      heading: "Pricing",
      body: [
        "Rates are quoted per booking. Two things move the number: how broad the targeting is — one tool page costs less than a whole category — and how long the flight runs. There is no CPM, no auction, and no impression minimum. You are buying a slot for a period, not inventory by the thousand.",
        "Ask for recent page traffic by URL and language. Page views alone cannot tell us whether someone saw the ad.",
      ],
    },
    {
      heading: "Where advertising stops",
      body: [
        "A booking buys ad space only. Editors decide coverage, comparison order and the ooligo score independently. Sponsors receive no advance notice of a review and use the same correction process as everyone else.",
        "Every paid placement carries the advertiser's name in its label. We don't run native units that imitate editorial content.",
        "Some pages also carry programmatic ads through Google AdSense, labeled the same way. Those are separate from direct bookings and aren't sold here.",
      ],
    },
    {
      heading: "What we don't do",
      body: [
        'No third-party ad tags, no JavaScript, no tracking pixels, no cookies set on your behalf, no retargeting, and no audience data sold or shared. The creative is a static file served from our own origin, wrapped in a link marked rel="sponsored".',
        "The trade-off is that we can't report per-user attribution. What you get is the placement, the click destination, and whatever your own analytics records on arrival.",
      ],
    },
  ],

  faqHeading: "Questions",
  faqs: [
    {
      q: "Can we advertise on a competitor's tool page?",
      a: [
        "Yes. Choose the competitor’s tool page. We label the ad and keep it separate from the review.",
      ],
    },
    {
      q: "Does a booking change what you write about us?",
      a: [
        "No. A tool scored 6.4 stays 6.4 while the ad runs. Factual corrections go through GitHub, the same route open to anyone.",
      ],
    },
    {
      q: "Can we get category exclusivity?",
      a: [
        "Ask. Each slot already runs one advertiser at a time; locking a whole category or vertical for a flight is a separate conversation.",
      ],
    },
    {
      q: "Do you accept creative from an agency ad server?",
      a: [
        "No. We host the file. If your workflow requires a third-party tag, this isn't a fit.",
      ],
    },
    {
      q: "How do bookings end?",
      a: ["We remove the ad when we publish a version built after the last booked day in UTC. Open tabs and cached pages may still show it. Bookings do not renew automatically."],
    },
  ],

  timing:
    "Both dates count in UTC. Ads change when we publish the site, so we can’t guarantee an exact switch time.",
  draftFields: ["Format", "Pages", "Languages", "First day (UTC)", "Last day (UTC)"],
  picker: {
    legend: "Page, language and dates (optional)",
    page: "Page",
    blank: "Leave blank",
    nextMonth: "Next month (UTC)",
    preview: "View page in a new tab",
    note: "These choices only change the draft. They don’t send an email or reserve space.",
  },
  ctaHeading: "Enquire",
  copyEmail: "Copy email address",
  copySuccess: "Address copied.",
  copyError: "Select the email address and copy it manually.",
  webmail: {
    summary: "Using webmail? View the email draft",
    instructions: "Copy the subject and message into a new email to the address above. Fill in the blanks there.",
    subject: "Subject",
    body: "Message",
    copySubject: "Copy subject",
    copyBody: "Copy message",
    copied: "Copied.",
    manual: "Copy the selected text manually.",
  },
  ctaBody:
    "Send the format, pages, languages and first and last dates in UTC. We’ll confirm availability and quote a price.",
};

const es: AdvertisePage = {
  title: "Publicidad — ooligo",
  description:
    "Espacios publicitarios de imagen estática en páginas de herramientas y hubs verticales, vendidos directamente. Segmentación por herramienta o por vertical. Sin red publicitaria, sin rastreo.",
  heading: "Publicidad en ooligo",
  lastUpdated: LAST_UPDATED,
  lead: "Vendemos directamente un número reducido de espacios de imagen estática. Sin subasta, sin red publicitaria, sin píxel de rastreo: una imagen que alojamos nosotros y un enlace a tu sitio.",

  inventoryHeading: "Inventario",
  inventoryIntro:
    "Dos formatos, un anunciante por espacio. Los anuncios no rotan.",
  colPlacement: "Espacio",
  colFormat: "Formato",
  colWhere: "Dónde aparece",
  colTargeting: "Segmentación",
  colRate: "Tarifa",
  rateOnRequest: "A consultar",
  viewOnTool: "Ver la ubicación en la página de una herramienta",
  placements: {
    "tool-sidebar": {
      name: "Barra lateral de herramienta",
      where: "En una barra lateral desplazable a partir de 1.024 px de ancho. En pantallas más estrechas, debajo de la reseña y las especificaciones.",
      targeting: "Por herramienta",
    },
    "vertical-banner": {
      name: "Banner de vertical",
      where: "Franja sobre la parrilla de herramientas del hub vertical",
      targeting: "Por vertical",
    },
  },
  specHeading: "Especificaciones de la creatividad",
  specNote:
    "Envía un PNG, JPG o SVG a 2x de menos de 150 KB, más la URL de destino. Sin animación. La creatividad tiene que leerse bien sobre un fondo #0A0A0B y no puede imitar la interfaz de ooligo: solo anuncios etiquetados.",

  sections: [
    {
      heading: "Cómo funciona la segmentación",
      body: [
        "Elige una página o todas las herramientas de una categoría. El anuncio va después de las especificaciones. Comprueba su posición en tu pantalla con el ejemplo de arriba.",
        "La segmentación por vertical coloca un banner en un hub vertical: RevOps, Legal Ops, Recruiting. El tráfico de los hubs es más amplio y llega antes en la evaluación que el de una página de herramienta, así que funciona más como notoriedad que como intercepción.",
        "Cualquiera de los dos ejes se puede acotar por idioma. ooligo publica en inglés, español, portugués, japonés, francés y alemán, y una reserva puede correr en los seis o en uno solo.",
      ],
    },
    {
      heading: "Precios",
      body: [
        "Las tarifas se cotizan por reserva. Dos cosas mueven el número: qué tan amplia es la segmentación —una página de herramienta cuesta menos que una categoría entera— y cuánto dura la campaña. No hay CPM, ni subasta, ni mínimo de impresiones. Compras un espacio por un periodo, no inventario por millar.",
        "Pide las cifras de tráfico reciente por URL e idioma. Las visitas a la página por sí solas no indican si alguien vio el anuncio.",
      ],
    },
    {
      heading: "Dónde se detiene la publicidad",
      body: [
        "La reserva solo cubre el espacio publicitario. El equipo editorial decide de forma independiente la cobertura, el orden de las comparativas y el ooligo score. Los anunciantes no reciben avisos previos de las reseñas y utilizan el mismo proceso de corrección que los demás.",
        "Cada espacio pagado lleva el nombre del anunciante en su etiqueta. No vendemos formatos nativos que imiten contenido editorial.",
        "Algunas páginas también llevan publicidad programática de Google AdSense, etiquetada igual. Es independiente de las reservas directas y no se vende aquí.",
      ],
    },
    {
      heading: "Lo que no hacemos",
      body: [
        'Sin etiquetas publicitarias de terceros, sin JavaScript, sin píxeles de rastreo, sin cookies puestas en tu nombre, sin retargeting y sin venta ni cesión de datos de audiencia. La creatividad es un archivo estático servido desde nuestro propio origen, dentro de un enlace marcado con rel="sponsored".',
        "La contrapartida es que no podemos reportar atribución por usuario. Lo que obtienes es la ubicación, el destino del clic y lo que registre tu propia analítica a la llegada.",
      ],
    },
  ],

  faqHeading: "Preguntas",
  faqs: [
    {
      q: "¿Podemos anunciarnos en la página de un competidor?",
      a: [
        "Sí. Elige la página de la herramienta de tu competidor. Identificamos el anuncio como publicidad y lo mantenemos separado de la reseña.",
      ],
    },
    {
      q: "¿Una reserva cambia lo que escriben sobre nosotros?",
      a: [
        "No. Una herramienta puntuada con 6,4 sigue en 6,4 mientras corre el anuncio. Las correcciones factuales pasan por GitHub, la misma vía abierta a cualquiera.",
      ],
    },
    {
      q: "¿Hay exclusividad de categoría?",
      a: [
        "Pregúntanos. Cada espacio ya lleva un solo anunciante a la vez; bloquear una categoría o una vertical entera durante una campaña es otra conversación.",
      ],
    },
    {
      q: "¿Aceptan creatividades desde el ad server de una agencia?",
      a: [
        "No. El archivo lo alojamos nosotros. Si tu flujo exige una etiqueta de terceros, no encaja.",
      ],
    },
    {
      q: "¿Cómo terminan las reservas?",
      a: [
        "El anuncio se retira cuando publicamos una versión del sitio generada después del último día reservado en UTC. Puede seguir visible en pestañas abiertas o páginas en caché. No hay renovación automática.",
      ],
    },
  ],

  timing:
    "Ambas fechas se incluyen y se rigen por la hora UTC. Los anuncios cambian al publicar el sitio, sin garantía de una hora exacta.",
  draftFields: ["Formato", "Páginas", "Idiomas", "Primer día (UTC)", "Último día (UTC)"],
  picker: {
    legend: "Página, idioma y fechas (opcional)",
    page: "Página",
    blank: "Dejar en blanco",
    nextMonth: "Próximo mes (UTC)",
    preview: "Ver la página en otra pestaña",
    note: "Estas opciones solo modifican el borrador. No se envía ningún correo ni se reserva espacio.",
  },
  ctaHeading: "Consultar",
  copyEmail: "Copiar correo",
  copySuccess: "Dirección copiada.",
  copyError: "Selecciona la dirección de correo y cópiala manualmente.",
  webmail: {
    summary: "¿Usas correo web? Ver borrador",
    instructions: "Crea un correo para la dirección de arriba. Pega el asunto y el mensaje y completa allí los espacios en blanco.",
    subject: "Asunto",
    body: "Mensaje",
    copySubject: "Copiar asunto",
    copyBody: "Copiar mensaje",
    copied: "Copiado.",
    manual: "Copia el texto seleccionado manualmente.",
  },
  ctaBody:
    "Indica el formato, las páginas, los idiomas y las fechas de inicio y fin en UTC. Te confirmaremos disponibilidad y precio.",
};

const ptBR: AdvertisePage = {
  title: "Anuncie — ooligo",
  description:
    "Espaços de imagem estática em páginas de ferramentas e hubs verticais, vendidos direto. Segmentação por ferramenta ou por vertical. Sem rede de anúncios, sem rastreamento.",
  heading: "Anuncie no ooligo",
  lastUpdated: LAST_UPDATED,
  lead: "Vendemos direto um número pequeno de espaços de imagem estática. Sem leilão, sem rede de anúncios, sem pixel de rastreamento — uma imagem hospedada por nós e um link para o seu site.",

  inventoryHeading: "Inventário",
  inventoryIntro:
    "Dois formatos e um anunciante por espaço, sem rodízio.",
  colPlacement: "Espaço",
  colFormat: "Formato",
  colWhere: "Onde aparece",
  colTargeting: "Segmentação",
  colRate: "Valor",
  rateOnRequest: "Sob consulta",
  viewOnTool: "Ver a posição na página de uma ferramenta",
  placements: {
    "tool-sidebar": {
      name: "Barra lateral de ferramenta",
      where: "Em uma barra lateral com rolagem a partir de 1.024 px de largura. Em telas menores, abaixo da análise e das especificações.",
      targeting: "Por ferramenta",
    },
    "vertical-banner": {
      name: "Banner de vertical",
      where: "Faixa acima da grade de ferramentas no hub da vertical",
      targeting: "Por vertical",
    },
  },
  specHeading: "Especificação da peça",
  specNote:
    "Envie um PNG, JPG ou SVG em 2x com menos de 150 KB, mais a URL de destino. Sem animação. A peça precisa continuar legível sobre um fundo #0A0A0B e não pode imitar a interface do ooligo — só anúncios sinalizados.",

  sections: [
    {
      heading: "Como funciona a segmentação",
      body: [
        "Escolha uma página ou todas as ferramentas de uma categoria. O anúncio fica depois das especificações. Confira a posição na sua tela pelo exemplo acima.",
        "A segmentação por vertical coloca um banner no hub da vertical — RevOps, Legal Ops, Recruiting. O tráfego dos hubs é mais amplo e chega mais cedo na avaliação do que o de uma página de ferramenta, então funciona mais como awareness do que como intercepção.",
        "Qualquer um dos eixos pode ser restringido por idioma. O ooligo publica em inglês, espanhol, português, japonês, francês e alemão, e uma reserva pode rodar nos seis ou em um.",
      ],
    },
    {
      heading: "Preços",
      body: [
        "Os valores são cotados por reserva. Duas coisas mexem no número: o quão ampla é a segmentação — uma página de ferramenta custa menos que uma categoria inteira — e quanto tempo a veiculação dura. Não existe CPM, nem leilão, nem mínimo de impressões. Você compra um espaço por um período, não inventário por milheiro.",
        "Peça os dados de tráfego recente por URL e idioma. As visualizações da página, por si só, não indicam se alguém viu o anúncio.",
      ],
    },
    {
      heading: "Onde a publicidade para",
      body: [
        "A reserva cobre apenas o espaço publicitário. A equipe editorial decide de forma independente a cobertura, a ordem nos comparativos e o ooligo score. Os anunciantes não recebem aviso prévio das análises e usam o mesmo processo de correção que todos os leitores.",
        "Todo espaço pago leva o nome do anunciante no rótulo. Não vendemos formatos nativos que imitem conteúdo editorial.",
        "Algumas páginas também exibem anúncios programáticos via Google AdSense, com o mesmo rótulo. Isso é separado das reservas diretas e não é vendido aqui.",
      ],
    },
    {
      heading: "O que não fazemos",
      body: [
        'Sem tags de anúncio de terceiros, sem JavaScript, sem pixels de rastreamento, sem cookies em seu nome, sem retargeting e sem venda ou compartilhamento de dados de audiência. A peça é um arquivo estático servido da nossa própria origem, dentro de um link marcado com rel="sponsored".',
        "A contrapartida é que não conseguimos reportar atribuição por usuário. O que você recebe é o espaço, o destino do clique e o que a sua própria analytics registrar na chegada.",
      ],
    },
  ],

  faqHeading: "Perguntas",
  faqs: [
    {
      q: "Podemos anunciar na página de um concorrente?",
      a: [
        "Sim. Escolha a página da ferramenta concorrente. Identificamos o anúncio como publicidade e o mantemos separado da análise.",
      ],
    },
    {
      q: "Uma reserva muda o que vocês escrevem sobre nós?",
      a: [
        "Não. Uma ferramenta com nota 6,4 continua 6,4 enquanto o anúncio roda. Correções factuais passam pelo GitHub, o mesmo caminho aberto a qualquer pessoa.",
      ],
    },
    {
      q: "Dá para ter exclusividade de categoria?",
      a: [
        "Pergunte. Cada espaço já roda um anunciante por vez; travar uma categoria ou vertical inteira durante uma veiculação é outra conversa.",
      ],
    },
    {
      q: "Vocês aceitam peça do ad server de uma agência?",
      a: [
        "Não. O arquivo é hospedado por nós. Se o seu fluxo exige tag de terceiro, não dá certo.",
      ],
    },
    {
      q: "Como as reservas terminam?",
      a: [
        "O anúncio sai do ar quando publicamos uma versão do site gerada após o último dia reservado em UTC. Abas abertas e páginas em cache ainda podem exibi-lo. Não há renovação automática.",
      ],
    },
  ],

  timing:
    "As datas de início e fim estão incluídas e seguem o horário UTC. Os anúncios mudam quando publicamos o site. Não garantimos um horário exato.",
  draftFields: ["Formato", "Páginas", "Idiomas", "Primeiro dia (UTC)", "Último dia (UTC)"],
  picker: {
    legend: "Página, idioma e datas (opcional)",
    page: "Página",
    blank: "Deixar em branco",
    nextMonth: "Próximo mês (UTC)",
    preview: "Ver a página em uma nova aba",
    note: "As escolhas só alteram o rascunho. Nenhum e-mail é enviado e nenhum espaço é reservado.",
  },
  ctaHeading: "Falar com a gente",
  copyEmail: "Copiar e-mail",
  copySuccess: "Endereço copiado.",
  copyError: "Selecione o endereço de e-mail e copie manualmente.",
  webmail: {
    summary: "Usa o webmail? Veja o rascunho",
    instructions: "Copie o assunto e a mensagem para um novo e-mail destinado ao endereço acima. Preencha os espaços em branco no e-mail.",
    subject: "Assunto",
    body: "Mensagem",
    copySubject: "Copiar assunto",
    copyBody: "Copiar mensagem",
    copied: "Copiado.",
    manual: "Copie o texto selecionado manualmente.",
  },
  ctaBody:
    "Informe o formato, as páginas, os idiomas e as datas de início e fim em UTC. Confirmaremos a disponibilidade e o preço.",
};

const ja: AdvertisePage = {
  title: "広告掲載 — ooligo",
  description:
    "ツールページとバーティカルハブの静止画広告枠を直接販売。ツール単位またはバーティカル単位でのターゲティング。アドネットワークなし、トラッキングなし。",
  heading: "ooligoへの広告掲載",
  lastUpdated: LAST_UPDATED,
  lead: "静止画の広告枠を少数だけ直接販売しています。オークションもアドネットワークもトラッキングピクセルもありません。当社がホストする画像と、貴社サイトへのリンクだけです。",

  inventoryHeading: "広告枠",
  inventoryIntro:
    "広告枠は2種類です。1枠につき広告主は1社で、ローテーションはありません。",
  colPlacement: "枠",
  colFormat: "サイズ",
  colWhere: "掲載場所",
  colTargeting: "ターゲティング",
  colRate: "料金",
  rateOnRequest: "お問い合わせください",
  viewOnTool: "ツールページで掲載位置を確認する",
  placements: {
    "tool-sidebar": {
      name: "ツールサイドバー",
      where: "画面幅が1,024 px以上ではスクロール可能なサイドバー内、それより狭い画面ではレビューと仕様の下に表示されます。",
      targeting: "ツール単位",
    },
    "vertical-banner": {
      name: "バーティカルバナー",
      where: "バーティカルハブのツール一覧上部の帯",
      targeting: "バーティカル単位",
    },
  },
  specHeading: "入稿規定",
  specNote:
    "2x のPNG・JPG・SVG（150 KB以下）と遷移先URLをご入稿ください。アニメーション不可。背景色 #0A0A0B 上で判読できること、およびooligoのUIを模倣しないことが条件です。広告は必ず広告として表示されます。",

  sections: [
    {
      heading: "ターゲティングの仕組み",
      body: [
        "特定のツールページ、またはカテゴリ内の全ツールページを選べます。広告枠は仕様の後にあります。上のリンクからお使いの画面で掲載位置をご確認ください。",
        "バーティカルターゲティングでは、RevOps・Legal Ops・Recruitingといったバーティカルハブにバナーを掲載します。ハブの流入はツールページより幅広く、検討のより早い段階にあたるため、刈り取りよりも認知に近い性質を持ちます。",
        "どちらの軸も言語で絞り込めます。ooligoは英語・スペイン語・ポルトガル語・日本語・フランス語・ドイツ語で公開しており、6言語すべてでも1言語のみでも掲載できます。",
      ],
    },
    {
      heading: "料金",
      body: [
        "料金は個別見積もりです。金額を左右するのは、ターゲティングの広さ（1ツールページよりカテゴリ全体のほうが高くなります）と掲載期間の2点です。CPMもオークションも最低インプレッション数もありません。購入するのは一定期間の枠であり、千インプレッション単位の在庫ではありません。",
        "直近のアクセス数はURLと言語を指定してお問い合わせください。ページの閲覧数だけでは、広告が実際に見られたかどうかは分かりません。",
      ],
    },
    {
      heading: "広告が及ばない範囲",
      body: [
        "ご購入いただけるのは広告枠のみです。掲載する記事、比較記事での順位、ooligo scoreは編集部が独立して決定します。広告主へのレビューの事前通知はありません。訂正依頼の手続きは他の読者と同じです。",
        "有料掲載にはすべてラベルに広告主名を表示します。編集コンテンツを模倣するネイティブ広告は扱いません。",
        "一部のページではGoogle AdSenseによるプログラマティック広告も同じラベルで表示されます。これは直接販売の枠とは別で、ここでの販売対象ではありません。",
      ],
    },
    {
      heading: "行わないこと",
      body: [
        'サードパーティの広告タグ、JavaScript、トラッキングピクセル、貴社に代わって発行するCookie、リターゲティング、オーディエンスデータの販売・共有——いずれも行いません。クリエイティブは当社オリジンから配信する静的ファイルで、rel="sponsored" を付与したリンクで囲みます。',
        "その代わり、ユーザー単位のアトリビューションは提供できません。提供できるのは掲載枠、遷移先、そして着地後に貴社自身の解析ツールが記録する内容です。",
      ],
    },
  ],

  faqHeading: "よくある質問",
  faqs: [
    {
      q: "競合ツールのページに広告を出せますか。",
      a: [
        "はい。競合ツールのページを指定してください。広告であることを明示し、レビュー本文とは別に掲載します。",
      ],
    },
    {
      q: "出稿すると自社の評価は変わりますか。",
      a: [
        "変わりません。6.4と評価されたツールは、広告掲載中も6.4のままです。事実誤認の訂正はGitHub経由で、誰にでも開かれた同じ手順です。",
      ],
    },
    {
      q: "カテゴリ独占は可能ですか。",
      a: [
        "ご相談ください。各枠はもともと同時に1広告主のみです。カテゴリやバーティカル全体を期間中押さえる場合は別途の相談になります。",
      ],
    },
    {
      q: "代理店のアドサーバーからの配信は可能ですか。",
      a: [
        "できません。ファイルは当社でホストします。サードパーティタグが必須の運用であれば、この枠は適しません。",
      ],
    },
    {
      q: "掲載はどう終了しますか。",
      a: [
        "終了日（UTC）が過ぎてから作成したサイトを公開すると、広告が外れます。開いたままのタブやキャッシュには広告が残ることがあります。自動更新はありません。",
      ],
    },
  ],

  timing:
    "掲載期間には開始日と終了日の両方を含みます（UTC基準）。サイトの更新時に広告を切り替えるため、正確な時刻は指定できません。",
  draftFields: ["広告枠", "ページ", "言語", "開始日（UTC）", "終了日（UTC）"],
  picker: {
    legend: "ページ・言語・掲載期間（任意）",
    page: "ページ",
    blank: "空欄のままにする",
    nextMonth: "翌月（UTC）",
    preview: "新しいタブでページを表示",
    note: "選択内容は下書きにのみ反映されます。メールの送信や広告枠の予約は行われません。",
  },
  ctaHeading: "お問い合わせ",
  copyEmail: "メールアドレスをコピー",
  copySuccess: "コピーしました。",
  copyError: "メールアドレスを選択して手動でコピーしてください。",
  webmail: {
    summary: "ウェブメール用の下書きを表示",
    instructions: "上記のアドレス宛てに新しいメールを作成し、件名と本文をコピーして貼り付けてください。空欄はメール内でご記入ください。",
    subject: "件名",
    body: "本文",
    copySubject: "件名をコピー",
    copyBody: "本文をコピー",
    copied: "コピーしました。",
    manual: "選択したテキストを手動でコピーしてください。",
  },
  ctaBody:
    "ご希望の広告枠、ページ、言語、開始日と終了日（UTC）をお知らせください。空き状況と料金をご案内します。",
};

const fr: AdvertisePage = {
  title: "Publicité — ooligo",
  description:
    "Emplacements en image statique sur les pages outils et les hubs verticaux, vendus en direct. Ciblage par outil ou par verticale. Pas de régie, pas de tracking.",
  heading: "Annoncer sur ooligo",
  lastUpdated: LAST_UPDATED,
  lead: "Nous vendons en direct un petit nombre d'emplacements en image statique. Pas d'enchères, pas de régie, pas de pixel de tracking — une image que nous hébergeons et un lien vers votre site.",

  inventoryHeading: "Inventaire",
  inventoryIntro:
    "Deux formats, un seul annonceur par emplacement, sans rotation.",
  colPlacement: "Emplacement",
  colFormat: "Format",
  colWhere: "Où il s'affiche",
  colTargeting: "Ciblage",
  colRate: "Tarif",
  rateOnRequest: "Sur demande",
  viewOnTool: "Voir l’emplacement sur une fiche outil",
  placements: {
    "tool-sidebar": {
      name: "Colonne outil",
      where: "Dans une colonne latérale défilante à partir de 1 024 px de large. Sur les écrans plus étroits, sous l’évaluation et les caractéristiques.",
      targeting: "Par outil",
    },
    "vertical-banner": {
      name: "Bannière verticale",
      where: "Bandeau au-dessus de la grille d'outils d'un hub vertical",
      targeting: "Par verticale",
    },
  },
  specHeading: "Spécifications créatives",
  specNote:
    "Fournissez un PNG, JPG ou SVG en 2x de moins de 150 Ko, plus l'URL de destination. Pas d'animation. La création doit rester lisible sur un fond #0A0A0B et ne peut pas imiter l'interface d'ooligo — publicités identifiées uniquement.",

  sections: [
    {
      heading: "Comment fonctionne le ciblage",
      body: [
        "Choisissez une fiche ou tous les outils d’une catégorie. L’annonce suit les caractéristiques. Utilisez l’exemple ci-dessus pour vérifier sa position sur votre écran.",
        "Le ciblage par verticale place une bannière sur un hub vertical : RevOps, Legal Ops, Recruiting. Le trafic des hubs est plus large et intervient plus tôt dans l'évaluation qu'une page outil, il relève donc davantage de la notoriété que de l'interception.",
        "Les deux axes se restreignent par langue. ooligo publie en anglais, espagnol, portugais, japonais, français et allemand, et une réservation peut couvrir les six langues ou une seule.",
      ],
    },
    {
      heading: "Tarifs",
      body: [
        "Les tarifs sont établis par réservation. Deux paramètres font varier le montant : l'étendue du ciblage — une page outil coûte moins qu'une catégorie entière — et la durée de la campagne. Ni CPM, ni enchères, ni minimum d'impressions. Vous achetez un emplacement pour une période, pas de l'inventaire au mille.",
        "Demandez les chiffres récents de fréquentation par URL et par langue. Les pages vues ne permettent pas à elles seules de savoir si l’annonce a été vue.",
      ],
    },
    {
      heading: "Là où la publicité s'arrête",
      body: [
        "La réservation couvre uniquement l’espace publicitaire. La rédaction décide en toute indépendance des sujets traités, du classement dans les comparatifs et du ooligo score. Les annonceurs ne sont pas prévenus avant une évaluation et suivent la même procédure de correction que les autres lecteurs.",
        "Chaque emplacement payant affiche le nom de l'annonceur dans son libellé. Nous ne vendons pas de formats natifs imitant du contenu éditorial.",
        "Certaines pages portent aussi des publicités programmatiques via Google AdSense, identifiées de la même façon. Elles sont distinctes des réservations directes et ne sont pas vendues ici.",
      ],
    },
    {
      heading: "Ce que nous ne faisons pas",
      body: [
        'Pas de tags publicitaires tiers, pas de JavaScript, pas de pixels de tracking, pas de cookies déposés pour votre compte, pas de retargeting, aucune donnée d\'audience vendue ou partagée. La création est un fichier statique servi depuis notre propre origine, dans un lien marqué rel="sponsored".',
        "En contrepartie, nous ne pouvons pas fournir d'attribution par utilisateur. Vous obtenez l'emplacement, la destination du clic, et ce que votre propre outil d'analyse enregistre à l'arrivée.",
      ],
    },
  ],

  faqHeading: "Questions",
  faqs: [
    {
      q: "Peut-on annoncer sur la page d'un concurrent ?",
      a: [
        "Oui. Choisissez la fiche de l’outil concurrent. Nous signalons la publicité et la séparons du texte de l’évaluation.",
      ],
    },
    {
      q: "Une réservation change-t-elle ce que vous écrivez sur nous ?",
      a: [
        "Non. Un outil noté 6,4 reste à 6,4 pendant la campagne. Les corrections factuelles passent par GitHub, la même voie ouverte à tout le monde.",
      ],
    },
    {
      q: "Peut-on obtenir l'exclusivité d'une catégorie ?",
      a: [
        "Demandez. Chaque emplacement ne porte déjà qu'un annonceur à la fois ; bloquer une catégorie ou une verticale entière sur une campagne est une autre discussion.",
      ],
    },
    {
      q: "Acceptez-vous les créations depuis l'ad server d'une agence ?",
      a: [
        "Non. Nous hébergeons le fichier. Si votre process impose un tag tiers, ce n'est pas adapté.",
      ],
    },
    {
      q: "Comment se terminent les réservations ?",
      a: [
        "L’annonce disparaît lorsque nous publions une version du site générée après le dernier jour réservé en UTC. Les onglets ouverts et les pages en cache peuvent encore l’afficher. La réservation ne se renouvelle pas automatiquement.",
      ],
    },
  ],

  timing:
    "Les dates de début et de fin sont incluses et suivent l’heure UTC. Les annonces changent à la publication du site. Nous ne garantissons pas d’heure précise.",
  draftFields: ["Format", "Pages", "Langues", "Premier jour (UTC)", "Dernier jour (UTC)"],
  picker: {
    legend: "Page, langue et dates (facultatif)",
    page: "Page",
    blank: "Laisser vide",
    nextMonth: "Mois prochain (UTC)",
    preview: "Voir la page dans un nouvel onglet",
    note: "Ces choix modifient uniquement le brouillon. Aucun e-mail n’est envoyé et aucun emplacement n’est réservé.",
  },
  ctaHeading: "Nous contacter",
  copyEmail: "Copier l’adresse e-mail",
  copySuccess: "Adresse copiée.",
  copyError: "Sélectionnez l’adresse e-mail et copiez-la manuellement.",
  webmail: {
    summary: "Vous utilisez un webmail ? Afficher le brouillon",
    instructions: "Copiez l’objet et le message dans un nouvel e-mail à l’adresse ci-dessus. Complétez les champs vides dans votre e-mail.",
    subject: "Objet",
    body: "Message",
    copySubject: "Copier l’objet",
    copyBody: "Copier le message",
    copied: "Copié.",
    manual: "Copiez le texte sélectionné manuellement.",
  },
  ctaBody:
    "Indiquez le format, les pages, les langues et les dates de début et de fin en UTC. Nous vous confirmerons les disponibilités et le tarif.",
};

const de: AdvertisePage = {
  title: "Werbung — ooligo",
  description:
    "Statische Bildplatzierungen auf Tool-Seiten und Vertical-Hubs, direkt verkauft. Targeting nach Tool oder Vertical. Kein Ad-Netzwerk, kein Tracking.",
  heading: "Werben auf ooligo",
  lastUpdated: LAST_UPDATED,
  lead: "Wir verkaufen direkt eine kleine Zahl statischer Bildplatzierungen. Keine Auktion, kein Ad-Netzwerk, kein Tracking-Pixel — ein Bild, das wir hosten, und ein Link auf Ihre Website.",

  inventoryHeading: "Inventar",
  inventoryIntro:
    "Zwei Formate, ein Werbekunde pro Platz. Die Anzeigen wechseln sich nicht ab.",
  colPlacement: "Platzierung",
  colFormat: "Format",
  colWhere: "Wo sie läuft",
  colTargeting: "Targeting",
  colRate: "Preis",
  rateOnRequest: "Auf Anfrage",
  viewOnTool: "Platzierung auf einer Tool-Seite ansehen",
  placements: {
    "tool-sidebar": {
      name: "Tool-Sidebar",
      where: "Ab 1.024 px Breite in einer scrollbaren Seitenleiste. Auf schmaleren Bildschirmen unter der Bewertung und den technischen Daten.",
      targeting: "Nach Tool",
    },
    "vertical-banner": {
      name: "Vertical-Banner",
      where: "Band über dem Tool-Raster eines Vertical-Hubs",
      targeting: "Nach Vertical",
    },
  },
  specHeading: "Motiv-Spezifikation",
  specNote:
    "Liefern Sie ein PNG, JPG oder SVG in 2x unter 150 KB sowie die Ziel-URL. Keine Animation. Das Motiv muss auf einem Hintergrund in #0A0A0B lesbar bleiben und darf die Oberfläche von ooligo nicht nachbilden — nur gekennzeichnete Werbung.",

  sections: [
    {
      heading: "Wie das Targeting funktioniert",
      body: [
        "Wählen Sie eine einzelne Tool-Seite oder alle Tools einer Kategorie. Die Anzeige folgt auf die technischen Daten. Im Beispiel oben sehen Sie die Position auf Ihrem Bildschirm.",
        "Vertical-Targeting platziert ein Banner auf einem Vertical-Hub: RevOps, Legal Ops, Recruiting. Hub-Traffic ist breiter und liegt früher im Evaluierungsprozess als eine Tool-Seite, wirkt also eher wie Awareness als wie Abfangen.",
        "Beide Achsen lassen sich nach Sprache eingrenzen. ooligo publiziert auf Englisch, Spanisch, Portugiesisch, Japanisch, Französisch und Deutsch; eine Buchung läuft in allen sechs Sprachen oder in einer.",
      ],
    },
    {
      heading: "Preise",
      body: [
        "Preise werden pro Buchung kalkuliert. Zwei Faktoren bewegen die Zahl: wie breit das Targeting ist — eine Tool-Seite kostet weniger als eine ganze Kategorie — und wie lange die Laufzeit ist. Kein CPM, keine Auktion, kein Impression-Minimum. Sie kaufen einen Platz für einen Zeitraum, kein Inventar nach Tausenderkontakt.",
        "Fragen Sie nach aktuellen Aufrufzahlen für eine bestimmte URL und Sprache. Seitenaufrufe allein zeigen nicht, ob jemand die Anzeige gesehen hat.",
      ],
    },
    {
      heading: "Wo Werbung aufhört",
      body: [
        "Sie buchen ausschließlich die Werbefläche. Über Berichterstattung, Reihenfolge im Vergleich und den ooligo score entscheidet die Redaktion unabhängig. Werbekunden erfahren nichts vorab über eine Bewertung. Für Korrekturen gilt das gleiche Verfahren wie für alle anderen.",
        "Jede bezahlte Platzierung trägt den Namen des Werbekunden im Label. Native Formate, die redaktionelle Inhalte nachahmen, führen wir nicht.",
        "Einige Seiten tragen zusätzlich programmatische Werbung über Google AdSense, gleich gekennzeichnet. Sie ist von Direktbuchungen getrennt und wird hier nicht verkauft.",
      ],
    },
    {
      heading: "Was wir nicht tun",
      body: [
        'Keine Ad-Tags von Dritten, kein JavaScript, keine Tracking-Pixel, keine Cookies in Ihrem Namen, kein Retargeting, keine verkauften oder geteilten Audience-Daten. Das Motiv ist eine statische Datei von unserer eigenen Origin, eingefasst in einen Link mit rel="sponsored".',
        "Der Preis dafür: Wir können keine nutzerbezogene Attribution liefern. Sie bekommen die Platzierung, das Klickziel und das, was Ihre eigene Analytics beim Eintreffen aufzeichnet.",
      ],
    },
  ],

  faqHeading: "Fragen",
  faqs: [
    {
      q: "Dürfen wir auf der Seite eines Wettbewerbers werben?",
      a: [
        "Ja. Wählen Sie die Seite des Konkurrenzprodukts. Die Anzeige ist als Werbung gekennzeichnet und vom Text der Bewertung getrennt.",
      ],
    },
    {
      q: "Ändert eine Buchung, was Sie über uns schreiben?",
      a: [
        "Nein. Ein Tool mit 6,4 bleibt bei 6,4, solange die Anzeige läuft. Sachliche Korrekturen laufen über GitHub, denselben Weg, der allen offensteht.",
      ],
    },
    {
      q: "Gibt es Kategorie-Exklusivität?",
      a: [
        "Fragen Sie an. Jeder Platz läuft ohnehin mit einem Werbekunden zur Zeit; eine ganze Kategorie oder ein Vertical für eine Laufzeit zu blocken, ist ein eigenes Gespräch.",
      ],
    },
    {
      q: "Nehmen Sie Motive vom Ad-Server einer Agentur?",
      a: [
        "Nein. Wir hosten die Datei. Wenn Ihr Prozess ein Third-Party-Tag verlangt, passt das nicht.",
      ],
    },
    {
      q: "Wie enden Buchungen?",
      a: [
        "Die Anzeige entfällt, sobald wir eine nach dem letzten gebuchten Tag in UTC erstellte Version der Website veröffentlichen. In offenen Tabs und im Cache kann sie weiterhin sichtbar sein. Die Buchung verlängert sich nicht automatisch.",
      ],
    },
  ],

  timing:
    "Der erste und der letzte Tag zählen jeweils mit. Maßgeblich ist UTC. Die Anzeigen wechseln bei der Veröffentlichung der Website. Eine genaue Uhrzeit können wir nicht garantieren.",
  draftFields: ["Format", "Seiten", "Sprachen", "Erster Tag (UTC)", "Letzter Tag (UTC)"],
  picker: {
    legend: "Seite, Sprache und Zeitraum (optional)",
    page: "Seite",
    blank: "Leer lassen",
    nextMonth: "Nächster Monat (UTC)",
    preview: "Seite in einem neuen Tab öffnen",
    note: "Die Auswahl ändert nur den Entwurf. Es wird keine E-Mail versendet und kein Platz reserviert.",
  },
  ctaHeading: "Anfragen",
  copyEmail: "E-Mail-Adresse kopieren",
  copySuccess: "Adresse kopiert.",
  copyError: "Bitte wählen Sie die E-Mail-Adresse aus und kopieren Sie sie manuell.",
  webmail: {
    summary: "Sie nutzen Webmail? E-Mail-Entwurf anzeigen",
    instructions: "Kopieren Sie Betreff und Nachricht in eine neue E-Mail an die oben genannte Adresse. Füllen Sie dort die Lücken aus.",
    subject: "Betreff",
    body: "Nachricht",
    copySubject: "Betreff kopieren",
    copyBody: "Nachricht kopieren",
    copied: "Kopiert.",
    manual: "Kopieren Sie den ausgewählten Text manuell.",
  },
  ctaBody:
    "Nennen Sie uns Format, Seiten, Sprachen und den ersten und letzten Tag in UTC. Wir bestätigen die Verfügbarkeit und nennen Ihnen den Preis.",
};

export const advertiseByLocale: Partial<Record<LocaleCode, AdvertisePage>> & {
  en: AdvertisePage;
} = { en, es, "pt-BR": ptBR, ja, fr, de };

export function advertisePage(locale: LocaleCode): AdvertisePage {
  return advertiseByLocale[locale] ?? advertiseByLocale.en;
}
