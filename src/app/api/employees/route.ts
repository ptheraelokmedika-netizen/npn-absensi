export const dynamic = 'force-dynamic';
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { employees } from "@/db/schema";
import { ensureSeeded, fromDbEmployee, nextEmployeeCode, toDbEmployee } from "@/db/service";
import { uid } from "@/app/npn-storage";

export async function GET() {
  try {
    await ensureSeeded();
    return NextResponse.json((await getDb().select().from(employees)).map(fromDbEmployee));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load employees." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.name || !payload.position) return NextResponse.json({ error: "name and position are required." }, { status: 400 });
    const code = await nextEmployeeCode();
    const [row] = await getDb().insert(employees).values(toDbEmployee({ ...payload, id: payload.id || uid("emp"), employeeId: code }, code)).returning();
    return NextResponse.json(fromDbEmployee(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create employee." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.id) return NextResponse.json({ error: "id is required." }, { status: 400 });
    const [existing] = await getDb().select().from(employees).where(eq(employees.id, payload.id)).limit(1);
    const [row] = await getDb().update(employees).set(toDbEmployee({ ...payload, employeeId: existing?.employeeCode || payload.employeeId }, existing?.employeeCode || payload.employeeId)).where(eq(employees.id, payload.id)).returning();
    return NextResponse.json(fromDbEmployee(row));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update employee." }, { status: 500 });
  }
}

