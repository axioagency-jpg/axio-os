import { NextResponse } from "next/server";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { listCalls, placeAndTrack, ensureCallPoller, vapiConfigured, sendDemoForCall, readyToCall, type CallLead } from "@/lib/calls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROJECTS_ROOT = process.env.AXIO_PROJECTS_ROOT || os.homedir();
const LEADS_FILE = path.join(PROJECTS_ROOT, "axio-demos", "fresh-leads-50.json");
const CALL_ALL_CAP = Number(process.env.AXIO_CALL_ALL_CAP || 8);

export async function GET() {
  ensureCallPoller();
  return NextResponse.json({ configured: vapiConfigured(), calls: listCalls(), ready: readyToCall() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  // Manually (re)send the demo email for an interested call — needs Resend, not VAPI.
  if (action === "send-demo") {
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const r = await sendDemoForCall(body.id);
    if (!r.ok) return NextResponse.json({ error: r.error || "send failed" }, { status: 422 });
    return NextResponse.json({ ok: true, email: r.email });
  }

  if (!vapiConfigured()) {
    return NextResponse.json({ error: "Calling not configured — add VAPI_API_KEY + VAPI_PHONE_NUMBER_ID to .env.local" }, { status: 400 });
  }

  if (action === "call") {
    if (!body.business || !body.phone) return NextResponse.json({ error: "business + phone required" }, { status: 400 });
    try {
      const r = await placeAndTrack({ business: body.business, phone: body.phone, email: body.email, city: body.city, niche: body.niche, website: body.website, websiteStatus: body.websiteStatus });
      return NextResponse.json({ ok: true, id: r.id });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 502 });
    }
  }

  if (action === "call-all") {
    let leads: CallLead[] = Array.isArray(body.leads) ? body.leads : [];
    if (!leads.length) {
      try {
        const parsed = JSON.parse(fs.readFileSync(LEADS_FILE, "utf8"));
        if (!Array.isArray(parsed)) {
          return NextResponse.json({ error: `Leads file at ${LEADS_FILE} is not a JSON array` }, { status: 400 });
        }
        leads = parsed;
      } catch {
        return NextResponse.json({ error: `No leads provided and no leads file at ${LEADS_FILE}` }, { status: 400 });
      }
    }

    // Dedup by business+phone, and only SKIP a lead whose most recent call already
    // made real contact or is still in flight. No-answer / voicemail / failed are
    // retryable, so those leads stay eligible for the next "Call All".
    const RETRYABLE = new Set(["no_answer", "voicemail", "wrong_number", "failed"]);
    const latest = new Map<string, ReturnType<typeof listCalls>[number]>();
    for (const c of listCalls()) {
      const key = `${(c.business || "").toLowerCase()}|${(c.phone || "").replace(/[^\d]/g, "")}`;
      if (!latest.has(key)) latest.set(key, c); // listCalls() is newest-first
    }
    const queue = leads.filter((l) => {
      if (typeof l?.business !== "string" || !l.business || typeof l?.phone !== "string" || !l.phone) return false;
      const prior = latest.get(`${l.business.toLowerCase()}|${l.phone.replace(/[^\d]/g, "")}`);
      if (!prior) return true; // never attempted
      const state = (prior.status === "failed" ? "failed" : prior.outcome || prior.status || "").toLowerCase();
      return RETRYABLE.has(state); // retry no-answers/voicemails/failures; skip real contact + in-flight
    });
    const batch = queue.slice(0, CALL_ALL_CAP);
    let placed = 0;
    const errors: string[] = [];
    for (const lead of batch) {
      try {
        await placeAndTrack(lead);
        placed++;
      } catch (e) {
        if (errors.length < 5) errors.push(`${lead.business}: ${(e as Error).message}`);
      }
    }
    return NextResponse.json({ ok: true, placed, eligible: queue.length, remaining: Math.max(0, queue.length - placed), errors });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
