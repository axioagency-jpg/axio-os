import fs from "node:fs";
import { getSite, isAllowedPath } from "@/lib/work";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Serve a built single-file site's HTML so it can be previewed in an iframe.
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  const site = getSite(id);
  if (!site || !site.indexPath || !isAllowedPath(site.indexPath)) {
    return new Response("not found", { status: 404 });
  }
  try {
    const html = fs.readFileSync(site.indexPath, "utf8");
    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        // allow this to render inside our own app's iframe
        "content-security-policy": "frame-ancestors 'self'",
      },
    });
  } catch {
    return new Response("error reading site", { status: 500 });
  }
}
