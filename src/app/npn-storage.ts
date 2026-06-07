import {
  AttendanceRecord,
  CompanySettings,
  Employee,
  EmployeePayrollRow,
  MonthlyPayroll,
  PayrollCalculation,
  PayrollInput,
  Payslip,
  PositionCategory,
  WorkdaySettings,
} from "./npn-types";

export const STORAGE_KEYS = {
  company: "npn_attendance_company",
  employees: "npn_attendance_employees",
  records: "npn_attendance_records",
  workday: "npn_attendance_workday_settings",
  payslips: "npn_attendance_payslips",
  payrollInputs: "npn_attendance_payroll_inputs",
  positions: "npn_attendance_positions",
  monthlyPayrolls: "npn_attendance_monthly_payrolls",
};

export const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatTime(iso?: string | null) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function defaultCompany(): CompanySettings {
  return {
    companyName: "PT Nexora Prima Nusantara",
    outletName: "Nexora Outlet",
    address: "",
    phone: "",
    appTitle: "NPN Attendance Payroll",
    logo: "",
    updatedAt: new Date().toISOString(),
  };
}

function payroll(baseSalary: number, meal = 25000, transport = 0, showTransport = false) {
  return {
    baseSalary,
    mealAllowancePerDay: meal,
    transportAllowancePerDay: transport,
    showMealAllowance: true,
    showTransportAllowance: showTransport,
    commissionEligible: true,
    bonusEligible: true,
    kasbonEligible: true,
    payrollNotes: "",
  };
}

export function seedEmployees(): Employee[] {
  const now = new Date().toISOString();
  const rows: [string, string, number, number, boolean][] = [
    ["Admin Outlet", "Admin Outlet", 4500000, 20000, false],
    ["Barista 1", "Barista", 3500000, 15000, true],
    ["Barista 2", "Barista", 3500000, 15000, true],
    ["Roastery Staff", "Roastery Staff", 4000000, 20000, false],
    ["Delivery Staff", "Delivery Staff", 3300000, 30000, true],
  ];
  return rows.map(([name, position, baseSalary, transport, showTransport], index) => ({
    id: `emp-${index + 1}`,
    employeeId: `NPN-${String(index + 1).padStart(3, "0")}`,
    name,
    position,
    status: "Aktif",
    employmentType: index === 0 ? "Permanent" : index === 4 ? "Freelance" : "Probation",
    phone: "",
    notes: "",
    payroll: payroll(baseSalary, 25000, transport, showTransport),
    createdAt: now,
    updatedAt: now,
  }));
}

export function defaultPositions(): PositionCategory[] {
  const now = new Date().toISOString();
  return ["Admin Outlet", "Barista", "Roastery Staff", "Delivery Staff", "Supervisor", "Kasir", "Kitchen"].map((name, index) => ({
    id: `pos-${index + 1}`,
    name,
    active: true,
    createdAt: now,
    updatedAt: now,
  }));
}

export function generateEmployeeId(employees: Employee[]) {
  const highest = employees.reduce((max, employee) => {
    const match = employee.employeeId?.match(/^NPN-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `NPN-${String(highest + 1).padStart(3, "0")}`;
}

export function defaultWorkday(): WorkdaySettings {
  return {
    regularWorkdays: [1, 2, 3, 4, 5, 6],
    holidays: [],
    workdayOverrides: [],
  };
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeEmployee(employee: Partial<Employee>, index: number): Employee {
  const seed = seedEmployees()[index] || seedEmployees()[0];
  return {
    ...seed,
    ...employee,
    employeeId: employee.employeeId || `NPN-${String(index + 1).padStart(3, "0")}`,
    name: employee.name || seed.name,
    position: employee.position || seed.position,
    status: employee.status || "Aktif",
    employmentType: employee.employmentType || "Permanent",
    phone: employee.phone || "",
    notes: employee.notes || "",
    payroll: { ...seed.payroll, ...(employee.payroll || {}) },
    createdAt: employee.createdAt || new Date().toISOString(),
    updatedAt: employee.updatedAt || new Date().toISOString(),
  };
}

function normalizeEmployees(employees: Employee[]) {
  return employees.map(normalizeEmployee);
}

export function loadAll() {
  const employees = normalizeEmployees(read(STORAGE_KEYS.employees, seedEmployees()));
  return {
    company: read(STORAGE_KEYS.company, defaultCompany()),
    employees,
    records: read(STORAGE_KEYS.records, [] as AttendanceRecord[]),
    workday: read(STORAGE_KEYS.workday, defaultWorkday()),
    payslips: read(STORAGE_KEYS.payslips, [] as Payslip[]),
    payrollInputs: read(STORAGE_KEYS.payrollInputs, [] as PayrollInput[]),
    positions: read(STORAGE_KEYS.positions, defaultPositions()),
    monthlyPayrolls: read(STORAGE_KEYS.monthlyPayrolls, [] as MonthlyPayroll[]),
  };
}

export function saveAll(data: ReturnType<typeof loadAll>) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.company, JSON.stringify(data.company));
  window.localStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(data.employees));
  window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(data.records));
  window.localStorage.setItem(STORAGE_KEYS.workday, JSON.stringify(data.workday));
  window.localStorage.setItem(STORAGE_KEYS.payslips, JSON.stringify(data.payslips));
  window.localStorage.setItem(STORAGE_KEYS.payrollInputs, JSON.stringify(data.payrollInputs));
  window.localStorage.setItem(STORAGE_KEYS.positions, JSON.stringify(data.positions || defaultPositions()));
  window.localStorage.setItem(STORAGE_KEYS.monthlyPayrolls, JSON.stringify(data.monthlyPayrolls || []));
}

export function isHoliday(dateKey: string, settings: WorkdaySettings) {
  return settings.holidays.some((holiday) => holiday.dateKey === dateKey);
}

export function isOverride(dateKey: string, settings: WorkdaySettings) {
  return settings.workdayOverrides.some((override) => override.dateKey === dateKey);
}

export function isExpectedWorkday(dateKey: string, settings: WorkdaySettings) {
  if (isOverride(dateKey, settings)) return true;
  if (isHoliday(dateKey, settings)) return false;
  return settings.regularWorkdays.includes(new Date(`${dateKey}T00:00:00`).getDay());
}

export function monthDays(key: string) {
  const [year, month] = key.split("-").map(Number);
  const total = new Date(year, month, 0).getDate();
  return Array.from({ length: total }, (_, index) => `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`);
}

export function expectedWorkdaysForMonth(key: string, settings: WorkdaySettings) {
  return monthDays(key).filter((day) => isExpectedWorkday(day, settings)).length;
}

export function calculatePayroll(
  employee: Employee,
  key: string,
  records: AttendanceRecord[],
  workday: WorkdaySettings,
  inputs: PayrollInput[],
): PayrollCalculation {
  const employeeRecords = records.filter((record) => record.employeeId === employee.id && record.dateKey.startsWith(key));
  const presentRecords = employeeRecords.filter((record) => Boolean(record.clockInAt));
  const approved = employeeRecords.filter((record) => record.overtime.hasOvertime && record.overtimeApproved);
  const input = inputs.find((item) => item.employeeId === employee.id && item.monthKey === key);
  const expectedWorkdays = expectedWorkdaysForMonth(key, workday);
  const presentDays = presentRecords.length;
  const mealTotal = employee.payroll.showMealAllowance ? presentDays * employee.payroll.mealAllowancePerDay : 0;
  const transportTotal = employee.payroll.showTransportAllowance ? presentDays * employee.payroll.transportAllowancePerDay : 0;
  const overtimeAmount = approved.reduce((sum, record) => sum + record.overtimeAmount, 0);
  const deliveryDays = employeeRecords.filter((record) => record.delivery.hasDelivery).length;
  const deliveryItems = employeeRecords.reduce((sum, record) => sum + record.delivery.items.length, 0);
  const income = employee.payroll.baseSalary + mealTotal + transportTotal + (input?.commission || 0) + (input?.bonus || 0) + overtimeAmount + (input?.otherAllowance || 0);
  const deduction = (input?.kasbon || 0) + (input?.otherDeduction || 0);

  return {
    employee,
    monthKey: key,
    expectedWorkdays,
    presentDays,
    absentDays: Math.max(0, expectedWorkdays - presentDays),
    overtimeRecordedCount: employeeRecords.filter((record) => record.overtime.hasOvertime).length,
    overtimeApprovedCount: approved.length,
    overtimeRecordedMinutes: employeeRecords.reduce((sum, record) => sum + (record.overtime.hasOvertime ? record.overtime.overtimeMinutes : 0), 0),
    overtimeApprovedMinutes: approved.reduce((sum, record) => sum + record.overtime.overtimeMinutes, 0),
    deliveryDays,
    deliveryItems,
    holidayAttendanceCount: employeeRecords.filter((record) => record.isHolidayAttendance).length,
    baseSalary: employee.payroll.baseSalary,
    mealTotal,
    transportTotal,
    commission: input?.commission || 0,
    bonus: input?.bonus || 0,
    overtimeAmount,
    otherAllowance: input?.otherAllowance || 0,
    kasbon: input?.kasbon || 0,
    otherDeduction: input?.otherDeduction || 0,
    totalIncome: income,
    totalDeduction: deduction,
    takeHomePay: income - deduction,
    notes: input?.notes || "",
  };
}

export function calculationToRow(calc: PayrollCalculation): EmployeePayrollRow {
  return {
    employeeId: calc.employee.id,
    employeeSnapshot: structuredClone(calc.employee),
    attendanceSummary: {
      expectedWorkdays: calc.expectedWorkdays,
      presentDays: calc.presentDays,
      absentDays: calc.absentDays,
      overtimeApprovedCount: calc.overtimeApprovedCount,
      overtimeApprovedMinutes: calc.overtimeApprovedMinutes,
      deliveryDays: calc.deliveryDays,
      deliveryItems: calc.deliveryItems,
      holidayAttendanceCount: calc.holidayAttendanceCount,
    },
    baseSalary: calc.baseSalary,
    mealTotal: calc.mealTotal,
    transportTotal: calc.transportTotal,
    commissionInput: calc.commission,
    bonusInput: calc.bonus,
    overtimeAmount: calc.overtimeAmount,
    otherAllowance: calc.otherAllowance,
    kasbonDeduction: calc.kasbon,
    otherDeduction: calc.otherDeduction,
    totalIncome: calc.totalIncome,
    totalDeduction: calc.totalDeduction,
    takeHomePay: calc.takeHomePay,
    notes: calc.notes,
  };
}

export function payrollTotals(rows: EmployeePayrollRow[]) {
  return {
    baseSalary: rows.reduce((sum, row) => sum + row.baseSalary, 0),
    mealTotal: rows.reduce((sum, row) => sum + row.mealTotal, 0),
    transportTotal: rows.reduce((sum, row) => sum + row.transportTotal, 0),
    commission: rows.reduce((sum, row) => sum + row.commissionInput, 0),
    bonus: rows.reduce((sum, row) => sum + row.bonusInput, 0),
    overtimeAmount: rows.reduce((sum, row) => sum + row.overtimeAmount, 0),
    otherAllowance: rows.reduce((sum, row) => sum + row.otherAllowance, 0),
    totalIncome: rows.reduce((sum, row) => sum + row.totalIncome, 0),
    totalDeduction: rows.reduce((sum, row) => sum + row.totalDeduction, 0),
    takeHomePay: rows.reduce((sum, row) => sum + row.takeHomePay, 0),
  };
}

export function buildMonthlyPayroll(key: string, status: MonthlyPayroll["status"], company: CompanySettings, rows: EmployeePayrollRow[], existing?: MonthlyPayroll): MonthlyPayroll {
  const [year, month] = key.split("-").map(Number);
  const now = new Date().toISOString();
  return {
    id: existing?.id || uid("mpay"),
    month,
    year,
    monthKey: key,
    status,
    companySnapshot: structuredClone(company),
    employeePayrollRows: structuredClone(rows),
    totals: payrollTotals(rows),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    lockedAt: status === "locked" ? now : existing?.lockedAt || null,
  };
}

export function buildPayslip(calc: PayrollCalculation, company: CompanySettings, paymentDate: string): Payslip {
  const [year, month] = calc.monthKey.split("-").map(Number);
  const now = new Date().toISOString();
  return {
    id: uid("slip"),
    slipNumber: `NPN/${year}/${String(month).padStart(2, "0")}/${calc.employee.employeeId}`,
    employeeId: calc.employee.id,
    employeeSnapshot: structuredClone(calc.employee),
    companySnapshot: structuredClone(company),
    month,
    year,
    paymentDate,
    attendanceSummary: {
      expectedWorkdays: calc.expectedWorkdays,
      presentDays: calc.presentDays,
      absentDays: calc.absentDays,
      overtimeApprovedCount: calc.overtimeApprovedCount,
      overtimeApprovedMinutes: calc.overtimeApprovedMinutes,
      deliveryDays: calc.deliveryDays,
      holidayAttendanceCount: calc.holidayAttendanceCount,
    },
    incomeLines: [
      { label: "Gaji pokok", amount: calc.baseSalary },
      { label: "Uang makan", amount: calc.mealTotal },
      { label: "Transport", amount: calc.transportTotal },
      { label: "Komisi", amount: calc.commission },
      { label: "Bonus", amount: calc.bonus },
      { label: "Lembur", amount: calc.overtimeAmount },
      { label: "Allowance lain", amount: calc.otherAllowance },
    ],
    deductionLines: [
      { label: "Kasbon / potongan", amount: calc.kasbon },
      { label: "Potongan lain", amount: calc.otherDeduction },
    ],
    totalIncome: calc.totalIncome,
    totalDeduction: calc.totalDeduction,
    takeHomePay: calc.takeHomePay,
    notes: calc.notes,
    createdAt: now,
    updatedAt: now,
  };
}
