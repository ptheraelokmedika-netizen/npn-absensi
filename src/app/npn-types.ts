export type EmployeeStatus = "Aktif" | "Nonaktif";
export type EmploymentType = "Permanent" | "Probation" | "Freelance";
export type AttendanceStatus = "Belum Masuk" | "Sedang Masuk" | "Selesai" | "Masuk Hari Libur";
export type HolidayType = "Tanggal Merah" | "Libur Perusahaan" | "Cuti Bersama" | "Special Off";
export type OvertimePaymentType = "fixed" | "hourly" | "manual" | null;
export type MonthlyPayrollStatus = "draft" | "saved" | "locked";

export type CompanySettings = {
  companyName: string;
  outletName: string;
  address: string;
  phone: string;
  appTitle: string;
  logo?: string;
  updatedAt: string;
};

export type EmployeePayrollSettings = {
  baseSalary: number;
  mealAllowancePerDay: number;
  transportAllowancePerDay: number;
  showMealAllowance: boolean;
  showTransportAllowance: boolean;
  commissionEligible: boolean;
  bonusEligible: boolean;
  kasbonEligible: boolean;
  payrollNotes: string;
};

export type Employee = {
  id: string;
  employeeId: string;
  name: string;
  position: string;
  status: EmployeeStatus;
  employmentType: EmploymentType;
  phone: string;
  notes: string;
  payroll: EmployeePayrollSettings;
  createdAt: string;
  updatedAt: string;
};

export type PositionCategory = {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AttendanceRecord = {
  id: string;
  employeeId: string;
  dateKey: string;
  clockInAt: string;
  clockOutAt: string | null;
  status: AttendanceStatus;
  overtime: {
    hasOvertime: boolean;
    overtimeMinutes: number;
    overtimeNote: string;
  };
  delivery: {
    hasDelivery: boolean;
    items: string[];
    destination: string;
    note: string;
  };
  isHolidayAttendance: boolean;
  isExpectedWorkday: boolean;
  correctionNote: string;
  overtimeApproved: boolean;
  overtimePaymentType: OvertimePaymentType;
  overtimeRate: number;
  overtimeAmount: number;
  overtimeApprovalNote: string;
  overtimeApprovedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WorkdaySettings = {
  regularWorkdays: number[];
  holidays: {
    id: string;
    dateKey: string;
    name: string;
    type: HolidayType;
    notes: string;
  }[];
  workdayOverrides: {
    id: string;
    dateKey: string;
    reason: string;
    notes: string;
  }[];
};

export type PayrollInput = {
  id: string;
  employeeId: string;
  monthKey: string;
  commission: number;
  bonus: number;
  otherAllowance: number;
  kasbon: number;
  otherDeduction: number;
  notes: string;
  updatedAt: string;
};

export type PayrollCalculation = {
  employee: Employee;
  monthKey: string;
  expectedWorkdays: number;
  presentDays: number;
  absentDays: number;
  overtimeRecordedCount: number;
  overtimeApprovedCount: number;
  overtimeRecordedMinutes: number;
  overtimeApprovedMinutes: number;
  deliveryDays: number;
  deliveryItems: number;
  holidayAttendanceCount: number;
  baseSalary: number;
  mealTotal: number;
  transportTotal: number;
  commission: number;
  bonus: number;
  overtimeAmount: number;
  otherAllowance: number;
  kasbon: number;
  otherDeduction: number;
  totalIncome: number;
  totalDeduction: number;
  takeHomePay: number;
  notes: string;
};

export type EmployeePayrollRow = {
  employeeId: string;
  employeeSnapshot: Employee;
  attendanceSummary: {
    expectedWorkdays: number;
    presentDays: number;
    absentDays: number;
    overtimeApprovedCount: number;
    overtimeApprovedMinutes: number;
    deliveryDays: number;
    deliveryItems: number;
    holidayAttendanceCount: number;
  };
  baseSalary: number;
  mealTotal: number;
  transportTotal: number;
  commissionInput: number;
  bonusInput: number;
  overtimeAmount: number;
  otherAllowance: number;
  kasbonDeduction: number;
  otherDeduction: number;
  totalIncome: number;
  totalDeduction: number;
  takeHomePay: number;
  notes: string;
};

export type MonthlyPayroll = {
  id: string;
  month: number;
  year: number;
  monthKey: string;
  status: MonthlyPayrollStatus;
  companySnapshot: CompanySettings;
  employeePayrollRows: EmployeePayrollRow[];
  totals: {
    baseSalary: number;
    mealTotal: number;
    transportTotal: number;
    commission: number;
    bonus: number;
    overtimeAmount: number;
    otherAllowance: number;
    totalIncome: number;
    totalDeduction: number;
    takeHomePay: number;
  };
  createdAt: string;
  updatedAt: string;
  lockedAt: string | null;
};

export type Payslip = {
  id: string;
  slipNumber: string;
  employeeId: string;
  employeeSnapshot: Employee;
  companySnapshot: CompanySettings;
  month: number;
  year: number;
  paymentDate: string;
  attendanceSummary: {
    expectedWorkdays: number;
    presentDays: number;
    absentDays: number;
    overtimeApprovedCount: number;
    overtimeApprovedMinutes: number;
    deliveryDays: number;
    holidayAttendanceCount: number;
  };
  incomeLines: { label: string; amount: number }[];
  deductionLines: { label: string; amount: number }[];
  totalIncome: number;
  totalDeduction: number;
  takeHomePay: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};
