import React, { useState } from 'react';
import { Issue, Comment, User, Department } from '../types';
import { Shield, Check, X, MessageSquare, Plus, Clock, MapPin, Send, AlertCircle, FileText } from 'lucide-react';

interface IssueDetailModalProps {
  issueId: string;
  currentUser: User | null;
  departments: Department[];
  onClose: () => void;
  // Dynamic refresh methods via props
  onStatusUpdate: (status: string, deptId?: string) => Promise<void>;
  onAddComment: (content: string) => Promise<void>;
  onVerify: (isVerify: boolean) => Promise<void>;
  onVote: (voteType: 'up' | 'down') => Promise<void>;
}

export default function IssueDetailModal({
  issueId,
  currentUser,
  departments,
  onClose,
  onStatusUpdate,
  onAddComment,
  onVerify,
  onVote
}: IssueDetailModalProps) {
  const [detailedIssue, setDetailedIssue] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  
  // Authority state updates
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [patchingStatus, setPatchingStatus] = useState(false);

  // Load complete issue details (joined relations)
  React.useEffect(() => {
    let active = true;
    const loadDetails = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/issues/${issueId}`);
        const data = await res.json();
        if (active && data.issue) {
          setDetailedIssue(data.issue);
          setSelectedStatus(data.issue.status);
          setSelectedDeptId(data.issue.assignedDepartmentId || data.issue.suggestedDepartmentId || '');
        }
      } catch (err) {
        console.error("Failed to load detailed issue relations", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetails();
    return () => { active = false; };
  }, [issueId]);

  const handleStatusPatch = async () => {
    setPatchingStatus(true);
    try {
      await onStatusUpdate(selectedStatus, selectedDeptId);
      // Reload details
      const res = await fetch(`/api/issues/${issueId}`);
      const data = await res.json();
      if (data.issue) setDetailedIssue(data.issue);
    } catch (err) {
      console.error(err);
    } finally {
      setPatchingStatus(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      await onAddComment(commentText);
      setCommentText('');
      // Reload details
      const res = await fetch(`/api/issues/${issueId}`);
      const data = await res.json();
      if (data.issue) setDetailedIssue(data.issue);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleVerifySubmit = async (isVerify: boolean) => {
    try {
      await onVerify(isVerify);
      // Reload details
      const res = await fetch(`/api/issues/${issueId}`);
      const data = await res.json();
      if (data.issue) setDetailedIssue(data.issue);
    } catch (err) {
      console.error(err);
    }
  };

  const handleVoteSubmit = async (voteType: 'up' | 'down') => {
    try {
      await onVote(voteType);
      // Reload details
      const res = await fetch(`/api/issues/${issueId}`);
      const data = await res.json();
      if (data.issue) setDetailedIssue(data.issue);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
          <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-cyan-400 animate-spin mx-auto" />
          <p className="text-xs text-slate-400 font-medium">Fetching relational parameters and logs...</p>
        </div>
      </div>
    );
  }

  if (!detailedIssue) return null;

  // Determine current department name
  const currentDept = departments.find(d => d.id === (detailedIssue.assignedDepartmentId || detailedIssue.suggestedDepartmentId));

  // Compute status colors
  let statusBadge = "border-white/10 text-slate-400 bg-slate-950/40";
  if (detailedIssue.status === 'Resolved') statusBadge = "border-emerald-500/20 text-emerald-400 bg-emerald-500/5";
  else if (detailedIssue.status === 'In Progress') statusBadge = "border-cyan-500/20 text-cyan-400 bg-cyan-500/5";
  else if (detailedIssue.status === 'Assigned') statusBadge = "border-yellow-500/20 text-yellow-400 bg-yellow-500/5";
  else if (detailedIssue.status === 'Verified') statusBadge = "border-purple-500/20 text-purple-400 bg-purple-500/5";
  else if (detailedIssue.status === 'Open') statusBadge = "border-cyan-500/20 text-cyan-400 bg-cyan-500/5";

  // Compute severity tags
  let severityTag = "border-white/5 text-slate-400";
  if (detailedIssue.severity === 'Critical') severityTag = "border-red-500/30 text-red-400 bg-red-500/5 font-bold";
  else if (detailedIssue.severity === 'High') severityTag = "border-orange-500/30 text-orange-400 bg-orange-500/5";
  else if (detailedIssue.severity === 'Medium') severityTag = "border-yellow-500/30 text-yellow-400 bg-yellow-500/5";
  else if (detailedIssue.severity === 'Low') severityTag = "border-emerald-500/30 text-emerald-400 bg-emerald-500/5";

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl max-w-4xl w-full h-[90vh] flex flex-col md:flex-row overflow-hidden shadow-2xl animate-fade-in">
        
        {/* Left Side: General Info & AI Insights */}
        <div className="flex-1 p-5 overflow-y-auto border-r border-white/5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-mono tracking-wider border ${statusBadge}`}>
                {detailedIssue.status}
              </span>
              <div className="flex gap-1.5 text-[10px]">
                <span className={`px-2 py-0.5 rounded-full border ${severityTag}`}>
                  Severity: {detailedIssue.severity}
                </span>
                <span className="px-2 py-0.5 rounded-full border border-white/5 text-slate-400 font-mono">
                  Priority: {detailedIssue.priority}
                </span>
              </div>
            </div>

            <h2 className="text-lg font-bold text-white tracking-tight">{detailedIssue.title}</h2>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Reported {new Date(detailedIssue.createdAt).toLocaleDateString()} by {detailedIssue.citizenName}</span>
            </p>

            <p className="text-xs text-slate-300 bg-slate-950/40 border border-white/10 p-3 rounded-xl mt-3 leading-relaxed whitespace-pre-wrap">
              {detailedIssue.description}
            </p>

            {detailedIssue.imageUrl && (
              <div className="mt-3 border border-white/10 rounded-xl overflow-hidden bg-slate-950/40 max-h-48 flex items-center justify-center">
                <img src={detailedIssue.imageUrl} className="w-full object-cover max-h-48" alt="civic issue visual" />
              </div>
            )}

            {/* AI Diagnostics Logs Section */}
            <div className="mt-4 bg-slate-950/40 border border-white/5 p-3.5 rounded-2xl relative overflow-hidden">
              <div className="absolute right-0 top-0 bg-cyan-500/10 text-cyan-400 border-l border-b border-white/5 px-2 py-0.5 rounded-bl font-mono text-[8px] uppercase tracking-wider font-bold">
                AI Diagnostic Logs
              </div>
              
              <h4 className="text-[11px] font-bold text-cyan-400 flex items-center gap-1.5 mb-1.5">
                <Shield className="w-3.5 h-3.5" />
                <span>Gemini Analysis Stream</span>
              </h4>

              <div className="space-y-1.5 font-mono text-[10px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Auto Classification:</span>
                  <span className="text-slate-300 font-medium">{detailedIssue.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">AI Confidence Score:</span>
                  <span className="text-cyan-400 font-bold">{(detailedIssue.confidenceScore * 100).toFixed(0)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Calculated Risk Index:</span>
                  <span className="text-orange-400 font-bold">{detailedIssue.riskScore} / 100</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1.5 mb-1.5">
                  <span className="text-slate-500">Suggested Dept:</span>
                  <span className="text-slate-300">{currentDept?.name}</span>
                </div>

                {/* Print AI Explanations */}
                <div>
                  <span className="text-slate-500 block mb-0.5">Engine Explanation & Warnings:</span>
                  <p className="text-[9px] text-slate-400 bg-slate-900/40 p-2 rounded leading-relaxed border border-white/5">
                    {detailedIssue.activityLogs?.find((l: any) => l.action === 'ANALYZE')?.details || "Diagnostics completed with zero flags. Continuous verification loops initialized."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Map Location Coordinates Info */}
          <div className="border-t border-white/5 pt-3 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>{detailedIssue.address}</span>
            </div>
            <span className="font-mono text-[9px] text-slate-500">({detailedIssue.latitude.toFixed(4)}, {detailedIssue.longitude.toFixed(4)})</span>
          </div>
        </div>

        {/* Right Side: Community Center (Verifications, Comments, Status Control) */}
        <div className="flex-1 p-5 overflow-y-auto bg-slate-950/20 flex flex-col justify-between">
          <div className="space-y-4">
            
            {/* Header control */}
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="font-semibold text-white text-sm flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-slate-400" />
                <span>Community Hub</span>
              </h3>
              <button onClick={onClose} className="p-1 hover:bg-white/5 text-slate-400 hover:text-white rounded cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Voting & Verification Actions */}
            <div className="bg-slate-900/40 border border-white/5 p-3.5 rounded-2xl space-y-3">
              <div className="flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-white block">Community Verification Loop</span>
                  <span className="text-[10px] text-slate-400">Verify legitimacy to unlock departmental action</span>
                </div>
                <div className="text-right">
                  <span className="text-[13px] font-bold text-cyan-400 block">{detailedIssue.communityTrust}%</span>
                  <span className="text-[8px] text-slate-500 uppercase font-mono font-bold">Consensus Trust</span>
                </div>
              </div>

              {/* Counts bar */}
              <div className="h-1.5 bg-slate-950/60 rounded-full overflow-hidden flex">
                <div className="bg-emerald-500 h-full" style={{ width: `${detailedIssue.communityTrust}%` }} />
                <div className="bg-red-500 h-full flex-1" />
              </div>

              <div className="flex gap-2 text-[10px]">
                <span className="text-emerald-400">{detailedIssue.verifiedCount} Verifications</span>
                <span className="text-slate-500">|</span>
                <span className="text-red-400">{detailedIssue.rejectedCount} Flagged Rejections</span>
              </div>

              {/* Action buttons for users */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleVerifySubmit(true)}
                  className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Confirm Legitimacy
                </button>
                <button
                  onClick={() => handleVerifySubmit(false)}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Flag Incorrect
                </button>
              </div>
            </div>

            {/* Authority Action (Only visible for admin / authority roles) */}
            {(currentUser?.role === 'authority' || currentUser?.role === 'admin') && (
              <div className="bg-slate-900/40 border border-cyan-500/20 p-3.5 rounded-2xl space-y-3 relative overflow-hidden">
                <div className="absolute right-0 top-0 bg-cyan-500/10 text-cyan-400 border-l border-b border-cyan-500/15 px-2 py-0.5 rounded-bl font-mono text-[8px] uppercase tracking-wider font-bold">
                  Authority Panel
                </div>
                
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Update Resolution Status</span>
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[9px] text-slate-400 block mb-1">Assigned Department</span>
                    <select
                      className="w-full bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-cyan-400"
                      value={selectedDeptId}
                      onChange={(e) => setSelectedDeptId(e.target.value)}
                    >
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <span className="text-[9px] text-slate-400 block mb-1">Status Step</span>
                    <select
                      className="w-full bg-slate-950/60 border border-white/10 text-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-cyan-400"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                    >
                      <option value="Open">Open</option>
                      <option value="Verified">Verified</option>
                      <option value="Assigned">Assigned</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={handleStatusPatch}
                  disabled={patchingStatus}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-1.5 rounded-lg text-[10px] transition-all flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                >
                  {patchingStatus ? "Saving..." : "Commit Status Changes"}
                </button>
              </div>
            )}

            {/* Comments List */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Discussion Feed</span>
              <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                {detailedIssue.comments?.length === 0 ? (
                  <p className="text-[10px] text-slate-500 italic py-2">No comments left yet. Start the conversation!</p>
                ) : (
                  detailedIssue.comments?.map((comment: any) => (
                    <div
                      key={comment.id}
                      className={`p-2.5 rounded-xl border ${
                        comment.isOfficial 
                          ? 'bg-cyan-500/5 border-cyan-500/10' 
                          : 'bg-slate-900/40 border-white/5'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1 text-[10px]">
                        <span className="font-bold text-slate-200">
                          {comment.userName}
                          {comment.isOfficial && (
                            <span className="ml-1 px-1.5 py-0.2 bg-cyan-500 text-slate-950 text-[8px] font-mono rounded font-normal uppercase tracking-wider font-bold">
                              Official
                            </span>
                          )}
                        </span>
                        <span className="text-slate-500 font-mono text-[8px]">{new Date(comment.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{comment.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Comment submission form */}
          <form onSubmit={handleCommentSubmit} className="pt-3 border-t border-white/5 mt-4 flex gap-2">
            <input
              type="text"
              required
              disabled={submittingComment}
              placeholder="Leave a comment or update..."
              className="flex-1 bg-slate-900/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 placeholder-slate-500 transition-colors"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button
              type="submit"
              disabled={submittingComment}
              className="bg-cyan-500 hover:bg-cyan-400 p-2 rounded-xl text-slate-950 transition-all flex items-center justify-center flex-shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
