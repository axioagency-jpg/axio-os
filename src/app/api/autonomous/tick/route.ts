import { NextResponse } from "next/server";
import { tick, autonomousStatus } from "@/lib/autonomous";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

// Manually run a single autonomous cycle (used by the UI "Run cycle now"
// button and for testing the loop without waiting for the cadence).
export async function POST() {
  const result = await tick();
  return NextResponse.json({ ...result, ...autonomousStatus() });
}
