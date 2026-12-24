// Exports the favicons and app icons in public/ from the official Biatec Scan
// v2 app icon (src/assets/brand/scan-icon-v2-color.svg).
//
//   pnpm generate:favicons
//
// The icons are committed, so this only needs to be re-run when the icon file
// changes. Rendering uses the Chromium that Playwright installs for the e2e
// tests (`pnpm exec playwright install chromium`).
//
// Brand rules: https://www.biatec.io/branding - never redraw or recolor the
// logo; the only permitted change is dropping the rounded corners for
// apple-touch-icon.png, because iOS rounds the corners itself.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(root, "public");

const iconSvg = readFileSync(
  resolve(root, "src/assets/brand/scan-icon-v2-color.svg"),
  "utf8",
);
const squareIconSvg = iconSvg.replace(/(<rect\b[^>]*?)\srx="[^"]*"/, "$1");
if (squareIconSvg === iconSvg) {
  throw new Error("The icon's background <rect> has no rx attribute to remove");
}

const ICO_SIZES = [16, 32, 48];

async function renderPng(
  page: Page,
  svg: string,
  size: number,
): Promise<Buffer> {
  await page.setViewportSize({ width: size, height: size });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  await page.setContent(
    `<style>*{margin:0}img{display:block;width:${size}px;height:${size}px}</style><img src="${src}" alt="" />`,
  );
  // Rejects if the SVG cannot be decoded, instead of saving a blank icon.
  await page.locator("img").evaluate((img: HTMLImageElement) => img.decode());
  return page.screenshot({ type: "png", omitBackground: true });
}

/** Packs PNG images into an .ico container. */
function buildIco(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size, entry); // width
    header.writeUInt8(size, entry + 1); // height
    header.writeUInt16LE(1, entry + 4); // color planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

async function main(): Promise<void> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    const write = (name: string, data: Buffer) => {
      writeFileSync(resolve(publicDir, name), data);
      console.log(`wrote public/${name}`);
    };

    for (const [name, size] of [
      ["favicon-16x16.png", 16],
      ["favicon-32x32.png", 32],
      ["android-chrome-192x192.png", 192],
      ["android-chrome-512x512.png", 512],
    ] as const) {
      write(name, await renderPng(page, iconSvg, size));
    }
    write("apple-touch-icon.png", await renderPng(page, squareIconSvg, 180));

    const icoImages: { size: number; png: Buffer }[] = [];
    for (const size of ICO_SIZES) {
      icoImages.push({ size, png: await renderPng(page, iconSvg, size) });
    }
    write("favicon.ico", buildIco(icoImages));
  } finally {
    await browser.close();
  }
}

await main();
