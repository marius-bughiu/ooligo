/**
 * /og/[locale]/tools/[slug].svg — per-tool OG image.
 *
 * Generated for every tool entry at build time. The corresponding
 * tool detail page passes its OG path via BaseLayout's ogImagePath
 * prop so social cards link directly here.
 */

import { getCollection } from "astro:content";
import { allEntries } from "~/lib/collections";
import { renderToolOg } from "~/lib/og";

export async function getStaticPaths() {
  const tools = await allEntries("tools");
  return tools.map((entry) => ({
    params: { locale: entry.data.locale, slug: entry.data.slug },
    props: { entry },
  }));
}

export async function GET({
  props,
}: {
  props: { entry: Awaited<ReturnType<typeof getCollection<"tools">>>[number] };
}): Promise<Response> {
  const svg = renderToolOg(props.entry.data);

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=86400",
    },
  });
}
