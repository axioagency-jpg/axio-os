import { NextResponse } from "next/server";
import { getState, setAutonomous } from "@/lib/store";
import {
  startAutonomous,
  stopAutonomous,
  autonomousStatus,
  resetAutonomousCounter,
} from "@/lib/autonomous";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    autonomousMode: getState().autonomousMode,
    ...autonomousStatus(),
  });
}

export async function POST(req: Request) {
  const { on } = await req.json();
  setAutonomous(Boolean(on));
  if (on) {
    resetAutonomousCounter();
    startAutonomous();
  } else {
    stopAutonomous();
  }
  return NextResponse.json({
    autonomousMode: getState().autonomousMode,
    ...autonomousStatus(),
  });
}
