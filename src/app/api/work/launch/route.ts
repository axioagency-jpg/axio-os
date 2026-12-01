import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { getSite } from "@/lib/work";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Open a built site in the user's default browser (single-click launch).
export async function POST(req: Request) {
  const { id } = await req.json();
  const site = getSite(id);
  if (!site) return NextResponse.json({ error: "not found" }, { status: 404 });
  const target = site.indexPath || site.dir;
  return await new Promise<Response>((resolve) => {
    execFile("open", [target], (err) => {
      if (err) resolve(NextResponse.json({ error: err.message }, { status: 500 }));
      else resolve(NextResponse.json({ ok: true, opened: target }));
    });
  });
}
