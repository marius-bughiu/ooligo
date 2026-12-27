import type { AdPlacementId } from "./ads";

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

export function adEnquiryMailto(enquiry?: AdEnquiry): string {
  const subject = enquiry
    ? `Ad placement — ${enquiry.placement} (${enquiry.target ?? "run-of-site"})`
    : "Ad placement enquiry";
  return `mailto:${ADS_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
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
