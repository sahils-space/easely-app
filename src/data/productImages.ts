/**
 * Studio-quality inline SVG data-URI product image generator.
 * Guarantees zero broken images offline, in PWA, and in Capacitor builds,
 * while rendering crisp, distinct product visuals per item & angle.
 */

interface SvgImageOptions {
  title: string;
  subtitle: string;
  bg1: string;
  bg2: string;
  accent: string;
  emoji: string;
  badge?: string;
  angle?: "front" | "detail" | "pack";
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function createProductSvg(opts: SvgImageOptions): string {
  const title = escapeXml(opts.title.slice(0, 26));
  const subtitle = escapeXml(opts.subtitle.slice(0, 30));
  const badge = opts.badge ? escapeXml(opts.badge) : "";
  const angle = opts.angle ?? "front";

  const transform =
    angle === "detail"
      ? "translate(18, -8) scale(1.06)"
      : angle === "pack"
        ? "translate(-12, 8) scale(0.95)"
        : "translate(0, 0) scale(1)";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${opts.bg1}"/>
      <stop offset="100%" stop-color="${opts.bg2}"/>
    </linearGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#111827" flood-opacity="0.12"/>
    </filter>
  </defs>
  <rect width="600" height="600" rx="28" fill="url(#g)"/>
  <circle cx="490" cy="110" r="90" fill="${opts.accent}" opacity="0.10"/>
  <circle cx="110" cy="490" r="110" fill="${opts.accent}" opacity="0.08"/>
  <g transform="${transform}" filter="url(#sh)">
    <rect x="135" y="105" width="330" height="330" rx="44" fill="#FFFFFF"/>
    <rect x="155" y="125" width="290" height="290" rx="34" fill="${opts.bg1}" opacity="0.55"/>
    <text x="300" y="295" text-anchor="middle" font-size="136">${opts.emoji}</text>
  </g>
  ${
    badge
      ? `<rect x="38" y="38" width="160" height="40" rx="20" fill="${opts.accent}"/>
         <text x="118" y="64" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700">${badge}</text>`
      : ""
  }
  <text x="300" y="492" text-anchor="middle" fill="#111827" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700">${title}</text>
  <text x="300" y="530" text-anchor="middle" fill="#4B5563" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="500">${subtitle}</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildProductGallery(opts: Omit<SvgImageOptions, "angle">): string[] {
  return [
    createProductSvg({ ...opts, angle: "front" }),
    createProductSvg({ ...opts, angle: "detail", badge: "CLOSE-UP" }),
    createProductSvg({ ...opts, angle: "pack", badge: "ORIGINAL PACK" }),
  ];
}
