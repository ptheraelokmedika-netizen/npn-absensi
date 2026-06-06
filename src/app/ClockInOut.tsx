'use client';

import { AttendanceRecord } from './types';

interface ClockInOutProps {
  todayRecord: AttendanceRecord | undefined;
  onClockIn: () => void;
  onClockOut: () => void;
  disabled: boolean;
}

export function ClockInOut({ todayRecord, onClockIn, onClockOut, disabled }: ClockInOutProps) {
  const isClockedIn = !!todayRecord?.clockInTime && !todayRecord?.clockOutTime;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      <button
        onClick={onClockIn}
        disabled={disabled || isClockedIn}
        className="py-4 px-6 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg"
      >
        ✓ Clock In
        {todayRecord?.clockInTime && <div className="text-sm mt-1">{todayRecord.clockInTime}</div>}
      </button>
      <button
        onClick={onClockOut}
        disabled={disabled || !isClockedIn}
        className="py-4 px-6 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg"
      >
        ✕ Clock Out
        {todayRecord?.clockOutTime && <div className="text-sm mt-1">{todayRecord.clockOutTime}</div>}
      </button>
    </div>
  );
}
