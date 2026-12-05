import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { BuildingsList } from './pages/BuildingsList';
import { BuildingOnboarding } from './pages/BuildingOnboarding';
import { BuildingDetails } from './pages/BuildingDetails';
import { StaffManagement } from './pages/StaffManagement';
import { AuditLogs } from './pages/AuditLogs';

const VALID_TABS = new Set(['dashboard', 'buildings', 'onboard', 'building-details', 'staff', 'audit']);

const readRouteFromUrl = (): { tab: string; societyId: number | null } => {
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') || 'dashboard';
  const rawSocietyId = params.get('societyId');
  const parsedId = rawSocietyId ? parseInt(rawSocietyId, 10) : NaN;
  const societyId = Number.isFinite(parsedId) && parsedId > 0 ? parsedId : null;

  if (rawTab === 'building-details' && societyId === null) {
    return { tab: 'buildings', societyId: null };
  }
  return {
    tab: VALID_TABS.has(rawTab) ? rawTab : 'dashboard',
    societyId,
  };
};

const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();
  const initialRoute = readRouteFromUrl();
  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [selectedSocietyId, setSelectedSocietyId] = useState<number | null>(initialRoute.societyId);

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromUrl();
      setCurrentTab(next.tab);
      setSelectedSocietyId(next.societyId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (tab: string, societyId?: number) => {
    const params = new URLSearchParams(window.location.search);
    if (societyId !== undefined) {
      setSelectedSocietyId(societyId);
      setCurrentTab('building-details');
      params.set('tab', 'building-details');
      params.set('societyId', String(societyId));
      params.delete('subTab');
    } else {
      setCurrentTab(tab);
      params.set('tab', tab);
      params.delete('societyId');
      params.delete('subTab');
    }
    const queryString = params.toString();
    const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ''}`;
    window.history.pushState(null, '', nextUrl);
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
