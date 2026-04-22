"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";
import { DollarSign, ArrowUpRight, ArrowDownRight, RefreshCw } from "lucide-react";

type Transaction = {
  id: string;
  bookingId: string;
  stripePaymentId: string;
  amount: number;
  platformFee: number;
  mentorPayout: number;
  status: string;
  createdAt: string;
  booking: {
    user: { firstName: string; lastName: string };
    mentor: { user: { firstName: string; lastName: string } };
  };
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ revenue: 0, fees: 0, payouts: 0 });

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const res = await api.get("/admin/transactions");
      const data = res.data.data || [];
      setTransactions(data);
      setTotals({
        revenue: data.reduce((sum: number, t: Transaction) => sum + t.amount, 0),
        fees: data.reduce((sum: number, t: Transaction) => sum + t.platformFee, 0),
        payouts: data.reduce((sum: number, t: Transaction) => sum + t.mentorPayout, 0),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

  const summaryCards = [
    { label: "Total Revenue", value: `$${(totals.revenue / 100).toFixed(2)}`, icon: DollarSign, color: "text-green-400", bg: "bg-green-400/10" },
    { label: "Platform Fees", value: `$${(totals.fees / 100).toFixed(2)}`, icon: ArrowUpRight, color: "text-primary", bg: "bg-primary/10" },
    { label: "Mentor Payouts", value: `$${(totals.payouts / 100).toFixed(2)}`, icon: ArrowDownRight, color: "text-cyan-400", bg: "bg-cyan-400/10" },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center bg-card/50 backdrop-blur-md p-6 rounded-2xl border border-white/5 shadow-lg">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-1">Transactions</h2>
          <p className="text-gray-400 font-medium">Payment history and revenue tracking.</p>
        </div>
        <div className="bg-green-400/20 text-green-400 px-4 py-2 rounded-lg font-bold border border-green-400/30">
          {transactions.length} Transactions
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {summaryCards.map((card) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className={`${card.bg} p-2 rounded-lg`}>
                <card.icon size={20} className={card.color} />
              </div>
              <span className="text-gray-400 text-sm font-medium">{card.label}</span>
            </div>
            <p className={`text-3xl font-extrabold ${card.color}`}>{card.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-[#0a0a0f]/80 backdrop-blur-xl rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-black/40 text-gray-400 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Mentor</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Fee</th>
                <th className="px-6 py-4">Payout</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-gray-500">
                  <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-gray-500 font-medium">No transactions yet.</td></tr>
              ) : (
                transactions.map((t) => (
                  <motion.tr variants={item} key={t.id} className="group hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-gray-400 font-mono text-xs">{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-white font-semibold">{t.booking?.user?.firstName} {t.booking?.user?.lastName}</td>
                    <td className="px-6 py-4 text-gray-400">{t.booking?.mentor?.user?.firstName} {t.booking?.mentor?.user?.lastName}</td>
                    <td className="px-6 py-4 font-semibold text-green-400">${(t.amount / 100).toFixed(2)}</td>
                    <td className="px-6 py-4 text-primary font-semibold">${(t.platformFee / 100).toFixed(2)}</td>
                    <td className="px-6 py-4 text-cyan-400 font-semibold">${(t.mentorPayout / 100).toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1.5 rounded-md text-xs font-bold border ${
                        t.status === 'succeeded' ? 'bg-green-400/10 text-green-400 border-green-400/20' :
                        t.status === 'refunded' ? 'bg-orange-400/10 text-orange-400 border-orange-400/20' :
                        'bg-gray-400/10 text-gray-400 border-gray-400/20'
                      }`}>
                        {t.status}
                      </span>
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
