
import React from 'react';
import { SEATING_TEMPLATES } from '../constants';
import { BusLayout } from '../types';
import { SeatMap } from './SeatMap';

interface Props {
  selectedLayout: BusLayout;
  onSelect: (layout: BusLayout) => void;
}

export const SeatingLayoutSelector: React.FC<Props> = ({ selectedLayout, onSelect }) => {
  return (
    <div className="space-y-4">
      <label className="block text-xs font-semibold text-gray-500 uppercase">Select Seating Layout</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SEATING_TEMPLATES.map((template) => {
          const isSelected = selectedLayout.id === template.id;
          return (
            <div
              key={template.id}
              onClick={() => onSelect(template)}
              className={`
                relative cursor-pointer rounded-lg border-2 p-4 transition-all duration-200 flex flex-col items-center gap-3
                ${isSelected 
                  ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' 
                  : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'}
              `}
            >
              <div className="text-center">
                <h3 className={`font-bold text-sm ${isSelected ? 'text-indigo-900' : 'text-gray-800'}`}>
                  {template.name}
                </h3>
                <p className="text-xs text-gray-500">{template.rows * (template.cols - template.aisles.length)} Seats • {template.seatPattern}</p>
              </div>
              
              <div className="opacity-80 pointer-events-none scale-90">
                 <SeatMap layout={template} readOnly={true} />
              </div>

              {isSelected && (
                <div className="absolute top-2 right-2 text-indigo-600">
                  <span className="material-symbols-rounded text-xl">check_circle</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
