import fs from "fs";
import path from "path";
import { seed } from "./seed";

const file = path.join(process.cwd(), "data", "site.json");

function ensure() {
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(seed, null, 2));
  }
}

export function readSite() {
  ensure();
  const raw = fs.readFileSync(file, "utf8");
  return JSON.parse(raw);
}

export function writeSite(data) {
  ensure();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

export function toPublic(site) {
  const next = structuredClone(site);
  delete next.inquiries;
  next.gallery = (next.gallery || []).filter((item) => item.visible !== false);
  next.lots = (next.lots || []).filter((item) => item.visible !== false);
  return next;
}

export function removeOrphanUploads(previous, next) {
  const blob = JSON.stringify(next);
  const uploadsRoot = path.join(process.cwd(), "public", "uploads");
  for (const item of previous.gallery || []) {
    const src = item?.src || "";
    if (!src.startsWith("/uploads/")) continue;
    if (blob.includes(src)) continue;
    const abs = path.normalize(path.join(process.cwd(), "public", src));
    if (!abs.startsWith(uploadsRoot)) continue;
    fs.unlink(abs, () => {});
  }
}
