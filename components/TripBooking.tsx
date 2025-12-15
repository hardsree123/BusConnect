
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SeatMap } from './SeatMap';
import { Seat, Passenger, Gender, ContactDetails, Booking } from '../types';
import { getSeatLabel, getBusCapacity } from '../constants';

interface Props {
  tripId: string | null;
  onBack: () => void;
  onSuccess: () => void;
}

type Step = 'SEATS' | 'DETAILS' | 'PAYMENT' | 'CONFIRMED';

export const TripBooking: React.FC<Props> = ({ tripId, onBack, onSuccess }) => {
  const { getTripDetails, bookSeats, currency } = useApp();
  const trip = tripId ? getTripDetails(tripId) : undefined;
  
  const [currentStep, setCurrentStep] = useState<Step>('SEATS');
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [contact, setContact] = useState<ContactDetails>({
    phone: '',
    email: '',
    address: '',
    isBusinessTravel: false,
    gstNumber: '',
    companyName: ''
  });

  const [isProcessing, setIsProcessing] = useState(false);

  if (!trip) return null;

  // Calculate total price dynamically based on selected seats
  const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const totalSeats = getBusCapacity(trip.bus.layout);

  const handleToggleSeat = (seat: Seat) => {
    if (selectedSeats.find(s => s.id === seat.id)) {
      setSelectedSeats(prev => prev.filter(s => s.id !== seat.id));
      // Also remove associated passenger data
      setPassengers(prev => prev.filter(p => p.seatId !== seat.id));
    } else {
      setSelectedSeats(prev => [...prev, seat]);
      // Initialize empty passenger
      setPassengers(prev => [...prev, {
        seatId: seat.id,
        name: '',
        age: 0,
        gender: Gender.MALE
      }]);
    }
  };

  const handlePassengerChange = (seatId: string, field: keyof Passenger, value: any) => {
    setPassengers(prev => prev.map(p => p.seatId === seatId ? { ...p, [field]: value } : p));
  };

  const handleContactChange = (field: keyof ContactDetails, value: any) => {
    setContact(prev => ({ ...prev, [field]: value }));
  };

  const validateDetails = () => {
    const passengersValid = passengers.every(p => p.name.trim() !== '' && p.age > 0);
    const contactValid = contact.phone.trim() !== '' && contact.email.trim() !== '';
    const businessValid = !contact.isBusinessTravel || (contact.isBusinessTravel && !!contact.gstNumber);
    return passengersValid && contactValid && businessValid;
  };

  const handleConfirmBooking = async () => {
    setIsProcessing(true);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      tripId: trip.id,
      seatIds: selectedSeats.map(s => s.id),
      passengers,
      contactDetails: contact,
      totalAmount: totalPrice,
      bookingDate: new Date().toISOString(),
      status: 'CONFIRMED'
    };

    bookSeats(trip.id, newBooking);
    setIsProcessing(false);
    setCurrentStep('CONFIRMED');
  };

  // --- RENDER STEPS ---

  const renderConfirmed = () => (
    <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto mt-10 border border-gray-100">
      <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
              <span className="material-symbols-rounded text-4xl text-green-600">check_circle</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Booking Confirmed!</h2>
          <p className="text-gray-500 text-sm">E-ticket sent to {contact.email}</p>
      </div>
      
      {/* Ticket View */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden relative mb-6">
         {/* Perforated edge visual */}
         <div className="absolute top-1/2 left-0 -translate-x-1/2 w-4 h-4 bg-white rounded-full border-r border-gray-200"></div>
         <div className="absolute top-1/2 right-0 translate-x-1/2 w-4 h-4 bg-white rounded-full border-l border-gray-200"></div>
         <div className="absolute top-1/2 left-2 right-2 border-t border-dashed border-gray-300"></div>

         <div className="p-5">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Origin</div>
                    <div className="text-lg font-bold text-gray-900">{trip.route.origin}</div>
                </div>
                <div className="text-right">
                     <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Destination</div>
                    <div className="text-lg font-bold text-gray-900">{trip.route.destination}</div>
                </div>
            </div>
            <div className="flex justify-between items-center bg-white p-3 rounded border border-gray-100 shadow-sm">
                <div>
                     <div className="text-[10px] text-gray-500 uppercase font-bold">Date</div>
                     <div className="font-semibold text-gray-800">{trip.date}</div>
                </div>
                 <div>
                     <div className="text-[10px] text-gray-500 uppercase font-bold">Time</div>
                     <div className="font-semibold text-gray-800">{trip.departureTime}</div>
                </div>
            </div>
         </div>
         
         <div className="p-5 bg-white">
            <div className="flex justify-between items-center mb-2">
               <span className="text-sm text-gray-500">Bus</span>
               <span className="text-sm font-medium text-gray-900">{trip.bus.name}</span>
            </div>
            <div className="space-y-1 mb-4">
               {passengers.map((p, idx) => {
                 const seat = selectedSeats.find(s => s.id === p.seatId);
                 const aisleConfig = trip.bus.layout.decks 
                    ? (seat?.deck === 'lower' ? trip.bus.layout.decks.lower.aisles : trip.bus.layout.decks.upper.aisles) 
                    : trip.bus.layout.aisles;
                 const seatLabel = seat ? getSeatLabel(seat.row, seat.col, aisleConfig, seat.deck) : '?';
                 
                 return (
                   <div key={idx} className="flex justify-between text-xs text-gray-600">
                      <span>{p.name} ({p.gender}, {p.age})</span>
                      <span className="font-bold text-gray-800">{seatLabel}</span>
                   </div>
                 );
               })}
            </div>
            <div className="flex justify-between items-center pt-3 mt-2 border-t border-gray-100">
                <span className="text-sm font-bold text-gray-500">Total Paid</span>
                <span className="text-xl font-bold text-indigo-600">{currency.symbol}{totalPrice}</span>
            </div>
         </div>
      </div>

      <button 
        onClick={onSuccess}
        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
      >
        Back to Search
      </button>
    </div>
  );

  const renderDetailsForm = () => (
    <div className="bg-white rounded-xl shadow-md p-6 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Passenger Details</h2>
      
      <div className="space-y-6">
        {passengers.map((p, index) => {
           const seat = selectedSeats.find(s => s.id === p.seatId);
           const aisleConfig = trip.bus.layout.decks 
              ? (seat?.deck === 'lower' ? trip.bus.layout.decks.lower.aisles : trip.bus.layout.decks.upper.aisles) 
              : trip.bus.layout.aisles;
           const seatLabel = seat ? getSeatLabel(seat.row, seat.col, aisleConfig, seat.deck) : 'Unknown';

           return (
             <div key={p.seatId} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
               <div className="flex justify-between items-center mb-3">
                 <h3 className="font-bold text-indigo-800 text-sm">Passenger {index + 1}</h3>
                 <span className="bg-white px-2 py-1 rounded border text-xs font-bold text-gray-600">Seat {seatLabel}</span>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                 <div className="md:col-span-1">
                   <input
                     type="text"
                     placeholder="Full Name"
                     value={p.name}
                     onChange={e => handlePassengerChange(p.seatId, 'name', e.target.value)}
                     className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                   />
                 </div>
                 <div>
                   <input
                     type="number"
                     placeholder="Age"
                     min="1"
                     max="120"
                     value={p.age || ''}
                     onChange={e => handlePassengerChange(p.seatId, 'age', parseInt(e.target.value))}
                     className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                   />
                 </div>
                 <div>
                   <select
                     value={p.gender}
                     onChange={e => handlePassengerChange(p.seatId, 'gender', e.target.value)}
                     className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                   >
                     {Object.values(Gender).map(g => <option key={g} value={g}>{g}</option>)}
                   </select>
                 </div>
               </div>
             </div>
           );
        })}

        <div className="border-t pt-6">
           <h3 className="text-lg font-bold text-gray-800 mb-4">Contact Information</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Email</label>
                <input
                   type="email"
                   value={contact.email}
                   onChange={e => handleContactChange('email', e.target.value)}
                   className="w-full border p-2 rounded mt-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                   placeholder="For ticket delivery"
                />
             </div>
             <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Phone</label>
                <input
                   type="tel"
                   value={contact.phone}
                   onChange={e => handleContactChange('phone', e.target.value)}
                   className="w-full border p-2 rounded mt-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                   placeholder="For travel updates"
                />
             </div>
             <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase">Address (Optional)</label>
                <input
                   type="text"
                   value={contact.address}
                   onChange={e => handleContactChange('address', e.target.value)}
                   className="w-full border p-2 rounded mt-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
             </div>
           </div>
        </div>

        <div className="bg-indigo-50 p-4 rounded-lg">
           <label className="flex items-center space-x-2 cursor-pointer mb-2">
              <input 
                type="checkbox" 
                checked={contact.isBusinessTravel}
                onChange={e => handleContactChange('isBusinessTravel', e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span className="text-sm font-bold text-indigo-900">This is a business trip (GST Invoice)</span>
           </label>
           
           {contact.isBusinessTravel && (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 pl-6">
               <input
                 type="text"
                 placeholder="Company Name"
                 value={contact.companyName}
                 onChange={e => handleContactChange('companyName', e.target.value)}
                 className="w-full border p-2 rounded text-sm outline-none"
               />
               <input
                 type="text"
                 placeholder="GST Number"
                 value={contact.gstNumber}
                 onChange={e => handleContactChange('gstNumber', e.target.value)}
                 className="w-full border p-2 rounded text-sm outline-none"
               />
             </div>
           )}
        </div>
      </div>

      <div className="mt-8 flex gap-4">
         <button 
           onClick={() => setCurrentStep('SEATS')}
           className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition-colors"
         >
           Back
         </button>
         <button 
           onClick={() => setCurrentStep('PAYMENT')}
           disabled={!validateDetails()}
           className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
         >
           Proceed to Pay
         </button>
      </div>
    </div>
  );

  // --- Main Render Switch ---

  if (currentStep === 'CONFIRMED') return renderConfirmed();
  if (currentStep === 'DETAILS') return (
     <>
       <div className="bg-indigo-900 text-white p-6 rounded-xl shadow-lg mb-6 flex justify-between items-center">
         <div>
            <h2 className="text-xl font-bold">{trip.route.origin} → {trip.route.destination}</h2>
            <p className="text-indigo-200 text-sm">{selectedSeats.length} Seat(s) Selected</p>
         </div>
         <div className="text-right">
            <div className="text-2xl font-bold">{currency.symbol}{totalPrice}</div>
         </div>
       </div>
       {renderDetailsForm()}
     </>
  );

  // Default: Seat Selection View
  return (
    <div className="flex flex-col gap-6">
      {/* Prominent Trip Header */}
      <div className="bg-indigo-900 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
         <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-rounded text-9xl">map</span>
         </div>
         <button onClick={onBack} className="flex items-center text-indigo-200 hover:text-white mb-4 text-sm font-medium transition-colors">
            <span className="material-symbols-rounded text-lg mr-1">arrow_back</span> Back to Results
         </button>
         <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 relative z-10">
            <div>
               <div className="text-indigo-200 text-sm font-medium uppercase tracking-wider mb-1">Outbound Journey</div>
               <div className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                 <span>{trip.route.origin}</span>
                 <span className="material-symbols-rounded text-indigo-400">arrow_right_alt</span>
                 <span>{trip.route.destination}</span>
               </div>
               <div className="flex items-center gap-4 mt-2 text-indigo-100">
                  <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">calendar_month</span> {trip.date}</span>
                  <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">schedule</span> {trip.departureTime}</span>
                  <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">directions_bus</span> {trip.bus.name}</span>
               </div>
            </div>
            <div className="text-right">
               <div className="text-sm text-indigo-300">Base Fare per Seat</div>
               <div className="text-3xl font-bold">{currency.symbol}{trip.price}</div>
            </div>
         </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white rounded-xl shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Select Seats</h2>
              <p className="text-sm text-gray-500">{totalSeats} Total Seats</p>
            </div>
          </div>
          
          <div className="flex justify-center overflow-x-auto pb-4">
            <SeatMap 
              layout={trip.bus.layout} 
              bookedSeatIds={trip.bookedSeatIds} 
              selectedSeatIds={selectedSeats.map(s => s.id)}
              onToggleSeat={handleToggleSeat}
              basePrice={trip.price}
            />
          </div>
          
          <div className="mt-4 flex justify-center gap-6 text-sm border-t pt-4">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded border border-gray-300 bg-white shadow-sm"></div>
              <span className="text-gray-600">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-gray-200 border border-gray-200"></div>
              <span className="text-gray-600">Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-indigo-600 shadow-md"></div>
              <span className="text-gray-600">Selected</span>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-80">
          <div className="bg-white rounded-xl shadow-md p-6 sticky top-6">
             {currentStep === 'PAYMENT' ? (
                <>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Payment Summary</h3>
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Seats ({selectedSeats.length})</span>
                        <span className="font-medium">{currency.symbol}{totalPrice}</span>
                    </div>
                     <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Taxes & Fees</span>
                        <span className="font-medium">{currency.symbol}0</span>
                    </div>
                     <div className="flex justify-between text-lg font-bold text-indigo-700 pt-3 border-t">
                        <span>Total Pay</span>
                        <span>{currency.symbol}{totalPrice}</span>
                    </div>
                  </div>
                  <button
                    onClick={handleConfirmBooking}
                    disabled={isProcessing}
                    className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 shadow-lg shadow-green-200 transition-all mb-3"
                  >
                    {isProcessing ? 'Processing...' : 'Pay & Confirm'}
                  </button>
                   <button
                    onClick={() => setCurrentStep('DETAILS')}
                    className="w-full bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200 transition-all"
                  >
                    Back to Details
                  </button>
                </>
             ) : (
                <>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Selection Summary</h3>
                    <div className="space-y-4 mb-6">
                        <div className="pt-2">
                            <div className="mb-2">
                                <div className="text-xs text-gray-500 uppercase font-semibold mb-2">Selected Seats</div>
                                {selectedSeats.length === 0 ? (
                                <div className="text-sm text-gray-400 italic bg-gray-50 p-3 rounded text-center">Select seats from the map</div>
                                ) : (
                                <div className="space-y-2">
                                    {selectedSeats.map(seat => {
                                        let currentAisles = trip.bus.layout.aisles;
                                        if (trip.bus.layout.decks) {
                                            currentAisles = seat.deck === 'lower' ? trip.bus.layout.decks.lower.aisles : trip.bus.layout.decks.upper.aisles;
                                        }
                                        return (
                                        <div key={seat.id} className="flex justify-between text-sm items-center bg-gray-50 p-2 rounded">
                                            <span className="text-gray-700 font-medium">Seat {getSeatLabel(seat.row, seat.col, currentAisles, seat.deck)}</span>
                                            <span className="font-bold text-gray-900">{currency.symbol}{seat.price}</span>
                                        </div>
                                        );
                                    })}
                                </div>
                                )}
                            </div>
                            
                            <div className="flex justify-between items-center text-lg font-bold text-indigo-700 mt-4 pt-4 border-t border-dashed">
                            <span>Total Amount</span>
                            <span>{currency.symbol}{totalPrice}</span>
                            </div>
                        </div>
                    </div>
                    
                    <button
                        disabled={selectedSeats.length === 0}
                        onClick={() => setCurrentStep('DETAILS')}
                        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-lg shadow-indigo-200"
                    >
                        Continue
                    </button>
                </>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};
