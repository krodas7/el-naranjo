import { NextResponse } from "next/server";
import { readSite, toPublic } from "../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = readSite();
  return NextResponse.json(toPublic(site));
}
