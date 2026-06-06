'use client';

import { Employee } from './types';

interface EmployeeSelectorProps {
  employees: Employee[];
  currentEmployeeId: string | null;
  onEmployeeChange: (employeeId: string) => void;
}

export function EmployeeSelector({ employees, currentEmployeeId, onEmployeeChange }: EmployeeSelectorProps) {
  const currentEmployee = employees.find(e => e.id === currentEmployeeId);

  return (
    <div className="mb-8">
      <label className="block text-sm font-medium text-gray-700 mb-2">Select Employee</label>
      <select
        value={currentEmployeeId || ''}
        onChange={(e) => onEmployeeChange(e.target.value)}
        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <option value="">-- Choose Employee --</option>
        {employees.map(emp => (
          <option key={emp.id} value={emp.id}>
            {emp.name} ({emp.employeeId})
          </option>
        ))}
      </select>
      {currentEmployee && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-gray-600"><strong>Name:</strong> {currentEmployee.name}</p>
          <p className="text-sm text-gray-600"><strong>ID:</strong> {currentEmployee.employeeId}</p>
          <p className="text-sm text-gray-600"><strong>Department:</strong> {currentEmployee.department}</p>
          <p className="text-sm text-gray-600"><strong>Position:</strong> {currentEmployee.position}</p>
        </div>
      )}
    </div>
  );
}
