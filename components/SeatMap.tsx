import React, { useState } from 'react';
import { BusLayout, Seat, SeatStatus } from '../types';
import { getSeatLabel } from '../constants';
import { useApp } from '../context/AppContext';

interface Props {
  layout: BusLayout;
  bookedSeatIds?: string[];
  selectedSeatIds?: string[];
  onToggleSeat?: (seat: Seat) => void;
  basePrice?: number;
  readOnly?: boolean;
}

export const SeatMap: React.FC<Props> = ({ 
  layout, 
  bookedSeatIds = [], 
  selectedSeatIds = [], 
  onToggleSeat, 
  basePrice = 0,
  readOnly = false
}) => {
  const { currency } = useApp();
  const [activeDeck, setActiveDeck] = useState<'lower' | 'upper'>('lower');

  // Determine configuration based on deck presence
  const hasDecks = !!layout.decks;
  const currentConfig = hasDecks && layout.decks 
    ? layout.decks[activeDeck] 
    : { rows: layout.rows, cols: layout.cols, aisles: layout.aisles };

  const { rows, cols, aisles } = currentConfig;

  // Determine if it's a sleeper based on layout type (preferred) or name heuristic (legacy/fallback)
  const isSleeper = layout.type === 'sleeper' || (layout.name.toLowerCase().includes('sleeper') && !layout.name.toLowerCase().includes('semi') && hasDecks);

  // Helper to determine seat characteristics
  const getSeatConfig = (col: number) => {
    // Aisle checks
    const isAisleColumn = aisles.includes(col);
    if (isAisleColumn) return { isAisleColumn: true, label: '', priceOffset: 0, isWindow: false, isAisleSeat: false, isLeftWindow: false, isRightWindow: false };

    // Window checks
    const isLeftWindow = col === 0;
    const isRightWindow = col === cols - 1;
    const isWindow = isLeftWindow || isRightWindow;
    
    // Seat is next to aisle if it is adjacent to any aisle column
    const isAisleSeat = aisles.includes(col - 1) || aisles.includes(col + 1);
    
    let label = 'Standard';
    let priceOffset = 0;
    
    if (isSleeper) {
        label = 'Berth';
        priceOffset = activeDeck === 'upper' ? 0 : 5; // Lower berths often pricier or assume base is upper
    } else {
        if (isWindow) {
            label = 'Window';
            priceOffset = 5; 
        } else if (isAisleSeat) {
            label = 'Aisle';
        }
    }

    return { isWindow, isLeftWindow, isRightWindow, isAisleSeat, label, priceOffset, isAisleColumn: false };
  };

  const renderSeat = (row: number, col: number) => {
    const { isAisleColumn, isWindow, isLeftWindow, isRightWindow, isAisleSeat, label, priceOffset } = getSeatConfig(col);

    // Render Aisle
    if (isAisleColumn) {
      return (
        <div key={`aisle-${row}-${col}`} className={`flex justify-center items-center relative ${readOnly ? 'w-4 md:w-5' : 'w-8 md:w-12'}`}>
          <div className="h-full w-px border-l-2 border-dashed border-gray-300 absolute top-0 bottom-0 left-1/2 -translate-x-1/2"></div>
        </div>
      );
    }

    const deckPrefix = hasDecks ? (activeDeck === 'lower' ? 'L' : 'U') : undefined;
    const seatId = hasDecks ? `${deckPrefix}-${row}-${col}` : `${row}-${col}`;
    
    const isBooked = bookedSeatIds.includes(seatId);
    const isSelected = selectedSeatIds.includes(seatId);
    
    // Pass activeDeck (lower/upper) to match type signature of getSeatLabel
    const seatLabel = getSeatLabel(row, col, aisles, hasDecks ? activeDeck : undefined);
    const finalPrice = basePrice + priceOffset;

    // Dynamic classes based on type
    let typeClasses = "";
    if (!isSleeper) {
        if (isLeftWindow) typeClasses += " rounded-tl-xl rounded-bl-xl border-l-4 border-l-blue-300";
        if (isRightWindow) typeClasses += " rounded-tr-xl rounded-br-xl border-r-4 border-r-blue-300";
    } else {
        typeClasses += " border-l-2 border-r-2 border-gray-100 rounded-sm"; // Sleeper specific
    }

    if (isAisleSeat && !isSleeper) typeClasses += " bg-opacity-90"; 

    // Size classes based on readOnly (preview mode) vs interactive
    // Sleepers are taller/longer
    let sizeClasses = "";
    if (readOnly) {
        sizeClasses = isSleeper ? "w-6 h-10 text-[7px] m-0.5" : "w-5 h-5 text-[8px] m-0.5";
    } else {
        sizeClasses = isSleeper ? "w-12 h-20 md:w-16 md:h-24 m-1.5 text-xs" : "w-10 h-10 md:w-12 md:h-12 m-1 text-xs";
    }

    return (
      <div key={seatId} className="relative group">
        <button
          disabled={isBooked || readOnly}
          onClick={() => onToggleSeat && onToggleSeat({
            id: seatId,
            row,
            col,
            status: SeatStatus.AVAILABLE,
            isAisle: isAisleSeat,
            price: finalPrice,
            deck: hasDecks ? activeDeck : undefined
          })}
          className={`
            flex flex-col items-center justify-center font-bold transition-all duration-200 shadow-sm
            ${!isWindow && !isSleeper && 'rounded-lg'}
            ${sizeClasses}
            ${typeClasses}
            ${isBooked 
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-none shadow-none' 
              : isSelected 
                ? 'bg-indigo-600 text-white shadow-lg scale-105 z-10 border-indigo-700' 
                : 'bg-white border border-gray-300 text-gray-600 hover:border-indigo-400 hover:shadow-md'}
          `}
        >
          {isSleeper && (
              <div className={`absolute top-1 w-full text-center ${readOnly ? 'opacity-0' : 'opacity-100'}`}>
                <div className={`h-1 mx-auto bg-gray-200 rounded-full w-1/2 mb-1 ${isSelected ? 'bg-indigo-400' : ''}`}></div>
              </div>
          )}
          <span className={`${isSleeper ? 'mt-auto mb-2' : 'mb-0.5'}`}>{readOnly ? '' : seatLabel}</span>
          {!readOnly && !isBooked && !isSleeper && (
             <span className={`text-[9px] font-normal ${isSelected ? 'text-indigo-200' : 'text-gray-400'}`}>
               {currency.symbol}{finalPrice}
             </span>
          )}
        </button>
        
        {/* Hover Tooltip (Only if not readOnly) */}
        {!readOnly && !isBooked && (
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-20">
            <div className="bg-gray-900 text-white text-xs py-1 px-2 rounded whitespace-nowrap shadow-lg">
              {label} • {currency.symbol}{finalPrice}
            </div>
            <div className="w-2 h-2 bg-gray-900 rotate-45 absolute left-1/2 -bottom-1 -translate-x-1/2"></div>
          </div>
        )}
      </div>
    );
  };

  const renderRow = (row: number) => {
    const seats = [];
    for (let c = 0; c < cols; c++) {
      seats.push(renderSeat(row, c));
    }
    return (
      <div key={row} className={`flex justify-center items-stretch ${readOnly ? 'mb-1' : 'mb-2'}`}>
        {seats}
      </div>
    );
  };

  const allRows = [];
  for (let r = 0; r < rows; r++) {
    allRows.push(renderRow(r));
  }

  return (
    <div className="flex flex-col items-center">
        {hasDecks && (
            <div className={`flex bg-gray-200 rounded-lg p-1 mb-4 ${readOnly ? 'scale-75 origin-bottom' : ''}`}>
                <button 
                    onClick={(e) => { e.stopPropagation(); setActiveDeck('lower'); }}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${activeDeck === 'lower' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    Lower Deck
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); setActiveDeck('upper'); }}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${activeDeck === 'upper' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    Upper Deck
                </button>
            </div>
        )}

        <div className={`bg-gray-50 rounded-2xl border-2 border-gray-200 inline-block shadow-inner ${readOnly ? 'p-2' : 'p-6 md:p-8'} relative overflow-hidden`}>
        {/* Front Area */}
        {!readOnly && (
            <div className="flex justify-between items-end mb-8 border-b-2 border-gray-200 pb-4 border-dashed">
            <div className="text-gray-400 text-xs font-bold uppercase tracking-widest px-2">Entrance</div>
            <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-gray-200 rounded-full border-4 border-gray-300 flex items-center justify-center text-gray-500 mb-1">
                <span className="material-symbols-rounded">steering_wheel</span>
                </div>
                <span className="text-[10px] text-gray-400 font-bold uppercase">Driver</span>
            </div>
            </div>
        )}
        
        {/* Seat Grid */}
        <div className="flex flex-col">
            {allRows}
        </div>

        {/* Legend for Seat Types */}
        {!readOnly && (
            <div className="mt-8 pt-4 border-t border-gray-200 flex justify-center gap-4 text-xs text-gray-500 flex-wrap">
            {!isSleeper && (
                <>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 border-l-2 border-l-blue-300 border border-gray-200 bg-white rounded-sm"></div>
                    <span>Window (+{currency.symbol}5)</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 border border-gray-200 bg-white rounded-sm"></div>
                    <span>Standard</span>
                </div>
                </>
            )}
            {isSleeper && (
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-4 border border-gray-200 bg-white rounded-sm"></div>
                    <span>Sleeper Berth</span>
                </div>
            )}
             <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-gray-200 rounded-sm"></div>
                    <span>Booked</span>
                </div>
            </div>
        )}

        {!readOnly && (
            <div className="mt-2 text-center text-xs text-gray-300 font-bold uppercase tracking-[0.2em]">
            Rear of Bus
            </div>
        )}
        </div>
    </div>
  );
};