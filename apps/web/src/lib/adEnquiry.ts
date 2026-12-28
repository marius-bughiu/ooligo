import type { AdPlacementId } from "./ads";
import type { AdvertisePage } from "./advertiseStrings";
import type { LocaleCode } from "./config";

/** Where advertising enquiries go. Not an editorial channel — see contact.ts. */
export const ADS_CONTACT_EMAIL = "contact@ooligo.com" as const;

type Targets = Record<AdPlacementId, string[]>;
type Scope = { language?: LocaleCode; month?: ReturnType<typeof nextUtcMonth> };
type AdEnquiry = { placement: AdPlacementId; target?: string } & Scope;

/** Use the visitor's clock, not the static build date. Set the day in the
 * same operation as the month so the 31st cannot overflow February. */
export function nextUtcMonth(now: Date) {
  const first = new Date(now);
  first.setUTCMonth(now.getUTCMonth() + 1, 1);
  const last = new Date(first);
  last.setUTCMonth(first.getUTCMonth() + 1, 0);
  // Invalid clocks and dates outside YYYY-MM-DD leave the date fields open.
  if (!(first.getUTCFullYear() >= 1 && last.getUTCFullYear() <= 9999)) return;
  return { first: first.toISOString().slice(0, 10), last: last.toISOString().slice(0, 10) };
}

export function adEnquirySelection(
  placement: string, target: string | undefined, targets: Targets, scope?: Scope,
): AdEnquiry | undefined {
  if (placement !== "tool-sidebar" && placement !== "vertical-banner") return;
  if (target === undefined) return { placement, target };
  if (!target || !targets[placement].includes(target)) return;
  return { ...scope, placement, target };
}

/** Bare placement fragments link to the preview's inventory row. Only
 * published targets of that placement in this locale may enter an email. */
export function adEnquiryFromHash(hash: string, targets: Targets): AdEnquiry | undefined {
  if (!hash.startsWith("#")) return;
  const [slot, target, extra] = hash.slice(1).split("/", 3);
  if (extra !== undefined) return;
  return adEnquirySelection(slot, target, targets);
}

// Use a real local page even without JavaScript. Prefer the selected tool
// when a visitor follows a rate-sheet link from a published placement.
export function toolExample(slugs: string[], choice?: AdEnquiry): string | undefined {
  if (choice?.placement === "tool-sidebar" && choice.target && slugs.includes(choice.target)) return choice.target;
  return slugs.includes("attio") ? "attio" : slugs[0];
}

// Pass only the current language's labels to the browser. The full rate sheet
// stays server-side, including copy for every other language.
export function enquiryCopy(page: AdvertisePage) {
  return {
    labels: page.draftFields,
    "tool-sidebar": page.placements["tool-sidebar"].name,
    "vertical-banner": page.placements["vertical-banner"].name,
  };
}

/** Both ways to contact us use the same validated selection and localized text. */
export function adEnquiryDraft(enquiry: AdEnquiry | undefined, copy: ReturnType<typeof enquiryCopy>) {
  const subject = enquiry
    ? `Ad placement — ${enquiry.placement}${enquiry.target ? ` (${enquiry.target})` : ""}`
    : "Ad placement enquiry";
  // A format-only link implies neither site-wide coverage nor a preferred
  // language. The sender fills in the blanks in their own mail app.
  const [placement, pages, languages, firstDay, lastDay] = copy.labels;
  const body = [
    `${placement} ${enquiry ? copy[enquiry.placement] : "____"}`,
    `${pages} ${enquiry?.target ?? "____"}`,
    `${languages} ${enquiry?.language ?? "____"}`,
    `${firstDay} ${enquiry?.month?.first ?? "____"}`,
    `${lastDay} ${enquiry?.month?.last ?? "____"}`,
  ].join("\r\n");
  const mailto = `mailto:${ADS_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailto };
}

export function adEnquiryMailto(enquiry: AdEnquiry | undefined, copy: ReturnType<typeof enquiryCopy>): string {
  return adEnquiryDraft(enquiry, copy).mailto;
}

/** Rate-sheet only. Keep the site-wide controls independent of ad scripts. */
export async function copyAdAddress(button: HTMLButtonElement, win: Window): Promise<void> {
  if (button.disabled) return;
  button.disabled = true;
  const { placement, copySuccess, copyError } = button.dataset;
  const status = button.parentElement?.querySelector<HTMLElement>("[data-copy-status]");
  try {
    await win.navigator.clipboard.writeText(ADS_CONTACT_EMAIL);
    if (status) status.textContent = copySuccess ?? "";
  } catch {
    if (status) status.textContent = copyError ?? "";
    return;
  } finally {
    button.disabled = false;
  }
  try {
    win.ooligoTrack?.("ad_enquiry", { placement, action: "copy", locale: win.document.documentElement.lang });
  } catch { /* blocked analytics cannot invalidate a successful copy */ }
}
