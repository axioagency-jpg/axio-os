import { NextResponse } from "next/server";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runBatch, batchStatus, type Lead } from "@/lib/batch-builder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROJECTS_ROOT = process.env.AXIO_PROJECTS_ROOT || os.homedir();
const LEADS_FILE = path.join(PROJECTS_ROOT, "axio-demos", "fresh-leads-50.json");

export async function GET() {
  // also report how many leads are queued in the default file
  let available = 0;
  try {
    available = (JSON.parse(fs.readFileSync(LEADS_FILE, "utf8")) as Lead[]).length;
  } catch {
    /* none */
  }
  return NextResponse.json({ ...batchStatus(), available });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  let leads: Lead[] = Array.isArray(body?.leads) ? body.leads : [];
  if (!leads.length) {
    try {
      leads = JSON.parse(fs.readFileSync(LEADS_FILE, "utf8"));
    } catch {
      return NextResponse.json({ error: `No leads provided and no leads file at ${LEADS_FILE}` }, { status: 400 });
    }
  }
  if (!leads.length) return NextResponse.json({ error: "No leads to build" }, { status: 400 });
  const r = runBatch(leads);
  return NextResponse.json(r);
}
