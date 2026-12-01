import { NextResponse } from "next/server";
import { listBuiltSites, deploySite, markSent } from "@/lib/work";
import { sendEmail } from "@/lib/integrations";
import { isSendable } from "@/lib/verify-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

const BATCH = 25; // bound each request; markSent persists progress, re-click continues

function toHtml(body: string): string {
  const esc = body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const linked = esc.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#7c3aed">$1</a>');
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${linked}</div>`;
}

// Deploy + email every demo that has a recipient and hasn't been sent yet.
export async function POST() {
  const eligible = listBuiltSites().filter((s) => s.outreach && (s.outreach.to || "").includes("@") && !s.sentAt);
  const batch = eligible.slice(0, BATCH);

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const errors: { business: string; error: string }[] = [];

  for (const site of batch) {
    const to = site.outreach!.to.trim();
    try {
      // Verify the mailbox first — skip undeliverable addresses instead of bouncing them.
      const { ok: deliverable, check } = await isSendable(to);
      if (!deliverable) {
        skipped++;
        if (errors.length < 8) errors.push({ business: site.outreach!.business || site.name || site.id, error: `skipped: ${check.reason}` });
        continue;
      }
      let url = site.deployedUrl;
      if (!url) url = await deploySite(site);
      const body = (site.outreach!.body || "").replace(/\[DEMO_LINK\]/g, url || "").trim();
      const r = await sendEmail({ to, subject: site.outreach!.subject, html: toHtml(body), text: body });
      markSent(site.id, to, r.id, site.outreach!.business || site.name, site.outreach!.subject);
      sent++;
    } catch (e) {
      failed++;
      if (errors.length < 8) errors.push({ business: site.outreach!.business || site.name || site.id, error: (e as Error).message });
    }
  }

  return NextResponse.json({
    ok: true,
    eligible: eligible.length,
    processed: batch.length,
    sent,
    failed,
    skipped,
    remaining: Math.max(0, eligible.length - sent),
    errors,
  });
}
