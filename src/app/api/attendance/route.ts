export const dynamic = 'force-dynamic';
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { attendanceRecords } from "@/db/schema";
import { ensureSeeded, fromDbAttendance, toDbAttendance } from "@/db/service";

export async function GET() {
  try {
    await ensureSeeded();
    return NextResponse.json((await getDb().select().from(attendanceRecords)).map(fromDbAttendance));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load attendance." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.employeeId || !payload.dateKey) return NextResponse.json({ error: "employeeId and dateKey are required." }, { status: 400 });
    const existing = await getDb().select().from(attendanceRecords).where(and(eq(attendanceRecords.employeeId, payload.employeeId), eq(attendanceRecords.dateKey, payload.dateKey))).limit(1);
    if (existing.length) return NextResponse.json({ error: "Employee already clocked in for this date." }, { status: 409 });
    const now = new Date();
    const [row] = await getDb().insert(attendanceRecords).values({ ...toDbAttendance({ ...payload, clockInAt: now.toISOString(), createdAt: now.toISOString(), updatedAt: now.toISOString() }), clockInAt: now, createdAt: now, updatedAt: now }).returning();
    return NextResponse.json(fromDbAttendance(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create attendance." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.id) return NextResponse.json({ error: "id is required." }, { status: 400 });
    const [existing] = await getDb().select().from(attendanceRecords).where(eq(attendanceRecords.id, payload.id)).limit(1);
    if (!existing) return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
    if (payload.clockOutAt && existing.clockOutAt) return NextResponse.json({ error: "Employee already clocked out." }, { status: 409 });
    const next = toDbAttendance({ ...fromDbAttendance(existing), ...payload, clockInAt: existing.clockInAt?.toISOString(), clockOutAt: payload.clockOutAt ? new Date().toISOString() : payload.clockOutAt });
    const [row] = await getDb().update(attendanceRecords).set({ ...next, clockInAt: existing.clockInAt, clockOutAt: payload.clockOutAt ? new Date() : next.clockOutAt, updatedAt: new Date() }).where(eq(attendanceRecords.id, payload.id)).returning();
    return NextResponse.json(fromDbAttendance(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update attendance." }, { status: 500 });
  }
}

