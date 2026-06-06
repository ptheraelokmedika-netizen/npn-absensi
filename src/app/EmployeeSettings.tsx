'use client';

import { useState } from 'react';
import { Employee } from './types';

interface EmployeeSettingsProps {
  employees: Employee[];
  onAddEmployee: (employee: Employee) => void;
  onUpdateEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employeeId: string) => void;
}

export function EmployeeSettings({ employees, onAddEmployee, onUpdateEmployee, onDeleteEmployee }: EmployeeSettingsProps) {
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    employeeId: '',
    department: '',
    position: '',
    joinDate: '',
  });

  const handleAddEmployee = () => {
    setFormData({
      id: Date.now().toString(),
      name: '',
      employeeId: '',
      department: '',
      position: '',
      joinDate: new Date().toISOString().split('T')[0],
    });
    setIsAddingEmployee(true);
  };

  const handleEditEmployee = (emp: Employee) => {
    setFormData(emp);
    setEditingId(emp.id);
  };

  const handleSave = () => {
    if (editingId) {
      const existing = employees.find(e => e.id === editingId);
      if (existing) {
        onUpdateEmployee(formData);
      }
    } else {
      onAddEmployee(formData);
    }
    setFormData({ id: '', name: '', employeeId: '', department: '', position: '', joinDate: '' });
    setIsAddingEmployee(false);
    setEditingId(null);
  };

  const handleCancel = () => {
    setFormData({ id: '', name: '', employeeId: '', department: '', position: '', joinDate: '' });
    setIsAddingEmployee(false);
    setEditingId(null);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-gray-800">Employee Settings</h3>
        <button
          onClick={handleAddEmployee}
          className="px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors text-sm"
        >
          + Add Employee
        </button>
      </div>

      {(isAddingEmployee || editingId) && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-gray-800 mb-4">{editingId ? 'Edit Employee' : 'Add New Employee'}</h4>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Employee ID"
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Position"
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="date"
              value={formData.joinDate}
              onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex-1 px-4 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600"
              >
                Save
              </button>
              <button
                onClick={handleCancel}
                className="flex-1 px-4 py-2 bg-gray-400 text-white font-semibold rounded-lg hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {employees.map(emp => (
          <div key={emp.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex-1">
              <p className="font-semibold text-gray-800">{emp.name}</p>
              <p className="text-xs text-gray-600">{emp.employeeId} • {emp.department}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleEditEmployee(emp)}
                className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
              >
                Edit
              </button>
              <button
                onClick={() => onDeleteEmployee(emp.id)}
                className="px-3 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
