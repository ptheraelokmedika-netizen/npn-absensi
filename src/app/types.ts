export interface Employee {
  id: string;
  name: string;
  employeeId: string;
  department: string;
  position: string;
  joinDate: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  clockInTime: string;
  clockOutTime?: string;
  duration?: number;
  overtime: boolean;
  deliveryItems?: string;
  deliveryDestination?: string;
  notes?: string;
}

export interface CompanySettings {
  name: string;
  logo?: string;
  workdayStart: string;
  workdayEnd: string;
  breakStartTime?: string;
  breakEndTime?: string;
  overtimeAfterHours: number;
}

export interface HolidayDate {
  date: string;
  name: string;
}

export interface WorkdaySettings {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
  holidays: HolidayDate[];
}
