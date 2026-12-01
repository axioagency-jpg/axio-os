import { NextResponse } from "next/server";
import { getSite, deploySite } from "@/lib/work";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

// Deploy a built site to Vercel and capture its public URL.
export async function POST(req: Request) {
  const { id } = await req.json();
  const site = getSite(id);
  if (!site) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const url = await deploySite(site);
    return NextResponse.json({ ok: true, url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
