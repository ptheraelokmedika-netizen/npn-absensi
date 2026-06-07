import { desc, eq, sql } from "drizzle-orm";
import { getDb, hasDatabase } from "./index";
import { attendanceRecords, companySettings, employees, monthlyPayrolls, payslips, positions, workdaySettings } from "./schema";
import { defaultCompany, defaultPositions, defaultWorkday, seedEmployees, uid } from "@/app/npn-storage";
import { AttendanceRecord, CompanySettings, Employee, MonthlyPayroll, Payslip, PositionCategory, WorkdaySettings } from "@/app/npn-types";

export function requireDatabase() {
  if (!hasDatabase()) return null;
  return getDb();
}

export function toDbEmployee(employee: Employee, code?: string) {
  return {
    id: employee.id || uid("emp"),
    employeeCode: code || employee.employeeId,
    name: employee.name,
    position: employee.position,
    employmentType: employee.employmentType.toLowerCase(),
    status: employee.status === "Aktif" ? "active" : "inactive",
    phone: employee.phone || "",
    notes: employee.notes || "",
    baseSalary: employee.payroll.baseSalary || 0,
    mealAllowancePerDay: employee.payroll.mealAllowancePerDay || 0,
    transportAllowancePerDay: employee.payroll.transportAllowancePerDay || 0,
    showMealAllowance: employee.payroll.showMealAllowance,
    showTransportAllowance: employee.payroll.showTransportAllowance,
    commissionEligible: employee.payroll.commissionEligible,
    bonusEligible: employee.payroll.bonusEligible,
    kasbonEligible: employee.payroll.kasbonEligible,
    payrollNotes: employee.payroll.payrollNotes || "",
    createdAt: employee.createdAt ? new Date(employee.createdAt) : new Date(),
    updatedAt: new Date(),
  };
}

export function fromDbEmployee(row: typeof employees.$inferSelect): Employee {
  return {
    id: row.id,
    employeeId: row.employeeCode,
    name: row.name,
    position: row.position,
    employmentType: row.employmentType === "freelance" ? "Freelance" : row.employmentType === "probation" ? "Probation" : "Permanent",
    status: row.status === "inactive" ? "Nonaktif" : "Aktif",
    phone: row.phone || "",
    notes: row.notes || "",
    payroll: {
      baseSalary: row.baseSalary,
      mealAllowancePerDay: row.mealAllowancePerDay,
      transportAllowancePerDay: row.transportAllowancePerDay,
      showMealAllowance: row.showMealAllowance,
      showTransportAllowance: row.showTransportAllowance,
      commissionEligible: row.commissionEligible,
      bonusEligible: row.bonusEligible,
      kasbonEligible: row.kasbonEligible,
      payrollNotes: row.payrollNotes || "",
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function fromDbCompany(row: typeof companySettings.$inferSelect): CompanySettings {
  return {
    companyName: row.companyName,
    outletName: row.outletName || "",
    address: row.address || "",
    phone: row.phone || "",
    appTitle: row.appTitle || "NPN Attendance Payroll",
    logo: row.logoData || row.logoUrl || "",
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toDbCompany(company: CompanySettings) {
  return {
    id: "default",
    companyName: company.companyName,
    outletName: company.outletName || "",
    address: company.address || "",
    phone: company.phone || "",
    appTitle: company.appTitle || "NPN Attendance Payroll",
    logoUrl: company.logo?.startsWith("http") ? company.logo : "",
    logoData: company.logo?.startsWith("data:") ? company.logo : "",
    updatedAt: new Date(),
  };
}

export function fromDbAttendance(row: typeof attendanceRecords.$inferSelect): AttendanceRecord {
  return {
    id: row.id,
    employeeId: row.employeeId || "",
    dateKey: row.dateKey,
    clockInAt: row.clockInAt?.toISOString() || "",
    clockOutAt: row.clockOutAt?.toISOString() || null,
    status: row.status as AttendanceRecord["status"],
    overtime: { hasOvertime: Boolean(row.hasOvertime), overtimeMinutes: row.overtimeMinutes || 0, overtimeNote: row.overtimeNote || "" },
    delivery: { hasDelivery: Boolean(row.hasDelivery), items: Array.isArray(row.deliveryItems) ? row.deliveryItems as string[] : [], destination: row.deliveryDestination || "", note: row.deliveryNote || "" },
    isHolidayAttendance: Boolean(row.isHolidayAttendance),
    isExpectedWorkday: Boolean(row.isExpectedWorkday),
    correctionNote: row.correctionNote || "",
    overtimeApproved: Boolean(row.overtimeApproved),
    overtimePaymentType: row.overtimePaymentType as AttendanceRecord["overtimePaymentType"],
    overtimeRate: row.overtimeRate || 0,
    overtimeAmount: row.overtimeAmount || 0,
    overtimeApprovalNote: row.overtimeApprovalNote || "",
    overtimeApprovedAt: row.overtimeApprovedAt?.toISOString() || null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toDbAttendance(record: AttendanceRecord, serverTime = false) {
  const now = new Date();
  return {
    id: record.id || uid("att"),
    employeeId: record.employeeId,
    dateKey: record.dateKey,
    clockInAt: record.clockInAt ? new Date(record.clockInAt) : serverTime ? now : null,
    clockOutAt: record.clockOutAt ? new Date(record.clockOutAt) : null,
    status: record.status,
    hasOvertime: record.overtime.hasOvertime,
    overtimeMinutes: record.overtime.overtimeMinutes,
    overtimeNote: record.overtime.overtimeNote,
    hasDelivery: record.delivery.hasDelivery,
    deliveryItems: record.delivery.items,
    deliveryDestination: record.delivery.destination,
    deliveryNote: record.delivery.note,
    isHolidayAttendance: record.isHolidayAttendance,
    isExpectedWorkday: record.isExpectedWorkday,
    correctionNote: record.correctionNote || "",
    overtimeApproved: record.overtimeApproved,
    overtimePaymentType: record.overtimePaymentType,
    overtimeRate: record.overtimeRate,
    overtimeAmount: record.overtimeAmount,
    overtimeApprovalNote: record.overtimeApprovalNote,
    overtimeApprovedAt: record.overtimeApprovedAt ? new Date(record.overtimeApprovedAt) : null,
    createdAt: record.createdAt ? new Date(record.createdAt) : now,
    updatedAt: now,
  };
}

export async function ensureSeeded() {
  const db = requireDatabase();
  if (!db) return;
  const existingCompany = await db.select().from(companySettings).limit(1);
  if (!existingCompany.length) await db.insert(companySettings).values(toDbCompany(defaultCompany()));
  const existingPositions = await db.select().from(positions).limit(1);
  if (!existingPositions.length) await db.insert(positions).values(defaultPositions().map((position) => ({ ...position, createdAt: new Date(position.createdAt), updatedAt: new Date(position.updatedAt) })));
  const existingEmployees = await db.select().from(employees).limit(1);
  if (!existingEmployees.length) await db.insert(employees).values(seedEmployees().map((employee) => toDbEmployee(employee)));
  const existingWorkday = await db.select().from(workdaySettings).limit(1);
  if (!existingWorkday.length) await db.insert(workdaySettings).values({ id: "default", ...defaultWorkday(), updatedAt: new Date() });
}

export async function nextEmployeeCode() {
  const db = getDb();
  const rows = await db.select({ code: employees.employeeCode }).from(employees).where(sql`${employees.employeeCode} like 'NPN-%'`).orderBy(desc(employees.employeeCode));
  const highest = rows.reduce((max, row) => {
    const match = row.code.match(/^NPN-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `NPN-${String(highest + 1).padStart(3, "0")}`;
}

export async function loadBootstrap() {
  const db = requireDatabase();
  if (!db) return null;
  await ensureSeeded();
  const [company] = await db.select().from(companySettings).where(eq(companySettings.id, "default")).limit(1);
  const [workday] = await db.select().from(workdaySettings).where(eq(workdaySettings.id, "default")).limit(1);
  return {
    company: fromDbCompany(company),
    employees: (await db.select().from(employees)).map(fromDbEmployee),
    records: (await db.select().from(attendanceRecords)).map(fromDbAttendance),
    workday: {
      regularWorkdays: workday.regularWorkdays as WorkdaySettings["regularWorkdays"],
      holidays: workday.holidays as WorkdaySettings["holidays"],
      workdayOverrides: workday.workdayOverrides as WorkdaySettings["workdayOverrides"],
    },
    payslips: await db.select().from(payslips) as unknown as Payslip[],
    payrollInputs: [],
    positions: await db.select().from(positions) as unknown as PositionCategory[],
    monthlyPayrolls: await db.select().from(monthlyPayrolls) as unknown as MonthlyPayroll[],
  };
}
