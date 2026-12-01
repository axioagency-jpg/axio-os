import { NextResponse } from "next/server";
import { listProjects, projectsRoot } from "@/lib/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ root: projectsRoot, projects: listProjects() });
}
