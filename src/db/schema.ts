import { boolean, integer, jsonb, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

export const companySettings = pgTable("company_settings", {
  id: text("id").primaryKey().default("default"),
  companyName: text("company_name").notNull(),
  outletName: text("outlet_name"),
  address: text("address"),
  phone: text("phone"),
  appTitle: text("app_title"),
  logoUrl: text("logo_url"),
  logoData: text("logo_data"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const positions = pgTable("positions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const employees = pgTable("employees", {
  id: text("id").primaryKey(),
  employeeCode: text("employee_code").notNull().unique(),
  name: text("name").notNull(),
  position: text("position").notNull(),
  employmentType: text("employment_type").notNull(),
  status: text("status").notNull(),
  phone: text("phone"),
  notes: text("notes"),
  baseSalary: integer("base_salary").notNull().default(0),
  mealAllowancePerDay: integer("meal_allowance_per_day").notNull().default(0),
  transportAllowancePerDay: integer("transport_allowance_per_day").notNull().default(0),
  showMealAllowance: boolean("show_meal_allowance").notNull().default(true),
  showTransportAllowance: boolean("show_transport_allowance").notNull().default(false),
  commissionEligible: boolean("commission_eligible").notNull().default(true),
  bonusEligible: boolean("bonus_eligible").notNull().default(true),
  kasbonEligible: boolean("kasbon_eligible").notNull().default(true),
  payrollNotes: text("payroll_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendanceRecords = pgTable("attendance_records", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").references(() => employees.id),
  dateKey: text("date_key").notNull(),
  clockInAt: timestamp("clock_in_at", { withTimezone: true }),
  clockOutAt: timestamp("clock_out_at", { withTimezone: true }),
  status: text("status").notNull(),
  hasOvertime: boolean("has_overtime").default(false),
  overtimeMinutes: integer("overtime_minutes").default(0),
  overtimeNote: text("overtime_note"),
  hasDelivery: boolean("has_delivery").default(false),
  deliveryItems: jsonb("delivery_items").notNull().default([]),
  deliveryDestination: text("delivery_destination"),
  deliveryNote: text("delivery_note"),
  isHolidayAttendance: boolean("is_holiday_attendance").default(false),
  isExpectedWorkday: boolean("is_expected_workday").default(true),
  correctionNote: text("correction_note"),
  overtimeApproved: boolean("overtime_approved").default(false),
  overtimePaymentType: text("overtime_payment_type"),
  overtimeRate: integer("overtime_rate").default(0),
  overtimeAmount: integer("overtime_amount").default(0),
  overtimeApprovalNote: text("overtime_approval_note"),
  overtimeApprovedAt: timestamp("overtime_approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  employeeDateUnique: unique("attendance_employee_date_unique").on(table.employeeId, table.dateKey),
}));

export const workdaySettings = pgTable("workday_settings", {
  id: text("id").primaryKey().default("default"),
  regularWorkdays: jsonb("regular_workdays").notNull().default([1, 2, 3, 4, 5, 6]),
  holidays: jsonb("holidays").notNull().default([]),
  workdayOverrides: jsonb("workday_overrides").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const monthlyPayrolls = pgTable("monthly_payrolls", {
  id: text("id").primaryKey(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  status: text("status").notNull(),
  companySnapshot: jsonb("company_snapshot").notNull(),
  employeePayrollRows: jsonb("employee_payroll_rows").notNull(),
  totals: jsonb("totals").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
}, (table) => ({
  monthYearUnique: unique("monthly_payroll_month_year_unique").on(table.month, table.year),
}));

export const payslips = pgTable("payslips", {
  id: text("id").primaryKey(),
  slipNumber: text("slip_number").notNull().unique(),
  employeeId: text("employee_id"),
  employeeSnapshot: jsonb("employee_snapshot").notNull(),
  companySnapshot: jsonb("company_snapshot").notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  paymentDate: text("payment_date"),
  attendanceSummary: jsonb("attendance_summary").notNull(),
  incomeLines: jsonb("income_lines").notNull(),
  deductionLines: jsonb("deduction_lines").notNull(),
  totalIncome: integer("total_income").notNull(),
  totalDeduction: integer("total_deduction").notNull(),
  takeHomePay: integer("take_home_pay").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  payslipEmployeeMonthUnique: unique("payslip_employee_month_year_unique").on(table.employeeId, table.month, table.year),
}));
