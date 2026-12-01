import { NextResponse } from "next/server";
import { getState, addMemory, id } from "@/lib/store";
import type { MemoryEntry } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ memory: getState().memory });
}

export async function POST(req: Request) {
  const body = await req.json();
  const entry: MemoryEntry = {
    id: id("mem_"),
    kind: body.kind || "note",
    title: body.title || "Untitled",
    body: body.body || "",
    tags: Array.isArray(body.tags) ? body.tags : [],
    createdAt: Date.now(),
  };
  addMemory(entry);
  return NextResponse.json({ entry });
}
