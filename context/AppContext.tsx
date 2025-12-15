
import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Bus, Route, Trip, TripDetails, Booking, TripChecklist, TripStatus } from '../types';
import { INITIAL_BUSES, INITIAL_ROUTES, INITIAL_TRIPS, CURRENCIES } from '../constants';

interface AppContextType {
  buses: Bus[];
  routes: Route[];
  trips: Trip[];
  currency: { code: string; symbol: string };
  setCurrency: (code: string) => void;
  addBus: (bus: Bus) => void;
  addRoute: (route: Route) => void;
  addTrip: (trip: Trip) => void;
  updateTrip: (trip: Trip) => void;
  bookSeats: (tripId: string, booking: Booking) => void;
  initiateTrip: (tripId: string, checklist: TripChecklist) => void;
  getTripDetails: (tripId: string) => TripDetails | undefined;
  searchTrips: (origin: string, destination: string, date: string) => TripDetails[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [buses, setBuses] = useState<Bus[]>(INITIAL_BUSES);
  const [routes, setRoutes] = useState<Route[]>(INITIAL_ROUTES);
  const [trips, setTrips] = useState<Trip[]>(INITIAL_TRIPS);
  const [currency, setCurrencyState] = useState(CURRENCIES[0]); // Default USD

  const addBus = (bus: Bus) => setBuses(prev => [...prev, bus]);
  const addRoute = (route: Route) => setRoutes(prev => [...prev, route]);
  
  const addTrip = (trip: Trip) => setTrips(prev => [...prev, trip]);
  
  const updateTrip = (updatedTrip: Trip) => {
    setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
  };

  const setCurrency = (code: string) => {
    const found = CURRENCIES.find(c => c.code === code);
    if (found) setCurrencyState(found);
  };

  const bookSeats = (tripId: string, booking: Booking) => {
    setTrips(prev => prev.map(t => {
      if (t.id === tripId) {
        return { 
          ...t, 
          bookedSeatIds: [...t.bookedSeatIds, ...booking.seatIds],
          bookings: [...t.bookings, booking]
        };
      }
      return t;
    }));
  };

  const initiateTrip = (tripId: string, checklist: TripChecklist) => {
    setTrips(prev => prev.map(t => {
      if (t.id === tripId) {
        return {
          ...t,
          status: TripStatus.IN_PROGRESS,
          checklist: checklist
        };
      }
      return t;
    }));
  };

  const getTripDetails = (tripId: string): TripDetails | undefined => {
    const trip = trips.find(t => t.id === tripId);
    if (!trip) return undefined;
    const bus = buses.find(b => b.id === trip.busId);
    const route = routes.find(r => r.id === trip.routeId);
    if (!bus || !route) return undefined;
    return { ...trip, bus, route };
  };

  const searchTrips = (origin: string, destination: string, date: string): TripDetails[] => {
    return trips
      .filter(t => {
        const route = routes.find(r => r.id === t.routeId);
        if (!route) return false;
        
        const matchesOrigin = route.origin.toLowerCase().includes(origin.toLowerCase());
        const matchesDest = route.destination.toLowerCase().includes(destination.toLowerCase());
        const matchesDate = t.date === date;

        return matchesOrigin && matchesDest && matchesDate;
      })
      .map(t => getTripDetails(t.id)!)
      .filter(Boolean);
  };

  return (
    <AppContext.Provider value={{ buses, routes, trips, currency, setCurrency, addBus, addRoute, addTrip, updateTrip, bookSeats, initiateTrip, getTripDetails, searchTrips }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
