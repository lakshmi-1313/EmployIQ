import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  Users,
  Activity,
  Award,
  Search,
  FileText,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Code2,
} from 'lucide-react';

interface AdminCandidateDetails {
  education: string;
  field: string;
  experience: string;
  location: string;
  skills: string[];
  completedMilestoneTitles: string[];
  aptitudeScores: Array<{
    topic?: string;
    score?: number;
    percentage?: number;
    date?: string;
  }>;
  interviewAttempts: Array<{
    role?: string;
    category?: string;
    score?: number;
    evaluatedAt?: string;
  }>;
  applications: Array<{
    id?: string;
    role?: string;
    company?: string;
    status?: string;
  }>;
  atsAuditResult: {
    matchPct?: number;
    matchedKeywords?: string[];
  } | null;
}

interface AdminCandidateRecord {
  user_id: string;
  full_name: string;
  email: string;
  created_at: string;
  hasProgress: boolean;
  updated_at: string | null;
  chosenRole: string;
  chosenRoadmap: string;
  completedTasks: number;
  totalTasks: number;
  placementHealthScore: number;
  latestAtsScore: number | null;
  details: AdminCandidateDetails;
}

interface AdminMetrics {
  totalRegistered: number;
  activeAccounts: number;
  placementHealth50Plus: number;
}

interface AdminDashboardProps {
  token: string | null;
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: 'candidate' | 'admin';
  };
  onSignOut: () => void;
}

export default function AdminDashboard({
  token,
  currentUser,
  onSignOut,
}: AdminDashboardProps) {
  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalRegistered: 0,
    activeAccounts: 0,
    placementHealth50Plus: 0,
  });
  const [candidates, setCandidates] = useState<AdminCandidateRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [showRawJsonMap, setShowRawJsonMap] = useState<Record<string, boolean>>({});

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/admin/overview', {
        method: 'GET',
        credentials: 'same-origin',
        headers,
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setErrorMessage(
          data?.error || 'Unable to load admin overview. Please sign in again.'
        );
        return;
      }

      setMetrics(
        data.metrics || {
          totalRegistered: 0,
          activeAccounts: 0,
          placementHealth50Plus: 0,
        }
      );
      setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
    } catch {
      setErrorMessage('Network error connecting to the SQLite admin API.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const formatRegTime = (ts: string | null | undefined) => {
    if (!ts) return '—';
    const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(ts)
      ? ts.replace(' ', 'T') + 'Z'
      : ts;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return String(ts);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const getInitials = (name: string | undefined, email: string | undefined) => {
    const source = (name || email || 'U').trim();
    const parts = source.split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCandidates = candidates.filter((c) => {
    if (!normalizedQuery) return true;
    return (
      (c.full_name || '').toLowerCase().includes(normalizedQuery) ||
      (c.email || '').toLowerCase().includes(normalizedQuery) ||
      (c.chosenRole || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-[#F8FAFC] font-sans selection:bg-cyan-500/30 selection:text-cyan-100">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-900 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap">
                EmployIQ Admin Portal
              </h1>
              <p className="text-xs text-[#94A3B8] truncate">
                Administrator: {currentUser.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchOverview}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-[#F8FAFC] hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 border border-rose-800/70 text-rose-300 hover:bg-rose-950/70 hover:text-rose-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1.5 rounded-lg bg-rose-900/80 hover:bg-rose-800 text-white text-xs font-semibold transition-colors"
            >
              Sign In Again
            </button>
          </div>
        )}

        {/* TOP 3 REFERENCE KPI CARDS */}
        <section
          aria-label="Candidate Summary Metrics"
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#94A3B8]">
                Accounts Registered
              </span>
              <Users className="w-4 h-4 text-cyan-400 shrink-0" />
            </div>
            <div className="text-3xl font-bold text-[#F8FAFC] font-mono tabular-nums">
              {metrics.totalRegistered}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#94A3B8]">
                Active Accounts
              </span>
              <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="text-3xl font-bold text-[#F8FAFC] font-mono tabular-nums">
              {metrics.activeAccounts}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#94A3B8]">
                50+ Placement Health
              </span>
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className="text-3xl font-bold text-[#F8FAFC] font-mono tabular-nums">
              {metrics.placementHealth50Plus}
            </div>
          </div>
        </section>

        {/* SINGLE UNIFIED REGISTERED CANDIDATES TABLE */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">
                Registered Candidates
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1">
                Candidate profiles, chosen career roles, active roadmap progress, and readiness metrics.
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, or role..."
                aria-label="Search candidates by name, email, or role"
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-[#F8FAFC] placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-xs font-semibold text-[#94A3B8]">
                <tr>
                  <th className="py-3.5 px-5">User &amp; Name</th>
                  <th className="py-3.5 px-5">Chosen Role</th>
                  <th className="py-3.5 px-5">Chosen Roadmap</th>
                  <th className="py-3.5 px-5">Details</th>
                  <th className="py-3.5 px-5 text-right">Reg Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {isLoading && candidates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-5 text-center text-sm text-[#94A3B8]">
                      Loading candidate records...
                    </td>
                  </tr>
                ) : filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-5 text-center text-sm text-[#94A3B8]">
                      {searchQuery
                        ? 'No candidates match your search query.'
                        : 'No registered candidate accounts yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((cand) => {
                    const isExpanded = expandedUserId === cand.user_id;
                    const showRawJson = Boolean(showRawJsonMap[cand.user_id]);
                    const healthScore = Math.min(100, Math.max(0, cand.placementHealthScore || 0));

                    return (
                      <React.Fragment key={cand.user_id || cand.email}>
                        <tr className="hover:bg-slate-800/35 transition-colors">
                          {/* 1. User & Name */}
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3.5">
                              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-[#F8FAFC] shrink-0">
                                {getInitials(cand.full_name, cand.email)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-[#F8FAFC] truncate">
                                  {cand.full_name}
                                </div>
                                <div className="text-xs text-[#94A3B8] truncate">
                                  {cand.email}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Chosen Role */}
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border max-w-[220px] truncate ${
                                cand.chosenRole === 'Not selected'
                                  ? 'bg-slate-950 text-[#94A3B8] border-slate-800'
                                  : 'bg-slate-800 text-cyan-200 border-slate-700'
                              }`}
                              title={cand.chosenRole}
                            >
                              {cand.chosenRole}
                            </span>
                          </td>

                          {/* 3. Chosen Roadmap */}
                          <td className="py-4 px-5 text-xs text-[#F8FAFC] font-medium whitespace-nowrap tabular-nums">
                            {cand.chosenRoadmap}
                          </td>

                          {/* 4. Details */}
                          <td className="py-4 px-5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-semibold border font-mono tabular-nums whitespace-nowrap ${
                                  healthScore >= 50
                                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
                                    : 'bg-slate-800 text-[#F8FAFC] border-slate-700'
                                }`}
                              >
                                {healthScore} / 100
                              </span>

                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-medium border font-mono tabular-nums whitespace-nowrap ${
                                  cand.latestAtsScore !== null
                                    ? 'bg-cyan-950/70 text-cyan-300 border-cyan-700/60'
                                    : 'bg-slate-950 text-[#94A3B8] border-slate-800'
                                }`}
                              >
                                {cand.latestAtsScore !== null
                                  ? `ATS: ${cand.latestAtsScore}%`
                                  : 'ATS: —'}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedUserId(isExpanded ? null : cand.user_id)
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                                  isExpanded
                                    ? 'bg-cyan-950/80 border-cyan-700 text-cyan-200'
                                    : 'bg-slate-950 border-slate-700 text-[#F8FAFC] hover:bg-slate-800'
                                }`}
                              >
                                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                                <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* 5. Reg Time */}
                          <td className="py-4 px-5 text-right text-xs text-[#94A3B8] whitespace-nowrap tabular-nums">
                            {formatRegTime(cand.created_at)}
                          </td>
                        </tr>

                        {/* EXPANDABLE READABLE DETAILS BREAKDOWN */}
                        {isExpanded && (
                          <tr className="bg-slate-950/85">
                            <td colSpan={5} className="px-5 py-5">
                              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                                  <div>
                                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                                      {cand.full_name} — Candidate Snapshot
                                    </h3>
                                    <p className="text-xs text-[#94A3B8] mt-0.5">
                                      {cand.updated_at
                                        ? `Last synced ${formatRegTime(cand.updated_at)}`
                                        : 'No progress synced yet'}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowRawJsonMap((prev) => ({
                                        ...prev,
                                        [cand.user_id]: !prev[cand.user_id],
                                      }))
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                                  >
                                    <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                                    <span>{showRawJson ? 'Formatted Summary' : 'Toggle Raw JSON'}</span>
                                  </button>
                                </div>

                                {showRawJson ? (
                                  <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto max-h-80 leading-relaxed">
                                    {JSON.stringify(cand, null, 2)}
                                  </pre>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                    {/* Education & Skills */}
                                    <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
                                      <div className="font-bold text-[#F8FAFC] border-b border-slate-800 pb-2">
                                        Education &amp; Skills
                                      </div>
                                      <div className="space-y-1.5">
                                        <div className="flex justify-between gap-2">
                                          <span className="text-[#94A3B8]">Education:</span>
                                          <span className="text-[#F8FAFC] font-medium text-right truncate">
                                            {cand.details.education || 'Not provided'}
                                          </span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <span className="text-[#94A3B8]">Specialization:</span>
                                          <span className="text-[#F8FAFC] font-medium text-right truncate">
                                            {cand.details.field || 'Not provided'}
                                          </span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                          <span className="text-[#94A3B8]">Experience:</span>
                                          <span className="text-[#F8FAFC] font-medium">
                                            {cand.details.experience || 'Entry / Freshman'}
                                          </span>
                                        </div>
                                      </div>
                                      <div className="pt-1">
                                        <div className="text-[#94A3B8] mb-1.5">
                                          Skills ({cand.details.skills.length}):
                                        </div>
                                        {cand.details.skills.length > 0 ? (
                                          <div className="flex flex-wrap gap-1.5">
                                            {cand.details.skills.slice(0, 12).map((skill) => (
                                              <span
                                                key={skill}
                                                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                                              >
                                                {skill}
                                              </span>
                                            ))}
                                            {cand.details.skills.length > 12 && (
                                              <span className="text-[11px] text-[#94A3B8] self-center">
                                                +{cand.details.skills.length - 12} more
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <span className="text-[#94A3B8] italic">No skills added yet</span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Aptitude & Mock Interviews */}
                                    <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
                                      <div className="font-bold text-[#F8FAFC] border-b border-slate-800 pb-2">
                                        Aptitude &amp; Interview Scores
                                      </div>
                                      <div className="flex justify-between gap-2">
                                        <span className="text-[#94A3B8]">Aptitude Attempts:</span>
                                        <span className="text-[#F8FAFC] font-semibold font-mono tabular-nums">
                                          {cand.details.aptitudeScores.length}
                                        </span>
                                      </div>
                                      {cand.details.aptitudeScores.length > 0 ? (
                                        <ul className="space-y-1 max-h-24 overflow-y-auto text-[11px]">
                                          {cand.details.aptitudeScores.slice(0, 4).map((q, idx) => (
                                            <li
                                              key={idx}
                                              className="flex items-center justify-between gap-2 text-slate-200"
                                            >
                                              <span className="truncate">
                                                {q.topic || `Assessment #${idx + 1}`}
                                              </span>
                                              <span className="font-mono text-emerald-300 shrink-0">
                                                {q.percentage ?? q.score ?? '—'}%
                                              </span>
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <div className="text-[11px] text-[#94A3B8]">
                                          No aptitude quizzes recorded.
                                        </div>
                                      )}

                                      <div className="pt-2 border-t border-slate-800 flex justify-between gap-2">
                                        <span className="text-[#94A3B8]">Mock Interviews:</span>
                                        <span className="text-[#F8FAFC] font-semibold font-mono tabular-nums">
                                          {cand.details.interviewAttempts.length > 0
                                            ? `${cand.details.interviewAttempts.length} (Latest: ${
                                                cand.details.interviewAttempts[0]?.score ?? '—'
                                              }%)`
                                            : '0 attempts'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Tracked Applications */}
                                    <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
                                      <div className="font-bold text-[#F8FAFC] border-b border-slate-800 pb-2">
                                        Tracked Applications ({cand.details.applications.length})
                                      </div>
                                      {cand.details.applications.length > 0 ? (
                                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                          {cand.details.applications.slice(0, 5).map((app, idx) => (
                                            <div
                                              key={app.id || idx}
                                              className="flex items-center justify-between gap-2 text-[11px] bg-slate-900 px-2.5 py-1.5 rounded border border-slate-800"
                                            >
                                              <span className="text-[#F8FAFC] font-medium truncate">
                                                {app.role || 'Role'} — {app.company || 'Company'}
                                              </span>
                                              <span className="text-cyan-300 shrink-0 font-semibold">
                                                {app.status || 'Saved'}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-[#94A3B8] italic">
                                          No tracked applications recorded.
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
