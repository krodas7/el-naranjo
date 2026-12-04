import { NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/auth";
import { readSite, writeSite } from "../../../../lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const site = readSite();
  const list = site.inquiries || [];
  if (body.delete) {
    site.inquiries = list.filter((item) => item.id !== body.id);
  } else {
    site.inquiries = list.map((item) => (item.id === body.id ? { ...item, read: Boolean(body.read) } : item));
  }
  writeSite(site);
  return NextResponse.json({ inquiries: site.inquiries });
}
