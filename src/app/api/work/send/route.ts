import { NextResponse } from "next/server";
import { getSite, deploySite, markSent } from "@/lib/work";
import { sendEmail } from "@/lib/integrations";
import { isSendable } from "@/lib/verify-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

function toHtml(body: string): string {
  const esc = body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // turn bare URLs into links
  const linked = esc.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#7c3aed">$1</a>');
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${linked}</div>`;
}

// Send a built site's attached email to the client (deploys first to get a real link).
export async function POST(req: Request) {
  const { id, to, autoDeploy = true } = await req.json();
  const site = getSite(id);
  if (!site) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (!site.outreach) {
    return NextResponse.json(
      { error: "No email is attached to this site yet. Rebuild it with the Website Builder so it writes the outreach email." },
      { status: 400 },
    );
  }

  const recipient = (to || site.outreach.to || "").trim();
  if (!recipient || !recipient.includes("@")) {
    return NextResponse.json({ error: "A valid client email is required." }, { status: 400 });
  }

  // Verify the mailbox exists BEFORE deploying or sending — never email a bouncer.
  const { ok: deliverable, check } = await isSendable(recipient);
  if (!deliverable) {
    return NextResponse.json(
      { error: `That address looks undeliverable (${check.reason}). Skipped to avoid a bounce — fix the recipient and try again.` },
      { status: 422 },
    );
  }

  // Make sure there's a public link to drop into the email.
  let url = site.deployedUrl;
  if (!url && autoDeploy) {
    try {
      url = await deploySite(site);
    } catch (e) {
      return NextResponse.json(
        { error: `Could not deploy a public link to include: ${(e as Error).message}` },
        { status: 502 },
      );
    }
  }

  const body = (site.outreach.body || "").replace(/\[DEMO_LINK\]/g, url || "").trim();

  try {
    const r = await sendEmail({ to: recipient, subject: site.outreach.subject, html: toHtml(body), text: body });
    markSent(site.id, recipient, r.id, site.outreach.business || site.name, site.outreach.subject);
    return NextResponse.json({ ok: true, id: r.id, url, to: recipient });
  } catch (e) {
    const msg = (e as Error).message;
    if (/verify a domain|only send testing|own email address|\b403\b/i.test(msg)) {
      return NextResponse.json(
        {
          error:
            "Resend only delivers to your own inbox until you verify a sending domain. Add your domain at resend.com/domains, set the DNS records, then uncomment AXIO_EMAIL_FROM (your domain) in .env.local — after that you can email real clients.",
        },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
