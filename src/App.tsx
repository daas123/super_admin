import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { BuildingsList } from './pages/BuildingsList';
import { BuildingOnboarding } from './pages/BuildingOnboarding';
import { BuildingDetails } from './pages/BuildingDetails';
import { StaffManagement } from './pages/StaffManagement';
import { AuditLogs } from './pages/AuditLogs';

const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [selectedSocietyId, setSelectedSocietyId] = useState<number | null>(null);

  const handleNavigate = (tab: string, societyId?: number) => {
    if (societyId !== undefined) {
      setSelectedSocietyId(societyId);
      setCurrentTab('building-details');
    } else {
      setCurrentTab(tab);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EDF0E6] flex items-center justify-center text-[#6A7785]">
        <div className="flex items-center gap-3 text-sm">
          <div className="h-5 w-5 border-2 border-[#7B8C7E] border-t-transparent rounded-full animate-spin" />
          <span className="font-medium text-[#1E242C]">Connecting to MaintainX Super Admin Session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <AppShell currentTab={currentTab} onNavigate={handleNavigate}>
      {currentTab === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
      {currentTab === 'buildings' && <BuildingsList onNavigate={handleNavigate} />}
      {currentTab === 'onboard' && <BuildingOnboarding onNavigate={handleNavigate} />}
      {currentTab === 'building-details' && selectedSocietyId !== null && (
        <BuildingDetails societyId={selectedSocietyId} onNavigate={handleNavigate} />
      )}
      {currentTab === 'staff' && <StaffManagement />}
      {currentTab === 'audit' && <AuditLogs />}
    </AppShell>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
