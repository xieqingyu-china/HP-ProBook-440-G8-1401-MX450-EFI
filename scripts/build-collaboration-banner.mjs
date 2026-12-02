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
const requestSize = process.env.QWEN_BANNER_SIZE || "1184x384";
const finalWidth = 2048;
const finalHeight = 640;

const [studioSource, hpLogo] = await Promise.all([
  readFile(path.join(assets, "studio-banner-white.png")),
  readFile(path.join(assets, "hp-logo-2025.svg")),
]);

const prompt = [
  "Create only an ultra-wide clean official collaboration background on a porcelain-white canvas.",
  "Use a barely perceptible cool ice-blue pearl gradient and a very faint uniform 48-pixel light-gray technical grid.",
  "Keep the full canvas empty with generous negative space and no focal object.",
  "The result must feel restrained, precise, premium and documentary rather than decorative.",
  "Do not add logos, symbols, letters, numbers, words, captions, products, icons, objects, borders, shadows, noise, or 3D effects.",
  "Clean corporate presentation background, 3.2:1 ultra-wide composition.",
].join(" ");

const negativePrompt = [
  "any text",
  "letters",
  "numbers",
  "logo",
  "wordmark",
  "icon",
  "product",
  "object",
  "title",
  "caption",
  "watermark",
  "noise",
  "clutter",
  "border",
  "shadow",
].join(", ");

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
const response = await fetch(`${serviceUrl}/v1/images/generations`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    model: "qwen-image-2.1-turbo",
    prompt,
    negative_prompt: negativePrompt,
    n: 1,
    size: requestSize,
    response_format: "b64_json",
  }),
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

// Qwen creates only the background. Reduce its contrast to a faint presentation
// texture, then composite the two official marks from source.
const veil = await sharp({
  create: {
    width: finalWidth,
    height: finalHeight,
    channels: 4,
    background: { r: 255, g: 255, b: 255, alpha: 0.99 },
  },
})
  .png()
  .toBuffer();
const studio = await sharp(studioSource)
  .trim({ background: "#ffffff", threshold: 8 })
  .resize({ width: 860 })
  .png()
  .toBuffer({ resolveWithObject: true });
const studioTop = Math.round((finalHeight - studio.info.height) / 2);
const hp = await sharp(hpLogo, { density: 300 })
  .resize(280, 280, { fit: "contain" })
  .extract({ left: 0, top: 0, width: 280, height: 277 })
  .png()
  .toBuffer();
const composition = Buffer.from(`<svg width="${finalWidth}" height="${finalHeight}" xmlns="http://www.w3.org/2000/svg">
  <path d="M1070 168V472" stroke="#D8E4EF" stroke-width="2"/>
</svg>`);
const finalBytes = await sharp(qwenComposition)
  .composite([
    { input: veil },
    { input: composition },
    { input: studio.data, left: 150, top: studioTop },
    { input: hp, left: 1425, top: 182 },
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
      mode: "text-to-image",
      requestSize,
      finalSize: `${finalWidth}x${finalHeight}`,
      upscaledAfterGeneration:
        generatedImage.width !== finalWidth ||
        generatedImage.height !== finalHeight,
      generatedSize: `${generatedImage.width}x${generatedImage.height}`,
      postprocess: "white-veil-and-exact-brand-mark-composite",
      backgroundOpacity: 0.01,
      backgroundContrast: "faint",
      exactCompositeSources: [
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
