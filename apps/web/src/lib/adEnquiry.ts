import type { AdPlacementId } from "./ads";
import type { AdvertisePage } from "./advertiseStrings";

/** Where advertising enquiries go. Not an editorial channel — see contact.ts. */
export const ADS_CONTACT_EMAIL = "contact@ooligo.com" as const;

type AdEnquiry = { placement: AdPlacementId; target?: string };

/** Bare placement fragments link to the preview's inventory row. Only
 * published targets of that placement in this locale may enter an email. */
export function adEnquiryFromHash(
  hash: string,
  targets: Record<AdPlacementId, string[]>,
): AdEnquiry | undefined {
  const [slot, target, extra] = hash.split("/", 3);
  if (slot !== "#tool-sidebar" && slot !== "#vertical-banner") return;
  const placement = slot === "#tool-sidebar" ? "tool-sidebar" : "vertical-banner";
  if (extra !== undefined || target === "") return;
  if (target !== undefined && !targets[placement].includes(target)) return;
  return { placement, target };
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
    `${languages} ____`,
    `${firstDay} ____`,
    `${lastDay} ____`,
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
