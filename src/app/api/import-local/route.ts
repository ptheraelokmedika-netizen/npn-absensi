export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { attendanceRecords, companySettings, employees, monthlyPayrolls, payslips, positions, workdaySettings } from "@/db/schema";
import { toDbAttendance, toDbCompany, toDbEmployee } from "@/db/service";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const db = getDb();
    if (payload.company) {
      await db.insert(companySettings).values(toDbCompany(payload.company)).onConflictDoUpdate({ target: companySettings.id, set: toDbCompany(payload.company) });
    }
    if (payload.positions?.length) {
      for (const position of payload.positions) {
        await db.insert(positions).values({ ...position, createdAt: new Date(position.createdAt || Date.now()), updatedAt: new Date() }).onConflictDoUpdate({ target: positions.id, set: { name: position.name, active: position.active, updatedAt: new Date() } });
      }
    }
    if (payload.employees?.length) {
      for (const employee of payload.employees) {
        await db.insert(employees).values(toDbEmployee(employee)).onConflictDoUpdate({ target: employees.id, set: toDbEmployee(employee) });
      }
    }
    if (payload.records?.length) {
      for (const record of payload.records) {
        await db.insert(attendanceRecords).values(toDbAttendance(record)).onConflictDoUpdate({ target: attendanceRecords.id, set: toDbAttendance(record) });
      }
    }
    if (payload.workday) {
      await db.insert(workdaySettings).values({ id: "default", regularWorkdays: payload.workday.regularWorkdays, holidays: payload.workday.holidays, workdayOverrides: payload.workday.workdayOverrides, updatedAt: new Date() }).onConflictDoUpdate({ target: workdaySettings.id, set: { regularWorkdays: payload.workday.regularWorkdays, holidays: payload.workday.holidays, workdayOverrides: payload.workday.workdayOverrides, updatedAt: new Date() } });
    }
    if (payload.monthlyPayrolls?.length) {
      for (const payroll of payload.monthlyPayrolls) {
        await db.insert(monthlyPayrolls).values({ ...payroll, createdAt: new Date(payroll.createdAt || Date.now()), updatedAt: new Date(), lockedAt: payroll.lockedAt ? new Date(payroll.lockedAt) : null }).onConflictDoUpdate({ target: monthlyPayrolls.id, set: { status: payroll.status, companySnapshot: payroll.companySnapshot, employeePayrollRows: payroll.employeePayrollRows, totals: payroll.totals, updatedAt: new Date(), lockedAt: payroll.lockedAt ? new Date(payroll.lockedAt) : null } });
      }
    }
    if (payload.payslips?.length) {
      for (const slip of payload.payslips) {
        await db.insert(payslips).values({ ...slip, createdAt: new Date(slip.createdAt || Date.now()), updatedAt: new Date(slip.updatedAt || Date.now()) }).onConflictDoUpdate({ target: payslips.id, set: { ...slip, updatedAt: new Date() } });
      }
    }
    return NextResponse.json({
      ok: true,
      counts: {
        employees: payload.employees?.length || 0,
        records: payload.records?.length || 0,
        positions: payload.positions?.length || 0,
        payslips: payload.payslips?.length || 0,
        monthlyPayrolls: payload.monthlyPayrolls?.length || 0,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to import local data." }, { status: 500 });
  }
}

