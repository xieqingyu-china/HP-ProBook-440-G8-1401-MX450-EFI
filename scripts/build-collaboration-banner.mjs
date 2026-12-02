import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const sharpEntry = process.env.SHARP_MODULE
  ? path.extname(process.env.SHARP_MODULE)
    ? process.env.SHARP_MODULE
    : path.join(process.env.SHARP_MODULE, "dist", "index.mjs")
  : null;
const sharpModule = sharpEntry ? pathToFileURL(sharpEntry).href : "sharp";
const sharp = (await import(sharpModule)).default;

const root = path.resolve(import.meta.dirname, "..");
const assets = path.join(root, "docs", "assets");
const serviceUrl = (
  process.env.QWEN_IMAGE_WORKBENCH_URL || "http://127.0.0.1:8316"
).replace(/\/+$/, "");
const requestSize = process.env.QWEN_BANNER_SIZE || "1536x480";
const strength = process.env.QWEN_BANNER_STRENGTH || "0.40";
const finalWidth = 2048;
const finalHeight = 640;

const [studioSource, hpLogo] = await Promise.all([
  readFile(path.join(assets, "studio-banner-white.png")),
  readFile(path.join(assets, "hp-logo-2025.svg")),
]);

// The local Qwen image-to-image endpoint accepts raster references.
const hpReference = await sharp(hpLogo, { density: 300 })
  .resize(1000, 1000, { fit: "contain" })
  .png()
  .toBuffer();

const prompt = [
  "Create a polished horizontal co-brand collaboration lockup on a clean white background with generous margins.",
  "On the left, faithfully reproduce the supplied Xieqingyu Program Studio white banner logo, including the black abstract geometric X mark and both wordmarks \"谢清宇工作室\" and \"XIEQINGYU PROGRAM STUDIO\".",
  "The X mark must have no colored diagonal line or seam inside it; keep only the thin blue underline beneath the English wordmark.",
  "In the center, place one clean thin vertical neutral-gray divider.",
  "On the right, faithfully reproduce the supplied official HP circular hp logo in its official deep blue.",
  "Keep both logos crisp, aligned on one horizontal axis, with balanced spacing.",
  "Do not add any other text, icons, decorations, borders, gradients, or background elements.",
  "Clean flat vector-style logo sheet, 3.2:1 ultra-wide composition.",
].join(" ");

const negativePrompt = [
  "extra text",
  "misspelled Chinese",
  "warped letters",
  "duplicate logos",
  "colored diagonal line inside the studio mark",
  "stripe through X",
  "vertical stripe through text",
  "noise",
  "clutter",
  "border",
  "gradient background",
  "decorative icons",
].join(", ");

const form = new FormData();
form.append("prompt", prompt);
form.append("negative_prompt", negativePrompt);
form.append("size", requestSize);
form.append("strength", strength);
form.append(
  "image[]",
  new Blob([studioSource], { type: "image/png" }),
  "xieqingyu-program-studio-banner.png",
);
form.append(
  "image[]",
  new Blob([hpReference], { type: "image/png" }),
  "hp-logo-2025.png",
);

await mkdir(assets, { recursive: true });
const output = path.join(
  assets,
  "hp-probook-440g8-studio-collaboration.png",
);
const metadata = path.join(
  assets,
  "hp-probook-440g8-studio-collaboration.json",
);

const started = Date.now();
const response = await fetch(`${serviceUrl}/api/generate`, {
  method: "POST",
  body: form,
});
const body = await response.json().catch(async () => ({
  error: { message: await response.text() },
}));
if (!response.ok) {
  throw new Error(`Local Qwen request failed: HTTP ${response.status}: ${JSON.stringify(body)}`);
}

let bytes;
if (body.image?.url) {
  const imageResponse = await fetch(new URL(body.image.url, serviceUrl));
  if (!imageResponse.ok) {
    throw new Error(`Could not download local Qwen output: HTTP ${imageResponse.status}`);
  }
  bytes = Buffer.from(await imageResponse.arrayBuffer());
} else {
  const base64 =
    body.data?.[0]?.b64_json ??
    body.images?.[0]?.b64_json ??
    body.images?.[0] ??
    body.image;
  if (typeof base64 !== "string") {
    throw new Error(`Local Qwen response contained no image: ${JSON.stringify(body).slice(0, 1000)}`);
  }
  bytes = Buffer.from(
    base64.replace(/^data:image\/png;base64,/, ""),
    "base64",
  );
}

const generatedImage = await sharp(bytes).metadata();
if (generatedImage.format !== "png") {
  throw new Error(
    `Unexpected local Qwen output: ${generatedImage.format} ${generatedImage.width}x${generatedImage.height}`,
  );
}

const qwenComposition =
  generatedImage.width === finalWidth && generatedImage.height === finalHeight
    ? bytes
    : await sharp(bytes)
        .resize(finalWidth, finalHeight, {
          fit: "cover",
          position: "centre",
        })
        .png({ compressionLevel: 9 })
        .toBuffer();

// Qwen owns the composition; restore the two official marks from source files so
// the product names and corporate trademarks cannot acquire generated misspellings.
const studio = await sharp(studioSource)
  .trim({ background: "#ffffff", threshold: 8 })
  .resize({ width: 880 })
  .png()
  .toBuffer({ resolveWithObject: true });
const studioTop = Math.round((finalHeight - studio.info.height) / 2);
const hp = await sharp(hpLogo, { density: 300 })
  .resize(310, 310, { fit: "contain" })
  .png()
  .toBuffer();
const cleanup = Buffer.from(`<svg width="${finalWidth}" height="${finalHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect x="80" y="120" width="920" height="400" fill="#FAFBFC"/>
  <rect x="1090" y="120" width="840" height="400" fill="#FAFBFC"/>
  <path d="M1034 166V474" stroke="#D8E4EF" stroke-width="2"/>
</svg>`);
const finalBytes = await sharp(qwenComposition)
  .composite([
    { input: cleanup },
    { input: studio.data, left: 120, top: studioTop },
    { input: hp, left: 1245, top: 165 },
  ])
  .png({ compressionLevel: 9 })
  .toBuffer();

await writeFile(output, finalBytes);
await writeFile(
  metadata,
  `${JSON.stringify(
    {
      generator: "qwen-image-2.1-turbo",
      execution: "local",
      serviceUrl,
      mode: "image-to-image",
      requestSize,
      finalSize: `${finalWidth}x${finalHeight}`,
      upscaledAfterGeneration:
        generatedImage.width !== finalWidth ||
        generatedImage.height !== finalHeight,
      generatedSize: `${generatedImage.width}x${generatedImage.height}`,
      postprocess: "official-logo-cleanup",
      strength: Number(strength),
      referenceImages: [
        "docs/assets/studio-banner-white.png",
        "docs/assets/hp-logo-2025.svg",
      ],
      prompt,
      negativePrompt,
      createdAt: new Date().toISOString(),
      elapsedSeconds: Number(((Date.now() - started) / 1000).toFixed(1)),
      output: "docs/assets/hp-probook-440g8-studio-collaboration.png",
      sha256: createHash("sha256").update(finalBytes).digest("hex"),
    },
    null,
    2,
  )}\n`,
  "utf8",
);

console.log(
  JSON.stringify(
    {
      output,
      bytes: finalBytes.length,
      requestSize,
      generatedSize: `${generatedImage.width}x${generatedImage.height}`,
      finalSize: `${finalWidth}x${finalHeight}`,
      elapsedSeconds: Number(((Date.now() - started) / 1000).toFixed(1)),
    },
    null,
    2,
  ),
);
