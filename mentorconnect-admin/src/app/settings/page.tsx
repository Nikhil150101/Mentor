"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Settings, Globe, Percent, Shield, Bell, Save, Check } from "lucide-react";

export default function SettingsPage() {
  const [config, setConfig] = useState({
    commissionRate: 15,
    autoApproveMentors: false,
    maintenanceMode: false,
    maxSessionDuration: 60,
    minBookingNotice: 30,
    allowInstantCalls: true,
    enableNotifications: true,
    enableAiMatching: true,
  });
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    // In production, this would call PATCH /admin/settings
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleField = (field: keyof typeof config) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Platform Settings</h2>
          <p className="text-gray-400 font-medium">Configure global platform behavior.</p>
        </div>
        <button
          onClick={handleSave}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
            saved ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30'
          }`}
        >
          {saved ? <Check size={16} /> : <Save size={16} />}
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </motion.div>

      {/* Revenue */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-green-400/10 p-2 rounded-lg"><Percent size={20} className="text-green-400" /></div>
          <h3 className="text-white font-bold text-lg">Revenue</h3>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white font-medium">Platform Commission Rate</p>
            <p className="text-gray-500 text-sm">Percentage deducted from each booking</p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range" min="5" max="30" step="1"
              value={config.commissionRate}
              onChange={(e) => setConfig(p => ({ ...p, commissionRate: Number(e.target.value) }))}
              className="w-32 accent-green-400"
            />
            <span className="bg-green-400/10 text-green-400 font-bold px-3 py-1 rounded-lg text-sm border border-green-400/20 min-w-[48px] text-center">
              {config.commissionRate}%
            </span>
          </div>
        </div>
      </motion.div>

      {/* Mentors */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-primary/10 p-2 rounded-lg"><Shield size={20} className="text-primary" /></div>
          <h3 className="text-white font-bold text-lg">Mentor Management</h3>
        </div>
        <ToggleRow label="Auto-approve Mentor Applications" desc="Skip manual review for new mentors" value={config.autoApproveMentors} onChange={() => toggleField('autoApproveMentors')} />
        <ToggleRow label="Enable Instant Calls" desc="Allow users to instant-connect with available mentors" value={config.allowInstantCalls} onChange={() => toggleField('allowInstantCalls')} />
        <ToggleRow label="AI-Powered Matching" desc="Use recommendation algorithm for mentor suggestions" value={config.enableAiMatching} onChange={() => toggleField('enableAiMatching')} />
      </motion.div>

      {/* System */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-cyan-400/10 p-2 rounded-lg"><Globe size={20} className="text-cyan-400" /></div>
          <h3 className="text-white font-bold text-lg">System</h3>
        </div>
        <ToggleRow label="Maintenance Mode" desc="Temporarily disable platform access" value={config.maintenanceMode} onChange={() => toggleField('maintenanceMode')} danger />
        <ToggleRow label="Push Notifications" desc="Enable real-time push notifications" value={config.enableNotifications} onChange={() => toggleField('enableNotifications')} />
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-white font-medium">Max Session Duration</p>
            <p className="text-gray-500 text-sm">Maximum minutes per session</p>
          </div>
          <select
            value={config.maxSessionDuration}
            onChange={(e) => setConfig(p => ({ ...p, maxSessionDuration: Number(e.target.value) }))}
            className="bg-surface-container text-sm text-white px-4 py-2 rounded-lg border border-white/10 focus:outline-none focus:border-primary"
          >
            <option value={30}>30 min</option>
            <option value={60}>60 min</option>
            <option value={90}>90 min</option>
            <option value={120}>120 min</option>
          </select>
        </div>
      </motion.div>
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange, danger }: {
  label: string; desc: string; value: boolean; onChange: () => void; danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-t border-white/5 first:border-0">
      <div>
        <p className={`font-medium ${danger && value ? 'text-red-400' : 'text-white'}`}>{label}</p>
        <p className="text-gray-500 text-sm">{desc}</p>
      </div>
      <button
        onClick={onChange}
        className={`w-12 h-6 rounded-full transition-all relative ${
          value ? (danger ? 'bg-red-500' : 'bg-primary') : 'bg-gray-700'
        }`}
      >
        <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${value ? 'left-6' : 'left-0.5'}`} />
      </button>
    </div>
  );
}
