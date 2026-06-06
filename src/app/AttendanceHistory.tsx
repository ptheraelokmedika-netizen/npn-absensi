'use client';

import { AttendanceRecord, Employee } from './types';

interface AttendanceHistoryProps {
  records: AttendanceRecord[];
  employees: Employee[];
}

export function AttendanceHistory({ records, employees }: AttendanceHistoryProps) {
  const getEmployeeName = (employeeId: string) => {
    return employees.find(e => e.id === employeeId)?.name || 'Unknown';
  };

  const calculateDuration = (clockInTime: string, clockOutTime?: string) => {
    if (!clockOutTime) return '-';
    const [inH, inM] = clockInTime.split(':').map(Number);
    const [outH, outM] = clockOutTime.split(':').map(Number);
    const minutes = (outH * 60 + outM) - (inH * 60 + inM);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const sortedRecords = [...records].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div>
      <h3 className="text-lg font-bold mb-4 text-gray-800">Recent Attendance History</h3>
      {sortedRecords.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No attendance records yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 border-b border-gray-300">
              <tr>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">Date</th>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">Employee</th>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">Clock In</th>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">Clock Out</th>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">Duration</th>
                <th className="px-4 py-2 text-left text-gray-700 font-semibold">OT</th>
              </tr>
            </thead>
            <tbody>
              {sortedRecords.slice(0, 10).map((record) => (
                <tr key={record.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">{new Date(record.date).toLocaleDateString('id-ID')}</td>
                  <td className="px-4 py-3 text-gray-700">{getEmployeeName(record.employeeId)}</td>
                  <td className="px-4 py-3 text-gray-700">{record.clockInTime}</td>
                  <td className="px-4 py-3 text-gray-700">{record.clockOutTime || '-'}</td>
                  <td className="px-4 py-3 text-gray-700">{calculateDuration(record.clockInTime, record.clockOutTime)}</td>
                  <td className="px-4 py-3">
                    {record.overtime ? <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold">Yes</span> : <span className="text-gray-500">-</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
