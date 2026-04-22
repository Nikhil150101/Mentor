"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";
import { ExternalLink, TrendingUp, AlertTriangle } from "lucide-react";

type DetailedMentor = {
  id: string;
  user: { firstName: string; lastName: string; email: string; avatarUrl?: string };
  applicationStatus: string;
  hourlyRate: number;
  avgRating: number;
  isOnline: boolean;
  skills: string[];
  totalSessions: number;
  totalEarnings: number;
  declinedCount: number;
  declineRate: number;
  totalRequests: number;
  currentStatus: 'In Session' | 'Available' | 'Offline';
  activeSessionId: string | null;
  activeBookingId: string | null;
};

export default function MentorsPage() {
  const [mentors, setMentors] = useState<DetailedMentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'In Session' | 'Available' | 'Offline'>('ALL');

  useEffect(() => { fetchMentors(); }, []);

  const fetchMentors = async () => {
    try {
      const res = await api.get("/admin/mentors-detailed?limit=50");
      setMentors(res.data.data || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.patch(`/admin/mentors/${id}/approve`);
      setMentors(mentors.map(m => m.id === id ? { ...m, applicationStatus: 'APPROVED' } : m));
    } catch (err: any) { alert(err.response?.data?.message || 'Failed'); }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    try {
      await api.patch(`/admin/mentors/${id}/reject`, { reason });
      setMentors(mentors.map(m => m.id === id ? { ...m, applicationStatus: 'REJECTED' } : m));
    } catch (err: any) { alert(err.response?.data?.message || 'Failed'); }
  };

  const handleJoinSession = async (bookingId: string) => {
    try {
      const res = await api.post(`/sessions/${bookingId}/admin-token`);
      const { token, url } = res.data;
      const joinUrl = `${window.location.origin}/session-viewer?token=${encodeURIComponent(token)}&url=${encodeURIComponent(url)}`;
      window.open(joinUrl, '_blank', 'width=1200,height=800');
    } catch (err: any) { alert(err.response?.data?.message || 'Failed to join'); }
  };

  const filtered = filter === 'ALL' ? mentors : mentors.filter(m => m.currentStatus === filter);
  const filters: (typeof filter)[] = ['ALL', 'In Session', 'Available', 'Offline'];

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

  const statusColor = (s: string) => {
    switch (s) {
      case 'In Session': return 'bg-red-400/10 text-red-400 border-red-400/20';
      case 'Available': return 'bg-green-400/10 text-green-400 border-green-400/20';
      case 'Offline': return 'bg-gray-400/10 text-gray-400 border-gray-400/20';
      default: return 'bg-gray-400/10 text-gray-400 border-gray-400/20';
    }
  };

  const appStatusColor = (s: string) => {
    switch (s) {
      case 'APPROVED': return 'bg-green-400/10 text-green-400 border-green-400/20';
      case 'PENDING': return 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20';
      case 'REJECTED': return 'bg-red-400/10 text-red-400 border-red-400/20';
      default: return 'bg-gray-400/10 text-gray-400 border-gray-400/20';
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
        className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Mentors Overview</h2>
          <p className="text-gray-400 font-medium">Full mentor data — status, earnings, sessions, assignments.</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-red-400/20 text-red-400 px-3 py-1.5 rounded-lg font-bold text-sm border border-red-400/30">
            {mentors.filter(m => m.currentStatus === 'In Session').length} Live
          </div>
          <div className="bg-green-400/20 text-green-400 px-3 py-1.5 rounded-lg font-bold text-sm border border-green-400/30">
            {mentors.filter(m => m.currentStatus === 'Available').length} Online
          </div>
          <div className="bg-yellow-400/20 text-yellow-400 px-3 py-1.5 rounded-lg font-bold text-sm border border-yellow-400/30">
            {mentors.filter(m => m.applicationStatus === 'PENDING').length} Pending
          </div>
        </div>
      </motion.div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {filters.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all border ${
              filter === f 
                ? 'bg-primary/20 text-primary border-primary/30' 
                : 'bg-surface-container text-gray-400 border-white/5 hover:border-white/10'
            }`}>
            {f} {f !== 'ALL' ? `(${mentors.filter(m => m.currentStatus === f).length})` : `(${mentors.length})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-black/40 text-gray-400 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="px-5 py-4">Mentor</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Application</th>
                <th className="px-5 py-4">Rate</th>
                <th className="px-5 py-4">Sessions</th>
                <th className="px-5 py-4">Earnings</th>
                <th className="px-5 py-4">Rating</th>
                <th className="px-5 py-4">Decline</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={9} className="px-5 py-20 text-center">
                  <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-5 py-20 text-center text-gray-500 font-medium">No mentors found.</td></tr>
              ) : (
                filtered.map((m) => (
                  <motion.tr variants={item} key={m.id} className="group hover:bg-white/5 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-white">{m.user.firstName} {m.user.lastName}</span>
                        <span className="text-xs text-gray-500 font-mono">{m.user.email}</span>
                        {m.skills.length > 0 && (
                          <div className="flex gap-1 mt-1.5 flex-wrap">
                            {m.skills.slice(0, 3).map(s => (
                              <span key={s} className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded">{s}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border w-max ${statusColor(m.currentStatus)}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          m.currentStatus === 'In Session' ? 'bg-red-400 animate-pulse' : 
                          m.currentStatus === 'Available' ? 'bg-green-400' : 'bg-gray-400'
                        }`} />
                        {m.currentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${appStatusColor(m.applicationStatus)}`}>
                        {m.applicationStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-extrabold text-cyan-400">${(m.hourlyRate / 100).toFixed(0)}</span>
                      <span className="text-gray-500 text-xs">/hr</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-white text-lg">{m.totalSessions}</span>
                      <span className="text-gray-500 text-xs ml-1">/ {m.totalRequests}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-green-400">${(m.totalEarnings / 100).toFixed(0)}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 bg-yellow-400/10 border border-yellow-400/20 px-2 py-1 rounded w-max">
                        <span className="text-yellow-400">★</span>
                        <span className="font-bold text-yellow-500 text-sm">{m.avgRating.toFixed(1)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        {m.declineRate > 20 && <AlertTriangle size={12} className="text-orange-400" />}
                        <span className={`font-bold text-sm ${m.declineRate > 20 ? 'text-orange-400' : 'text-gray-400'}`}>
                          {m.declineRate}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        {m.applicationStatus === 'PENDING' && (
                          <>
                            <button onClick={() => handleApprove(m.id)}
                              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30 transition-all">
                              Approve
                            </button>
                            <button onClick={() => handleReject(m.id)}
                              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all">
                              Reject
                            </button>
                          </>
                        )}
                        {m.activeBookingId && (
                          <button onClick={() => handleJoinSession(m.activeBookingId!)}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 transition-all flex items-center gap-1">
                            <ExternalLink size={10} /> Join
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
