import React from 'react';
import { User } from '../types';
import { Trophy, Award, Star, Flame, Sparkles } from 'lucide-react';

interface LeaderboardCardProps {
  leaderboard: User[];
  currentUser: User | null;
}

export default function LeaderboardCard({ leaderboard, currentUser }: LeaderboardCardProps) {
  // Sort user points
  const sortedLeaderboard = [...leaderboard].sort((a, b) => b.points - a.points);

  return (
    <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-xl flex flex-col justify-between h-full">
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
          <Trophy className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="font-semibold text-white text-sm">Citizen Honor Roll & Leaderboard</h3>
            <p className="text-xs text-slate-400">Earn points for reporting, commenting, and verifying reports</p>
          </div>
        </div>

        {/* User own points summary */}
        {currentUser && (
          <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 p-3 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="bg-cyan-500 text-slate-950 p-1.5 rounded-lg font-bold text-xs flex items-center justify-center">
                <Star className="w-4 h-4 fill-current" />
              </div>
              <div>
                <span className="text-[10px] text-cyan-400 uppercase tracking-wider font-mono font-bold">Your Status</span>
                <span className="font-semibold text-white block text-xs">{currentUser.name} ({currentUser.role})</span>
              </div>
            </div>
            
            <div className="text-right">
              <span className="font-mono font-bold text-sm text-cyan-400 block">{currentUser.points} Pts</span>
              <div className="flex gap-1 justify-end mt-0.5">
                {currentUser.badges?.slice(0, 2).map((badge, idx) => (
                  <span key={badge} className="px-1 py-0.2 bg-cyan-500/20 border border-cyan-500/30 text-[7px] text-cyan-400 font-bold rounded uppercase">
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* User Leaderboard List */}
        <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
          {sortedLeaderboard.map((user, index) => {
            const isSelf = user.email === currentUser?.email;
            let rankColor = "text-slate-500";
            let rankBg = "bg-slate-950";
            if (index === 0) { rankColor = "text-yellow-400"; rankBg = "bg-yellow-500/10 border border-yellow-500/20"; }
            else if (index === 1) { rankColor = "text-slate-300"; rankBg = "bg-slate-300/10 border border-slate-300/20"; }
            else if (index === 2) { rankColor = "text-amber-600"; rankBg = "bg-amber-700/10 border border-amber-700/20"; }

            return (
              <div
                key={user.id}
                className={`flex items-center justify-between p-2 rounded-xl transition-all ${
                  isSelf ? 'border border-cyan-500 bg-cyan-500/5' : 'bg-slate-950/40 border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-6 h-6 rounded-lg font-mono font-bold text-xs flex items-center justify-center ${rankBg} ${rankColor}`}>
                    {index + 1}
                  </div>
                  <div>
                    <span className={`text-xs block ${isSelf ? 'text-cyan-400 font-bold' : 'text-slate-200'}`}>
                      {user.name}
                    </span>
                    <span className="text-[9px] text-slate-500 uppercase font-mono">{user.role}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-slate-300">{user.points} pts</span>
                  <div className="flex gap-1 justify-end">
                    {user.badges?.slice(0, 1).map((b) => (
                      <span key={b} className="text-[7px] text-slate-500 font-semibold truncate max-w-[80px]">
                        🏆 {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gamification point details legend */}
      <div className="border-t border-white/5 pt-2.5 mt-3 grid grid-cols-3 gap-1 text-[8px] text-slate-500 text-center uppercase font-mono">
        <div>
          <span className="text-cyan-400 font-bold block">+45 Pts</span>
          <span>Submit Report</span>
        </div>
        <div className="border-x border-white/5">
          <span className="text-emerald-400 font-bold block">+20 Pts</span>
          <span>Verify Issue</span>
        </div>
        <div>
          <span className="text-blue-400 font-bold block">+10 Pts</span>
          <span>Add Comment</span>
        </div>
      </div>
    </div>
  );
}
