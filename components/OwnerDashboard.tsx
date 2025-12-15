
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { STANDARD_LAYOUT, SLEEPER_LAYOUT, AMENITIES_LIST, CURRENCIES, getSeatLabel } from '../constants';
import { generateRouteDescription } from '../services/geminiService';
import { Bus, BusLayout, Route, Trip, TripStatus, TripChecklist } from '../types';
import { SeatingLayoutSelector } from './SeatingLayoutSelector';
import { SeatMap } from './SeatMap';

export const OwnerDashboard: React.FC = () => {
  const { buses, routes, trips, addBus, addRoute, addTrip, updateTrip, currency, setCurrency, initiateTrip } = useApp();
  const [activeTab, setActiveTab] = useState<'buses' | 'routes' | 'trips' | 'settings'>('trips');

  return (
    <div className="space-y-6">
      <div className="bg-white p-2 rounded-lg shadow-sm flex space-x-2 overflow-x-auto">
        {(['trips', 'routes', 'buses', 'settings'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab 
                ? 'bg-indigo-100 text-indigo-700' 
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'buses' && <BusManager buses={buses} onAdd={addBus} />}
      {activeTab === 'routes' && <RouteManager routes={routes} onAdd={addRoute} />}
      {activeTab === 'trips' && <TripManager trips={trips} buses={buses} routes={routes} onAdd={addTrip} onUpdate={updateTrip} onInitiate={initiateTrip} currencySymbol={currency.symbol} />}
      {activeTab === 'settings' && <SettingsManager currency={currency} setCurrency={setCurrency} />}
    </div>
  );
};

const SettingsManager: React.FC<{ currency: { code: string; symbol: string }; setCurrency: (c: string) => void }> = ({ currency, setCurrency }) => {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4 text-gray-800">Application Settings</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Global Currency</label>
          <div className="grid grid-cols-2 gap-3">
             {CURRENCIES.map(c => (
               <button
                 key={c.code}
                 onClick={() => setCurrency(c.code)}
                 className={`p-3 rounded-lg border flex items-center justify-between ${
                   currency.code === c.code 
                     ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' 
                     : 'border-gray-200 hover:border-indigo-300'
                 }`}
               >
                 <span className="font-medium text-gray-900">{c.name}</span>
                 <span className="font-bold text-indigo-700 bg-white px-2 py-1 rounded shadow-sm">{c.symbol}</span>
               </button>
             ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">This currency symbol will be used throughout the passenger and operator panels.</p>
        </div>
      </div>
    </div>
  );
};

const BusManager: React.FC<{ buses: Bus[], onAdd: (b: Bus) => void }> = ({ buses, onAdd }) => {
  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [layout, setLayout] = useState<BusLayout>(STANDARD_LAYOUT);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [amenityInput, setAmenityInput] = useState('');
  const [error, setError] = useState('');

  const validatePlate = (p: string) => {
    // Simple validation: alphanumeric, dashes, spaces, min length 5
    const regex = /^[A-Z0-9\-\s]{5,15}$/i;
    return regex.test(p);
  };

  const handleAddAmenity = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && amenityInput.trim()) {
      e.preventDefault();
      if (!selectedAmenities.includes(amenityInput.trim())) {
        setSelectedAmenities([...selectedAmenities, amenityInput.trim()]);
      }
      setAmenityInput('');
    }
  };

  const toggleAmenity = (amenity: string) => {
    if (selectedAmenities.includes(amenity)) {
      setSelectedAmenities(selectedAmenities.filter(a => a !== amenity));
    } else {
      setSelectedAmenities([...selectedAmenities, amenity]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validatePlate(plate)) {
      setError('Invalid Registration Number format (e.g. KA-01-AB-1234)');
      return;
    }

    onAdd({
      id: `b${Date.now()}`,
      name,
      plateNumber: plate.toUpperCase(),
      layout: layout,
      amenities: selectedAmenities
    });
    setName('');
    setPlate('');
    setSelectedAmenities([]);
    setAmenityInput('');
    setLayout(STANDARD_LAYOUT);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Register New Bus</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Bus Name</label>
              <input
                type="text"
                placeholder="e.g. Royal Cruiser"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Registration No.</label>
              <input
                type="text"
                placeholder="e.g. KA-01-AB-1234"
                value={plate}
                onChange={e => setPlate(e.target.value)}
                className={`w-full border p-2 rounded focus:ring-2 outline-none ${error ? 'border-red-300 ring-red-200' : 'focus:ring-indigo-500'}`}
                required
              />
              {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
            </div>
          </div>

          <div>
             <SeatingLayoutSelector selectedLayout={layout} onSelect={setLayout} />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Quick Add Amenities</label>
              <div className="flex flex-wrap gap-2 text-sm">
                {AMENITIES_LIST.slice(0, 4).map(am => (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(am)}
                    className={`px-2 py-1 rounded border ${
                      selectedAmenities.includes(am) 
                        ? 'bg-indigo-100 border-indigo-300 text-indigo-700' 
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}
                  >
                    {am}
                  </button>
                ))}
              </div>
            </div>
            <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">All Amenities</label>
               <div className="border rounded p-2 focus-within:ring-2 focus-within:ring-indigo-500 bg-white">
                  <div className="flex flex-wrap gap-2 mb-2">
                    {selectedAmenities.map(am => (
                      <span key={am} className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2 py-1 rounded flex items-center">
                        {am}
                        <button type="button" onClick={() => toggleAmenity(am)} className="ml-1 text-indigo-500 hover:text-indigo-900">×</button>
                      </span>
                    ))}
                  </div>
                  <input 
                    type="text"
                    placeholder="Type amenity & hit Enter..."
                    value={amenityInput}
                    onChange={e => setAmenityInput(e.target.value)}
                    onKeyDown={handleAddAmenity}
                    className="w-full outline-none text-sm"
                  />
               </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" className="bg-indigo-600 text-white px-8 py-2.5 rounded-lg font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
              Add Bus to Fleet
            </button>
          </div>
        </form>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        {buses.map(bus => (
          <div key={bus.id} className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-500 relative">
            <h3 className="font-bold text-gray-900">{bus.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-600">{bus.plateNumber}</span>
              <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded">{bus.layout.name}</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-3">
               {bus.amenities.map(am => (
                 <span key={am} className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{am}</span>
               ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const RouteManager: React.FC<{ routes: Route[], onAdd: (r: Route) => void }> = ({ routes, onAdd }) => {
  const [origin, setOrigin] = useState('');
  const [dest, setDest] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const details = await generateRouteDescription(origin, dest);
    
    onAdd({
      id: `r${Date.now()}`,
      origin,
      destination: dest,
      description: details.description,
      estimatedDuration: details.duration
    });
    setLoading(false);
    setOrigin('');
    setDest('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Create New Route</h2>
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
             <label className="text-xs font-semibold text-gray-500 uppercase">Origin</label>
             <input
              type="text"
              value={origin}
              onChange={e => setOrigin(e.target.value)}
              className="w-full border p-2 rounded mt-1 focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          <div className="flex items-center justify-center pb-3 text-gray-400">
            <span className="material-symbols-rounded">arrow_forward</span>
          </div>
          <div className="flex-1 w-full">
            <label className="text-xs font-semibold text-gray-500 uppercase">Destination</label>
            <input
              type="text"
              value={dest}
              onChange={e => setDest(e.target.value)}
              className="w-full border p-2 rounded mt-1 focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full md:w-auto bg-indigo-600 text-white px-6 py-2.5 rounded font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center shadow-sm"
          >
             {loading ? <span className="animate-spin mr-2 h-4 w-4 border-2 border-b-transparent rounded-full border-white"></span> : null}
             {loading ? 'AI Generating...' : 'Create'}
          </button>
        </form>
      </div>

      <div className="space-y-3">
        {routes.map(route => (
          <div key={route.id} className="bg-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center space-x-2 text-lg font-bold text-gray-800">
                <span>{route.origin}</span>
                <span className="material-symbols-rounded text-gray-400">arrow_right_alt</span>
                <span>{route.destination}</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">{route.description}</p>
            </div>
            <div className="flex items-center space-x-1 text-gray-600 bg-gray-50 px-3 py-1 rounded-full text-sm whitespace-nowrap">
              <span className="material-symbols-rounded text-base">schedule</span>
              <span>{route.estimatedDuration}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Checklist Component ---
const TripInitiationForm: React.FC<{ 
    onSubmit: (checklist: TripChecklist) => void;
    onCancel: () => void;
}> = ({ onSubmit, onCancel }) => {
    const [formData, setFormData] = useState<TripChecklist>({
        driverName: '',
        coDriverName: '',
        odometerReading: 0,
        fuelLevel: 'Full',
        cleaningCompleted: false,
        batteryHealthy: false,
        acHealthy: false,
        interiorClean: false,
        exteriorClean: false,
        tyrePressureOk: false,
        firstAidKitAvailable: false,
        completedAt: ''
    });

    const handleChange = (field: keyof TripChecklist, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit({ ...formData, completedAt: new Date().toISOString() });
    };

    return (
        <div className="bg-white p-6 rounded-lg">
            <h3 className="text-xl font-bold mb-4">Trip Initiation Checklist</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Driver Name" className="border p-2 rounded" required 
                        value={formData.driverName} onChange={e => handleChange('driverName', e.target.value)} />
                    <input type="text" placeholder="Co-Driver Name" className="border p-2 rounded" 
                        value={formData.coDriverName} onChange={e => handleChange('coDriverName', e.target.value)} />
                    <div className="flex items-center gap-2">
                        <label className="text-sm">Odometer:</label>
                        <input type="number" className="border p-2 rounded w-full" required 
                             value={formData.odometerReading || ''} onChange={e => handleChange('odometerReading', parseInt(e.target.value))} />
                    </div>
                    <select className="border p-2 rounded" value={formData.fuelLevel} onChange={e => handleChange('fuelLevel', e.target.value)}>
                        <option value="Full">Fuel: Full</option>
                        <option value="Half">Fuel: Half</option>
                        <option value="Low">Fuel: Low</option>
                    </select>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mt-4">
                    {['cleaningCompleted', 'batteryHealthy', 'acHealthy', 'interiorClean', 'exteriorClean', 'tyrePressureOk', 'firstAidKitAvailable'].map(key => (
                        <label key={key} className="flex items-center gap-2 p-2 border rounded hover:bg-gray-50 cursor-pointer">
                            <input 
                                type="checkbox" 
                                checked={!!formData[key as keyof TripChecklist]} 
                                onChange={e => handleChange(key as keyof TripChecklist, e.target.checked)} 
                                className="w-5 h-5 text-indigo-600"
                            />
                            <span className="capitalize text-sm text-gray-700">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        </label>
                    ))}
                </div>

                <div className="flex justify-end gap-3 mt-6">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700">Submit & Initiate Trip</button>
                </div>
            </form>
        </div>
    );
};

// --- Reservation Chart Modal Component ---
const ReservationChartModal: React.FC<{
  trip: Trip;
  bus: Bus;
  route: Route;
  onClose: () => void;
  onUpdateStatus: (status: TripStatus) => void;
  onInitiate: (checklist: TripChecklist) => void;
}> = ({ trip, bus, route, onClose, onUpdateStatus, onInitiate }) => {
  const [showInitiateForm, setShowInitiateForm] = useState(false);

  // Flatten all passengers from all bookings into a printable list
  const manifest = trip.bookings.flatMap(b => b.passengers.map(p => {
    const contact = b.contactDetails;
    return { ...p, contact };
  })).sort((a, b) => a.seatId.localeCompare(b.seatId));

  // Print Logic
  const handlePrint = () => {
    window.print();
  };

  if (showInitiateForm) {
      return (
          <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
              <div className="bg-white w-full max-w-2xl rounded-xl" onClick={e => e.stopPropagation()}>
                  <TripInitiationForm 
                     onSubmit={(checklist) => {
                         onInitiate(checklist);
                         setShowInitiateForm(false);
                     }}
                     onCancel={() => setShowInitiateForm(false)}
                  />
              </div>
          </div>
      )
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      
      {/* PRINTABLE MANIFEST (Hidden by default, shown in print) */}
      <div className="hidden print:block fixed inset-0 bg-white z-[100] p-8">
         <h1 className="text-2xl font-bold text-center mb-2">{bus.name} - Reservation Chart</h1>
         <div className="text-center mb-6 text-sm">
            <p>{route.origin} to {route.destination}</p>
            <p>{trip.date} • {trip.departureTime}</p>
            <p>Driver: {trip.checklist?.driverName || 'N/A'}</p>
         </div>
         <table className="w-full border-collapse border border-gray-400 text-sm">
             <thead>
                 <tr className="bg-gray-100">
                     <th className="border border-gray-400 p-2">Seat</th>
                     <th className="border border-gray-400 p-2">Passenger Name</th>
                     <th className="border border-gray-400 p-2">Age/Sex</th>
                     <th className="border border-gray-400 p-2">Contact</th>
                 </tr>
             </thead>
             <tbody>
                 {manifest.length === 0 ? (
                     <tr><td colSpan={4} className="p-4 text-center">No bookings</td></tr>
                 ) : (
                     manifest.map((p, idx) => {
                         // Recalculate label for print
                        const idParts = p.seatId.split('-');
                        const hasDeck = idParts[0] === 'L' || idParts[0] === 'U';
                        const row = hasDeck ? parseInt(idParts[1]) : parseInt(idParts[0]);
                        const col = hasDeck ? parseInt(idParts[2]) : parseInt(idParts[1]);
                        const deck = p.seatId.startsWith('L') ? 'lower' : (p.seatId.startsWith('U') ? 'upper' : undefined);
                        const layout = bus.layout;
                        const aisles = layout.decks ? (deck === 'lower' ? layout.decks.lower.aisles : layout.decks.upper.aisles) : layout.aisles;
                        const label = getSeatLabel(row, col, aisles, deck);

                         return (
                            <tr key={idx}>
                                <td className="border border-gray-400 p-2 font-bold text-center">{label}</td>
                                <td className="border border-gray-400 p-2">{p.name}</td>
                                <td className="border border-gray-400 p-2">{p.age} / {p.gender}</td>
                                <td className="border border-gray-400 p-2">{p.contact.phone}</td>
                            </tr>
                         )
                     })
                 )}
             </tbody>
         </table>
      </div>

      {/* Screen View */}
      <div 
        className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto flex flex-col relative print:hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 sticky top-0 z-30 shadow-sm">
           <div>
             <h3 className="font-bold text-lg text-gray-900">{route.origin} → {route.destination}</h3>
             <div className="text-sm text-gray-500">{trip.date} • {trip.departureTime} • {bus.name}</div>
           </div>
           <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded text-sm font-medium"
            >
                <span className="material-symbols-rounded text-sm">print</span> Print Chart
            </button>
            <button 
                onClick={onClose} 
                type="button"
                className="p-2 hover:bg-gray-200 rounded-full transition-colors focus:ring-2 focus:ring-indigo-500 outline-none"
                aria-label="Close modal"
            >
                <span className="material-symbols-rounded text-2xl text-gray-600">close</span>
            </button>
           </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
           <div className="lg:col-span-2 flex flex-col items-center">
              <h4 className="text-sm font-bold text-gray-500 uppercase mb-4">Seat Map</h4>
              <SeatMap layout={bus.layout} bookedSeatIds={trip.bookedSeatIds} readOnly />
           </div>
           
           <div className="space-y-6">
              <div>
                 <h4 className="text-sm font-bold text-gray-500 uppercase mb-2">Trip Status</h4>
                 <div className="flex flex-col gap-2">
                    {Object.values(TripStatus).map((status) => (
                       <button
                         key={status}
                         onClick={() => onUpdateStatus(status)}
                         className={`flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-all ${
                           trip.status === status 
                             ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                             : 'border-gray-100 hover:border-gray-300 text-gray-600'
                         }`}
                       >
                         <span className="font-bold text-sm">{status}</span>
                         {trip.status === status && <span className="material-symbols-rounded">check_circle</span>}
                       </button>
                    ))}
                 </div>
                 
                 {trip.status !== TripStatus.IN_PROGRESS && trip.status !== TripStatus.COMPLETED && trip.status !== TripStatus.CANCELLED && (
                     <button 
                        onClick={() => setShowInitiateForm(true)}
                        className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold shadow-md flex items-center justify-center gap-2"
                     >
                         <span className="material-symbols-rounded">play_circle</span> Initiate Trip
                     </button>
                 )}
                 {trip.status === TripStatus.IN_PROGRESS && (
                     <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-green-800 text-sm">
                         <strong>Trip In Progress</strong><br/>
                         Driver: {trip.checklist?.driverName}
                     </div>
                 )}
              </div>

              <div className="bg-gray-50 rounded-lg p-4 h-64 overflow-y-auto border border-gray-100">
                 <h4 className="text-sm font-bold text-gray-500 uppercase mb-2 sticky top-0 bg-gray-50 pb-2 border-b border-gray-100">Passenger List ({manifest.length})</h4>
                 {manifest.length === 0 ? (
                   <p className="text-sm text-gray-400 italic py-4 text-center">No bookings yet.</p>
                 ) : (
                   <div className="space-y-2">
                      {manifest.map((p, idx) => (
                        <div key={idx} className="bg-white border rounded p-2 text-sm shadow-sm">
                           <div className="font-bold text-gray-800">{p.name} <span className="text-gray-400 text-xs font-normal">({p.age}, {p.gender})</span></div>
                           <div className="flex justify-between mt-1 text-xs text-gray-500">
                               <span>Seat: <span className="font-mono bg-gray-100 px-1 rounded">{p.seatId}</span></span>
                               <span>{p.contact.phone}</span>
                           </div>
                        </div>
                      ))}
                   </div>
                 )}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};


const TripManager: React.FC<{ trips: Trip[], buses: Bus[], routes: Route[], onAdd: (t: Trip) => void, onUpdate: (t: Trip) => void, onInitiate: (id: string, cl: TripChecklist) => void, currencySymbol: string }> = ({ trips, buses, routes, onAdd, onUpdate, onInitiate, currencySymbol }) => {
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [viewingChartTripId, setViewingChartTripId] = useState<string | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [driverContact, setDriverContact] = useState('');
  const [routeId, setRouteId] = useState('');
  const [busId, setBusId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [price, setPrice] = useState('45');

  const startEdit = (trip: Trip) => {
    setEditingTripId(trip.id);
    setName(trip.name || '');
    setDriverContact(trip.driverContact || '');
    setRouteId(trip.routeId);
    setBusId(trip.busId);
    setDate(trip.date);
    setTime(trip.departureTime);
    setPrice(trip.price.toString());
  };

  const cancelEdit = () => {
    setEditingTripId(null);
    setName('');
    setDriverContact('');
    setRouteId('');
    setBusId('');
    setDate('');
    setTime('');
    setPrice('45');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeId || !busId) return;

    const tripData = {
      routeId,
      busId,
      date,
      departureTime: time,
      price: parseInt(price),
      name: name || undefined,
      driverContact: driverContact || undefined
    };

    if (editingTripId) {
      const original = trips.find(t => t.id === editingTripId);
      if (original) {
        onUpdate({
          ...original,
          ...tripData
        });
      }
    } else {
      onAdd({
        id: `t${Date.now()}`,
        bookedSeatIds: [],
        bookings: [],
        status: TripStatus.SCHEDULED,
        ...tripData
      });
    }
    cancelEdit();
  };

  // Helper to find trip details for modal
  const activeChartTrip = viewingChartTripId ? trips.find(t => t.id === viewingChartTripId) : null;
  const activeChartBus = activeChartTrip ? buses.find(b => b.id === activeChartTrip.busId) : null;
  const activeChartRoute = activeChartTrip ? routes.find(r => r.id === activeChartTrip.routeId) : null;

  return (
    <div className="space-y-6">
      {/* Reservation Chart Modal */}
      {activeChartTrip && activeChartBus && activeChartRoute && (
        <ReservationChartModal
          trip={activeChartTrip}
          bus={activeChartBus}
          route={activeChartRoute}
          onClose={() => setViewingChartTripId(null)}
          onUpdateStatus={(status) => onUpdate({ ...activeChartTrip, status })}
          onInitiate={(checklist) => onInitiate(activeChartTrip.id, checklist)}
        />
      )}

      <div className={`bg-white rounded-lg shadow p-6 border-t-4 ${editingTripId ? 'border-orange-500' : 'border-green-500'}`}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            {editingTripId ? 'Edit Trip' : 'Schedule New Trip'}
          </h2>
          {editingTripId && (
            <button onClick={cancelEdit} className="text-sm text-gray-500 hover:text-gray-700 underline">
              Cancel Edit
            </button>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Trip Name (Optional)</label>
               <input
                type="text"
                placeholder="e.g. Morning Express"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none"
              />
             </div>
             <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Driver Contact</label>
               <input
                type="text"
                placeholder="+1 234 567 890"
                value={driverContact}
                onChange={e => setDriverContact(e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none"
              />
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Route</label>
               <select className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none" value={routeId} onChange={e => setRouteId(e.target.value)} required>
                <option value="">Select Route</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.origin} - {r.destination}</option>)}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Bus Assigned</label>
              <select className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none" value={busId} onChange={e => setBusId(e.target.value)} required>
                <option value="">Select Bus</option>
                {buses.map(b => <option key={b.id} value={b.id}>{b.name} ({b.plateNumber})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Date</label>
              <input type="date" className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none" value={date} onChange={e => setDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Time</label>
              <input type="time" className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none" value={time} onChange={e => setTime(e.target.value)} required />
            </div>
             <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Price ({currencySymbol})</label>
              <input type="number" className="w-full border p-2 rounded focus:ring-2 focus:ring-green-500 outline-none" value={price} onChange={e => setPrice(e.target.value)} required />
            </div>
            <div className="flex items-end">
              <button 
                type="submit" 
                className={`w-full text-white p-2 rounded font-medium shadow-sm ${editingTripId ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-600 hover:bg-green-700'}`}
              >
                {editingTripId ? 'Update Trip' : 'Publish Trip'}
              </button>
            </div>
          </div>
        </form>
      </div>
      
      <div className="space-y-3">
        {trips.map(trip => {
           const route = routes.find(r => r.id === trip.routeId);
           const bus = buses.find(b => b.id === trip.busId);
           if(!route || !bus) return null;
           
           const isEditing = editingTripId === trip.id;
           const isCancelled = trip.status === TripStatus.CANCELLED;
           const isInProgress = trip.status === TripStatus.IN_PROGRESS;
           
           return (
             <div 
                key={trip.id} 
                className={`bg-white p-4 rounded-lg shadow-sm border-l-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all ${
                    isCancelled ? 'border-red-500 opacity-75' : isInProgress ? 'border-blue-500 ring-2 ring-blue-50' : isEditing ? 'border-orange-500 ring-2 ring-orange-100' : 'border-green-500 hover:shadow-md'
                }`}
             >
               <div className="flex-1">
                 <div className="flex items-center gap-2">
                    <h3 className={`font-bold ${isCancelled ? 'text-gray-500 line-through' : 'text-gray-900'}`}>{route.origin} → {route.destination}</h3>
                    {trip.name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{trip.name}</span>}
                    {isCancelled && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">CANCELLED</span>}
                    {trip.status === TripStatus.DELAYED && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-bold">DELAYED</span>}
                    {trip.status === TripStatus.IN_PROGRESS && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold animate-pulse">IN PROGRESS</span>}
                 </div>
                 <div className="text-sm text-gray-500 mt-1 flex items-center flex-wrap gap-x-4 gap-y-1">
                    <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">event</span> {trip.date} • {trip.departureTime}</span>
                    <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">directions_bus</span> {bus.name}</span>
                    {trip.driverContact && <span className="flex items-center gap-1"><span className="material-symbols-rounded text-sm">call</span> {trip.driverContact}</span>}
                    <span className="flex items-center gap-1 font-medium text-gray-700"><span className="material-symbols-rounded text-sm">airline_seat_recline_normal</span> {trip.bookedSeatIds.length} Booked</span>
                 </div>
               </div>
               
               <div className="flex items-center gap-3 w-full md:w-auto">
                  <button 
                    onClick={() => setViewingChartTripId(trip.id)}
                    className="flex-1 md:flex-none flex items-center justify-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-2 rounded text-sm font-medium hover:bg-indigo-100 transition-colors"
                  >
                    <span className="material-symbols-rounded text-sm">grid_view</span>
                    Chart
                  </button>
                  <div className="flex flex-col items-end gap-1">
                      <div className="font-bold text-lg text-green-700">{currencySymbol}{trip.price}</div>
                      <button 
                        onClick={() => startEdit(trip)}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800 underline"
                      >
                        Edit
                      </button>
                  </div>
               </div>
             </div>
           )
        })}
      </div>
    </div>
  );
};
