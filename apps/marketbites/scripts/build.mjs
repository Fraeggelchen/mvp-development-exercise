import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { build, transform } from "esbuild";
import sharp from "sharp";

const variant = process.argv[2] || "core";
if (!["core", "learning"].includes(variant) || process.argv.length > 3)
  throw new Error("Usage: node scripts/build.mjs [core|learning]");

await mkdir("generated/media", { recursive: true });
const imported = JSON.parse(await readFile("data/stands.json", "utf8"));
// The supplied CSV has no quoted fields; join by stand number, never by name.
const coordinates = new Map(
  (await readFile("data/booth-coordinates.csv", "utf8")).trim().split(/\r?\n/).slice(1).map((line) => {
    const [number, , , lat, lng, status] = line.split(",");
    const latitude = Number(lat), longitude = Number(lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180)
      throw new Error(`Invalid coordinates for stand ${number}`);
    return [String(Number(number)), { latitude, longitude, approximate: status === "best_guess" }];
  }),
);
// Directory snapshot and map CSV use different numbers for these named stands.
// Keep directory numbers intact; map these explicitly rather than fuzzy-matching names.
const coordinateNumberOverrides = {
  "bonnes-frittes": "152", // Kaminstube Feuerzangenbowle / Feuerzangenbowle spezial — Barth
  "kaminstube-waldhuette": "156", // directory: 155
  "weihnachtspyramide": "128", // Markmann; directory: 126
};
const media = {};
const font = await readFile(
  "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2",
);
const hash = (value) =>
  createHash("sha256").update(value).digest("hex").slice(0, 16);
const fontPath = `/assets/poster-${hash(font)}.woff2`;
media[fontPath] = font.toString("base64");
async function optimize(image, width, quality) {
  const input = await readFile("public" + image.localPath);
  const key = hash(
    Buffer.concat([input, Buffer.from(`webp-${width}-${quality}-v1`)]),
  );
  const output = `generated/media/${key}.webp`;
  let buffer;
  try {
    buffer = await readFile(output);
  } catch {
    buffer = await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toBuffer();
    await writeFile(output, buffer);
  }
  const path = `/media/${hash(buffer)}.webp`;
  media[path] = buffer.toString("base64");
  return path;
}
const stands = [];
for (const s of imported.stands) {
  // Gallery originals are generally much better than the directory's 225px photos.
  const photos = s.images.filter((i) => i.kind === "gallery");
  const ordered = [...photos, ...s.images.filter((i) => i.kind !== "gallery")];
  const unique = [...new Map(ordered.map((i) => [i.sourceUrl, i])).values()];
  const cover = unique[0];
  const images = [];
  for (const image of unique)
    images.push({
      url: await optimize(image, 800, 48),
      alt: image.alt || `Marktstand ${s.name}`,
      caption: image.caption || image.galleryTitle || null,
    });
  stands.push({
    id: s.id,
    name: s.name,
    area: s.location.area,
    standNumber: s.location.standNumber,
    coordinates: coordinates.get(coordinateNumberOverrides[s.id] || String(Number(s.location.standNumber))) || null,
    offer: s.offer,
    thumbnail: cover ? await optimize(cover, 480, 50) : null,
    images,
    sourceUrl: s.sourceUrl,
    website: s.links.find((l) => l.label === "Webseite") || null,
    galleryUrls: s.galleryUrls,
  });
}
await build({
  entryPoints: [`client/${variant}.tsx`],
  outfile: "generated/app.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  jsxImportSource: "preact",
  legalComments: "none",
});
const js = await readFile("generated/app.js", "utf8");
const css = (
  await transform(
    (await readFile("node_modules/leaflet/dist/leaflet.css", "utf8")) + "\n" +
    (await readFile("client/styles.css", "utf8")).replace("__FONT__", fontPath) +
    (variant === "learning" ? "\n" + await readFile("client/modules/learning.css", "utf8") : ""),
    { loader: "css", minify: true },
  )
).code;
const licenses = await readFile("THIRD_PARTY_NOTICES.txt", "utf8");
const jsPath = `/assets/app-${hash(js)}.js`,
  cssPath = `/assets/style-${hash(css)}.css`;
const html = (await readFile("client/index.html", "utf8"))
  .replace("__SCRIPT__", jsPath)
  .replace("__STYLE__", cssPath);
const imprint = (await readFile("client/impressum.html", "utf8")).replace(
  "__STYLE__",
  cssPath,
);
const privacy = (await readFile("client/datenschutz.html", "utf8"))
  .replace("__STYLE__", cssPath)
  .replace("__LEARNING_NOTICE__", variant === "learning"
    ? await readFile("client/modules/learning-privacy.html", "utf8") : "");
const assets = {
  "/": { content: html, type: "text/html; charset=utf-8" },
  "/datenschutz": { content: privacy, type: "text/html; charset=utf-8" },
  "/datenschutz/": { content: privacy, type: "text/html; charset=utf-8" },
  "/impressum": { content: imprint, type: "text/html; charset=utf-8" },
  "/impressum/": { content: imprint, type: "text/html; charset=utf-8" },
  "/licenses.txt": { content: licenses, type: "text/plain; charset=utf-8" },
  "/assets/stand-placeholder.svg": {
    content: await readFile("client/stand-placeholder.svg", "utf8"),
    type: "image/svg+xml",
  },
  [jsPath]: { content: js, type: "text/javascript; charset=utf-8" },
  [cssPath]: { content: css, type: "text/css; charset=utf-8" },
};
if (variant === "learning") {
  assets["/learning"] = { content: html, type: "text/html; charset=utf-8" };
  assets["/learning/"] = assets["/learning"];
}
await writeFile(
  "generated/assets.js",
  `export const assets=${JSON.stringify(assets)};\n`,
);
await writeFile(
  "generated/media.js",
  `export const media=${JSON.stringify(media)};\n`,
);
await writeFile(
  "generated/stands.js",
  `export const stands=${JSON.stringify(stands)};\n`,
);
const mediaBytes = Object.values(media).reduce(
  (n, s) => n + Buffer.byteLength(s, "base64"),
  0,
);
console.log(
  `Built ${stands.length} stands, ${Object.keys(media).length - 1} optimized images + local font (${(mediaBytes / 1048576).toFixed(2)} MiB); JS ${(Buffer.byteLength(js) / 1024).toFixed(1)} KiB.`,
);
// Keep the runtime entry point stable while selecting a composition at build time.
await writeFile(
  "generated/server.js",
  `export { default, AppletState } from "../src/${variant}.js";\n`,
);
console.log(`Variant: ${variant}`);
await build({
  entryPoints: ["src/index.js"],
  outfile: "generated/worker-check.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
});
const { gzipSync } = await import("node:zlib");
const worker = await readFile("generated/worker-check.js");
const compressed = gzipSync(worker).length;
console.log(
  `Worker: ${(worker.length / 1048576).toFixed(2)} MiB raw, ${(compressed / 1048576).toFixed(2)} MiB gzip.`,
);
if (compressed > 9 * 1048576)
  throw new Error("Worker exceeds conservative 9 MiB compressed budget");
