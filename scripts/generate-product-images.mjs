import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "images", "products");
fs.mkdirSync(outDir, { recursive: true });

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function wrapSvg({ bg1, bg2, accent, shape, label, sublabel }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="spot" cx="50%" cy="44%" r="48%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.14"/>
    </filter>
  </defs>
  <rect width="600" height="600" rx="32" fill="url(#bg)"/>
  <circle cx="300" cy="270" r="240" fill="url(#spot)"/>
  <ellipse cx="300" cy="458" rx="145" ry="20" fill="#0F172A" opacity="0.08"/>
  <g filter="url(#drop)">
    ${shape(accent)}
  </g>
  <text x="300" y="518" text-anchor="middle" fill="#111827" font-family="system-ui,-apple-system,sans-serif" font-size="24" font-weight="800">${esc(label)}</text>
  <text x="300" y="548" text-anchor="middle" fill="#4B5563" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="600">${esc(sublabel)}</text>
</svg>`;
}

const shapes = {
  milk: (a) => `
    <path d="M220 150 L300 105 L380 150 L380 430 Q380 442 368 442 L232 442 Q220 442 220 430 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="4"/>
    <path d="M220 150 L380 150 L355 118 L245 118 Z" fill="#E2E8F0"/>
    <rect x="278" y="96" width="44" height="18" rx="6" fill="#0EA5E9"/>
    <rect x="236" y="210" width="128" height="130" rx="18" fill="${a}"/>
    <circle cx="300" cy="260" r="30" fill="#FFFFFF" opacity="0.95"/>
    <text x="300" y="270" text-anchor="middle" fill="${a}" font-family="system-ui,sans-serif" font-size="22" font-weight="900">A+</text>
    <text x="300" y="320" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="18" font-weight="800">TAZAA MILK</text>`,
  apple: () => `
    <path d="M250 185 C195 185 165 240 175 315 C185 385 235 435 280 432 C292 430 296 422 300 422 C304 422 308 430 320 432 C365 435 415 385 425 315 C435 240 405 185 350 185 C325 185 312 198 300 198 C288 198 275 185 250 185 Z" fill="#DC2626"/>
    <path d="M225 220 C205 245 202 290 212 325" stroke="#FCA5A5" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.6"/>
    <path d="M300 198 Q305 145 328 130" stroke="#78350F" stroke-width="10" stroke-linecap="round" fill="none"/>
    <path d="M308 158 Q355 135 370 165 Q340 188 308 158 Z" fill="#16A34A"/>`,
  sack: (a) => `
    <path d="M205 155 Q300 130 395 155 L415 415 Q415 442 385 442 L215 442 Q185 442 185 415 Z" fill="#FEF3C7" stroke="#D97706" stroke-width="4"/>
    <rect x="215" y="210" width="170" height="160" rx="20" fill="${a}"/>
    <circle cx="300" cy="272" r="36" fill="#FFFFFF"/>
    <path d="M286 286 L300 248 L314 286 Z" fill="${a}"/>
    <text x="300" y="344" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="20" font-weight="800">WHOLE GRAIN</text>`,
  bottle: (a) => `
    <rect x="272" y="102" width="56" height="32" rx="8" fill="${a}"/>
    <path d="M275 134 L325 134 L365 205 L365 425 Q365 442 348 442 L252 442 Q235 442 235 425 L235 205 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="4"/>
    <rect x="248" y="230" width="104" height="145" rx="16" fill="${a}"/>
    <circle cx="300" cy="295" r="28" fill="#FFFFFF" opacity="0.9"/>
    <rect x="260" y="336" width="80" height="10" rx="5" fill="#FFFFFF" opacity="0.8"/>`,
  earbuds: (a) => `
    <rect x="190" y="185" width="220" height="215" rx="56" fill="#1E293B"/>
    <rect x="204" y="198" width="192" height="90" rx="44" fill="#334155"/>
    <line x1="190" y1="286" x2="410" y2="286" stroke="#0F172A" stroke-width="5"/>
    <circle cx="300" cy="340" r="7" fill="#22C55E"/>
    <circle cx="245" cy="185" r="32" fill="${a}"/>
    <rect x="234" y="185" width="22" height="58" rx="11" fill="${a}"/>
    <circle cx="355" cy="185" r="32" fill="${a}"/>
    <rect x="344" y="185" width="22" height="58" rx="11" fill="${a}"/>`,
  watch: (a) => `
    <rect x="260" y="105" width="80" height="390" rx="22" fill="#334155"/>
    <rect x="210" y="165" width="180" height="210" rx="44" fill="#0F172A" stroke="#94A3B8" stroke-width="6"/>
    <rect x="226" y="181" width="148" height="178" rx="34" fill="#1E293B"/>
    <circle cx="300" cy="270" r="52" fill="none" stroke="${a}" stroke-width="10"/>
    <text x="300" y="278" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="26" font-weight="800">10:09</text>
    <rect x="390" y="242" width="12" height="44" rx="5" fill="#64748B"/>`,
  charger: (a) => `
    <rect x="235" y="120" width="24" height="50" rx="6" fill="#94A3B8"/>
    <rect x="341" y="120" width="24" height="50" rx="6" fill="#94A3B8"/>
    <rect x="200" y="166" width="200" height="245" rx="32" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="5"/>
    <rect x="232" y="220" width="136" height="40" rx="12" fill="${a}"/>
    <text x="300" y="246" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="18" font-weight="800">65W GaN</text>
    <rect x="255" y="300" width="38" height="16" rx="8" fill="#0F172A"/>
    <rect x="307" y="300" width="38" height="16" rx="8" fill="#0F172A"/>`,
  cable: (a) => `
    <circle cx="300" cy="280" r="115" fill="none" stroke="${a}" stroke-width="22"/>
    <circle cx="300" cy="280" r="88" fill="none" stroke="#1E293B" stroke-width="10"/>
    <rect x="242" y="120" width="36" height="65" rx="8" fill="#475569"/>
    <rect x="322" y="120" width="36" height="65" rx="8" fill="#475569"/>
    <rect x="250" y="96" width="20" height="26" rx="4" fill="#CBD5E1"/>
    <rect x="330" y="96" width="20" height="26" rx="4" fill="#CBD5E1"/>`,
  tshirt: (a) => `
    <path d="M210 140 L260 125 Q300 155 340 125 L390 140 L455 215 L410 260 L380 225 L380 435 L220 435 L220 225 L190 260 L145 215 Z" fill="${a}"/>
    <path d="M260 125 Q300 165 340 125" fill="none" stroke="#FFFFFF" stroke-width="6" opacity="0.5"/>
    <rect x="260" y="240" width="80" height="16" rx="8" fill="#FFFFFF" opacity="0.25"/>`,
  shoe: (a) => `
    <path d="M145 340 Q150 265 215 245 L270 190 L355 245 Q435 265 455 320 L455 360 L145 360 Z" fill="${a}"/>
    <path d="M135 352 L465 352 Q470 385 435 392 L155 392 Q130 390 135 352 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="4"/>
    <line x1="255" y1="225" x2="295" y2="250" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>
    <line x1="238" y1="245" x2="278" y2="270" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`,
  book: (a) => `
    <rect x="195" y="115" width="215" height="325" rx="18" fill="${a}"/>
    <rect x="195" y="115" width="32" height="325" rx="8" fill="#0F172A" opacity="0.25"/>
    <rect x="245" y="160" width="135" height="120" rx="12" fill="#FFFFFF" opacity="0.92"/>
    <rect x="265" y="190" width="95" height="14" rx="7" fill="${a}"/>
    <rect x="265" y="218" width="70" height="10" rx="5" fill="#64748B"/>
    <rect x="255" y="340" width="115" height="12" rx="6" fill="#FFFFFF" opacity="0.7"/>`,
  cooker: (a) => `
    <rect x="180" y="220" width="230" height="185" rx="28" fill="#CBD5E1" stroke="#64748B" stroke-width="5"/>
    <rect x="165" y="200" width="260" height="28" rx="14" fill="#475569"/>
    <rect x="405" y="230" width="75" height="24" rx="12" fill="#1E293B"/>
    <rect x="284" y="165" width="32" height="36" rx="8" fill="${a}"/>
    <rect x="215" y="275" width="160" height="70" rx="12" fill="#FFFFFF" opacity="0.6"/>`,
  flask: (a) => `
    <rect x="262" y="102" width="76" height="44" rx="10" fill="#1E293B"/>
    <rect x="240" y="146" width="120" height="295" rx="34" fill="${a}"/>
    <rect x="256" y="170" width="20" height="245" rx="10" fill="#FFFFFF" opacity="0.25"/>
    <rect x="255" y="265" width="90" height="38" rx="10" fill="#FFFFFF" opacity="0.9"/>`,
  kettle: (a) => `
    <path d="M210 175 L370 175 L395 405 Q395 425 375 425 L205 425 Q185 425 185 405 Z" fill="#E2E8F0" stroke="#64748B" stroke-width="5"/>
    <path d="M375 215 Q445 225 445 305 Q445 375 388 380" fill="none" stroke="#1E293B" stroke-width="22" stroke-linecap="round"/>
    <rect x="225" y="150" width="130" height="26" rx="10" fill="#1E293B"/>
    <rect x="175" y="422" width="230" height="22" rx="10" fill="${a}"/>`,
  chips: (a) => `
    <path d="M195 130 L405 130 L385 430 L215 430 Z" fill="${a}"/>
    <rect x="188" y="118" width="224" height="22" rx="8" fill="#FACC15"/>
    <rect x="208" y="422" width="184" height="20" rx="8" fill="#FACC15"/>
    <circle cx="300" cy="275" r="70" fill="#FFFFFF"/>
    <circle cx="300" cy="275" r="52" fill="#FDE047"/>`,
  chocolate: (a) => `
    <rect x="210" y="120" width="180" height="320" rx="22" fill="${a}"/>
    <rect x="228" y="145" width="144" height="210" rx="14" fill="#78350F"/>
    <line x1="300" y1="145" x2="300" y2="355" stroke="#451A03" stroke-width="5"/>
    <line x1="228" y1="215" x2="372" y2="215" stroke="#451A03" stroke-width="5"/>
    <line x1="228" y1="285" x2="372" y2="285" stroke="#451A03" stroke-width="5"/>`,
  ball: (a) => `
    <circle cx="300" cy="275" r="145" fill="#FFFFFF" stroke="#1E293B" stroke-width="6"/>
    <polygon points="300,215 352,252 332,315 268,315 248,252" fill="${a}"/>
    <polygon points="300,130 335,165 265,165" fill="#1E293B"/>
    <polygon points="165,245 205,220 200,280" fill="#1E293B"/>
    <polygon points="435,245 395,220 400,280" fill="#1E293B"/>`,
  cube: () => `
    <rect x="185" y="160" width="230" height="230" rx="24" fill="#111827"/>
    <rect x="198" y="173" width="64" height="64" rx="10" fill="#EF4444"/>
    <rect x="268" y="173" width="64" height="64" rx="10" fill="#3B82F6"/>
    <rect x="338" y="173" width="64" height="64" rx="10" fill="#FACC15"/>
    <rect x="198" y="243" width="64" height="64" rx="10" fill="#22C55E"/>
    <rect x="268" y="243" width="64" height="64" rx="10" fill="#FFFFFF"/>
    <rect x="338" y="243" width="64" height="64" rx="10" fill="#F97316"/>
    <rect x="198" y="313" width="64" height="64" rx="10" fill="#FACC15"/>
    <rect x="268" y="313" width="64" height="64" rx="10" fill="#EF4444"/>
    <rect x="338" y="313" width="64" height="64" rx="10" fill="#3B82F6"/>`,
  mat: (a) => `
    <rect x="155" y="210" width="290" height="140" rx="70" fill="${a}"/>
    <circle cx="375" cy="280" r="68" fill="#FFFFFF" opacity="0.22"/>
    <circle cx="375" cy="280" r="36" fill="#0F172A" opacity="0.25"/>
    <rect x="215" y="202" width="18" height="156" rx="9" fill="#1E293B"/>
    <rect x="315" y="202" width="18" height="156" rx="9" fill="#1E293B"/>`,
  chess: () => `
    <rect x="160" y="150" width="280" height="280" rx="18" fill="#78350F" stroke="#451A03" stroke-width="6"/>
    <rect x="180" y="170" width="60" height="60" fill="#FEF3C7"/>
    <rect x="240" y="170" width="60" height="60" fill="#92400E"/>
    <rect x="300" y="170" width="60" height="60" fill="#FEF3C7"/>
    <rect x="360" y="170" width="60" height="60" fill="#92400E"/>
    <rect x="180" y="230" width="60" height="60" fill="#92400E"/>
    <rect x="240" y="230" width="60" height="60" fill="#FEF3C7"/>
    <rect x="300" y="230" width="60" height="60" fill="#92400E"/>
    <rect x="360" y="230" width="60" height="60" fill="#FEF3C7"/>
    <rect x="180" y="290" width="60" height="60" fill="#FEF3C7"/>
    <rect x="240" y="290" width="60" height="60" fill="#92400E"/>
    <rect x="300" y="290" width="60" height="60" fill="#FEF3C7"/>
    <rect x="360" y="290" width="60" height="60" fill="#92400E"/>`,
};

const catalogSpecs = [
  ["prod-1", "milk", "#ECFDF5", "#D1FAE5", "#0C831F", "Amul Taaza Milk", "Homogenized Toned Dairy"],
  ["prod-2", "apple", "#FEF2F2", "#FECACA", "#DC2626", "Kashmiri Apples", "Grade-A Orchard Fresh"],
  ["prod-3", "sack", "#FEF3C7", "#FDE68A", "#D97706", "Aashirvaad Atta", "100% Whole Wheat"],
  ["prod-4", "sack", "#F3F4F6", "#E5E7EB", "#0C831F", "Daawat Basmati", "Aged Aromatic Rice"],
  ["prod-5", "bottle", "#FEF9C3", "#FDE047", "#CA8A04", "Fortune Sunlite", "Refined Sunflower Oil"],
  ["prod-6", "earbuds", "#EFF6FF", "#DBEAFE", "#2874F0", "SoundCore ANC", "40dB Wireless Earbuds"],
  ["prod-7", "watch", "#EEF2FF", "#C7D2FE", "#4F46E5", "PulseFit AMOLED", "Bluetooth Calling Watch"],
  ["prod-8", "charger", "#F3F4F6", "#D1D5DB", "#111827", "VoltCharge 65W", "GaN Dual USB-C Adapter"],
  ["prod-9", "cable", "#EFF6FF", "#BFDBFE", "#2874F0", "Braided USB-C", "60W Fast Charge Cable"],
  ["prod-10", "charger", "#F8FAFC", "#E2E8F0", "#334155", "MagStand Pro", "Foldable Aluminum Stand"],
  ["prod-11", "tshirt", "#FDF2F8", "#FCE7F3", "#DB2777", "UrbanLoom Tee", "240 GSM Combed Cotton"],
  ["prod-12", "shoe", "#EFF6FF", "#DBEAFE", "#2563EB", "AeroStride Pro", "Ultralight Running Shoes"],
  ["prod-13", "tshirt", "#FFF1F2", "#FFE4E6", "#E11D48", "NoorWeaves Kurti", "Handloom Pure Cotton"],
  ["prod-14", "tshirt", "#F3F4F6", "#E5E7EB", "#4B5563", "Ankle Socks 5x", "Combed Cotton Pack"],
  ["prod-15", "book", "#FEF3C7", "#FDE68A", "#B45309", "Atomic Habits", "James Clear • Paperback"],
  ["prod-16", "book", "#EFF6FF", "#DBEAFE", "#1D4ED8", "Classmate A4 4x", "Spiral Ruled Notebooks"],
  ["prod-17", "book", "#EEF2FF", "#E0E7FF", "#4338CA", "Uni-Ball Eye 5x", "0.5mm Fine Rollerball"],
  ["prod-18", "book", "#FEF3C7", "#FDE68A", "#92400E", "Indian Polity 7e", "Competitive Exam Guide"],
  ["prod-19", "cooker", "#F3F4F6", "#E5E7EB", "#DC2626", "Prestige Cooker", "Svachh Induction Base"],
  ["prod-20", "flask", "#ECFEFF", "#CFFAFE", "#0891B2", "Milton Flask", "24h Hot & Cold Steel"],
  ["prod-21", "bottle", "#F0FDF4", "#DCFCE7", "#16A34A", "Storage Set 6pc", "Airtight BPA-Free Jars"],
  ["prod-22", "kettle", "#F3F4F6", "#E5E7EB", "#2874F0", "QuickBoil 1.5L", "1500W Electric Kettle"],
  ["prod-23", "mat", "#EFF6FF", "#DBEAFE", "#0284C7", "Microfiber 4x", "380 GSM Lint-Free Cloth"],
  ["prod-24", "bottle", "#EFF6FF", "#DBEAFE", "#0284C7", "Cetaphil Cleanser", "Gentle Hydrating Care"],
  ["prod-25", "bottle", "#F9FAFB", "#E5E7EB", "#111827", "Minimalist SPF 50", "PA++++ Zero White Cast"],
  ["prod-26", "bottle", "#F5F3FF", "#EDE9FE", "#7C3AED", "Hyaluron Shampoo", "72H Moisture Lock"],
  ["prod-27", "bottle", "#EFF6FF", "#BFDBFE", "#DC2626", "Colgate MaxFresh", "Peppermint Twin Pack"],
  ["prod-28", "chips", "#EFF6FF", "#93C5FD", "#1D4ED8", "Lay's Masala", "Crispy Party Pack"],
  ["prod-29", "chocolate", "#F5F3FF", "#DDD6FE", "#6D28D9", "Dairy Milk Silk", "Roasted Hazelnut Bar"],
  ["prod-30", "bottle", "#FEF2F2", "#FECACA", "#991B1B", "Nescafe Classic", "100% Pure Coffee Jar"],
  ["prod-31", "bottle", "#FFF7ED", "#FED7AA", "#EA580C", "Paper Boat 6x", "Alphonso Mango Drink"],
  ["prod-32", "chips", "#FEF3C7", "#FDE047", "#B45309", "Haldiram Bhujia", "Classic Crispy Sev 400g"],
  ["prod-33", "mat", "#EEF2FF", "#C7D2FE", "#4338CA", "Boldfit Yoga Mat", "6mm Anti-Slip EVA"],
  ["prod-34", "ball", "#F0FDF4", "#BBF7D0", "#15803D", "Nivia Football", "Size 5 All-Weather"],
  ["prod-35", "chess", "#F3F4F6", "#D1D5DB", "#111827", "Magnetic Chess", "12-inch Folding Board"],
  ["prod-36", "cube", "#FFF7ED", "#FED7AA", "#EA580C", "Speed Cube 3x3", "Stickerless Puzzle"],
];

for (const [id, shapeKey, bg1, bg2, accent, label, sublabel] of catalogSpecs) {
  const svg = wrapSvg({
    bg1,
    bg2,
    accent,
    shape: shapes[shapeKey],
    label,
    sublabel,
  });
  fs.writeFileSync(path.join(outDir, `${id}.svg`), svg, "utf8");
}

// Clean fallback SVG
fs.writeFileSync(
  path.join(outDir, "fallback.svg"),
  wrapSvg({
    bg1: "#F4F6F8",
    bg2: "#E5E7EB",
    accent: "#0C831F",
    shape: shapes.sack,
    label: "OmniMart Product",
    sublabel: "Quality Assured",
  }),
  "utf8"
);

console.log(`Generated ${catalogSpecs.length + 1} studio product images in ${outDir}`);
