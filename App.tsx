import React, { useState, useEffect } from 'react';
import { UserRole, ViewState } from './types';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { OwnerDashboard } from './components/OwnerDashboard';
import { PassengerSearch } from './components/PassengerSearch';
import { TripBooking } from './components/TripBooking';

const App: React.FC = () => {
  // Simple state-based routing for the MVP
  const [userRole, setUserRole] = useState<UserRole>(UserRole.PASSENGER);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.SEARCH);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  const handleNavigate = (view: ViewState, tripId?: string) => {
    setCurrentView(view);
    if (tripId) setSelectedTripId(tripId);
  };

  const toggleRole = () => {
    const newRole = userRole === UserRole.OWNER ? UserRole.PASSENGER : UserRole.OWNER;
    setUserRole(newRole);
    // Reset view based on role
    setCurrentView(newRole === UserRole.OWNER ? ViewState.DASHBOARD : ViewState.SEARCH);
  };

  const renderContent = () => {
    if (userRole === UserRole.OWNER) {
      return <OwnerDashboard />;
    }

    switch (currentView) {
      case ViewState.SEARCH:
        return <PassengerSearch onSelectTrip={(id) => handleNavigate(ViewState.BOOKING, id)} />;
      case ViewState.BOOKING:
        return (
          <TripBooking 
            tripId={selectedTripId} 
            onBack={() => handleNavigate(ViewState.SEARCH)} 
            onSuccess={() => handleNavigate(ViewState.SEARCH)}
          />
        );
      default:
        return <PassengerSearch onSelectTrip={(id) => handleNavigate(ViewState.BOOKING, id)} />;
    }
  };

  return (
    <AppProvider>
      <Layout 
        userRole={userRole} 
        onToggleRole={toggleRole}
        onNavigateHome={() => handleNavigate(userRole === UserRole.OWNER ? ViewState.DASHBOARD : ViewState.SEARCH)}
      >
        {renderContent()}
      </Layout>
    </AppProvider>
  );
};

export default App;