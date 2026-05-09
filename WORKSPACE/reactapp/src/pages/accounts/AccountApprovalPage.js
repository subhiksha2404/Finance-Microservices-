import { useEffect, useState, useCallback } from 'react';
import AccountRequestService from '../../api/accountRequestService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';

const AccountApprovalPage = () => {
    const { user } = useAuth();
    const [requests,    setRequests]    = useState([]);
    const [loading,     setLoading]     = useState(true);
    const [pendingOnly, setPendingOnly] = useState(false);
    const [selected,    setSelected]    = useState(null);
    const [showModal,   setShowModal]   = useState(false);
    const [action,      setAction]      = useState('approve');
    const [notes,       setNotes]       = useState('');
    const [submitting,  setSubmitting]  = useState(false);
    const [error,       setError]       = useState('');
    // Document preview states
    const [docPreview, setDocPreview]   = useState(null);  // { url, name, type, requestId }
    const [docLoading, setDocLoading]   = useState(false);
    const [docError,   setDocError]     = useState('');

    const fetchRequests = useCallback(async () => {
        setLoading(true);
        try {
            const res = pendingOnly
                ? await AccountRequestService.getPendingRequests()
                : await AccountRequestService.getAllRequests();
            setRequests(res.data || []);
        } catch { }
        finally { setLoading(false); }
    }, [pendingOnly]);

    useEffect(() => { fetchRequests(); }, [fetchRequests]);

    // Cleanup blob URL on unmount
    useEffect(() => {
        return () => {
            if (docPreview?.url) {
                window.URL.revokeObjectURL(docPreview.url);
            }
        };
    }, [docPreview?.url]);

    const openModal = (req, defaultAction = 'approve') => {
        setSelected(req); setAction(defaultAction);
        setNotes(''); setError(''); setShowModal(true);
    };

    const handleViewDocument = async (req) => {
        // Revoke previous URL if exists
        if (docPreview?.url) {
            window.URL.revokeObjectURL(docPreview.url);
        }
        setDocLoading(true); setDocError(''); setDocPreview(null);
        try {
            const res = await AccountRequestService.getDocument(req.requestId);
            // res.data is already a Blob when responseType: 'blob' is set
            const blob = res.data;
            const url = window.URL.createObjectURL(blob);
            const filename = req.documentName || `document_${req.requestId}`;
            const contentType = res.headers['content-type'] || '';
            setDocPreview({ url, name: filename, type: contentType, requestId: req.requestId });
        } catch (err) {
            setDocError('Failed to load document');
        } finally {
            setDocLoading(false);
        }
    };

    const handleDownloadDocument = async (req) => {
        try {
            const res = await AccountRequestService.getDocument(req.requestId);
            const blob = res.data;
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = req.documentName || `document_${req.requestId}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setDocError('Download failed');
        }
    };

    const handleReview = async (e) => {
        e.preventDefault(); setSubmitting(true); setError('');
        try {
            const payload = { reviewerId: user?.id, reviewNotes: notes };
            if (action === 'approve') await AccountRequestService.approveRequest(selected.requestId, payload);
            else                      await AccountRequestService.rejectRequest(selected.requestId, payload);
            setShowModal(false); fetchRequests();
        } catch (err) {
            setError(err.response?.data?.message || 'Action failed');
        } finally { setSubmitting(false); }
    };

    if (loading) return <LoadingSpinner full />;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Account Request Approval</h1>
                <button
                    className={`btn btn-sm ${pendingOnly ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setPendingOnly(p => !p)}>
                    {pendingOnly ? '📋 Show All' : '⏳ Show Pending Only'}
                </button>
            </div>

            {requests.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">📋</div><p>No account requests</p></div></div>
            ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                    {requests.map(req => (
                        <div key={req.requestId} className="card">
                            <div className="card-header">
                                <span className="card-title">Request #{req.requestId}</span>
                                <span className={`badge ${req.status==='APPROVED'?'badge-completed':req.status==='REJECTED'?'badge-failed':'badge-pending'}`}>
                                    ⏱ {req.status}
                                </span>
                            </div>
                            <div className="card-body">
                                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px 24px', fontSize:'0.875rem', marginBottom:16 }}>
                                    <div><span style={{ color:'var(--text-muted)' }}>Account Type: </span><strong>{req.accountType}</strong></div>
                                    <div><span style={{ color:'var(--text-muted)' }}>Purpose: </span><strong>{req.accountPurpose || '—'}</strong></div>
                                    <div><span style={{ color:'var(--text-muted)' }}>Submitted: </span><strong>{req.createdAt ? new Date(req.createdAt).toLocaleString() : '—'}</strong></div>
                                    <div><span style={{ color:'var(--text-muted)' }}>Document: </span><strong>{req.documentName || '—'}</strong></div>
                                </div>

                                {req.status === 'PENDING' && (
                                    <div style={{ display:'flex', gap:10 }}>
                                        {req.documentName && (
                                            <>
                                                <button className="btn btn-secondary btn-sm" onClick={() => handleViewDocument(req)}>👁 View Document</button>
                                                <button className="btn btn-secondary btn-sm" onClick={() => handleDownloadDocument(req)}>⬇ Download</button>
                                            </>
                                        )}
                                        <button className="btn btn-success btn-sm" onClick={() => openModal(req,'approve')}>✓ Approve</button>
                                        <button className="btn btn-danger btn-sm"  onClick={() => openModal(req,'reject')}>✕ Reject</button>
                                    </div>
                                )}
                                {req.status !== 'PENDING' && req.reviewNotes && (
                                    <div style={{ fontSize:'0.82rem', color:'var(--text-muted)', marginTop:8 }}>
                                        <strong>Review Notes:</strong> {req.reviewNotes}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Review Modal */}
            <Modal open={showModal} title="Approve Account Request" onClose={() => setShowModal(false)}>
                {selected && (
                    <form onSubmit={handleReview}>
                        {error && <div className="error-banner">{error}</div>}

                        {/* Summary */}
                        <div style={{ background:'#f8fafc', borderRadius:8, padding:'14px 16px', marginBottom:16, border:'1px solid var(--border)' }}>
                            <div style={{ fontSize:'0.7rem', fontWeight:700, color:'var(--text-muted)', marginBottom:10, letterSpacing:'.08em' }}>REQUEST SUMMARY</div>
                            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px 20px', fontSize:'0.83rem' }}>
                                <div>
                                    <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:600, letterSpacing:'.05em', marginBottom:2 }}>ACCOUNT TYPE</div>
                                    <div style={{ fontWeight:700 }}>{selected.accountType}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:600, letterSpacing:'.05em', marginBottom:2 }}>PURPOSE</div>
                                    <div style={{ fontWeight:700 }}>{selected.accountPurpose || '—'}</div>
                                </div>
                                <div style={{ gridColumn:'1/-1' }}>
                                    <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:600, letterSpacing:'.05em', marginBottom:2 }}>DOCUMENT</div>
                                    <div style={{ fontWeight:700 }}>{selected.documentName || '—'}</div>
                                </div>
                            </div>
                        </div>

                        {/* Action selection */}
                        <div className="form-group">
                            <label style={{ marginBottom:8, display:'block' }}>Action <span className="req">*</span></label>
                            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                                {[
                                    { val:'approve', label:'Approve Request', sub:'Create the account for this request', color:'var(--primary)', bg:'var(--primary-light)' },
                                    { val:'reject',  label:'Reject Request',  sub:'Decline this account request',       color:'#dc2626',        bg:'#fef2f2' },
                                ].map(opt => (
                                    <label key={opt.val} style={{
                                        display:'flex', alignItems:'center', gap:12, padding:'12px 14px', cursor:'pointer',
                                        border:`2px solid ${action===opt.val ? opt.color : 'var(--border)'}`,
                                        borderRadius:8,
                                        background: action===opt.val ? opt.bg : '#fff',
                                        transition:'all .15s',
                                    }}>
                                        <input type="radio" name="action" value={opt.val}
                                            checked={action===opt.val} onChange={() => setAction(opt.val)}
                                            style={{ width:16, height:16, accentColor: opt.color, flexShrink:0, cursor:'pointer' }} />
                                        <div>
                                            <div style={{ fontWeight:600, fontSize:'0.875rem' }}>{opt.label}</div>
                                            <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginTop:2 }}>{opt.sub}</div>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="form-group">
                            <label>Review Notes <span style={{ color:'var(--text-muted)', fontWeight:400 }}>(Optional)</span></label>
                            <textarea rows={3} placeholder="Add notes about your decision..."
                                value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000}
                                style={{ width:'100%', padding:'9px 12px', border:'1px solid var(--border)', borderRadius:6, fontFamily:'var(--font)', fontSize:'0.85rem', resize:'vertical', outline:'none' }} />
                            <div style={{ textAlign:'right', fontSize:'0.72rem', color:'var(--text-muted)', marginTop:3 }}>{notes.length}/1000</div>
                        </div>

                        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:4 }}>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button type="submit" disabled={submitting}
                                className={`btn ${action==='approve' ? 'btn-success' : 'btn-danger'}`}>
                                {submitting ? 'Processing...' : action==='approve' ? '✓ Approve' : '✕ Reject'}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Document Preview Modal */}
            <Modal open={!!docPreview} title="Document Preview" onClose={() => {
                if (docPreview?.url) {
                    window.URL.revokeObjectURL(docPreview.url);
                }
                setDocPreview(null);
                setDocError('');
            }}>
                {docError && <div className="error-banner">{docError}</div>}
                {docLoading ? (
                    <div style={{ padding: 40, textAlign: 'center' }}>
                        <LoadingSpinner full={false} />
                        <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading document...</p>
                    </div>
                ) : docPreview ? (
                    <div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                            {docPreview.name}
                        </p>
                        <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', maxHeight: '70vh' }}>
                            {docPreview.type?.includes('pdf') ? (
                                <iframe 
                                    src={docPreview.url}
                                    title="Document"
                                    style={{ width: '100%', height: '60vh', border: 'none' }}
                                />
                            ) : docPreview.type?.startsWith('image/') ? (
                                <img 
                                    src={docPreview.url} 
                                    alt="Document" 
                                    style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block', margin: '0 auto' }}
                                    onError={() => setDocError('Unable to display document image')}
                                />
                            ) : (
                                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                                    <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>📄</div>
                                    <p>Preview not available for this file type.</p>
                                    <p style={{ fontSize: '0.82rem' }}>Please use the download button to view the document.</p>
                                </div>
                            )}
                        </div>
                        <div style={{ marginTop: 12, textAlign: 'right' }}>
                            <button className="btn btn-primary btn-sm" onClick={() => handleDownloadDocument({ requestId: docPreview.requestId, documentName: docPreview.name })}>
                                ⬇ Download
                            </button>
                        </div>
                    </div>
                ) : null}
            </Modal>
        </div>
    );
};

export default AccountApprovalPage;