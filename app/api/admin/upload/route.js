import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { isAdmin } from "../../../../lib/auth";

export const dynamic = "force-dynamic";

const TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const form = await request.formData();
  const files = form.getAll("files").filter((item) => item && typeof item === "object" && "arrayBuffer" in item);
  if (!files.length) {
    return NextResponse.json({ error: "empty" }, { status: 400 });
  }

  const dir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  const items = [];

  for (const file of files) {
    const ext = TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ error: "type" }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "size" }, { status: 400 });
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const filename = `${id}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(dir, filename), buffer);
    items.push({
      id,
      src: `/uploads/${filename}`,
      featured: false,
      visible: true,
      category: "finca",
      caption: { es: "", en: "" },
    });
  }

  return NextResponse.json({ items });
}
