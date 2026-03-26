import React, { useState, useEffect } from 'react';
import { Database } from '../../db/database';
import { useAuth } from '../../hooks/useAuth';
import { 
  History as HistoryIcon, 
  Download, 
  Trash2, 
  Calendar,
  Layers,
  CheckCircle2,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export const History = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, [user.id]);

  const fetchJobs = async () => {
    const data = await Database.getJobs(user.id);
    setJobs(data);
    setLoading(false);
  };

  const downloadHistoryJob = async (jobId, format, fileName) => {
    const results = await Database.getResultsByJobId(jobId);
    // Only A+ and A grades are real usable emails
    const validEmails = results
      .filter(r => r.grade === 'A+' || r.grade === 'A' || r.status === 'valid')
      .map(r => ({ 
        Email: r.email, Score: r.score, Status: r.status,
        Grade: r.grade || 'N/A', Type: r.type || 'N/A', Reason: r.reasons 
      }));

    if (format === 'csv') {
      const csv = Papa.unparse(validEmails);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute("download", `re-download_${fileName}_${Date.now()}.csv`);
      link.click();
    } else {
      const ws = XLSX.utils.json_to_sheet(validEmails);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Elite Emails");
      XLSX.writeFile(wb, `re-download_${fileName}_${Date.now()}.xlsx`);
    }
  };

  const deleteJob = async (jobId) => {
    if (confirm("Are you sure you want to delete this job and all its results?")) {
      await Database.deleteJob(jobId);
      fetchJobs();
    }
  };

  if (loading) return <div>Loading history...</div>;

  return (
    <div className="animate-fade-in">
      <div className="premium-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
          <HistoryIcon size={24} color="var(--primary)" />
          <h2 style={{ fontSize: '1.25rem' }}>Processing History</h2>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Access and re-download your previous email verification jobs.</p>
      </div>

      {jobs.length === 0 ? (
        <div className="premium-card" style={{ textAlign: 'center', padding: '4rem' }}>
          <Layers size={48} style={{ opacity: 0.1, marginBottom: '1.5rem' }} />
          <h3 style={{ fontSize: '1.125rem', color: 'var(--text-muted)' }}>No history available</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Start by uploading an email list in the verification tab.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '1.5rem' }}>
          {jobs.map((job) => (
            <div key={job.id} className="premium-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                <div style={{ overflow: 'hidden' }}>
                  <h3 style={{ fontSize: '1.125rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', marginBottom: '0.25rem' }}>
                    {job.fileName}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    <Calendar size={14} />
                    {new Date(job.timestamp).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => deleteJob(job.id)} style={{ background: 'none', color: 'var(--error)', padding: '0.5rem', borderRadius: '8px' }}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ textAlign: 'center', padding: '0.75rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                  <CheckCircle2 size={16} color="var(--success)" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--success)' }}>{job.validCount}</p>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Valid</p>
                </div>
                <div style={{ textAlign: 'center', padding: '0.75rem', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.1)' }}>
                  <AlertTriangle size={16} color="var(--warning)" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--warning)' }}>{job.riskyCount}</p>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Risky</p>
                </div>
                <div style={{ textAlign: 'center', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                  <XCircle size={16} color="var(--error)" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--error)' }}>{job.invalidCount}</p>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Invalid</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <button 
                   onClick={() => downloadHistoryJob(job.id, 'csv', job.fileName)}
                   style={{ 
                     display: 'flex', 
                     alignItems: 'center', 
                     justifyContent: 'center', 
                     gap: '0.5rem', 
                     padding: '0.75rem', 
                     background: 'var(--bg-main)', 
                     border: '1px solid var(--border)', 
                     borderRadius: '10px',
                     fontSize: '0.875rem',
                     fontWeight: '600'
                   }}>
                  <Download size={16} /> Download CSV
                </button>
                <button 
                   onClick={() => downloadHistoryJob(job.id, 'xlsx', job.fileName)}
                   style={{ 
                     display: 'flex', 
                     alignItems: 'center', 
                     justifyContent: 'center', 
                     gap: '0.5rem', 
                     padding: '0.75rem', 
                     background: 'var(--primary)', 
                     color: 'white',
                     borderRadius: '10px',
                     fontSize: '0.875rem',
                     fontWeight: '600'
                   }}>
                  <Download size={16} /> XLSX
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
