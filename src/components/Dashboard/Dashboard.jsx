import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Upload,
  History as HistoryIcon
} from 'lucide-react';
import { Database } from '../../db/database';
import { useAuth } from '../../hooks/useAuth';

export const Dashboard = ({ onTabChange }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    valid: 0,
    invalid: 0,
    risky: 0,
    history: []
  });

  useEffect(() => {
    const fetchStats = async () => {
      const jobs = await Database.getJobs(user.id);
      
      const total = jobs.reduce((acc, job) => acc + job.totalCount, 0);
      const valid = jobs.reduce((acc, job) => acc + job.validCount, 0);
      const invalid = jobs.reduce((acc, job) => acc + job.invalidCount, 0);
      const risky = jobs.reduce((acc, job) => acc + job.riskyCount, 0);
      
      const history = jobs.slice(0, 7).reverse().map(job => ({
        name: new Date(job.timestamp).toLocaleDateString(),
        valid: job.validCount,
        invalid: job.invalidCount,
        risky: job.riskyCount
      }));

      setStats({ total, valid, invalid, risky, history });
    };

    fetchStats();
  }, [user.id]);

  const pieData = [
    { name: 'Valid', value: stats.valid, color: '#10b981' },
    { name: 'Invalid', value: stats.invalid, color: '#ef4444' },
    { name: 'Risky', value: stats.risky, color: '#f59e0b' },
  ].filter(d => d.value > 0);

  const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="premium-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{
          background: `${color}15`,
          color: color,
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Icon size={20} />
        </div>
        <span style={{ fontSize: '0.75rem', fontWeight: '600', color: trend > 0 ? '#10b981' : '#64748b' }}>
          {trend > 0 ? `+${trend}%` : '0%'}
        </span>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: '500' }}>{title}</p>
      <h3 style={{ fontSize: '1.75rem', marginTop: '0.25rem' }}>{value.toLocaleString()}</h3>
    </div>
  );

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
        <StatCard title="Total Processed" value={stats.total} icon={Users} color="#3b82f6" />
        <StatCard title="Valid Emails" value={stats.valid} icon={CheckCircle2} color="#10b981" />
        <StatCard title="Invalid Emails" value={stats.invalid} icon={XCircle} color="#ef4444" />
        <StatCard title="Risky Emails" value={stats.risky} icon={AlertTriangle} color="#f59e0b" />
      </div>

      <div className="premium-card" style={{ 
        marginBottom: '2rem', 
        background: 'linear-gradient(90deg, var(--bg-card) 0%, rgba(59, 130, 246, 0.05) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>Ready to verify new emails?</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Upload your list now to get started with the offline engine.</p>
        </div>
        <button 
          onClick={() => onTabChange('upload')}
          style={{ 
            background: 'var(--primary)', 
            color: 'white', 
            padding: '0.75rem 1.5rem', 
            borderRadius: '10px', 
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.3)'
          }}>
          <Upload size={18} /> Upload New List
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="premium-card" style={{ height: '400px' }}>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.125rem' }}>Processing Stats History</h3>
          <ResponsiveContainer width="100%" height="90%">
            <AreaChart data={stats.history}>
              <defs>
                <linearGradient id="colorValid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' }}
                itemStyle={{ fontSize: '0.875rem' }}
              />
              <Area type="monotone" dataKey="valid" stroke="#10b981" fillOpacity={1} fill="url(#colorValid)" />
              <Area type="monotone" dataKey="invalid" stroke="#ef4444" fillOpacity={0} />
              <Area type="monotone" dataKey="risky" stroke="#f59e0b" fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="premium-card" style={{ height: '400px' }}>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.125rem' }}>Email Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" align="center" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              <HistoryIcon size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p>No data to visualize yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
