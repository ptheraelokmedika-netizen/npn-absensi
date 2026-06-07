export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { loadBootstrap } from "@/db/service";
import { POST as importLocal } from "@/app/api/import-local/route";

export async function GET() {
  try {
    const data = await loadBootstrap();
    if (!data) return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 503 });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to sync data." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return importLocal(request);
}

