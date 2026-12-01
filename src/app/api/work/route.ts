import { NextResponse } from "next/server";
import { listBuiltSites, deployProviderStatus } from "@/lib/work";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ sites: listBuiltSites(), deploy: deployProviderStatus() });
}
