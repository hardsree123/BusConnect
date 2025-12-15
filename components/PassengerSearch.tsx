import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { getBusCapacity } from '../constants';
import { TripStatus } from '../types';

interface Props {
  onSelectTrip: (tripId: string) => void;
}

export const PassengerSearch: React.FC<Props> = ({ onSelectTrip }) => {
  const { trips, routes, buses, currency } = useApp();
  const [searchCriteria, setSearchCriteria] = useState<{origin: string, dest: string, date: string} | null>(null);

  // Form inputs
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Reactive search results
  const results = useMemo(() => {
    if (!searchCriteria) return null;

    return trips
      .filter(t => {
        const route = routes.find(r => r.id === t.routeId);
        if (!route) return false;
        
        const matchesOrigin = route.origin.toLowerCase().includes(searchCriteria.origin.toLowerCase());
        const matchesDest = route.destination.toLowerCase().includes(searchCriteria.dest.toLowerCase());
        const matchesDate = t.date === searchCriteria.date;

        return matchesOrigin && matchesDest && matchesDate;
      })
      .map(t => {
        const bus = buses.find(b => b.id === t.busId);
        const route = routes.find(r => r.id === t.routeId);
        if (!bus || !route) return null;
        return { ...t, bus, route };
      })
      .filter(Boolean) as (import('../types').TripDetails)[];
  }, [searchCriteria, trips, routes, buses]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchCriteria({ origin, dest: destination, date });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Find your journey</h2>
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-400 material-symbols-rounded">trip_origin</span>
            <input
              type="text"
              placeholder="From (e.g. New York)"
              value={origin}
              onChange={e => setOrigin(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="relative">
             <span className="absolute left-3 top-3 text-gray-400 material-symbols-rounded">location_on</span>
             <input
              type="text"
              placeholder="To (e.g. Boston)"
              value={destination}
              onChange={e => setDestination(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="relative">
             <span className="absolute left-3 top-3 text-gray-400 material-symbols-rounded">calendar_today</span>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <button type="submit" className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition-colors">
            Search
          </button>
        </form>
      </div>

      {results && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">
            {results.length} {results.length === 1 ? 'Bus' : 'Buses'} Found
          </h3>
          
          {results.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-sm text-center text-gray-500">
              <span className="material-symbols-rounded text-4xl mb-2">bus_alert</span>
              <p>No trips found for this route on this date.</p>
              <p className="text-sm mt-1">Try changing the date or searching generic terms like "New York".</p>
            </div>
          ) : (
            results.map(trip => {
              const totalCapacity = getBusCapacity(trip.bus.layout);
              const availableSeats = totalCapacity - trip.bookedSeatIds.length;
              const isFull = availableSeats <= 0;
              const isCancelled = trip.status === TripStatus.CANCELLED;
              const isDelayed = trip.status === TripStatus.DELAYED;

              return (
              <div key={trip.id} className={`bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-100 ${isCancelled ? 'opacity-75 bg-gray-50' : ''}`}>
                <div className="p-6 flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                       <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded uppercase">
                         {trip.bus.name}
                       </span>
                       
                       {isCancelled ? (
                         <span className="px-2 py-1 bg-red-100 text-red-600 text-xs font-bold rounded uppercase flex items-center gap-1">
                            <span className="material-symbols-rounded text-xs">cancel</span> Cancelled
                         </span>
                       ) : (
                         <>
                            {isDelayed && (
                                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded uppercase flex items-center gap-1">
                                    <span className="material-symbols-rounded text-xs">warning</span> Delayed
                                </span>
                            )}
                            <span className={`text-sm font-medium ${isFull ? 'text-red-500' : 'text-green-600'}`}>
                                {isFull ? 'Sold Out' : `${availableSeats} Seats Available`}
                            </span>
                         </>
                       )}
                    </div>
                    <div className="flex items-center gap-4">
                       <div className="text-center">
                         <div className="text-xl font-bold text-gray-900">{trip.departureTime}</div>
                         <div className="text-xs text-gray-500">{trip.route.origin}</div>
                       </div>
                       <div className="flex-1 flex flex-col items-center px-4">
                          <span className="text-xs text-gray-400">{trip.route.estimatedDuration}</span>
                          <div className={`w-full h-0.5 relative my-1 ${isCancelled ? 'bg-red-200' : 'bg-gray-200'}`}>
                            <div className={`absolute -top-1 right-0 w-2 h-2 rounded-full ${isCancelled ? 'bg-red-300' : 'bg-gray-300'}`}></div>
                            <div className={`absolute -top-1 left-0 w-2 h-2 rounded-full ${isCancelled ? 'bg-red-300' : 'bg-gray-300'}`}></div>
                          </div>
                       </div>
                       <div className="text-center">
                         {/* Mock arrival time calculation */}
                         <div className="text-xl font-bold text-gray-900">
                           {String((parseInt(trip.departureTime.split(':')[0]) + 4) % 24).padStart(2, '0')}:{trip.departureTime.split(':')[1]}
                         </div>
                         <div className="text-xs text-gray-500">{trip.route.destination}</div>
                       </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2 border-l pl-0 md:pl-6 border-gray-100 w-full md:w-auto mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0">
                    <div className={`text-3xl font-bold ${isCancelled ? 'text-gray-400' : 'text-indigo-600'}`}>{currency.symbol}{trip.price}</div>
                    <button 
                      onClick={() => onSelectTrip(trip.id)}
                      disabled={isFull || isCancelled}
                      className={`w-full md:w-auto text-white px-6 py-2 rounded-lg font-medium transition-colors ${
                          isCancelled 
                            ? 'bg-red-400 cursor-not-allowed' 
                            : isFull 
                                ? 'bg-gray-400 cursor-not-allowed' 
                                : 'bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      {isCancelled ? 'Cancelled' : isFull ? 'Fully Booked' : 'View Seats'}
                    </button>
                  </div>
                </div>
                <div className="bg-gray-50 px-6 py-2 text-xs text-gray-500 flex gap-4">
                   {trip.bus.amenities.map(am => (
                     <span key={am} className="flex items-center gap-1">
                       <span className="material-symbols-rounded text-sm">check_circle</span> {am}
                     </span>
                   ))}
                </div>
              </div>
            )})
          )}
        </div>
      )}
    </div>
  );
};