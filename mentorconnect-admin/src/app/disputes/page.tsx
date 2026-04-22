"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle, XCircle, Clock } from "lucide-react";

type Dispute = {
  id: string;
  reason: string;
  description: string | null;
  status: string;
  resolution: string | null;
  createdAt: string;
  booking: {
    id: string;
    amount: number;
    user: { firstName: string; lastName: string; email: string };
    mentor: { user: { firstName: string; lastName: string } };
  };
};

const STATUS_STYLES: Record<string, { bg: string; icon: any }> = {
  open: { bg: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20", icon: Clock },
  investigating: { bg: "bg-orange-400/10 text-orange-400 border-orange-400/20", icon: AlertTriangle },
  resolved: { bg: "bg-green-400/10 text-green-400 border-green-400/20", icon: CheckCircle },
  rejected: { bg: "bg-red-400/10 text-red-400 border-red-400/20", icon: XCircle },
};

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");

  useEffect(() => {
    fetchDisputes();
  }, [filter]);

  const fetchDisputes = async () => {
    try {
      const params: any = { limit: 50 };
      if (filter) params.status = filter;
      const res = await api.get("/admin/disputes", { params });
      setDisputes(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: string, newStatus: string) => {
    if (!resolution.trim()) return alert("Please enter a resolution note.");
    try {
      await api.patch(`/admin/disputes/${id}/resolve`, {
        resolution: resolution.trim(),
        status: newStatus,
      });
      setResolving(null);
      setResolution("");
      fetchDisputes();
    } catch (err) {
      console.error(err);
      alert("Failed to resolve.");
    }
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05 } } };
  const item: any = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300 } } };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Dispute Resolution</h2>
          <p className="text-gray-400 font-medium">Review and resolve user-reported disputes.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-surface-container text-sm text-white px-4 py-2 rounded-lg border border-white/10 focus:outline-none focus:border-primary"
          >
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="bg-orange-400/20 text-orange-400 px-4 py-2 rounded-lg font-bold border border-orange-400/30">
            {disputes.filter(d => d.status === 'open').length} Open
          </div>
        </div>
      </motion.div>

      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        ) : disputes.length === 0 ? (
          <div className="text-center py-20 text-gray-500 font-medium">No disputes found.</div>
        ) : (
          disputes.map((d) => {
            const style = STATUS_STYLES[d.status] || STATUS_STYLES.open;
            const StatusIcon = style.icon;
            return (
              <motion.div variants={item} key={d.id} className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6 shadow-xl relative overflow-hidden group hover:border-white/10 transition-colors">
                <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex justify-between items-start relative z-10">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <StatusIcon size={18} className={d.status === 'open' ? 'text-yellow-400' : d.status === 'resolved' ? 'text-green-400' : 'text-orange-400'} />
                      <span className={`px-3 py-1 rounded-md text-xs font-bold border ${style.bg}`}>
                        {d.status.toUpperCase()}
                      </span>
                      <span className="text-gray-500 text-xs">{new Date(d.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-white font-bold text-lg mb-1">{d.reason}</h3>
                    {d.description && <p className="text-gray-400 text-sm mb-3">{d.description}</p>}
                    <div className="flex gap-6 text-sm">
                      <div><span className="text-gray-500">Reporter:</span> <span className="text-white font-medium">{d.booking.user.firstName} {d.booking.user.lastName}</span></div>
                      <div><span className="text-gray-500">Mentor:</span> <span className="text-white font-medium">{d.booking.mentor.user.firstName} {d.booking.mentor.user.lastName}</span></div>
                      <div><span className="text-gray-500">Amount:</span> <span className="text-green-400 font-semibold">${(d.booking.amount / 100).toFixed(2)}</span></div>
                    </div>
                    {d.resolution && (
                      <div className="mt-3 p-3 bg-green-400/5 rounded-lg border border-green-400/10">
                        <span className="text-xs text-green-400 font-bold">Resolution:</span>
                        <p className="text-gray-300 text-sm mt-1">{d.resolution}</p>
                      </div>
                    )}
                  </div>

                  {d.status === 'open' || d.status === 'investigating' ? (
                    <div className="ml-6 flex-shrink-0">
                      {resolving === d.id ? (
                        <div className="w-72 space-y-2">
                          <textarea
                            value={resolution}
                            onChange={(e) => setResolution(e.target.value)}
                            placeholder="Enter resolution notes..."
                            className="w-full bg-surface-container text-white text-sm p-3 rounded-lg border border-white/10 resize-none h-20 focus:outline-none focus:border-primary"
                          />
                          <div className="flex gap-2">
                            <button onClick={() => handleResolve(d.id, 'resolved')} className="flex-1 bg-green-500/20 text-green-400 text-xs font-bold py-2 rounded-lg border border-green-500/30 hover:bg-green-500/30 transition-all">
                              Resolve + Refund
                            </button>
                            <button onClick={() => handleResolve(d.id, 'rejected')} className="flex-1 bg-red-500/20 text-red-400 text-xs font-bold py-2 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-all">
                              Reject
                            </button>
                            <button onClick={() => { setResolving(null); setResolution(""); }} className="bg-white/5 text-gray-400 text-xs font-bold px-3 py-2 rounded-lg border border-white/10 hover:bg-white/10 transition-all">
                              ✕
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setResolving(d.id)}
                          className="text-xs font-bold px-5 py-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all active:scale-95"
                        >
                          Take Action
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            );
          })
        )}
      </motion.div>
    </div>
  );
}
