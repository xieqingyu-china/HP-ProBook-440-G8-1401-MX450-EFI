import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
const sharp = (await import(process.env.SHARP_MODULE || "sharp")).default;

const root = path.resolve(import.meta.dirname, "..");
const assets = path.join(root, "docs", "assets");
const product = await readFile(path.join(assets, "hp-probook-product-visual.png"));
const mark = await readFile(path.join(assets, "studio-mark-dark.svg"));

const productCard = await sharp(product)
  .resize(560, 520, { fit: "cover", position: "centre" })
  .composite([
    {
      input: Buffer.from(
        '<svg width="560" height="520" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="558" height="518" rx="24" fill="none" stroke="#D8E4EF" stroke-width="2"/></svg>'
      )
    }
  ])
  .png()
  .toBuffer();

const markData = ["data", ":image/svg+xml;base64,", mark.toString("base64")].join("");
const productData = ["data", ":image/png;base64,", productCard.toString("base64")].join("");

const font = "'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','Source Han Sans SC',sans-serif";
const mono = "'Cascadia Code','SFMono-Regular','Consolas','Liberation Mono',monospace";

const overlay = Buffer.from(`<svg width="2048" height="640" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.62" stop-color="#F8FBFE"/>
      <stop offset="1" stop-color="#EEF6FC"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#E7F0F7" stroke-width="1"/>
    </pattern>
    <filter id="shadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="22" flood-color="#345B81" flood-opacity="0.11"/>
    </filter>
    <clipPath id="productClip"><rect x="1418" y="60" width="560" height="520" rx="26"/></clipPath>
  </defs>
  <rect width="2048" height="640" fill="url(#bg)"/>
  <rect width="2048" height="640" fill="url(#grid)"/>
  <rect width="2048" height="8" fill="#2F70B7"/>
  <circle cx="1780" cy="110" r="260" fill="#DDF1FC" opacity="0.6"/>
  <path d="M1338 62V578" stroke="#D7E4EF" stroke-width="2"/>

  <image x="126" y="176" width="132" height="148" href="${markData}" xlink:href="${markData}"/>
  <text x="282" y="206" fill="#2F70B7" font-family="${mono}" font-size="16" font-weight="700" letter-spacing="2.2">XIEQINGYU PROGRAM STUDIO</text>
  <text x="282" y="261" fill="#10243A" font-family="${font}" font-size="38" font-weight="800">谢清宇工作室</text>
  <text x="282" y="300" fill="#647D94" font-family="${font}" font-size="18">产品工程 · 本地 AI · 系统适配 · 互动内容</text>

  <text x="126" y="408" fill="#0F2740" font-family="${font}" font-size="64" font-weight="800">HP ProBook 440 G8</text>
  <text x="126" y="462" fill="#2F70B7" font-family="${font}" font-size="29" font-weight="700">1401 / NullMoth MX450 实机适配记录</text>

  <rect x="126" y="500" width="224" height="46" rx="23" fill="#EAF4FC" stroke="#CEE3F2"/>
  <text x="238" y="530" fill="#245A8B" text-anchor="middle" font-family="${mono}" font-size="16" font-weight="700">macOS 15.8.3</text>
  <rect x="366" y="500" width="204" height="46" rx="23" fill="#EAF4FC" stroke="#CEE3F2"/>
  <text x="468" y="530" fill="#245A8B" text-anchor="middle" font-family="${mono}" font-size="16" font-weight="700">OpenCore DBG-109</text>
  <rect x="586" y="500" width="238" height="46" rx="23" fill="#EAF4FC" stroke="#CEE3F2"/>
  <text x="705" y="530" fill="#245A8B" text-anchor="middle" font-family="${mono}" font-size="16" font-weight="700">MX450 · 10DE:1F97</text>

  <text x="126" y="594" fill="#73879A" font-family="${font}" font-size="16">社区 macOS 兼容性研究 · 非 HP / NVIDIA 官方支持</text>

  <g filter="url(#shadow)">
    <rect x="1408" y="50" width="580" height="540" rx="32" fill="#FFFFFF" stroke="#D8E4EF"/>
    <image x="1418" y="60" width="560" height="520" href="${productData}" xlink:href="${productData}" clip-path="url(#productClip)"/>
  </g>
  <rect x="1452" y="500" width="252" height="42" rx="21" fill="#FFFFFF" fill-opacity="0.92" stroke="#D7E5F0"/>
  <text x="1578" y="527" fill="#2B4E6C" text-anchor="middle" font-family="${mono}" font-size="15" font-weight="700">FIELD REPORT / 2026.12.02</text>
</svg>`);

await mkdir(assets, { recursive: true });
const output = path.join(assets, "hp-probook-440g8-studio-collaboration.png");
await sharp({
  create: { width: 2048, height: 640, channels: 4, background: "#FFFFFF" }
})
  .composite([{ input: overlay }])
  .png({ compressionLevel: 9 })
  .toFile(output);

console.log(output);
