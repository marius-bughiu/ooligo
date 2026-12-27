import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Astro generates ZIPs from public/artifacts before rendering. An old ZIP
 * can outlive a removed source folder in a local checkout. */
export function workflowZipUrl(slug: string, root = process.cwd()): string | undefined {
  const directory = join(root, "public", "artifacts", slug);
  if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) return;
  const zip = statSync(directory + ".zip", { throwIfNoEntry: false });
  if (zip?.isFile() && zip.size > 0 && readdirSync(directory).length) return `/artifacts/${slug}.zip`;
}
