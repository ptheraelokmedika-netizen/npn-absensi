export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { loadBootstrap } from "@/db/service";

export async function GET() {
  try {
    const data = await loadBootstrap();
    if (!data) return NextResponse.json({ mode: "localStorage", error: "DATABASE_URL is not configured." }, { status: 503 });
    return NextResponse.json({ mode: "database", data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load data." }, { status: 500 });
  }
}

