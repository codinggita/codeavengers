import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getUserReports, getUserConversations, getReportsByConversation, generateReport, deleteReport } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Plus, FileText, ChevronRight, User, Calendar, IndianRupee, HelpCircle, MessageSquare, X, Send, ArrowRight, Trash2 } from 'lucide-react';

interface Report {
  _id: string;
  conversationId: string;
  profile: {
    riskTolerance?: string;
    investmentHorizon?: string;
    monthlyAmount?: number;
    goal?: string;
    age?: number;
  };
  recommendations: any[];
  summary: string;
  createdAt: string;
}

interface Conversation {
  _id: string;
  userId: string;
  messages: Array<{
    role: string;
    content: string;
    timestamp: string;
  }>;
  profile: {
    riskTolerance?: string;
    investmentHorizon?: string;
    monthlyAmount?: number;
    goal?: string;
    age?: number;
  };
  completed: boolean;
  createdAt: string;
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'reports' | 'history'>('reports');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/signin');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        setLoadingData(true);
        const [reportsData, conversationsData] = await Promise.all([
          getUserReports(user.id),
          getUserConversations(user.id)
        ]);
        setReports(reportsData);
        setConversations(conversationsData);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Could not retrieve your data. Please try again.');
      } finally {
        setLoadingData(false);
      }
    };

    if (user) {
      fetchData();
    }
  }, [user]);

  const handleViewReport = (reportId: string) => {
    navigate('/report/' + reportId);
  };

  const handleViewConversation = async (conv: Conversation) => {
    setSelectedConversation(conv);
  };

  const handleGenerateReportFromModal = async (conversationId: string) => {
    setGeneratingReport(true);
    try {
      const report = await generateReport(conversationId);
      setSelectedConversation(null);
      navigate('/report/' + report._id);
    } catch (err) {
      console.error('Error generating report:', err);
      alert('Failed to generate report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleStartNew = () => {
    localStorage.removeItem('viewReportId');
    localStorage.removeItem('conversationId');
    navigate('/disclaimer');
  };

  const handleDeleteReport = async (reportId: string) => {
    setDeletingReportId(reportId);
    try {
      await deleteReport(reportId);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
    } catch (err) {
      console.error('Error deleting report:', err);
      alert('Failed to delete report. Please try again.');
    } finally {
      setDeletingReportId(null);
      setConfirmDeleteId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--theme-bg)' }}>
        <div className="text-center">
          <div className="w-12 h-12 border-4 rounded-full animate-spin mx-auto" style={{ borderColor: 'var(--theme-brand) transparent transparent transparent' }} />
          <p className="mt-4 text-[var(--theme-text-muted)]">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans antialiased" style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text)' }}>
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-16">
        {/* Header section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold tracking-tight">Financial Workspace</h1>
            <p className="text-[var(--theme-text-muted)] mt-1.5 text-sm">
              Welcome back, <span className="font-semibold text-[var(--theme-text-soft)]">{user?.email}</span>
            </p>
          </div>
          <button
            onClick={handleStartNew}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs uppercase tracking-wider font-semibold text-white transition-all shadow-md hover:scale-[1.02] cursor-pointer"
            style={{ backgroundColor: 'var(--theme-brand)', border: '2px solid var(--theme-ink)', boxShadow: '3px 3px 0 var(--theme-ink)' }}
          >
            <Plus size={16} strokeWidth={2.5} />
            New Assessment
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-8">
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'reports'
                ? 'bg-[var(--theme-brand)] text-white'
                : 'bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:bg-[var(--theme-border-soft)]'
            }`}
          >
            <FileText size={14} className="inline mr-1.5" />
            Portfolios & Reports
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'history'
                ? 'bg-[var(--theme-brand)] text-white'
                : 'bg-[var(--theme-surface)] text-[var(--theme-text-muted)] hover:bg-[var(--theme-border-soft)]'
            }`}
          >
            <MessageSquare size={14} className="inline mr-1.5" />
            Conversation History
          </button>
        </div>

        {/* Info Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left/Middle: Content */}
          <div className="lg:col-span-2 space-y-6">
            {activeTab === 'reports' ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold tracking-tight flex items-center gap-2">
                    <FileText size={18} style={{ color: 'var(--theme-brand)' }} />
                    Your Portfolios & Recommendations
                  </h2>
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-[var(--theme-brand-light)] text-[var(--theme-brand)]">
                    {reports.length} {reports.length === 1 ? 'Report' : 'Reports'}
                  </span>
                </div>

                {loadingData ? (
                  <div className="space-y-4">
                    {[1, 2].map((n) => (
                      <div key={n} className="h-32 w-full rounded-2xl animate-pulse border border-[var(--theme-border-soft)] bg-[var(--theme-surface)]" />
                    ))}
                  </div>
                ) : error ? (
                  <div className="p-6 rounded-2xl border border-red-200 bg-red-50/50 text-red-700 text-xs">
                    {error}
                  </div>
                ) : reports.length === 0 ? (
                  <div 
                    className="p-12 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center" 
                    style={{ borderColor: 'var(--theme-border-soft)', backgroundColor: 'var(--theme-surface)' }}
                  >
                    <div className="w-12 h-12 rounded-full bg-[var(--theme-brand-light)] text-[var(--theme-brand)] flex items-center justify-center mb-4">
                      <LineChart size={22} />
                    </div>
                    <h3 className="font-semibold text-sm">No investment reports yet</h3>
                    <p className="text-xs text-[var(--theme-text-muted)] max-w-xs mt-1 leading-relaxed">
                      Start a new voice discovery conversation to generate custom mutual fund allocation metrics.
                    </p>
                    <button
                      onClick={handleStartNew}
                      className="mt-5 px-4.5 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--theme-brand)' }}
                    >
                      Create First Briefing
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {reports.map((report) => {
                      const dateStr = new Date(report.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      });
                      const riskVal = report.profile?.riskTolerance || 'medium';
                      const riskLabel = riskVal === 'high' ? 'Aggressive' : riskVal === 'low' ? 'Conservative' : 'Moderate';
                      const riskColor = riskVal === 'high' ? '#EF4444' : riskVal === 'low' ? '#10B981' : '#F59E0B';

                      return (
                        <motion.div
                          key={report._id}
                          whileHover={{ y: -2 }}
                          className="p-5 md:p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all"
                          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border-soft)' }}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md text-white" style={{ backgroundColor: riskColor }}>
                                {riskLabel}
                              </span>
                              <span className="text-[11px] text-[var(--theme-text-muted)] font-medium flex items-center gap-1">
                                <Calendar size={12} />
                                {dateStr}
                              </span>
                            </div>

                            <h3 className="font-serif font-bold text-base leading-tight">
                              Goal: <span className="capitalize text-[var(--theme-text-soft)]">{report.profile?.goal || 'General Wealth'}</span>
                            </h3>

                            <div className="flex gap-4.5 text-xs text-[var(--theme-text-muted)] flex-wrap">
                              <span className="flex items-center gap-1">
                                <IndianRupee size={12} />
                                Monthly: <strong className="text-[var(--theme-text-soft)]">₹{(report.profile?.monthlyAmount || 0).toLocaleString()}</strong>
                              </span>
                              <span>
                                Horizon: <strong className="text-[var(--theme-text-soft)] capitalize">{report.profile?.investmentHorizon || 'medium'}</strong>
                              </span>
                              {report.profile?.age && (
                                <span>
                                  Age: <strong className="text-[var(--theme-text-soft)]">{report.profile.age}</strong>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleViewReport(report._id)}
                              className="px-4.5 py-2.5 rounded-lg border text-xs font-semibold tracking-wide flex items-center justify-center gap-1 hover:bg-[var(--theme-brand-light)] hover:text-[var(--theme-brand)] hover:border-[var(--theme-brand)] transition-all cursor-pointer select-none"
                              style={{ borderColor: 'var(--theme-border-soft)', color: 'var(--theme-text-soft)' }}
                            >
                              Open Briefing
                              <ChevronRight size={14} />
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(report._id)}
                              disabled={deletingReportId === report._id}
                              className="px-3 py-2.5 rounded-lg border text-xs font-semibold tracking-wide flex items-center justify-center hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition-all cursor-pointer select-none disabled:opacity-50"
                              style={{ borderColor: 'var(--theme-border-soft)', color: 'var(--theme-text-muted)' }}
                            >
                              {deletingReportId === report._id ? (
                                <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold tracking-tight flex items-center gap-2">
                    <MessageSquare size={18} style={{ color: 'var(--theme-brand)' }} />
                    Conversation History
                  </h2>
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-[var(--theme-brand-light)] text-[var(--theme-brand)]">
                    {conversations.length} {conversations.length === 1 ? 'Conversation' : 'Conversations'}
                  </span>
                </div>

                {loadingData ? (
                  <div className="space-y-4">
                    {[1, 2].map((n) => (
                      <div key={n} className="h-32 w-full rounded-2xl animate-pulse border border-[var(--theme-border-soft)] bg-[var(--theme-surface)]" />
                    ))}
                  </div>
                ) : error ? (
                  <div className="p-6 rounded-2xl border border-red-200 bg-red-50/50 text-red-700 text-xs">
                    {error}
                  </div>
                ) : conversations.length === 0 ? (
                  <div 
                    className="p-12 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center" 
                    style={{ borderColor: 'var(--theme-border-soft)', backgroundColor: 'var(--theme-surface)' }}
                  >
                    <div className="w-12 h-12 rounded-full bg-[var(--theme-brand-light)] text-[var(--theme-brand)] flex items-center justify-center mb-4">
                      <MessageSquare size={22} />
                    </div>
                    <h3 className="font-semibold text-sm">No conversations yet</h3>
                    <p className="text-xs text-[var(--theme-text-muted)] max-w-xs mt-1 leading-relaxed">
                      Start a new assessment to begin your financial discovery journey.
                    </p>
                    <button
                      onClick={handleStartNew}
                      className="mt-5 px-4.5 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--theme-brand)' }}
                    >
                      Start First Conversation
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {conversations.map((conv) => {
                      const dateStr = new Date(conv.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      });
                      const messageCount = conv.messages?.length || 0;
                      const riskVal = conv.profile?.riskTolerance;
                      const riskLabel = riskVal === 'high' ? 'Aggressive' : riskVal === 'low' ? 'Conservative' : riskVal === 'medium' ? 'Moderate' : null;
                      const riskColor = riskVal === 'high' ? '#EF4444' : riskVal === 'low' ? '#10B981' : '#F59E0B';

                      return (
                        <motion.div
                          key={conv._id}
                          whileHover={{ y: -2 }}
                          className="p-5 md:p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all cursor-pointer hover:border-[var(--theme-brand)]"
                          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border-soft)' }}
                          onClick={() => handleViewConversation(conv)}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md text-white ${
                                conv.completed ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}>
                                {conv.completed ? 'Completed' : 'In Progress'}
                              </span>
                              {riskLabel && (
                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md text-white" style={{ backgroundColor: riskColor }}>
                                  {riskLabel}
                                </span>
                              )}
                              <span className="text-[11px] text-[var(--theme-text-muted)] font-medium flex items-center gap-1">
                                <Calendar size={12} />
                                {dateStr}
                              </span>
                            </div>

                            <h3 className="font-serif font-bold text-base leading-tight">
                              {conv.completed ? 'Completed Assessment' : 'Ongoing Conversation'}
                            </h3>

                            <div className="flex gap-4.5 text-xs text-[var(--theme-text-muted)] flex-wrap">
                              <span className="flex items-center gap-1">
                                <MessageSquare size={12} />
                                Messages: <strong className="text-[var(--theme-text-soft)]">{messageCount}</strong>
                              </span>
                              {conv.profile?.monthlyAmount && (
                                <span className="flex items-center gap-1">
                                  <IndianRupee size={12} />
                                  Monthly: <strong className="text-[var(--theme-text-soft)]">₹{conv.profile.monthlyAmount.toLocaleString()}</strong>
                                </span>
                              )}
                              {conv.profile?.investmentHorizon && (
                                <span>
                                  Horizon: <strong className="text-[var(--theme-text-soft)] capitalize">{conv.profile.investmentHorizon}</strong>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--theme-text-soft)' }}>
                            View Chat
                            <ChevronRight size={14} />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Panel: Help & User Info */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border-soft)' }}>
              <h2 className="text-base font-serif font-bold tracking-tight mb-4 flex items-center gap-2">
                <User size={18} style={{ color: 'var(--theme-brand)' }} />
                Account Overview
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--theme-border-soft)' }}>
                  <span className="text-[var(--theme-text-muted)]">Registered Email</span>
                  <span className="font-semibold">{user?.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--theme-border-soft)' }}>
                  <span className="text-[var(--theme-text-muted)]">Supabase ID</span>
                  <span className="font-mono text-[10px] text-[var(--theme-text-muted)] truncate max-w-[120px]">{user?.id}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[var(--theme-text-muted)]">Account Status</span>
                  <span className="text-emerald-500 font-semibold flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border-soft)' }}>
              <h2 className="text-base font-serif font-bold tracking-tight mb-4 flex items-center gap-2">
                <HelpCircle size={18} style={{ color: 'var(--theme-brand)' }} />
                Sandbox Guidelines
              </h2>
              <ul className="space-y-2.5 text-xs text-[var(--theme-text-muted)] leading-relaxed">
                <li>• Recommended allocations are computed using modern portfolio variance principles.</li>
                <li>• Fund listings map to actual historical NAV records.</li>
                <li>• No actual trade execution or advisory is performed.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Conversation Detail Modal */}
      <AnimatePresence>
        {selectedConversation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={() => setSelectedConversation(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-2xl max-h-[80vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--theme-border-soft)' }}>
                <div>
                  <h3 className="font-serif font-bold text-lg">Conversation Transcript</h3>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                    {selectedConversation.messages?.length || 0} messages
                    {selectedConversation.completed && ' • Completed'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="p-2 rounded-lg hover:bg-[var(--theme-border-soft)] transition-colors"
                >
                  <X size={18} style={{ color: 'var(--theme-text-muted)' }} />
                </button>
              </div>

              {/* Modal Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {selectedConversation.messages?.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-[var(--theme-bg)] text-[var(--theme-text)] border rounded-tl-none'
                      }`}
                      style={msg.role !== 'user' ? { borderColor: 'var(--theme-border-soft)' } : {}}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal Footer */}
              <div className="p-5 border-t flex items-center justify-between" style={{ borderColor: 'var(--theme-border-soft)' }}>
                <div className="text-xs text-[var(--theme-text-muted)]">
                  {selectedConversation.completed ? (
                    <span className="text-emerald-500 font-semibold">Profile complete</span>
                  ) : (
                    <span>Assessment in progress</span>
                  )}
                </div>
                <div className="flex gap-2">
                  {selectedConversation.completed ? (
                    <button
                      onClick={() => handleGenerateReportFromModal(selectedConversation._id)}
                      disabled={generatingReport}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50"
                      style={{ backgroundColor: 'var(--theme-brand)' }}
                    >
                      {generatingReport ? 'Generating...' : 'Generate Report'}
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        localStorage.setItem('conversationId', selectedConversation._id);
                        setSelectedConversation(null);
                        navigate('/assessment');
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-2"
                      style={{ backgroundColor: 'var(--theme-brand)' }}
                    >
                      Continue Chat
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={() => setConfirmDeleteId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-sm rounded-2xl border shadow-2xl p-6"
              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-serif font-bold text-lg mb-2">Delete Report</h3>
              <p className="text-xs text-[var(--theme-text-muted)] mb-6 leading-relaxed">
                Are you sure you want to delete this report? This action cannot be undone.
              </p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer"
                  style={{ borderColor: 'var(--theme-border-soft)', color: 'var(--theme-text-muted)' }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteReport(confirmDeleteId)}
                  disabled={deletingReportId === confirmDeleteId}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: '#EF4444' }}
                >
                  {deletingReportId === confirmDeleteId ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={14} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
