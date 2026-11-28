import React, { useState, useEffect, useRef } from 'react';
import {
  Users, Radio, Search, X, RefreshCw, CheckCircle2, AlertTriangle, Shield, LogOut,
  PlusCircle, Trash2, UserPlus, Mail, Building
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRaceSocket } from '../context/RaceSocketContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../api/client';
import dashboardBg from '../assets/dashboard_bg.jpg';

export default function TeamsPage({ onLogout }) {
  const { user, logout } = useAuth();
  const { registerListener, isConnected, reconnect } = useRaceSocket();
  const { isLight } = useTheme();

  const [teams, setTeams] = useState(() => {
    try {
      const cached = sessionStorage.getItem('cloudnex_admin_teams');
      if (!cached) return [];
      const parsed = JSON.parse(cached);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(teams.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [loggingOutTeamId, setLoggingOutTeamId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Delete Team States
  const [addTeamModalOpen, setAddTeamModalOpen] = useState(false);
  const [addingTeam, setAddingTeam] = useState(false);
  const [addTeamForm, setAddTeamForm] = useState({
    team_id: '',
    team_name: '',
    leader_name: '',
    email: '',
    member1: '',
    member2: '',
    member3: '',
    password: 'Password@123',
    institution: 'GM University'
  });

  const [deleteTeamModalOpen, setDeleteTeamModalOpen] = useState(false);
  const [deletingTeam, setDeletingTeam] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState(null);

  const handleCreateTeam = async (e) => {
    if (e) e.preventDefault();
    if (!addTeamForm.team_id.trim() || !addTeamForm.team_name.trim() || !addTeamForm.leader_name.trim() || !addTeamForm.email.trim()) {
      setErrorMsg('Please fill in Team ID, Team Name, Leader Name, and Email.');
      return;
    }
    const m1 = addTeamForm.member1.trim();
    const m2 = addTeamForm.member2.trim();
    const m3 = addTeamForm.member3.trim();
    if (!m1 || !m2 || !m3) {
      setErrorMsg('Please specify all 3 team member names.');
      return;
    }

    try {
      setAddingTeam(true);
      setErrorMsg('');
      await api.admin.createTeam({
        team_id: addTeamForm.team_id.trim().toUpperCase(),
        team_name: addTeamForm.team_name.trim(),
        leader_name: addTeamForm.leader_name.trim(),
        email: addTeamForm.email.trim(),
        members: [m1, m2, m3],
        institution: addTeamForm.institution || 'GM University',
        password: addTeamForm.password || 'Password@123'
      });
      setSuccessMsg(`Team ${addTeamForm.team_id.toUpperCase()} successfully created! Portal credentials active.`);
      setAddTeamModalOpen(false);
      setAddTeamForm({
        team_id: '',
        team_name: '',
        leader_name: '',
        email: '',
        member1: '',
        member2: '',
        member3: '',
        password: 'Password@123',
        institution: 'GM University'
      });
      await loadTeams(true);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create team');
    } finally {
      setAddingTeam(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!teamToDelete) return;
    try {
      setDeletingTeam(true);
      setErrorMsg('');
      await api.admin.deleteTeam(teamToDelete.team_id);
      setSuccessMsg(`Team ${teamToDelete.team_id} (${teamToDelete.team_name}) deleted permanently.`);
      setDeleteTeamModalOpen(false);
      setTeamToDelete(null);
      await loadTeams(true);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete team');
    } finally {
      setDeletingTeam(false);
    }
  };

  const loadTeams = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.admin.getTeams();
      if (Array.isArray(res)) {
        setTeams(res);
        try { sessionStorage.setItem('cloudnex_admin_teams', JSON.stringify(res)); } catch {}
      }
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load registered teams');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadTeams();

    const unsubscribe = registerListener((event) => {
      if (event && event.type === 'TEAM_STATUS_CHANGED' && event.data) {
        const { team_id, is_online } = event.data;
        if (team_id) {
          setTeams(prev => (Array.isArray(prev) ? prev : []).map(t => {
            if (t.team_id === team_id) {
              return { ...t, is_online: !!is_online };
            }
            return t;
          }));
        }
      }
      if (event && (event.type === 'TEAM_REGISTERED' || event.type === 'USER_REGISTERED' || event.type === 'LEADERBOARD_UPDATED')) {
        loadTeams(true);
      }
    });

    // Auto-refresh telemetry every 6 seconds
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadTeams(true);
      }
    }, 6000);

    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(interval);
    };
  }, [registerListener]);

  const handleForceLogoutTeam = async (teamId) => {
    if (!teamId) return;
    const confirmLogout = window.confirm(`Terminate session for ${teamId}?\nThis will forcefully disconnect the team and return their participant dashboard to the main landing page.`);
    if (!confirmLogout) return;

    setLoggingOutTeamId(teamId);
    try {
      // Optimistic offline update
      setTeams(prev => (Array.isArray(prev) ? prev : []).map(t => t.team_id === teamId ? { ...t, is_online: false } : t));

      await api.admin.forceLogoutTeam(teamId);
      setSuccessMsg(`Team ${teamId} has been successfully logged out from their participant dashboard.`);
      setTimeout(() => loadTeams(true), 400);
    } catch (err) {
      setErrorMsg(err.message || `Failed to log out team ${teamId}`);
      loadTeams(true);
    } finally {
      setLoggingOutTeamId(null);
    }
  };

  const filteredTeams = teams.filter(t => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (t.team_id && t.team_id.toLowerCase().includes(q)) ||
      (t.team_name && t.team_name.toLowerCase().includes(q)) ||
      (t.leader_name && t.leader_name.toLowerCase().includes(q)) ||
      (t.email && t.email.toLowerCase().includes(q)) ||
      (t.institution && t.institution.toLowerCase().includes(q))
    );
  });

  const sortedTeams = [...filteredTeams].sort((a, b) => {
    const scoreA = parseFloat(a.total_score || 0);
    const scoreB = parseFloat(b.total_score || 0);
    return scoreB - scoreA;
  });

  const onlineCount = teams.filter(t => t.is_online).length;

  const formatRegDate = (val) => {
    if (!val) return 'N/A';
    try {
      let isoStr = String(val).trim();
      if (!isoStr.endsWith('Z') && !isoStr.includes('+')) {
        isoStr += 'Z';
      }
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return String(val).slice(0, 19);
      
      const datePart = d.toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const timePart = d.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      return `${datePart}, ${timePart}`;
    } catch {
      return String(val);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-80px)] py-8 px-4 sm:px-8 lg:px-12">
      {/* High-Tech Dashboard Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <img
          src={dashboardBg}
          alt="CLOUDNEX Registered Teams Atmosphere"
          className={`w-full h-full object-cover object-top ${isLight ? 'opacity-10' : 'opacity-40'} filter brightness-95 contrast-110`}
        />
        <div className={`absolute inset-0 ${isLight ? 'bg-slate-100/80' : 'bg-[#080a0f]/80'} backdrop-blur-[1px]`} />
        <div className={`absolute inset-0 bg-gradient-to-t ${isLight ? 'from-slate-100 via-transparent to-slate-100/90' : 'from-[#080a0f] via-transparent to-[#080a0f]/90'}`} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Top Header Card */}
        <div className={`racing-card rounded-2xl p-6 sm:p-8 border shadow-2xl ${isLight ? 'bg-white border-slate-200 shadow-slate-200/50' : 'border-white/10'}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`px-3 py-1 rounded-full text-xs font-race font-bold tracking-widest uppercase flex items-center space-x-1.5 shadow-sm ${
                  isLight ? 'bg-cyan-100 text-cyan-900 border border-cyan-300' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                }`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span>GM UNIVERSITY &bull; IGNITRON 2K26</span>
                </span>
                <span className="px-3 py-1 bg-cyan-600 text-white rounded-full text-xs font-race font-bold tracking-widest uppercase shadow-md shadow-cyan-950/60 flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>REGISTERED TEAMS DIRECTORY</span>
                </span>
                <button
                  type="button"
                  onClick={() => !isConnected && reconnect && reconnect()}
                  title={isConnected ? 'Telemetry active' : 'Click to reconnect telemetry'}
                  className={`flex items-center space-x-1.5 text-xs font-mono-code transition-colors ${isConnected ? (isLight ? 'text-emerald-700 font-bold' : 'text-emerald-400') : (isLight ? 'text-amber-800 hover:text-amber-900 font-bold underline' : 'text-amber-400 hover:text-amber-300 underline decoration-dotted')}`}
                >
                  <Radio className={`w-3.5 h-3.5 ${isConnected ? (isLight ? 'text-emerald-700 animate-pulse' : 'text-emerald-400 animate-pulse') : 'text-amber-500'}`} />
                  <span>{isConnected ? 'LIVE GRID TELEMETRY' : 'DISCONNECTED (RECONNECT)'}</span>
                </button>
              </div>
              <h2 className={`font-race text-2xl sm:text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                REGISTERED TEAMS &amp; LIVE SESSIONS
              </h2>
              <p className={`text-xs mt-1 font-mono-code ${isLight ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
                Real-time monitor of participating teams, credential details, online/offline session indicators, and remote participant session termination.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className={`px-3.5 py-2 rounded-xl border flex items-center space-x-2.5 text-xs font-mono-code ${
                isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-slate-950/80 border-white/10'
              }`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className={isLight ? 'text-emerald-700 font-bold' : 'text-emerald-400 font-bold'}>{onlineCount} ONLINE</span>
                <span className={isLight ? 'text-slate-400' : 'text-slate-600'}>/</span>
                <span className={isLight ? 'text-slate-800 font-bold' : 'text-slate-300 font-bold'}>{teams.length} REGISTERED</span>
              </div>

              <button
                type="button"
                onClick={() => setAddTeamModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-race font-bold uppercase tracking-wider flex items-center space-x-1.5 shadow-md shadow-red-950/60 cursor-pointer transition-all"
                title="Register New Team"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Add Team</span>
              </button>

              <button
                onClick={() => loadTeams(false)}
                className={`px-4 py-2 rounded-xl border text-xs font-race flex items-center space-x-2 transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm font-bold'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-white/10'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Grid</span>
              </button>
            </div>
          </div>
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono-code flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-400 hover:text-white">&times;</button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs font-mono-code flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg('')} className="text-red-400 hover:text-white">&times;</button>
          </div>
        )}

        {/* Registered Teams Table Card */}
        <div className={`racing-card rounded-2xl p-6 sm:p-8 border shadow-2xl space-y-6 ${isLight ? 'bg-white border-slate-200 shadow-slate-200/50' : 'border-white/10'}`}>
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div>
              <h3 className={`font-race text-xl font-bold flex items-center space-x-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <span>REGISTERED TEAMS DIRECTORY</span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono-code font-bold ${
                  isLight ? 'bg-cyan-100 text-cyan-900 border border-cyan-300' : 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                }`}>
                  {filteredTeams.length} of {teams.length} Teams
                </span>
              </h3>
              <p className={`text-xs font-mono-code mt-1 ${isLight ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
                Search teams by Team ID or name to inspect connection state and manage participant sessions.
              </p>
            </div>

            {/* Top Team ID Search Bar */}
            <div className="relative w-full sm:w-80">
              <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${isLight ? 'text-slate-400' : 'text-cyan-400'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search team by ID (e.g. TEAM-01), name..."
                className={`w-full pl-10 pr-9 py-2 rounded-xl text-xs font-mono-code shadow-inner transition-all focus:outline-none focus:ring-2 ${
                  isLight
                    ? 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-red-500 focus:ring-red-200'
                    : 'bg-slate-950/90 border border-cyan-500/30 focus:border-cyan-400 text-white placeholder-slate-500 focus:ring-cyan-500/50'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-slate-400 hover:text-white'}`}
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Teams Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-code">
              <thead>
                <tr className={`border-b uppercase font-race ${isLight ? 'border-slate-200 text-slate-700' : 'border-white/10 text-slate-400'}`}>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Team &amp; ID</th>
                  <th className="py-3 px-4">Leader &amp; Contact</th>
                  <th className="py-3 px-4">Members (3)</th>
                  <th className="py-3 px-4">Registered On</th>
                  <th className="py-3 px-4">Session Status</th>
                  <th className="py-3 px-4">Round 1</th>
                  <th className="py-3 px-4">Round 2</th>
                  <th className="py-3 px-4">Total Score</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-white/5'}`}>
                {sortedTeams.length === 0 ? (
                  <tr>
                    <td colSpan="10" className={`py-12 text-center font-mono-code ${isLight ? 'text-slate-500 bg-slate-50' : 'text-slate-400 bg-slate-950/30'}`}>
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <Search className={`w-8 h-8 ${isLight ? 'text-slate-400' : 'text-slate-600'}`} />
                        <p className="text-sm">
                          {searchQuery
                            ? `No registered teams found matching "${searchQuery}"`
                            : 'No teams registered yet.'}
                        </p>
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-race font-bold uppercase transition-all ${
                              isLight
                                ? 'bg-cyan-100 hover:bg-cyan-200 text-cyan-900 border border-cyan-300'
                                : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40'
                            }`}
                          >
                            Clear Search Filter
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedTeams.map((t, idx) => {
                    const r1Pts = t.scores_by_round?.['1'];
                    const r2Pts = t.scores_by_round?.['2'];
                    const combinedScore = (parseFloat(r1Pts || 0) + parseFloat(r2Pts || 0)) > 0
                      ? (parseFloat(r1Pts || 0) + parseFloat(r2Pts || 0))
                      : parseFloat(t.total_score || 0);

                    const membersList = Array.isArray(t.members) && t.members.length > 0
                      ? t.members
                      : [t.member1, t.member2, t.member3].filter(Boolean);

                    return (
                      <tr key={t.team_id} className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-white/5'}`}>
                        <td className={`py-3 px-4 font-bold font-race ${isLight ? 'text-slate-900' : 'text-white'}`}>#{idx + 1}</td>
                        <td className="py-3 px-4">
                          <strong className={`block font-sans font-bold text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.team_name}</strong>
                          <div className="flex items-center space-x-1.5 mt-0.5">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isLight ? 'bg-cyan-100 text-cyan-900 border border-cyan-300' : 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                            }`}>
                              {t.team_id}
                            </span>
                            <span className={`text-[11px] truncate max-w-[140px] ${isLight ? 'text-slate-600 font-medium' : 'text-slate-500'}`}>{t.institution || 'GM University'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`block font-medium ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{t.leader_name || 'Leader N/A'}</span>
                          <span className={`text-[11px] block ${isLight ? 'text-slate-500 font-medium' : 'text-slate-500'}`}>{t.email || '-'}</span>
                        </td>
                        <td className="py-3 px-4 min-w-[160px]">
                          <div className="flex flex-col gap-1 text-[11px]">
                            {membersList.length > 0 ? (
                              membersList.map((m, mIdx) => (
                                <span key={mIdx} className={`flex items-center space-x-1.5 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>
                                  <span className={`w-3.5 h-3.5 rounded-full text-[9px] font-bold inline-flex items-center justify-center shrink-0 ${
                                    isLight ? 'bg-cyan-100 text-cyan-800' : 'bg-cyan-950 border border-cyan-800 text-cyan-300'
                                  }`}>
                                    {mIdx + 1}
                                  </span>
                                  <span className="truncate max-w-[140px]">{m}</span>
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500 italic text-[11px]">None</span>
                            )}
                          </div>
                        </td>
                        <td className={`py-3 px-4 text-[11px] ${isLight ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
                          {formatRegDate(t.registered_at)}
                        </td>
                        <td className="py-3 px-4">
                          {t.is_online ? (
                            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold ${
                              isLight ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-sm' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/50 shadow-sm shadow-emerald-950/50'
                            }`}>
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span>ONLINE</span>
                            </span>
                          ) : (
                            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold ${
                              isLight ? 'bg-slate-100 text-slate-700 border border-slate-300' : 'bg-slate-900/90 text-slate-400 border border-white/10'
                            }`}>
                              <span className={`w-2 h-2 rounded-full ${isLight ? 'bg-slate-400' : 'bg-slate-600'}`} />
                              <span>OFFLINE</span>
                            </span>
                          )}
                        </td>
                        <td className={`py-3 px-4 font-bold ${isLight ? 'text-cyan-800' : 'text-cyan-400'}`}>{r1Pts !== undefined ? `${r1Pts} pts` : '-'}</td>
                        <td className={`py-3 px-4 font-bold ${isLight ? 'text-red-700' : 'text-red-400'}`}>{r2Pts !== undefined ? `${r2Pts} pts` : '-'}</td>
                        <td className={`py-3 px-4 font-bold text-sm ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>{combinedScore.toFixed(1)} Pts</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {t.is_online && (
                              <button
                                type="button"
                                onClick={() => handleForceLogoutTeam(t.team_id)}
                                disabled={loggingOutTeamId === t.team_id}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-race font-bold transition-all inline-flex items-center space-x-1 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 ${
                                  isLight
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : 'bg-amber-950 hover:bg-amber-900 text-amber-300 hover:text-white border border-amber-700/60'
                                }`}
                                title="Force logout team session"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>Logout</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setTeamToDelete(t);
                                setDeleteTeamModalOpen(true);
                              }}
                              className={`p-1.5 rounded-lg border transition-all text-xs font-race font-bold cursor-pointer ${
                                isLight
                                  ? 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'
                                  : 'bg-red-950/60 hover:bg-red-900 text-red-400 hover:text-white border border-red-700/50'
                              }`}
                              title={`Delete team ${t.team_id} permanently`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL: ADD NEW TEAM */}
      {addTeamModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="racing-card max-w-xl w-full p-6 sm:p-7 rounded-2xl border border-cyan-500/50 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-race text-lg sm:text-xl font-black text-white uppercase tracking-wide">
                    REGISTER NEW TEAM
                  </h4>
                  <span className="text-[10px] font-mono-code text-cyan-400 font-bold uppercase tracking-wider block">
                    Team Directory &amp; Credentials Desk
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddTeamModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Team ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TM-11"
                    value={addTeamForm.team_id}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, team_id: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code uppercase outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Team Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Pioneers"
                    value={addTeamForm.team_name}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, team_name: e.target.value })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Leader Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={addTeamForm.leader_name}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, leader_name: e.target.value })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Leader Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. rahul@example.com"
                    value={addTeamForm.email}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code outline-none"
                  />
                </div>
              </div>

              {/* 3 Team Members */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-race uppercase text-cyan-400 font-bold">
                    Team Members (Exactly 3 Members) <span className="text-red-500">*</span>
                  </span>
                  <span className="text-[10px] font-mono-code text-slate-400">Required</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                    <input
                      type="text"
                      required
                      placeholder="Member 1 Name"
                      value={addTeamForm.member1}
                      onChange={(e) => setAddTeamForm({ ...addTeamForm, member1: e.target.value })}
                      className="w-full bg-slate-900 border border-white/15 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-xs text-white font-mono-code outline-none"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                    <input
                      type="text"
                      required
                      placeholder="Member 2 Name"
                      value={addTeamForm.member2}
                      onChange={(e) => setAddTeamForm({ ...addTeamForm, member2: e.target.value })}
                      className="w-full bg-slate-900 border border-white/15 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-xs text-white font-mono-code outline-none"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
                    <input
                      type="text"
                      required
                      placeholder="Member 3 Name"
                      value={addTeamForm.member3}
                      onChange={(e) => setAddTeamForm({ ...addTeamForm, member3: e.target.value })}
                      className="w-full bg-slate-900 border border-white/15 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-xs text-white font-mono-code outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Institution
                  </label>
                  <input
                    type="text"
                    value={addTeamForm.institution}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, institution: e.target.value })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-race text-slate-300 uppercase font-bold mb-1">
                    Initial Password
                  </label>
                  <input
                    type="text"
                    value={addTeamForm.password}
                    onChange={(e) => setAddTeamForm({ ...addTeamForm, password: e.target.value })}
                    className="w-full bg-slate-950 border border-white/15 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono-code outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex space-x-3 font-race">
                <button
                  type="button"
                  disabled={addingTeam}
                  onClick={() => setAddTeamModalOpen(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingTeam}
                  className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/60 cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  {addingTeam ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Registering...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Register Team</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DELETE TEAM CONFIRMATION */}
      {deleteTeamModalOpen && teamToDelete && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="racing-card max-w-lg w-full p-6 sm:p-7 rounded-2xl border border-red-600/70 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-red-500">
              <div className="w-10 h-10 rounded-xl bg-red-950 border border-red-500/50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h4 className="font-race text-lg sm:text-xl font-black text-white uppercase tracking-wide">
                  DELETE TEAM PERMANENTLY
                </h4>
                <span className="text-[10px] font-mono-code text-red-400 font-bold uppercase tracking-wider block">
                  Permanent Removal Warning
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-slate-200 font-mono-code leading-relaxed space-y-2">
              <p>
                Are you sure you want to delete <strong className="text-white">{teamToDelete.team_name}</strong> (<span className="text-red-400 font-bold">{teamToDelete.team_id}</span>)?
              </p>
              <ul className="space-y-1 list-disc list-inside text-slate-300 text-[11px]">
                <li>Team profile and login account will be removed immediately.</li>
                <li>All submitted files across all rounds will be deleted.</li>
                <li>Any problem statement allocation will be revoked and freed.</li>
                <li className="text-red-400 font-bold">This action cannot be undone.</li>
              </ul>
            </div>

            <div className="pt-3 flex space-x-3 font-race">
              <button
                type="button"
                disabled={deletingTeam}
                onClick={() => {
                  setDeleteTeamModalOpen(false);
                  setTeamToDelete(null);
                }}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTeam}
                onClick={handleDeleteTeam}
                className="w-1/2 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/60 cursor-pointer flex items-center justify-center space-x-1.5"
              >
                {deletingTeam ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Team</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
