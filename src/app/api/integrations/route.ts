import { NextResponse } from "next/server";
import { integrationsSummary, sendEmail, generateVideo } from "@/lib/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(integrationsSummary());
}

// Unified action endpoint for integration side-effects.
export async function POST(req: Request) {
  const body = await req.json();
  try {
    if (body.action === "send-email") {
      const r = await sendEmail({ to: body.to, subject: body.subject, html: body.html, text: body.text });
      return NextResponse.json({ ok: true, id: r.id });
    }
    if (body.action === "generate-video") {
      const r = await generateVideo(body.prompt);
      return NextResponse.json({ ok: true, operation: r.operation });
    }
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
