import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function iconSvg({ rounded = true, fullBleed = false } = {}) {
  const radius = rounded ? 116 : 0;
  const bg = fullBleed
    ? `<rect width="512" height="512" fill="url(#bg)"/>`
    : `<rect width="512" height="512" rx="${radius}" fill="url(#bg)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <radialGradient id="bg" cx="28%" cy="18%" r="95%">
        <stop offset="0" stop-color="#DE6845"/>
        <stop offset="0.55" stop-color="#C84B2C"/>
        <stop offset="1" stop-color="#A93A1E"/>
      </radialGradient>
      <radialGradient id="gold" cx="35%" cy="30%" r="80%">
        <stop offset="0" stop-color="#F3CE86"/>
        <stop offset="1" stop-color="#D7A349"/>
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#5B1D0D" flood-opacity="0.28"/>
      </filter>
    </defs>
    ${bg}
    <circle cx="404" cy="108" r="122" fill="#FFFDF9" opacity="0.055"/>
    <circle cx="78" cy="440" r="144" fill="#2B0E05" opacity="0.06"/>
    <g filter="url(#soft)">
      <path d="M172 372V140h96c55 0 94 33 94 82s-39 82-94 82h-96" fill="none" stroke="#FFFDF9" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <circle cx="384" cy="366" r="29" fill="url(#gold)"/>
  </svg>`;
}

async function render(svg, size, output) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(root, output));
}

const roundedIcon = iconSvg({ rounded: true });
const fullIcon = iconSvg({ fullBleed: true });

await mkdir(path.join(root, "public/icons"), { recursive: true });
await mkdir(path.join(root, "src/app"), { recursive: true });

await render(roundedIcon, 192, "public/icons/icon-192.png");
await render(roundedIcon, 512, "public/icons/icon-512.png");
await render(fullIcon, 192, "public/icons/icon-maskable-192.png");
await render(fullIcon, 512, "public/icons/icon-maskable-512.png");
await render(fullIcon, 180, "public/icons/apple-touch-icon.png");
await render(roundedIcon, 64, "src/app/icon.png");
await render(fullIcon, 180, "src/app/apple-icon.png");

console.log("Generated PWA icons in public/icons and src/app.");
