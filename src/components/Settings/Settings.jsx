import React from 'react';
import { 
  User, 
  Shield, 
  Database as DatabaseIcon, 
  Trash2,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Database } from '../../db/database';

export const Settings = () => {
  const { user } = useAuth();

  const clearDatabase = async () => {
    if (confirm("CRITICAL: This will permanently delete ALL user accounts, verification jobs, and results from this browser's IndexedDB. This action cannot be undone. Proceed?")) {
      await Database.deleteDatabase();
      alert("Database cleared. Reloading page...");
      window.location.reload();
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px' }}>
      <div className="premium-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <User size={24} color="var(--primary)" />
          <h2 style={{ fontSize: '1.25rem' }}>Account & Profile</h2>
        </div>
        
        <div style={{ padding: '1.5rem', background: 'var(--bg-main)', borderRadius: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '1rem' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Email Address</p>
            <p style={{ fontWeight: '600', fontSize: '1rem' }}>{user?.email}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>License Status</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)' }}>
               <Shield size={16} />
               <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>Premium Offline Lifetime</span>
            </div>
          </div>
        </div>
      </div>

      <div className="premium-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <DatabaseIcon size={24} color="var(--primary)" />
          <h2 style={{ fontSize: '1.25rem' }}>Data Management</h2>
        </div>

        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1rem', 
          padding: '1.5rem', 
          background: 'rgba(239, 68, 68, 0.05)', 
          border: '1px solid rgba(239, 68, 68, 0.1)', 
          borderRadius: '12px',
          marginBottom: '1.5rem'
        }}>
          <AlertTriangle size={32} color="var(--error)" />
          <div>
            <h3 style={{ fontSize: '1rem', color: 'var(--error)', marginBottom: '0.25rem' }}>Reset Application Data</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>This action will delete all local history and user sessions permanently.</p>
          </div>
          <button 
            onClick={clearDatabase}
            style={{ 
              marginLeft: 'auto', 
              padding: '0.75rem 1.5rem', 
              background: 'var(--error)', 
              color: 'white', 
              borderRadius: '10px', 
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
            <Trash2 size={18} /> Wipe Local DB
          </button>
        </div>
      </div>

      <div className="premium-card">
         <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <Info size={24} color="var(--primary)" />
          <h2 style={{ fontSize: '1.25rem' }}>About VeriClean</h2>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.6' }}>
          VeriClean is a high-performance, 100% offline email verification tool built for privacy-conscious professionals. 
          By running entirely in your browser using IndexedDB and Web Workers, your data never leaves your computer. 
          The engine performs syntax check, role detection, disposable provider lookup, and spam pattern analysis locally.
        </p>
        <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Version 1.0.0 (Stable) • Build 2026.03.26
        </div>
      </div>
    </div>
  );
};
