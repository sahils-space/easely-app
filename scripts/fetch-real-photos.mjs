import fs from "node:fs";
import path from "node:path";

const outDir = path.join(process.cwd(), "public", "images", "products");
fs.mkdirSync(outDir, { recursive: true });

const items = [
  ["prod-1", "milk carton bottle"],
  ["prod-2", "red delicious apples"],
  ["prod-3", "wheat flour bag"],
  ["prod-4", "basmati rice"],
  ["prod-5", "sunflower cooking oil bottle"],
  ["prod-6", "wireless earbuds charging case"],
  ["prod-7", "smartwatch"],
  ["prod-8", "usb wall charger"],
  ["prod-9", "usb c cable"],
  ["prod-10", "smartphone stand"],
  ["prod-11", "cotton t-shirt"],
  ["prod-12", "running sneakers shoes"],
  ["prod-13", "indian kurti dress"],
  ["prod-14", "ankle socks"],
  ["prod-15", "paperback book"],
  ["prod-16", "spiral notebook"],
  ["prod-17", "rollerball pen"],
  ["prod-18", "textbook"],
  ["prod-19", "pressure cooker"],
  ["prod-20", "thermos steel water bottle"],
  ["prod-21", "plastic food storage container"],
  ["prod-22", "electric kettle"],
  ["prod-23", "microfiber cloth"],
  ["prod-24", "facial cleanser bottle"],
  ["prod-25", "sunscreen lotion bottle"],
  ["prod-26", "shampoo bottle"],
  ["prod-27", "toothpaste tube"],
  ["prod-28", "potato chips bag"],
  ["prod-29", "milk chocolate bar"],
  ["prod-30", "instant coffee jar"],
  ["prod-31", "mango juice"],
  ["prod-32", "bhujia sev snack"],
  ["prod-33", "yoga mat"],
  ["prod-34", "soccer ball football"],
  ["prod-35", "chess board"],
  ["prod-36", "rubiks cube"],
];

async function fetchWikimedia(id, query) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=600&format=json&origin=*`;

  const res = await fetch(api, {
    headers: { "User-Agent": "OmniMartDev/1.0 (https://omnimart.example)" },
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {});
  const candidate = pages.find((p) => {
    const mime = p?.imageinfo?.[0]?.mime ?? "";
    return mime === "image/jpeg" || mime === "image/png" || mime === "image/webp";
  });

  const info = candidate?.imageinfo?.[0];
  const imgUrl = info?.thumburl || info?.url;
  if (!imgUrl) throw new Error(`No raster photo for ${query}`);

  const imgRes = await fetch(imgUrl, {
    headers: { "User-Agent": "OmniMartDev/1.0 (https://omnimart.example)" },
  });
  if (!imgRes.ok) throw new Error(`Image ${imgRes.status}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (buf.length < 3000) throw new Error(`Too small: ${buf.length}`);

  const ext = info.mime === "image/png" ? "png" : "jpg";
  const dest = path.join(outDir, `${id}.${ext}`);
  fs.writeFileSync(dest, buf);
  return { id, ext, bytes: buf.length };
}

let ok = 0;
const manifest = {};
for (const [id, query] of items) {
  try {
    const res = await fetchWikimedia(id, query);
    ok++;
    manifest[id] = `/images/products/${res.id}.${res.ext}`;
    console.log(`OK ${res.id}.${res.ext} (${Math.round(res.bytes / 1024)} KB)`);
  } catch (err) {
    console.error(`ERR ${id} (${query}):`, err.message);
  }
}
fs.writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2)
);
console.log(`Downloaded ${ok}/${items.length} real product photos.`);
