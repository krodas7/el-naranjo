import { NextResponse } from "next/server";
import { readSite, writeSite } from "../../../lib/store";

export const dynamic = "force-dynamic";

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const name = clean(body.name, 120);
  const message = clean(body.message, 2000);
  const email = clean(body.email, 160);
  if (name.length < 2 || message.length < 4) {
    return NextResponse.json({ error: "incomplete" }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "email" }, { status: 400 });
  }

  const site = readSite();
  const inquiry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    read: false,
    name,
    company: clean(body.company, 160),
    country: clean(body.country, 80),
    email,
    phone: clean(body.phone, 40),
    lot: clean(body.lot, 120),
    message,
  };
  site.inquiries = [inquiry, ...(site.inquiries || [])].slice(0, 300);
  writeSite(site);
  return NextResponse.json({ ok: true });
}
