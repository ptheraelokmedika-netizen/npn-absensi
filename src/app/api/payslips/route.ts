export const dynamic = 'force-dynamic';
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { payslips } from "@/db/schema";
import { ensureSeeded } from "@/db/service";

function toDbPayslip(payload: any) {
  return {
    id: payload.id,
    slipNumber: payload.slipNumber,
    employeeId: payload.employeeId,
    employeeSnapshot: payload.employeeSnapshot,
    companySnapshot: payload.companySnapshot,
    month: payload.month,
    year: payload.year,
    paymentDate: payload.paymentDate,
    attendanceSummary: payload.attendanceSummary,
    incomeLines: payload.incomeLines,
    deductionLines: payload.deductionLines,
    totalIncome: payload.totalIncome,
    totalDeduction: payload.totalDeduction,
    takeHomePay: payload.takeHomePay,
    notes: payload.notes || "",
    createdAt: payload.createdAt ? new Date(payload.createdAt) : new Date(),
    updatedAt: new Date(),
  };
}

export async function GET() {
  try {
    await ensureSeeded();
    return NextResponse.json(await getDb().select().from(payslips));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load payslips." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const rows = Array.isArray(payload) ? payload : [payload];
    if (rows.some((row) => !row.id || !row.employeeId || !row.month || !row.year)) return NextResponse.json({ error: "id, employeeId, month, and year are required." }, { status: 400 });
    const saved = [];
    for (const row of rows) {
      const [result] = await getDb().insert(payslips).values(toDbPayslip(row)).onConflictDoUpdate({ target: [payslips.employeeId, payslips.month, payslips.year], set: toDbPayslip(row) }).returning();
      saved.push(result);
    }
    return NextResponse.json(Array.isArray(payload) ? saved : saved[0]);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save payslip." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  return POST(request);
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });
    await getDb().delete(payslips).where(eq(payslips.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to delete payslip." }, { status: 500 });
  }
}

