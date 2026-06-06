import { Employee, AttendanceRecord, CompanySettings, WorkdaySettings } from './types';

const STORAGE_KEYS = {
  EMPLOYEES: 'npn_employees',
  ATTENDANCE: 'npn_attendance',
  COMPANY_SETTINGS: 'npn_company_settings',
  WORKDAY_SETTINGS: 'npn_workday_settings',
  CURRENT_EMPLOYEE: 'npn_current_employee',
};

export const defaultCompanySettings: CompanySettings = {
  name: 'PT Nexora Prima Nusantara',
  workdayStart: '08:00',
  workdayEnd: '17:00',
  breakStartTime: '12:00',
  breakEndTime: '13:00',
  overtimeAfterHours: 9,
};

export const defaultWorkdaySettings: WorkdaySettings = {
  monday: true,
  tuesday: true,
  wednesday: true,
  thursday: true,
  friday: true,
  saturday: false,
  sunday: false,
  holidays: [],
};

export const defaultEmployees: Employee[] = [
  { id: '1', name: 'John Doe', employeeId: 'EMP001', department: 'IT', position: 'Developer', joinDate: '2023-01-15' },
  { id: '2', name: 'Jane Smith', employeeId: 'EMP002', department: 'HR', position: 'HR Manager', joinDate: '2023-02-20' },
  { id: '3', name: 'Ahmad Rahman', employeeId: 'EMP003', department: 'Sales', position: 'Sales Executive', joinDate: '2023-03-10' },
];

export function getEmployees(): Employee[] {
  if (typeof window === 'undefined') return defaultEmployees;
  const stored = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
  return stored ? JSON.parse(stored) : defaultEmployees;
}

export function saveEmployees(employees: Employee[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
}

export function getAttendanceRecords(): AttendanceRecord[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
  return stored ? JSON.parse(stored) : [];
}

export function saveAttendanceRecords(records: AttendanceRecord[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));
}

export function getCompanySettings(): CompanySettings {
  if (typeof window === 'undefined') return defaultCompanySettings;
  const stored = localStorage.getItem(STORAGE_KEYS.COMPANY_SETTINGS);
  return stored ? JSON.parse(stored) : defaultCompanySettings;
}

export function saveCompanySettings(settings: CompanySettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.COMPANY_SETTINGS, JSON.stringify(settings));
}

export function getWorkdaySettings(): WorkdaySettings {
  if (typeof window === 'undefined') return defaultWorkdaySettings;
  const stored = localStorage.getItem(STORAGE_KEYS.WORKDAY_SETTINGS);
  return stored ? JSON.parse(stored) : defaultWorkdaySettings;
}

export function saveWorkdaySettings(settings: WorkdaySettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.WORKDAY_SETTINGS, JSON.stringify(settings));
}

export function getCurrentEmployee(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.CURRENT_EMPLOYEE);
}

export function setCurrentEmployee(employeeId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CURRENT_EMPLOYEE, employeeId);
}

export function getTodayRecords(employeeId: string): AttendanceRecord[] {
  const records = getAttendanceRecords();
  const today = new Date().toISOString().split('T')[0];
  return records.filter(r => r.employeeId === employeeId && r.date === today);
}

export function getTodayRecord(employeeId: string): AttendanceRecord | undefined {
  return getTodayRecords(employeeId)[0];
}

export function addAttendanceRecord(record: AttendanceRecord): void {
  const records = getAttendanceRecords();
  records.push(record);
  saveAttendanceRecords(records);
}

export function updateAttendanceRecord(recordId: string, updates: Partial<AttendanceRecord>): void {
  const records = getAttendanceRecords();
  const index = records.findIndex(r => r.id === recordId);
  if (index >= 0) {
    records[index] = { ...records[index], ...updates };
    saveAttendanceRecords(records);
  }
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function calculateDuration(clockInTime: string, clockOutTime: string): number {
  const [inH, inM] = clockInTime.split(':').map(Number);
  const [outH, outM] = clockOutTime.split(':').map(Number);
  return (outH * 60 + outM) - (inH * 60 + inM);
}
