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

function mergeSite(saved) {
  const base = structuredClone(seed);
  if (!saved || typeof saved !== "object") return base;
  const next = { ...base, ...saved };
  for (const key of ["contact", "hero", "about", "climate", "people", "headings", "footer", "statuses"]) {
    next[key] = { ...(base[key] || {}), ...(saved[key] || {}) };
  }
  for (const key of Object.keys(base.headings || {})) {
    const value = base.headings[key];
    next.headings[key] = value && typeof value === "object" ? { ...value, ...(saved.headings?.[key] || {}) } : saved.headings?.[key] ?? value;
  }
  next.process = {
    ...base.process,
    ...(saved.process || {}),
    steps: Array.isArray(saved.process?.steps) ? saved.process.steps : base.process.steps,
  };
  next.people = {
    ...base.people,
    ...(saved.people || {}),
    cards: Array.isArray(saved.people?.cards) ? saved.people.cards : base.people.cards,
  };
  next.stats = Array.isArray(saved.stats) ? saved.stats : base.stats;
  next.varieties = Array.isArray(saved.varieties) ? saved.varieties : base.varieties;
  next.lots = Array.isArray(saved.lots) ? saved.lots : base.lots;
  next.gallery = Array.isArray(saved.gallery) ? saved.gallery : base.gallery;
  next.nav = Array.isArray(saved.nav) ? saved.nav : base.nav;
  next.ticker = Array.isArray(saved.ticker) ? saved.ticker : base.ticker;
  next.categories = Array.isArray(saved.categories) ? saved.categories : base.categories;
  next.inquiries = Array.isArray(saved.inquiries) ? saved.inquiries : [];
  return next;
}

export function readSite() {
  ensure();
  const raw = fs.readFileSync(file, "utf8");
  return mergeSite(JSON.parse(raw));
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
