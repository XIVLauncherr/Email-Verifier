import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { 
  LayoutDashboard, 
  Upload, 
  History, 
  Settings, 
  LogOut, 
  Moon, 
  Sun,
  ShieldCheck,
  ChevronRight,
  WifiOff
} from 'lucide-react';

export const MainLayout = ({ children, activeTab, onTabChange }) => {
  const { user, logout } = useAuth();
  const [isDark, setIsDark] = useState(
    localStorage.getItem('theme') === 'dark' || 
    (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  useEffect(() => {
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Verify Emails', icon: Upload },
    { id: 'history', label: 'History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-main)' }}>
      {/* Sidebar */}
      <aside style={{
        width: '280px',
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border)',
        padding: '2rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        height: '100vh'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '3rem', padding: '0 0.5rem' }}>
          <div style={{
            background: 'var(--primary)',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ShieldCheck color="white" size={24} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontFamily: 'Outfit' }}>VeriClean</h2>
        </div>

        <nav style={{ flex: 1 }}>
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
              style={{
                width: '100%',
                marginBottom: '0.5rem',
                justifyContent: 'space-between',
                padding: '0.875rem 1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <item.icon size={20} />
                <span>{item.label}</span>
              </div>
              {activeTab === item.id && <ChevronRight size={16} />}
            </button>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '2rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem', 
            padding: '1rem',
            background: 'rgba(59, 130, 246, 0.05)',
            borderRadius: '12px',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '0.875rem',
              fontWeight: '600'
            }}>
              {user?.email[0].toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: '600', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user?.email}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SaaS Tier: Free</p>
            </div>
          </div>
          
          <button
            onClick={logout}
            className="sidebar-link"
            style={{ width: '100%', color: 'var(--error)' }}
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, marginLeft: '280px', padding: '2rem' }}>
        {/* Topbar */}
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2.5rem',
          padding: '0 0.5rem'
        }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', textTransform: 'capitalize' }}>{activeTab}</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Welcome back to your offline engine</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              background: 'rgba(16, 185, 129, 0.1)',
              color: 'var(--success)',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: '600'
            }}>
              <WifiOff size={14} />
              Offline Mode Active
            </div>

            <button
              onClick={() => setIsDark(!isDark)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-main)'
              }}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        <section className="animate-fade-in">
          {children}
        </section>
      </main>
    </div>
  );
};
