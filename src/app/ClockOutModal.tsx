'use client';

import { useState } from 'react';

interface ClockOutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: { overtime: boolean; deliveryItems?: string; deliveryDestination?: string }) => void;
}

export function ClockOutModal({ isOpen, onClose, onConfirm }: ClockOutModalProps) {
  const [overtime, setOvertime] = useState(false);
  const [deliveryItems, setDeliveryItems] = useState('');
  const [deliveryDestination, setDeliveryDestination] = useState('');

  const handleConfirm = () => {
    onConfirm({
      overtime,
      deliveryItems: deliveryItems || undefined,
      deliveryDestination: deliveryDestination || undefined,
    });
    setOvertime(false);
    setDeliveryItems('');
    setDeliveryDestination('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold mb-6 text-gray-800">Clock Out Details</h3>

        <div className="mb-6">
          <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              checked={overtime}
              onChange={(e) => setOvertime(e.target.checked)}
              className="w-5 h-5 text-blue-500 rounded focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-gray-700 font-medium">Did you work overtime?</span>
          </label>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Items (optional)</label>
          <input
            type="text"
            value={deliveryItems}
            onChange={(e) => setDeliveryItems(e.target.value)}
            placeholder="e.g., Documents, Samples, etc."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Destination (optional)</label>
          <input
            type="text"
            value={deliveryDestination}
            onChange={(e) => setDeliveryDestination(e.target.value)}
            placeholder="e.g., Jakarta, Bandung, etc."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 px-4 py-2 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
