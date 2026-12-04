import { NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/auth";
import { readSite, removeOrphanUploads, writeSite } from "../../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json(readSite());
}

export async function PUT(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !body.hero || !Array.isArray(body.gallery) || !Array.isArray(body.lots)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const current = readSite();
  const next = {
    ...body,
    inquiries: current.inquiries || [],
  };
  removeOrphanUploads(current, next);
  writeSite(next);
  return NextResponse.json(next);
}
