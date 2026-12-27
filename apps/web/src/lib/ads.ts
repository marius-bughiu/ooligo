/**
 * Direct-sold ad inventory.
 *
 * Distinct from the AdSense units in `SponsoredAdSlot.astro`: those are
 * programmatic, in-article, and filled by Google. These are static images
 * sold by us, to a named advertiser, for a fixed flight — no auction, no
 * third-party script, no tracking pixel. The creative is a file we host.
 *
 * This module is the single source of truth for the inventory: `AdSlot.astro`
 * renders from it, and `/[locale]/advertise/` documents it from the same
 * constants, so the public rate sheet can never drift from what actually
 * ships.
 *
 * To book a slot: add an `AdCreative` to `AD_CREATIVES`. To take it down:
 * remove it and republish. An unfilled placement renders the
 * "available" placeholder rather than collapsing, so the layout is identical
 * whether or not a slot is sold.
 */

import type { LocaleCode } from "./config";

// Only the enquiry helpers are also imported by the rate sheet’s browser script.
export * from "./adEnquiry.ts";

export type AdPlacementId = "tool-sidebar" | "vertical-banner";

/** How a placement's inventory is addressed when booking. */
export type AdTargeting = "tool" | "vertical";

export interface AdPlacement {
  id: AdPlacementId;
  /**
   * Intrinsic creative size in CSS px. Advertisers supply a 2x asset at
   * these proportions; the slot reserves the aspect ratio so a booked
   * creative causes no layout shift versus the placeholder.
   */
  width: number;
  height: number;
  /** Which surface the slot renders on — documented on /advertise/. */
  surface: "tool-detail" | "vertical-hub";
  targeting: AdTargeting;
}

/**
 * Two placements, deliberately. One per targeting method, so every unit we
 * sell is addressable by exactly one axis and the inventory stays legible.
 *
 *   tool-sidebar    300x250 medium rectangle, in the sticky aside of a tool
 *                   page (22rem column, ~318px of usable inner width).
 *   vertical-banner 728x90 leaderboard, band above the tool grid on a
 *                   vertical hub. Scales down fluidly; aspect ratio held.
 */
export const AD_PLACEMENTS: Record<AdPlacementId, AdPlacement> = {
  "tool-sidebar": {
    id: "tool-sidebar",
    width: 300,
    height: 250,
    surface: "tool-detail",
    targeting: "tool",
  },
  "vertical-banner": {
    id: "vertical-banner",
    width: 728,
    height: 90,
    surface: "vertical-hub",
    targeting: "vertical",
  },
};

export interface AdCreative {
  placement: AdPlacementId;
  /** Advertiser name. Rendered in the disclosure label — never hidden. */
  advertiser: string;
  /** Static 2x image hosted under public/ads (e.g. "/ads/example.png"). */
  src: string;
  /** Click destination. Rendered with rel="sponsored noopener". */
  href: string;
  /** Alt text. Required: the creative carries the message, so it must be described. */
  alt: string;
  /**
   * Targeting. Omitted means the creative runs across all inventory for
   * its placement. `tools` applies to tool-sidebar, `verticals` to
   * vertical-banner; `locales` narrows either.
   */
  tools?: string[];
  verticals?: string[];
  locales?: LocaleCode[];
  /** Inclusive UTC calendar dates, YYYY-MM-DD. */
  starts: string;
  ends: string;
}

/**
 * Booked creatives. Empty = every slot shows the "available" placeholder,
 * which is the intended launch state.
 */
export const AD_CREATIVES: AdCreative[] = [];

/**
 * Public rate card. `null` renders "rates on request" on /advertise/ and
 * omits the price column entirely. Populate with real monthly rates to
 * publish pricing — the page picks it up with no further edits.
 */
export const AD_RATE_CARD: Record<AdPlacementId, string> | null = null;

export interface AdSlotContext {
  placement: AdPlacementId;
  locale: LocaleCode;
  /** Tool slug, for tool-sidebar. */
  tool?: string;
  /** Vertical slug, for vertical-banner. */
  vertical?: string;
  /** UTC calendar day, shared by every page of the build. */
  today: string;
}

export const adBuildDay = new Date().toISOString().slice(0, 10);

/** Targetless rate-sheet examples are never bookable. Never arbitrate a double sale. */
export function resolveCreative(
  ctx: AdSlotContext,
  bookings: readonly AdCreative[] = AD_CREATIVES,
): AdCreative | null {
  const sidebar = ctx.placement === "tool-sidebar";
  const target = sidebar ? ctx.tool : ctx.vertical;
  if (!target || (sidebar ? ctx.vertical : ctx.tool)) return null;

  const matches = bookings.filter((c) => {
    if (c.placement !== ctx.placement || !(c.starts <= ctx.today && ctx.today <= c.ends)) return false;
    if (c.locales && !c.locales.includes(ctx.locale)) return false;
    const targets = sidebar ? c.tools : c.verticals;
    return !(sidebar ? c.verticals : c.tools) && (!targets || targets.includes(target));
  });
  if (matches.length > 1) {
    throw new Error(`Overlapping bookings for ${ctx.placement} ${ctx.locale}/${target} on ${ctx.today}`);
  }
  return matches[0] ?? null;
}
