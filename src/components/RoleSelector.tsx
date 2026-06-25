import React from 'react';
import { User } from '../types';
import { Shield, User as UserIcon, HelpCircle, Award, Sparkles } from 'lucide-react';

interface RoleSelectorProps {
  currentUser: User | null;
  onSelectUser: (email: string, name: string) => void;
}

const TEST_IDENTITIES = [
  {
    name: 'Abhishek Kumar (Owner)',
    email: 'c.abhishek2005@gmail.com',
    role: 'admin',
    desc: 'System administrator with full privileges & AI trigger rights.',
    icon: Sparkles,
    color: 'border-pink-500/30 text-pink-400 bg-pink-500/5'
  },
  {
    name: 'Officer Jenkins',
    email: 'officer.jenkins@civicpulse.gov',
    role: 'authority',
    desc: 'Department officer. Can assign issues and patch statuses.',
    icon: Shield,
    color: 'border-blue-500/30 text-blue-400 bg-blue-500/5'
  },
  {
    name: 'Jane Doe',
    email: 'citizen.jane@gmail.com',
    role: 'citizen',
    desc: 'Active citizen reporter with high points & multiple badges.',
    icon: UserIcon,
    color: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5'
  },
  {
    name: 'John Smith',
    email: 'citizen.john@gmail.com',
    role: 'citizen',
    desc: 'Standard resident. Focuses on local neighborhood verifications.',
    icon: HelpCircle,
    color: 'border-slate-500/30 text-slate-400 bg-slate-500/5'
  }
];

export default function RoleSelector({ currentUser, onSelectUser }: RoleSelectorProps) {
  return (
    <div className="bg-slate-800/30 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-xl">
      <div className="flex items-center gap-2 mb-3">
        <Award className="w-5 h-5 text-cyan-400" />
        <div>
          <h3 className="font-semibold text-white text-sm">Interactive Sandbox Identity Controller</h3>
          <p className="text-xs text-slate-400">Switch identities to test different platform permission layers</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {TEST_IDENTITIES.map((identity) => {
          const Icon = identity.icon;
          const isActive = currentUser?.email === identity.email;

          return (
            <button
              key={identity.email}
              onClick={() => onSelectUser(identity.email, identity.name.split(' ')[0])}
              className={`text-left p-3 rounded-xl border transition-all hover:scale-[1.02] flex flex-col justify-between ${
                isActive
                  ? 'border-cyan-500 bg-cyan-500/10 shadow-lg shadow-cyan-500/5 ring-1 ring-cyan-500/50'
                  : 'border-white/5 bg-slate-950/40 hover:bg-slate-950/70 hover:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between w-full gap-2 mb-1.5">
                <span className="font-medium text-xs text-white truncate max-w-[150px]">{identity.name}</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-mono tracking-wider border ${identity.color}`}>
                  {identity.role}
                </span>
              </div>
              <p className="text-[10px] text-slate-300 leading-relaxed mb-2 flex-1">
                {identity.desc}
              </p>
              <div className="flex items-center justify-between w-full mt-1 border-t border-white/5 pt-1.5">
                <span className="text-[9px] text-slate-500 font-mono truncate">{identity.email}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
