"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";
import { Video, Users, Clock, Zap, ExternalLink } from "lucide-react";

type ActiveSession = {
  id: string;
  bookingId: string;
  status: string;
  livekitRoom: string;
  startedAt: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; email: string };
  mentor: { id: string; firstName: string; lastName: string };
  duration: number;
  amount: number;
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 15000); // Auto-refresh every 15s
    return () => clearInterval(interval);
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await api.get("/admin/active-sessions");
      setSessions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = async (bookingId: string) => {
    setJoiningId(bookingId);
    try {
      const res = await api.post(`/sessions/${bookingId}/admin-token`);
      const { token, url } = res.data;
      // Open session in new window with LiveKit params
      const joinUrl = `${window.location.origin}/session-viewer?token=${encodeURIComponent(token)}&url=${encodeURIComponent(url)}&room=${encodeURIComponent(bookingId)}`;
      window.open(joinUrl, '_blank', 'width=1200,height=800');
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to join session");
    } finally {
      setJoiningId(null);
    }
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

  const liveCount = sessions.filter(s => s.status === 'LIVE').length;
  const waitingCount = sessions.filter(s => s.status === 'WAITING').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
        className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Active Sessions</h2>
          <p className="text-gray-400 font-medium">Monitor and join live mentoring sessions.</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-red-400/20 text-red-400 px-4 py-2 rounded-lg font-bold border border-red-400/30 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
            {liveCount} Live
          </div>
          <div className="bg-yellow-400/20 text-yellow-400 px-4 py-2 rounded-lg font-bold border border-yellow-400/30">
            {waitingCount} Waiting
          </div>
        </div>
      </motion.div>

      {/* Session Cards */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      ) : sessions.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-16 text-center">
          <Video size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 font-semibold text-lg">No active sessions right now</p>
          <p className="text-gray-600 text-sm mt-1">Sessions will appear here when users join meetings</p>
        </motion.div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sessions.map((session) => (
            <motion.div variants={item} key={session.id}
              className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6 hover:border-primary/30 transition-all">
              {/* Status bar */}
              <div className="flex items-center justify-between mb-4">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold border ${
                  session.status === 'LIVE' 
                    ? 'bg-red-400/10 text-red-400 border-red-400/20' 
                    : 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${session.status === 'LIVE' ? 'bg-red-400 animate-pulse' : 'bg-yellow-400'}`} />
                  {session.status}
                </div>
                <span className="text-gray-500 text-xs font-mono">
                  {session.startedAt ? new Date(session.startedAt).toLocaleTimeString() : 'Not started'}
                </span>
              </div>

              {/* Participants */}
              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-400/10 flex items-center justify-center">
                    <Users size={14} className="text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{session.user?.firstName} {session.user?.lastName}</p>
                    <p className="text-gray-500 text-xs">{session.user?.email}</p>
                  </div>
                  <span className="text-gray-600 text-xs ml-auto">User</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Zap size={14} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{session.mentor?.firstName} {session.mentor?.lastName}</p>
                  </div>
                  <span className="text-gray-600 text-xs ml-auto">Mentor</span>
                </div>
              </div>

              {/* Info row */}
              <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 pt-3 border-t border-white/5">
                <span className="flex items-center gap-1"><Clock size={12} /> {session.duration}min</span>
                <span className="text-green-400 font-bold">${((session.amount || 0) / 100).toFixed(2)}</span>
                <span className="font-mono text-gray-600 ml-auto">{session.livekitRoom?.slice(0, 20)}...</span>
              </div>

              {/* Join Button */}
              <button
                onClick={() => handleJoinSession(session.bookingId)}
                disabled={joiningId === session.bookingId}
                className="w-full flex items-center justify-center gap-2 bg-primary/20 text-primary border border-primary/30 px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-primary/30 transition-all disabled:opacity-50"
              >
                {joiningId === session.bookingId ? (
                  <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                ) : (
                  <ExternalLink size={14} />
                )}
                {joiningId === session.bookingId ? "Joining..." : "Join as Admin"}
              </button>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
