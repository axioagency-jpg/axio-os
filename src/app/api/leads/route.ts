import { NextResponse } from "next/server";
import { findLocalBusinesses } from "@/lib/leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const query = sp.get("query") || sp.get("category") || "";
  const location = sp.get("location") || "";
  const limit = Number(sp.get("limit")) || 25;
  const noWebsite = sp.get("noWebsite") === "true";

  if (!query || !location) {
    return NextResponse.json({ error: "query and location are required" }, { status: 400 });
  }
  try {
    const result = await findLocalBusinesses({ query, location, limit, noWebsite });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
