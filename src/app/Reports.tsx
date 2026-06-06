'use client';

import { AttendanceRecord, Employee } from './types';

interface ReportsProps {
  records: AttendanceRecord[];
  employees: Employee[];
}

export function Reports({ records, employees }: ReportsProps) {
  const calculateStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().split('-').slice(0, 2).join('-');

    const todayRecords = records.filter(r => r.date === today);
    const monthRecords = records.filter(r => r.date.startsWith(thisMonth));

    const totalClockedIn = todayRecords.length;
    const totalOvertimeToday = todayRecords.filter(r => r.overtime).length;
    const totalRecordsThisMonth = monthRecords.length;
    const avgWorkHours = monthRecords.length > 0
      ? (monthRecords.reduce((sum, r) => {
          if (r.clockOutTime) {
            const [inH, inM] = r.clockInTime.split(':').map(Number);
            const [outH, outM] = r.clockOutTime.split(':').map(Number);
            return sum + ((outH * 60 + outM) - (inH * 60 + inM));
          }
          return sum;
        }, 0) / monthRecords.length / 60).toFixed(1)
      : 0;

    return { totalClockedIn, totalOvertimeToday, totalRecordsThisMonth, avgWorkHours };
  };

  const getEmployeeStats = (employeeId: string) => {
    const employeeRecords = records.filter(r => r.employeeId === employeeId);
    const completed = employeeRecords.filter(r => r.clockOutTime).length;
    const pending = employeeRecords.filter(r => !r.clockOutTime).length;
    return { total: employeeRecords.length, completed, pending };
  };

  const stats = calculateStats();

  return (
    <div>
      <h3 className="text-lg font-bold mb-4 text-gray-800">Attendance Reports</h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Clocked In Today</p>
          <p className="text-2xl font-bold text-blue-600">{stats.totalClockedIn}</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Overtime Today</p>
          <p className="text-2xl font-bold text-yellow-600">{stats.totalOvertimeToday}</p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">This Month</p>
          <p className="text-2xl font-bold text-purple-600">{stats.totalRecordsThisMonth}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 mb-1">Avg Work Hours</p>
          <p className="text-2xl font-bold text-green-600">{stats.avgWorkHours}h</p>
        </div>
      </div>

      <h4 className="font-semibold text-gray-800 mb-3">Employee Statistics</h4>
      <div className="space-y-2">
        {employees.map(emp => {
          const empStats = getEmployeeStats(emp.id);
          return (
            <div key={emp.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
              <span className="text-sm font-medium text-gray-700">{emp.name}</span>
              <span className="text-xs text-gray-600">
                Total: {empStats.total} | Completed: {empStats.completed} | Pending: {empStats.pending}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
