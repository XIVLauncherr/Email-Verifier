import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Download,
  Clipboard,
  Trash2,
  Table as TableIcon
} from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { useAuth } from '../../hooks/useAuth';
import { Database } from '../../db/database';

export const EmailProcessor = () => {
  const { user } = useAuth();
  const [emails, setEmails] = useState([]);
  const [manualInput, setManualInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [fileName, setFileName] = useState('');
  const [filter, setFilter] = useState('all');
  
  const fileInputRef = useRef(null);
  const workerRef = useRef(null);

  useEffect(() => {
    // Cleanup worker on unmount
    return () => {
      if (workerRef.current) workerRef.current.terminate();
    };
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    parseFile(file);
  };

  const parseFile = (file) => {
    const reader = new FileReader();
    const extension = file.name.split('.').pop().toLowerCase();

    if (extension === 'csv' || extension === 'txt') {
      Papa.parse(file, {
        complete: (results) => {
          const extracted = [...new Set(results.data.flat().filter(str => typeof str === 'string' && str.includes('@')))];
          setEmails(extracted);
        },
        header: false
      });
    } else if (extension === 'xlsx' || extension === 'xls') {
      reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        const extracted = [...new Set(rows.flat().filter(str => typeof str === 'string' && str.includes('@')))];
        setEmails(extracted);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handleManualInput = async () => {
    const extracted = [...new Set(manualInput.split(/[,\s\n]+/)
      .filter(str => str.includes('@'))
      .slice(0, 20))]; // Limit to 20 emails as requested
    
    if (extracted.length === 0) return;
    
    setEmails(extracted);
    setManualInput('');
    setFileName('Manual Paste');
    
    // Automatically trigger processing for manual input
    setIsProcessing(true);
    setProgress(0);
    setResults([]);
    
    const jobId = await Database.addJob({
      userId: user.id,
      fileName: 'Manual Paste (Top 20)',
      totalCount: extracted.length,
      validCount: 0,
      invalidCount: 0,
      riskyCount: 0
    });

    startWorker(extracted, jobId);
  };

  /**
   * Refactored worker start logic to reuse between file and manual
   */
  const startWorker = (emailList, jobId) => {
    workerRef.current = new Worker(new URL('../../workers/verification.worker.js', import.meta.url), { type: 'module' });
    
    workerRef.current.onmessage = async (e) => {
      if (e.data.type === 'PROGRESS') {
        setProgress(Math.round((e.data.processed / e.data.total) * 100));
      } else if (e.data.type === 'COMPLETE') {
        const finalResults = e.data.results;
        setResults(finalResults);
        
        const valid = finalResults.filter(r => r.status === 'valid');
        const invalid = finalResults.filter(r => r.status === 'invalid');
        const risky = finalResults.filter(r => r.status === 'risky');
        
        await Database.updateJob(jobId, {
          validCount: valid.length,
          invalidCount: invalid.length,
          riskyCount: risky.length
        });
        
        await Database.addResults(finalResults);
        
        setIsProcessing(false);
        setShowResults(true);
        setFilter('all');
      }
    };

    workerRef.current.postMessage({ emails: emailList, jobId });
  };

  const startProcessing = async () => {
    if (emails.length === 0) return;
    
    setIsProcessing(true);
    setProgress(0);
    setResults([]);
    
    const jobId = await Database.addJob({
      userId: user.id,
      fileName: fileName || 'Manual Input',
      totalCount: emails.length,
      validCount: 0,
      invalidCount: 0,
      riskyCount: 0
    });

    startWorker(emails, jobId);
  };

  const downloadResults = (format, onlyValid = true) => {
    let dataToExport = results;
    if (onlyValid) {
      // Only A+ and A grades are treated as real usable emails
      dataToExport = results.filter(r => r.grade === 'A+' || r.grade === 'A');
    }
    const exportData = dataToExport.map(r => ({ 
      Email: r.email, Score: r.score, Status: r.status, 
      Grade: r.grade, Type: r.type, Reason: r.reasons 
    }));
    
    if (format === 'csv') {
      const csv = Papa.unparse(exportData);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute("download", `${onlyValid ? 'clean' : 'all'}_emails_${Date.now()}.csv`);
      link.click();
    } else {
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Results");
      XLSX.writeFile(wb, `${onlyValid ? 'clean' : 'all'}_emails_${Date.now()}.xlsx`);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {!showResults ? (
        <div className="animate-fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2.5rem' }}>
            {/* File Upload Area */}
            <div className="premium-card" style={{ 
              border: '2px dashed var(--border)', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              padding: '3rem',
              cursor: 'pointer',
              background: 'rgba(59, 130, 246, 0.02)'
            }} onClick={() => fileInputRef.current?.click()}>
              <input 
                type="file" 
                ref={fileInputRef} 
                hidden 
                onChange={handleFileUpload} 
                accept=".csv,.xlsx,.xls,.txt" 
              />
              <div style={{
                background: 'var(--primary)',
                color: 'white',
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem',
                boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)'
              }}>
                <Upload size={32} />
              </div>
              <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>Upload your email list</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>CSV, XLSX, XLS or TXT files supported</p>
              {fileName && (
                <div style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: 'var(--primary)', color: 'white', borderRadius: '8px', fontSize: '0.75rem', fontWeight: '600' }}>
                  {fileName}
                </div>
              )}
            </div>

            {/* Manual Input Area */}
            <div className="premium-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <Clipboard size={18} color="var(--primary)" />
                <h3 style={{ fontSize: '1.125rem' }}>Manual Paste</h3>
              </div>
              <textarea
                className="input-field"
                placeholder="Paste emails here (comma, space or line separated)"
                style={{ height: '140px', resize: 'none', fontSize: '0.875rem', marginBottom: '1rem' }}
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
              />
              <button
                onClick={handleManualInput}
                disabled={!manualInput || isProcessing}
                style={{
                  width: '100%',
                  padding: '0.875rem',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '600',
                  opacity: (manualInput && !isProcessing) ? 1 : 0.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                {isProcessing ? 'Processing...' : 'Start Verification'}
              </button>
            </div>
          </div>

          {emails.length > 0 && (
            <div className="premium-card animate-fade-in" style={{ padding: '2rem' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.25rem' }}>List Preview</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Found {emails.length} emails. First 20 shown below.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={() => setEmails([])} style={{ background: 'none', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', fontSize: '0.875rem' }}>
                       <Trash2 size={16} /> Clear List
                    </button>
                    <button 
                       onClick={startProcessing}
                       disabled={isProcessing}
                       style={{ 
                         background: 'var(--primary)', 
                         color: 'white', 
                         padding: '0.75rem 1.5rem', 
                         borderRadius: '10px', 
                         fontWeight: '600',
                         display: 'flex',
                         alignItems: 'center',
                         gap: '0.75rem'
                       }}
                    >
                      {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                      {isProcessing ? `Processing ${progress}%` : 'Verify Every Email'}
                    </button>
                  </div>
               </div>

               <div style={{ borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                    <thead style={{ background: 'var(--bg-main)', color: 'var(--text-muted)' }}>
                      <tr>
                        <th style={{ padding: '1rem' }}>#</th>
                        <th style={{ padding: '1rem' }}>Email Address</th>
                        <th style={{ padding: '1rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {emails.slice(0, 20).map((email, i) => (
                        <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                          <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{i + 1}</td>
                          <td style={{ padding: '1rem', fontWeight: '500' }}>{email}</td>
                          <td style={{ padding: '1rem' }}>
                             <span style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', background: 'var(--border)', color: 'var(--text-muted)', fontSize: '0.75rem' }}>Pending</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </div>
            </div>
          )}
        </div>
      ) : (
        <div className="animate-fade-in">
           {/* Results Header */}
           <div className="premium-card" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem' }}>Verification Complete</h2>
                <p style={{ color: 'var(--text-muted)' }}>Check your results and download the clean list.</p>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => downloadResults('csv', true)}
                  style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Download size={18} /> Clean CSV
                </button>
                <button 
                  onClick={() => downloadResults('xlsx', true)}
                  style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={18} /> Clean XLSX
                </button>
                <button 
                   onClick={() => downloadResults('xlsx', false)}
                   style={{ background: 'var(--primary)', color: 'white', padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={18} /> All Results (Excel)
                </button>
                <button 
                   onClick={() => { setShowResults(false); setEmails([]); setResults([]); setFileName(''); }}
                   style={{ background: 'none', padding: '0.75rem', color: 'var(--text-muted)' }}>
                  <X size={20} />
                </button>
              </div>
           </div>

           {/* Stats Row */}
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
              <StatResult title="Total Processed" value={results.length} color="#3b82f6" />
              <StatResult title="Valid" value={results.filter(r => r.status === 'valid').length} color="#10b981" />
              <StatResult title="Risky" value={results.filter(r => r.status === 'risky').length} color="#f59e0b" />
              <StatResult title="Invalid" value={results.filter(r => r.status === 'invalid').length} color="#ef4444" />
           </div>

           {/* Results Table with Filters */}
           <div className="premium-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <TableIcon size={20} color="var(--primary)" />
                  <h3 style={{ fontSize: '1.125rem' }}>Processed Emails</h3>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-main)', padding: '0.25rem', borderRadius: '8px' }}>
                  {['all', 'valid', 'risky', 'invalid'].map(f => (
                    <button 
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{ 
                        padding: '0.4rem 1rem', 
                        borderRadius: '6px', 
                        fontSize: '0.75rem', 
                        fontWeight: '600',
                        textTransform: 'capitalize',
                        background: filter === f ? 'var(--bg-card)' : 'transparent',
                        color: filter === f ? 'var(--primary)' : 'var(--text-muted)',
                        boxShadow: filter === f ? 'var(--shadow)' : 'none'
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                    <thead style={{ background: 'var(--bg-main)', color: 'var(--text-muted)' }}>
                      <tr>
                        <th style={{ padding: '1rem' }}>Email Address</th>
                        <th style={{ padding: '1rem' }}>Score</th>
                        <th style={{ padding: '1rem' }}>Grade</th>
                        <th style={{ padding: '1rem' }}>Type</th>
                        <th style={{ padding: '1rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.filter(r => filter === 'all' || r.status === filter).slice(0, 100).map((res, i) => (
                        <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                          <td style={{ padding: '1rem', fontWeight: '500' }}>{res.email}</td>
                          <td style={{ padding: '1rem' }}>
                              <div style={{ width: '80px', height: '6px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
                                <div style={{ width: `${res.score}%`, height: '100%', background: res.status === 'valid' ? 'var(--success)' : res.status === 'risky' ? 'var(--warning)' : 'var(--error)' }}></div>
                              </div>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>{res.score}/100</span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '6px',
                              fontWeight: '700',
                              fontSize: '0.75rem',
                              background: (res.grade === 'A+' || res.grade === 'A') ? 'rgba(16,185,129,0.15)' : res.grade === 'B' ? 'rgba(59,130,246,0.15)' : res.grade === 'C' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                              color: (res.grade === 'A+' || res.grade === 'A') ? '#10b981' : res.grade === 'B' ? '#3b82f6' : res.grade === 'C' ? '#f59e0b' : '#ef4444'
                            }}>{res.grade || '–'}</span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '6px',
                              fontWeight: '600',
                              fontSize: '0.7rem',
                              textTransform: 'capitalize',
                              background: res.type === 'business' ? 'rgba(99,102,241,0.12)' : res.type === 'personal' ? 'rgba(14,165,233,0.12)' : 'rgba(148,163,184,0.12)',
                              color: res.type === 'business' ? '#6366f1' : res.type === 'personal' ? '#0ea5e9' : '#94a3b8'
                            }}>{res.type || 'unknown'}</span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                             <span style={{ 
                               padding: '0.25rem 0.75rem', 
                               borderRadius: '999px', 
                               background: res.status === 'valid' ? 'rgba(16, 185, 129, 0.1)' : res.status === 'risky' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                               color: res.status === 'valid' ? 'var(--success)' : res.status === 'risky' ? 'var(--warning)' : 'var(--error)',
                               fontSize: '0.75rem', 
                               fontWeight: '600',
                               textTransform: 'capitalize' 
                             }}>
                               {res.status}
                             </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {results.filter(r => filter === 'all' || r.status === filter).length === 0 && (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No emails found for this filter.
                    </div>
                  )}
               </div>
           </div>
        </div>
      )}
    </div>
  );
};

const StatResult = ({ title, value, color }) => (
  <div className="premium-card" style={{ padding: '1.25rem' }}>
    <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{title}</p>
    <h3 style={{ fontSize: '1.5rem', color: color }}>{value.toLocaleString()}</h3>
  </div>
);
