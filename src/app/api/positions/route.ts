export const dynamic = 'force-dynamic';
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { positions } from "@/db/schema";
import { ensureSeeded } from "@/db/service";
import { uid } from "@/app/npn-storage";

export async function GET() {
  try {
    await ensureSeeded();
    return NextResponse.json(await getDb().select().from(positions));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load positions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.name) return NextResponse.json({ error: "name is required." }, { status: 400 });
    const now = new Date();
    const [row] = await getDb().insert(positions).values({ id: payload.id || uid("pos"), name: payload.name, active: payload.active ?? true, createdAt: now, updatedAt: now }).returning();
    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create position." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.id) return NextResponse.json({ error: "id is required." }, { status: 400 });
    const [row] = await getDb().update(positions).set({ name: payload.name, active: payload.active, updatedAt: new Date() }).where(eq(positions.id, payload.id)).returning();
    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update position." }, { status: 500 });
  }
}

