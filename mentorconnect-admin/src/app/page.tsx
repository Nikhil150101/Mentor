"use client";

import { useEffect, useState, forwardRef } from "react";
import api from "@/lib/api";
import { Users, GraduationCap, Calendar, DollarSign, ArrowUpRight, Video } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function DashboardPage() {
  const [stats, setStats] = useState({ users: 0, mentors: 0, sessions: 0, revenue: 0 });
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get("/admin/dashboard");
        const data = res.data;
        setStats({
          users: data.totalUsers || 0,
          mentors: data.totalMentors || 0,
          sessions: data.sessionsToday || data.totalBookings || 0,
          revenue: data.totalRevenue || 0, 
        });
        setChartData(data.revenueTrend || []);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    const fetchActive = async () => {
      try {
        const res = await api.get('/admin/active-sessions');
        setActiveSessions(Array.isArray(res.data) ? res.data : []);
      } catch {}
    };
    fetchStats();
    fetchActive();
    const interval = setInterval(fetchActive, 15000);
    return () => clearInterval(interval);
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 300 } }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white mb-2 shadow-sm">Overview</h2>
        <p className="text-gray-400">High-level metrics for MentorConnect platform.</p>
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard variants={item} title="Total Users" value={stats.users.toString()} icon={<Users />} color="text-cyan-400" bg="bg-cyan-400/10" border="border-cyan-400/20" />
          <StatCard variants={item} title="Approved Mentors" value={stats.mentors.toString()} icon={<GraduationCap />} color="text-primary" bg="bg-primary/10" border="border-primary/20" />
          <StatCard variants={item} title="Total Sessions" value={stats.sessions.toString()} icon={<Calendar />} color="text-green-400" bg="bg-green-400/10" border="border-green-400/20" />
          <StatCard variants={item} title="Platform Revenue" value={`$${(stats.revenue / 100).toFixed(2)}`} icon={<DollarSign />} color="text-yellow-400" bg="bg-yellow-400/10" border="border-yellow-400/20" />
        </motion.div>
      )}

      {/* Chart Area */}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2 glass-card p-6 h-96 shadow-ambient relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[60px] pointer-events-none group-hover:bg-primary/10 transition-colors duration-700" />
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-lg text-white font-inter">Revenue Growth</h3>
            <span className="flex items-center text-xs font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-full"><ArrowUpRight size={14} className="mr-1"/> +14.5%</span>
          </div>
          <ResponsiveContainer width="100%" height="80%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c4c0ff" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#c4c0ff" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ffffff10" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#c7c4d8', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#c7c4d8', fontSize: 12}} />
              <Tooltip contentStyle={{ backgroundColor: '#1b1b20', borderColor: '#35343a', borderRadius: '16px', color: '#fff' }} itemStyle={{ color: '#41e4c0' }} />
              <Area type="monotone" dataKey="revenue" stroke="#c4c0ff" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        <div className="glass-card p-6 h-96 flex flex-col shadow-ambient relative overflow-hidden">
           <h3 className="font-semibold text-lg mb-6 text-white text-center font-inter">User Acquisition</h3>
           <div className="flex-1 flex flex-col items-center justify-center">
             <div className="relative w-40 h-40">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                  <circle cx="50" cy="50" r="40" stroke="#ffffff10" strokeWidth="12" fill="none" />
                  <motion.circle cx="50" cy="50" r="40" stroke="#41e4c0" strokeWidth="12" fill="none" strokeDasharray="251.2" strokeDashoffset={251.2 - (stats.users / (stats.users + stats.mentors || 1)) * 251.2} initial={{ strokeDashoffset: 251.2 }} animate={{ strokeDashoffset: 251.2 - (stats.users / (stats.users + stats.mentors || 1)) * 251.2 }} transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }} strokeLinecap="round" />
                  <motion.circle cx="50" cy="50" r="40" stroke="#c4c0ff" strokeWidth="12" fill="none" strokeDasharray="251.2" strokeDashoffset={251.2 - (stats.mentors / (stats.users + stats.mentors || 1)) * 251.2} initial={{ strokeDashoffset: 251.2 }} animate={{ strokeDashoffset: 251.2 - (stats.mentors / (stats.users + stats.mentors || 1)) * 251.2 }} transition={{ duration: 1.5, delay: 0.8, ease: "easeOut" }} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-white font-inter">{stats.users + stats.mentors}</span>
                  <span className="text-xs text-on-surface-variant font-roboto">Total</span>
                </div>
             </div>
             <div className="flex gap-4 mt-6">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-secondary" /><span className="text-xs text-on-surface-variant font-inter uppercase tracking-wide">Users</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-primary" /><span className="text-xs text-on-surface-variant font-inter uppercase tracking-wide">Mentors</span></div>
             </div>
           </div>
        </div>
      </motion.div>

      {/* Active Sessions Quick View */}
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-lg text-white flex items-center gap-2">
            <Video size={18} className="text-red-400" />
            Active Sessions
            {activeSessions.length > 0 && (
              <span className="bg-red-400/20 text-red-400 text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                {activeSessions.length} live
              </span>
            )}
          </h3>
          <Link href="/sessions" className="text-primary text-sm font-bold hover:underline">View All →</Link>
        </div>
        {activeSessions.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <p className="text-gray-500 font-medium">No active sessions right now</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeSessions.slice(0, 3).map((s: any) => (
              <div key={s.id} className="glass-card p-4 hover:border-red-400/30 transition-colors">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2 h-2 rounded-full ${s.status === 'LIVE' ? 'bg-red-400 animate-pulse' : 'bg-yellow-400'}`} />
                  <span className={`text-xs font-bold ${s.status === 'LIVE' ? 'text-red-400' : 'text-yellow-400'}`}>{s.status}</span>
                </div>
                <p className="text-white font-semibold text-sm">{s.user?.firstName} {s.user?.lastName}</p>
                <p className="text-gray-500 text-xs">↔ {s.mentor?.firstName} {s.mentor?.lastName}</p>
                <p className="text-gray-600 text-xs mt-1">{s.duration}min • ${((s.amount || 0) / 100).toFixed(2)}</p>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

const StatCard = motion(
  forwardRef(function StatCard({ title, value, icon, color, bg, border }: any, ref: any) {
    return (
      <div ref={ref} className={`glass-card p-6 shadow-ambient relative overflow-hidden group ghost-border transition-colors duration-300`}>
        <div className={`absolute -right-6 -top-6 w-24 h-24 ${bg} rounded-full blur-[40px] group-hover:blur-[60px] transition-all duration-500`} />
        <div className={`p-3 rounded-[16px] ${bg} ${color} w-max mb-4 ghost-border`}>
          {icon}
        </div>
        <p className="text-sm font-medium text-on-surface-variant mb-1 font-inter">{title}</p>
        <h3 className={`text-[1.75rem] font-bold ${color} font-inter tracking-[-0.02em]`}>{value}</h3>
      </div>
    );
  })
);
