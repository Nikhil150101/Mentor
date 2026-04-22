"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";
import { Calendar, Clock, User, DollarSign } from "lucide-react";

type Booking = {
  id: string;
  status: string;
  scheduledAt: string;
  duration: number;
  amount: number;
  platformFee: number;
  user: { firstName: string; lastName: string; email: string };
  mentor: { user: { firstName: string; lastName: string } };
  session?: { status: string; durationSecs?: number };
};

const STATUS_STYLES: Record<string, string> = {
  PAYMENT_PENDING: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  CONFIRMED: "bg-green-400/10 text-green-400 border-green-400/20",
  IN_PROGRESS: "bg-primary/10 text-primary border-primary/20",
  COMPLETED: "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
  CANCELLED: "bg-red-400/10 text-red-400 border-red-400/20",
  DISPUTED: "bg-orange-400/10 text-orange-400 border-orange-400/20",
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const fetchBookings = async () => {
    try {
      const params: any = { limit: 50 };
      if (filter) params.status = filter;
      const res = await api.get("/admin/bookings", { params });
      setBookings(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Session Bookings</h2>
          <p className="text-gray-400 font-medium">Track and manage all platform bookings.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-surface-container text-sm text-white px-4 py-2 rounded-lg border border-white/10 focus:outline-none focus:border-primary"
          >
            <option value="">All Status</option>
            <option value="PAYMENT_PENDING">Payment Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="DISPUTED">Disputed</option>
          </select>
          <div className="bg-primary/20 text-primary px-4 py-2 rounded-lg font-bold border border-primary/30">
            {bookings.length} Bookings
          </div>
        </div>
      </motion.div>

      <div className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 overflow-hidden shadow-2xl relative">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="overflow-x-auto relative z-10">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-black/40 text-gray-400 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Mentor</th>
                <th className="px-6 py-4">Scheduled</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Session</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-gray-500">
                  <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </td></tr>
              ) : bookings.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-gray-500 font-medium">No bookings found.</td></tr>
              ) : (
                bookings.map((b) => (
                  <motion.tr variants={item} key={b.id} className="group hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-400 to-primary flex items-center justify-center text-xs font-bold text-white">
                          {b.user.firstName[0]}{b.user.lastName[0]}
                        </div>
                        <span className="font-semibold text-white">{b.user.firstName} {b.user.lastName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-400">{b.mentor.user.firstName} {b.mentor.user.lastName}</td>
                    <td className="px-6 py-4 text-gray-400 font-mono text-xs">{new Date(b.scheduledAt).toLocaleString()}</td>
                    <td className="px-6 py-4 text-gray-400">{b.duration} min</td>
                    <td className="px-6 py-4 font-semibold text-green-400">${(b.amount / 100).toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1.5 rounded-md text-xs font-bold border ${STATUS_STYLES[b.status] || "bg-gray-400/10 text-gray-400 border-gray-400/20"}`}>
                        {b.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {b.session ? (
                        <span className={`${b.session.status === 'ACTIVE' ? 'text-green-400' : b.session.status === 'ENDED' ? 'text-cyan-400' : 'text-gray-500'}`}>
                          {b.session.status}
                          {b.session.durationSecs ? ` (${Math.round(b.session.durationSecs / 60)}m)` : ''}
                        </span>
                      ) : '—'}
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
