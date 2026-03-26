import React, { useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { AuthPages } from './components/Auth/AuthPages';
import { MainLayout } from './components/Layout/MainLayout';
import { Dashboard } from './components/Dashboard/Dashboard';
import { EmailProcessor } from './components/Processor/EmailProcessor';
import { History } from './components/History/History';
import { Settings } from './components/Settings/Settings';
import './index.css';

const AppContent = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!user) {
    return <AuthPages />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onTabChange={setActiveTab} />;
      case 'upload':
        return <EmailProcessor />;
      case 'history':
        return <History onTabChange={setActiveTab} />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onTabChange={setActiveTab} />;
    }
  };

  return (
    <MainLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </MainLayout>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
