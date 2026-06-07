export const dynamic = 'force-dynamic';
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { companySettings } from "@/db/schema";
import { ensureSeeded, fromDbCompany, toDbCompany } from "@/db/service";

export async function GET() {
  try {
    await ensureSeeded();
    const [row] = await getDb().select().from(companySettings).where(eq(companySettings.id, "default")).limit(1);
    return NextResponse.json(fromDbCompany(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load company." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.companyName) return NextResponse.json({ error: "companyName is required." }, { status: 400 });
    const [row] = await getDb().insert(companySettings).values(toDbCompany(payload)).onConflictDoUpdate({ target: companySettings.id, set: toDbCompany(payload) }).returning();
    return NextResponse.json(fromDbCompany(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save company." }, { status: 500 });
  }
}

