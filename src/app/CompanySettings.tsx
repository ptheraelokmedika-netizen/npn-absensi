'use client';

import { CompanySettings as CompanySettingsType } from './types';

interface CompanySettingsProps {
  settings: CompanySettingsType;
  onSave: (settings: CompanySettingsType) => void;
}

export function CompanySettings({ settings, onSave }: CompanySettingsProps) {
  const [formData, setFormData] = React.useState(settings);
  const [isSaved, setIsSaved] = React.useState(false);

  const handleSave = () => {
    onSave(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div>
      <h3 className="text-lg font-bold mb-4 text-gray-800">Company Settings</h3>
      <div className="space-y-4 max-w-md">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Workday Start Time</label>
          <input
            type="time"
            value={formData.workdayStart}
            onChange={(e) => setFormData({ ...formData, workdayStart: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Workday End Time</label>
          <input
            type="time"
            value={formData.workdayEnd}
            onChange={(e) => setFormData({ ...formData, workdayEnd: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Break Start Time (optional)</label>
          <input
            type="time"
            value={formData.breakStartTime || ''}
            onChange={(e) => setFormData({ ...formData, breakStartTime: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Break End Time (optional)</label>
          <input
            type="time"
            value={formData.breakEndTime || ''}
            onChange={(e) => setFormData({ ...formData, breakEndTime: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Overtime After (hours)</label>
          <input
            type="number"
            value={formData.overtimeAfterHours}
            onChange={(e) => setFormData({ ...formData, overtimeAfterHours: parseFloat(e.target.value) })}
            min="1"
            max="24"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          onClick={handleSave}
          className="w-full px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors"
        >
          Save Settings
        </button>
        {isSaved && <p className="text-green-600 text-sm font-medium">✓ Settings saved successfully!</p>}
      </div>
    </div>
  );
}

import React from 'react';
