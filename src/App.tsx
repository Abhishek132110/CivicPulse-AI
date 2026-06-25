import React, { useState, useEffect, useMemo } from 'react';
import { User, Issue, Prediction, Department, AnalyticsData } from './types';
import InteractiveMap from './components/InteractiveMap';
import RoleSelector from './components/RoleSelector';
import CreateIssueForm from './components/CreateIssueForm';
import IssueDetailModal from './components/IssueDetailModal';
import LeaderboardCard from './components/LeaderboardCard';
import {
  Activity, Shield, MapPin, Sparkles, CheckCircle2, AlertTriangle,
  Clock, TrendingUp, Plus, Search, BarChart3, Bell, User as UserIcon, RefreshCw
} from 'lucide-react';

export default function App() {
  // Authentication & Session
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Master Core States
  const [issues, setIssues] = useState<Issue[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  // UI Panels / Views Toggles
  const [mapTab, setMapTab] = useState<'issues' | 'predictions'>('issues');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [placedPin, setPlacedPin] = useState<{ lat: number; lng: number; address: string } | null>(null);
  
  // Toast notifications state
  const [activeToast, setActiveToast] = useState<{ title: string; message: string } | null>(null);

  // Active Loading states
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [runningSweep, setRunningSweep] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Trigger Toast helper
  const showToast = (title: string, message: string) => {
    setActiveToast({ title, message });
    setTimeout(() => setActiveToast(null), 5000);
  };

  // Core Data Fetchers
  const fetchData = async (userEmail?: string) => {
    try {
      const email = userEmail || currentUser?.email || 'c.abhishek2005@gmail.com';
      
      // 1. Fetch departments
      const deptsRes = await fetch('/api/issues/departments');
      const deptsData = await deptsRes.json();
      if (deptsData.departments) setDepartments(deptsData.departments);

      // 2. Fetch issues
      const issuesRes = await fetch('/api/issues');
      const issuesData = await issuesRes.json();
      if (issuesData.issues) setIssues(issuesData.issues);

      // 3. Fetch analytics
      const analyticsRes = await fetch('/api/analytics');
      const analyticsData = await analyticsRes.json();
      setAnalytics(analyticsData);

      // 4. Fetch predictions
      const predictionsRes = await fetch('/api/predictions');
      const predictionsData = await predictionsRes.json();
      if (predictionsData.predictions) setPredictions(predictionsData.predictions);

      // 5. Fetch leaderboard
      const leaderboardRes = await fetch('/api/gamification/leaderboard');
      const leaderboardData = await leaderboardRes.json();
      if (leaderboardData.leaderboard) setLeaderboard(leaderboardData.leaderboard);

      // 6. Fetch user notifications
      const notifRes = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${email}` }
      });
      const notifData = await notifRes.json();
      if (notifData.notifications) setNotifications(notifData.notifications);

    } catch (err) {
      console.error("Failed to synchronize application data arrays", err);
    }
  };

  // Initial Boot Login & Load
  useEffect(() => {
    const bootApp = async () => {
      setLoadingInitial(true);
      try {
        // Auto-login Owner on first load
        const email = 'c.abhishek2005@gmail.com';
        const name = 'Abhishek Kumar';
        
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name })
        });
        const loginData = await loginRes.json();
        if (loginData.user) {
          setCurrentUser(loginData.user);
          await fetchData(email);
        }
      } catch (err) {
        console.error("Authentication handshake failed", err);
      } finally {
        setLoadingInitial(false);
      }
    };

    bootApp();
  }, []);

  // Set up Active Server-Sent Events (SSE) Real-time listener
  useEffect(() => {
    const sse = new EventSource('/api/realtime/stream');

    sse.addEventListener('connected', (e: any) => {
      const data = JSON.parse(e.data);
      console.log("SSE connected:", data.message);
    });

    sse.addEventListener('issue_created', (e: any) => {
      const data = JSON.parse(e.data);
      showToast("📢 New Civic Issue Reported", `"${data.issue.title}" categorized as ${data.issue.category}`);
      fetchData(); // Trigger fresh refresh of states
    });

    sse.addEventListener('issue_updated', (e: any) => {
      const data = JSON.parse(e.data);
      showToast("🔧 Issue Status Updated", `"${data.issue.title}" is now "${data.issue.status}"`);
      fetchData();
    });

    sse.addEventListener('comment_added', (e: any) => {
      const data = JSON.parse(e.data);
      showToast("💬 New Comment Added", `Discussion updated for Issue ID: ${data.issueId}`);
      fetchData();
    });

    sse.addEventListener('verification_added', (e: any) => {
      const data = JSON.parse(e.data);
      showToast("✅ Verification consensus shift", `Legitimacy check registered on issue.`);
      fetchData();
    });

    sse.addEventListener('predictions_updated', (e: any) => {
      showToast("🔮 Predictive Models Recalculated", "Gemini completed custom SF hotspot sweep.");
      fetchData();
    });

    return () => {
      sse.close();
    };
  }, [currentUser]);

  // Handle identity switches
  const handleSelectUser = async (email: string, name: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        showToast("🔑 Sandbox Identity Configured", `Switched role session to: ${data.user.name} (${data.user.role.toUpperCase()})`);
        await fetchData(email);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit new issue
  const handleCreateIssue = async (formData: {
    title: string;
    description: string;
    latitude: number;
    longitude: number;
    address: string;
    imageBase64?: string;
  }) => {
    if (!currentUser) return;
    
    const res = await fetch('/api/issues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...formData,
        email: currentUser.email
      })
    });
    
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to submit issue");
    }

    setPlacedPin(null); // clear dropped pin
    await fetchData(); // refresh stats
  };

  // Perform dynamic AI Predictive hotspot recalculations (Admin Trigger)
  const handleTriggerPredictiveSweep = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setRunningSweep(true);
    try {
      const res = await fetch('/api/predictions/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser.email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI Sweep failed");
      showToast("🔮 AI Predictive Sweep Finished", "Re-analyzed structural integrity hotspots using Gemini 3.5 Flash!");
      await fetchData();
    } catch (err: any) {
      showToast("❌ Sweep Failed", err.message || "An error occurred");
    } finally {
      setRunningSweep(false);
    }
  };

  // Overlay operations inside Modal
  const handleStatusUpdate = async (status: string, deptId?: string) => {
    if (!currentUser || !selectedIssueId) return;
    const res = await fetch(`/api/issues/${selectedIssueId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, assignedDepartmentId: deptId, email: currentUser.email })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update status");
    }
    await fetchData();
  };

  const handleAddComment = async (content: string) => {
    if (!currentUser || !selectedIssueId) return;
    const res = await fetch(`/api/issues/${selectedIssueId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, email: currentUser.email })
    });
    if (!res.ok) throw new Error("Failed to post comment");
    await fetchData();
  };

  const handleVerify = async (isVerify: boolean) => {
    if (!currentUser || !selectedIssueId) return;
    const res = await fetch(`/api/issues/${selectedIssueId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVerify, email: currentUser.email })
    });
    if (!res.ok) throw new Error("Failed to verify");
    await fetchData();
  };

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!currentUser || !selectedIssueId) return;
    const res = await fetch(`/api/issues/${selectedIssueId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voteType, email: currentUser.email })
    });
    if (!res.ok) throw new Error("Failed to register upvote");
    await fetchData();
  };

  // Filters search issues
  const filteredIssuesList = useMemo(() => {
    return issues.filter(issue => {
      const matchCategory = categoryFilter === 'All' || issue.category === categoryFilter;
      const matchStatus = statusFilter === 'All' || issue.status === statusFilter;
      const matchSearch = searchQuery === '' || 
        issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.address.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchStatus && matchSearch;
    });
  }, [issues, categoryFilter, statusFilter, searchQuery]);

  // Map markers selection callback
  const handleMapSelectIssue = (id: string) => {
    setSelectedIssueId(id);
  };

  const handleMapPlacedPin = (lat: number, lng: number, address: string) => {
    setPlacedPin({ lat, lng, address });
  };

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-[#0b0e14] flex flex-col justify-center items-center font-sans">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-cyan-400 animate-spin mx-auto" />
          <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">CivicPulse AI</h1>
          <p className="text-slate-400 text-xs">Bootstrapping full-stack services & caching seeds...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100 font-sans p-4 md:p-6 space-y-6">
      
      {/* Toast Alert Banner */}
      {activeToast && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900/80 border border-white/10 shadow-2xl rounded-2xl p-4 max-w-sm flex items-start gap-3 animate-slide-in backdrop-blur-md">
          <Bell className="w-5 h-5 text-cyan-400 animate-bounce shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-xs text-white">{activeToast.title}</h4>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{activeToast.message}</p>
          </div>
        </div>
      )}

      {/* Main Command Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/60 backdrop-blur-xl p-4 rounded-3xl border border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20 text-slate-950 font-black text-sm tracking-tighter">
            CP
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 flex items-center gap-1.5">
              <span>CivicPulse AI</span>
              <span className="px-1.5 py-0.2 bg-cyan-400/10 text-cyan-400 font-mono text-[9px] font-bold rounded uppercase tracking-wider border border-white/5">
                PROD-GRADE v2.5
              </span>
            </h1>
            <p className="text-xs text-slate-400">AI-Powered Civic verification, real-time command dashboard, and predictive hotspots platform.</p>
          </div>
        </div>

        {/* User Badge Info */}
        {currentUser && (
          <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md p-2 px-3 rounded-2xl border border-white/5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold text-xs border border-cyan-500/20">
              <UserIcon className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-wider font-bold">Authorized Session</span>
              <span className="font-semibold text-xs text-white">{currentUser.name}</span>
            </div>
          </div>
        )}
      </header>

      {/* Sandbox Controller Switcher */}
      <RoleSelector currentUser={currentUser} onSelectUser={handleSelectUser} />

      {/* Analytics Bento Grid (Counters) */}
      {analytics && (
        <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:border-white/20 hover:scale-[1.01] transition-all">
            <span className="text-[10px] uppercase font-mono font-bold text-slate-400">Total Registered Reports</span>
            <div className="flex items-end justify-between mt-3">
              <span className="text-2xl font-bold text-white tracking-tight">{analytics.total}</span>
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:border-white/20 hover:scale-[1.01] transition-all">
            <span className="text-[10px] uppercase font-mono font-bold text-emerald-400">Resolved Issues</span>
            <div className="flex items-end justify-between mt-3">
              <span className="text-2xl font-bold text-white tracking-tight">{analytics.resolved}</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:border-white/20 hover:scale-[1.01] transition-all">
            <span className="text-[10px] uppercase font-mono font-bold text-cyan-400">Active In Progress</span>
            <div className="flex items-end justify-between mt-3">
              <span className="text-2xl font-bold text-white tracking-tight">{analytics.inProgress}</span>
              <Clock className="w-5 h-5 text-cyan-400" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between hover:border-white/20 hover:scale-[1.01] transition-all">
            <span className="text-[10px] uppercase font-mono font-bold text-yellow-500">Unresolved Open/Assigned</span>
            <div className="flex items-end justify-between mt-3">
              <span className="text-2xl font-bold text-white tracking-tight">{analytics.pending}</span>
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between col-span-2 md:col-span-1 hover:border-white/20 hover:scale-[1.01] transition-all">
            <span className="text-[10px] uppercase font-mono font-bold text-blue-400">Avg Resolution Time</span>
            <div className="flex items-end justify-between mt-3">
              <span className="text-2xl font-bold text-white tracking-tight">{analytics.avgResolutionHours} hrs</span>
              <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
          </div>

        </section>
      )}

      {/* Main Core Work Zone (Map + Report Form) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Interactive Command Map */}
        <div className="lg:col-span-2 flex flex-col space-y-4">
          <div className="flex bg-slate-900/60 backdrop-blur-md p-1.5 rounded-xl border border-white/5 max-w-sm">
            <button
              onClick={() => setMapTab('issues')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${mapTab === 'issues' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              Active Reported Issues
            </button>
            <button
              onClick={() => setMapTab('predictions')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${mapTab === 'predictions' ? 'bg-cyan-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              AI Hotspot Predictions
            </button>
          </div>

          <div className="h-[520px]">
            <InteractiveMap
              issues={issues}
              predictions={predictions}
              activeTab={mapTab}
              onSelectIssue={handleMapSelectIssue}
              onPlacePin={handleMapPlacedPin}
            />
          </div>
        </div>

        {/* Right Col: AI Rapid Report Form */}
        <div>
          <CreateIssueForm initialCoords={placedPin} onSubmit={handleCreateIssue} />
        </div>

      </section>

      {/* Lower Bento Grid (Issue Lists, Analytics Charts, Gamification) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1: Issues Explorer and Live Filter lists */}
        <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between h-[380px]">
          <div className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="font-semibold text-white text-sm">Civic Issue Explorer</h3>
              <span className="text-[10px] text-slate-400 font-mono">{filteredIssuesList.length} matches</span>
            </div>

            {/* Quick Filters */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                className="bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 focus:border-cyan-400 focus:outline-none"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Road Damage">Road Damage</option>
                <option value="Pothole">Pothole</option>
                <option value="Streetlight Failure">Streetlight Failure</option>
                <option value="Water Leakage">Water Leakage</option>
                <option value="Garbage Overflow">Garbage Overflow</option>
                <option value="Illegal Dumping">Illegal Dumping</option>
                <option value="Electric Hazard">Electric Hazard</option>
                <option value="Other">Other</option>
              </select>

              <select
                className="bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 focus:border-cyan-400 focus:outline-none"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="Verified">Verified</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            {/* Scroll list */}
            <div className="flex-1 overflow-y-auto space-y-2 mt-2 max-h-[220px]">
              {filteredIssuesList.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4 text-center">No reports match filter criteria.</p>
              ) : (
                filteredIssuesList.map(issue => {
                  let color = "bg-cyan-500";
                  if (issue.severity === 'Critical') color = "bg-red-500";
                  else if (issue.severity === 'High') color = "bg-orange-500";
                  else if (issue.severity === 'Medium') color = "bg-yellow-500";

                  return (
                    <button
                      key={issue.id}
                      onClick={() => setSelectedIssueId(issue.id)}
                      className="w-full text-left bg-slate-950/40 hover:bg-slate-950/80 border border-white/5 p-2.5 rounded-xl flex items-center justify-between transition-colors gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-white font-bold text-xs truncate block">{issue.title}</span>
                        <span className="text-[10px] text-slate-500 truncate block mt-0.5">{issue.address}</span>
                      </div>
                      
                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <span className="px-1.5 py-0.2 rounded font-mono text-[8px] uppercase tracking-wider bg-white/5 text-slate-300 border border-white/5">
                          {issue.status}
                        </span>
                        <div className="flex items-center gap-1 text-[9px] text-slate-400">
                          <span className={`w-1.5 h-1.5 rounded-full ${color}`} />
                          <span>{issue.severity}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Dashboard Department Performance & Severity Visual Charts */}
        <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 flex flex-col justify-between h-[380px]">
          <div className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="font-semibold text-white text-sm">Agency Department Operations</h3>
              <span className="text-[10px] text-slate-400 font-mono">Load Distribution</span>
            </div>

            {/* horizontal progress chart bars */}
            <div className="space-y-3.5 overflow-y-auto max-h-[300px] flex-1 mt-2 pr-1">
              {analytics?.departmentPerformance.map((dept) => {
                const percentage = dept.load > 0 ? Math.round((dept.resolved / dept.load) * 100) : 100;
                return (
                  <div key={dept.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-bold text-slate-300 truncate max-w-[170px]">{dept.name}</span>
                      <span className="text-slate-400 font-mono">
                        {dept.resolved}/{dept.load} resolved ({percentage}%)
                      </span>
                    </div>
                    {/* Visual Bar */}
                    <div className="h-2 bg-slate-950/60 rounded-full overflow-hidden relative border border-white/5">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(5, (dept.load / (analytics.total || 1)) * 100)}%`,
                          backgroundColor: dept.color
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column 3: Gamification & Predictive sweep control panel */}
        <div className="flex flex-col space-y-4 h-[380px]">
          <div className="flex-1">
            <LeaderboardCard leaderboard={leaderboard} currentUser={currentUser} />
          </div>

          {/* Quick Admin Predictive AI panel */}
          {currentUser?.role === 'admin' && (
            <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 p-3 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-pink-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Admin Predictive Sweep</span>
                </span>
                <p className="text-[9px] text-slate-400 mt-0.5 max-w-[210px]">
                  Trigger a live Gemini 3.5 Flash structural deterioration & hotspot predictive modeling pass.
                </p>
              </div>

              <button
                onClick={handleTriggerPredictiveSweep}
                disabled={runningSweep}
                className="bg-pink-500 hover:bg-pink-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-xl transition-all disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {runningSweep ? "Computing..." : "Run AI"}
              </button>
            </div>
          )}
        </div>

      </section>

      {/* Relational Issue Modal */}
      {selectedIssueId && (
        <IssueDetailModal
          issueId={selectedIssueId}
          currentUser={currentUser}
          departments={departments}
          onClose={() => setSelectedIssueId(null)}
          onStatusUpdate={handleStatusUpdate}
          onAddComment={handleAddComment}
          onVerify={handleVerify}
          onVote={handleVote}
        />
      )}
      
    </div>
  );
}
