'use client';

import React, { useState } from 'react';
import { WorkdaySettings as WorkdaySettingsType, HolidayDate } from './types';

interface WorkdaySettingsProps {
  settings: WorkdaySettingsType;
  onSave: (settings: WorkdaySettingsType) => void;
}

export function WorkdaySettings({ settings, onSave }: WorkdaySettingsProps) {
  const [formData, setFormData] = useState(settings);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  const handleWorkdayChange = (day: keyof Omit<WorkdaySettingsType, 'holidays'>, value: boolean) => {
    setFormData({
      ...formData,
      [day]: value,
    });
  };

  const handleAddHoliday = () => {
    if (newHolidayDate && newHolidayName) {
      setFormData({
        ...formData,
        holidays: [...formData.holidays, { date: newHolidayDate, name: newHolidayName }],
      });
      setNewHolidayDate('');
      setNewHolidayName('');
    }
  };

  const handleRemoveHoliday = (date: string) => {
    setFormData({
      ...formData,
      holidays: formData.holidays.filter(h => h.date !== date),
    });
  };

  const handleSave = () => {
    onSave(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div>
      <h3 className="text-lg font-bold mb-4 text-gray-800">Workday & Holiday Settings</h3>

      <div className="mb-6">
        <h4 className="font-semibold text-gray-800 mb-3">Working Days</h4>
        <div className="space-y-2">
          {(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const).map(day => (
            <label key={day} className="flex items-center gap-3 p-2 cursor-pointer hover:bg-gray-50 rounded">
              <input
                type="checkbox"
                checked={formData[day]}
                onChange={(e) => handleWorkdayChange(day, e.target.checked)}
                className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-700 capitalize font-medium">{day}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h4 className="font-semibold text-gray-800 mb-3">Holidays</h4>
        <div className="space-y-3 mb-4">
          <div className="flex gap-2">
            <input
              type="date"
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Holiday Name"
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddHoliday}
              className="px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600"
            >
              Add
            </button>
          </div>
        </div>

        {formData.holidays.length > 0 && (
          <div className="space-y-2">
            {formData.holidays.map(holiday => (
              <div key={holiday.date} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div>
                  <p className="font-semibold text-gray-800">{holiday.name}</p>
                  <p className="text-sm text-gray-600">{new Date(holiday.date).toLocaleDateString('id-ID')}</p>
                </div>
                <button
                  onClick={() => handleRemoveHoliday(holiday.date)}
                  className="px-3 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={handleSave}
        className="w-full px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors"
      >
        Save Settings
      </button>
      {isSaved && <p className="text-green-600 text-sm font-medium mt-2">✓ Settings saved successfully!</p>}
    </div>
  );
}
