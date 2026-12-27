import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sax from "sax";
import { AD_PLACEMENTS, type AdCreative } from "../src/lib/ads.ts";

// Accept plain vector artwork only. Reject active content and references
// before handing the bytes to the image decoder. Never fetch resources.
function checkSvg(data: Buffer) {
  const xml = sax.parser(true);
  const reject = () => { throw new Error("Expected a static SVG"); };
  xml.ondoctype = xml.onsgmldeclaration = reject;
  xml.onprocessinginstruction = ({ name, body }) => {
    if (name !== "xml" || (/encoding/i.test(body) && !/encoding=["']utf-8["']/i.test(body))) reject();
  };
  let root = true;
  xml.onopentag = ({ name, attributes }) => {
    if (root && (name !== "svg" || attributes.xmlns !== "http://www.w3.org/2000/svg")) reject();
    root = false;
    if (!/^(svg|g|path|circle|ellipse|line|rect|polyline|polygon|text|tspan|title|desc|defs|clipPath|linearGradient|radialGradient|stop)$/.test(name)) {
      reject();
    }
    for (const [key, value] of Object.entries(attributes)) {
      if (/^(on|style$|href$)|:/i.test(key) || /\\|\/\*|url\s*\((?!#[\w-]+\))/i.test(value)) reject();
    }
  };
  xml.write(new TextDecoder("utf-8", { fatal: true }).decode(data)).close();
}

export async function checkImage(entry: AdCreative, number: number, directory: string) {
  const { width, height } = AD_PLACEMENTS[entry.placement];
  const size = `${2 * width}×${2 * height}`;
  const name = entry.src.slice("/ads/".length);
  const file = join(directory, name);
  const format = name.split(".").pop()!.replace(/^jpg$/, "jpeg");
  const prefix = `Booking #${number} src`;
  if (!lstatSync(directory, { throwIfNoEntry: false })?.isDirectory() || !readdirSync(directory).includes(name)) {
    throw new Error(`${prefix}: expected a local file in public/ads`);
  }
  const info = lstatSync(file);
  if (!info.isFile()) throw new Error(`${prefix}: expected a local file, no symlinks`);
  if (!info.size || info.size >= 150_000) throw new Error(`${prefix}: expected 1–149999 bytes`);

  try {
    const data = readFileSync(file);
    if (format === "svg") checkSvg(data);
    if (format === "png") {
      if (data.readUInt32BE(0) !== 0x89504e47) throw new Error();
      // Sharp shows only the first frame of APNG. Look for its animation
      // control chunk at a chunk boundary, never inside compressed pixels.
      for (let offset = 8; offset < data.length; offset += 12 + data.readUInt32BE(offset)) {
        if (data.toString("latin1", offset + 4, offset + 8) === "acTL") throw new Error();
      }
    }
    if (format === "jpeg" && data.readUInt16BE(0) !== 0xffd8) throw new Error();

    const { default: sharp } = await import("sharp");
    const image = sharp(data, { limitInputPixels: 4 * width * height });
    const meta = await image.metadata();
    if (meta.format !== format || meta.width !== 2 * width || meta.height !== 2 * height) throw new Error();
    await image.raw().toBuffer(); // Headers alone don't prove the pixels decode.
  } catch {
    throw new Error(`${prefix}: expected a static, decodable ${size} ${format}`);
  }
}
