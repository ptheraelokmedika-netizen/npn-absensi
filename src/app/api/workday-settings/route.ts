export const dynamic = 'force-dynamic';
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { workdaySettings } from "@/db/schema";
import { ensureSeeded } from "@/db/service";

export async function GET() {
  try {
    await ensureSeeded();
    const [row] = await getDb().select().from(workdaySettings).where(eq(workdaySettings.id, "default")).limit(1);
    return NextResponse.json({ regularWorkdays: row.regularWorkdays, holidays: row.holidays, workdayOverrides: row.workdayOverrides });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load workday settings." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    const [row] = await getDb().insert(workdaySettings).values({ id: "default", regularWorkdays: payload.regularWorkdays, holidays: payload.holidays, workdayOverrides: payload.workdayOverrides, updatedAt: new Date() }).onConflictDoUpdate({ target: workdaySettings.id, set: { regularWorkdays: payload.regularWorkdays, holidays: payload.holidays, workdayOverrides: payload.workdayOverrides, updatedAt: new Date() } }).returning();
    return NextResponse.json({ regularWorkdays: row.regularWorkdays, holidays: row.holidays, workdayOverrides: row.workdayOverrides });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save workday settings." }, { status: 500 });
  }
}

