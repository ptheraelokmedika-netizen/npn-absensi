export const dynamic = 'force-dynamic';
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { monthlyPayrolls } from "@/db/schema";
import { ensureSeeded } from "@/db/service";

export async function GET() {
  try {
    await ensureSeeded();
    return NextResponse.json(await getDb().select().from(monthlyPayrolls));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load monthly payrolls." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    if (!payload.month || !payload.year) return NextResponse.json({ error: "month and year are required." }, { status: 400 });
    const [row] = await getDb().insert(monthlyPayrolls).values({ ...payload, createdAt: payload.createdAt ? new Date(payload.createdAt) : new Date(), updatedAt: new Date(), lockedAt: payload.lockedAt ? new Date(payload.lockedAt) : null }).onConflictDoUpdate({ target: [monthlyPayrolls.month, monthlyPayrolls.year], set: { status: payload.status, companySnapshot: payload.companySnapshot, employeePayrollRows: payload.employeePayrollRows, totals: payload.totals, updatedAt: new Date(), lockedAt: payload.lockedAt ? new Date(payload.lockedAt) : null } }).returning();
    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save monthly payroll." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return POST(request);
}

