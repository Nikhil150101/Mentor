"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { motion } from "framer-motion";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isSuspended: boolean;
  createdAt: string;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users?limit=50");
      setUsers(res.data.data || []);
    } catch (err) { } finally { setLoading(false); }
  };

  const toggleSuspend = async (id: string, currentlySuspended: boolean) => {
    try {
      setUsers(users.map(u => u.id === id ? { ...u, isSuspended: !currentlySuspended } : u));
    } catch (err) {}
  };

  const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05 } } };
  const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between items-center glass-card p-6 hero-gradient shadow-ambient">
        <div>
          <h2 className="text-[1.75rem] font-bold tracking-[-0.02em] text-white mb-1 font-inter">User Ecosystem</h2>
          <p className="text-on-surface-variant font-normal tracking-normal font-roboto">Manage all platform identities and privileges.</p>
        </div>
        <div className="bg-primary-container/20 text-primary px-4 py-2 rounded-full font-bold ghost-border">
          {users.length} Active Users
        </div>
      </motion.div>

      <div className="glass-card shadow-ambient p-4 pb-0 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[60px] pointer-events-none" />
        <div className="overflow-x-auto relative z-10 pb-4">
          <table className="w-full text-left text-sm text-on-surface font-roboto">
            <thead className="bg-surface-container-low text-on-surface-variant uppercase text-[0.75rem] font-medium tracking-[0.05em] font-inter">
              <tr>
                <th className="px-8 py-5 rounded-tl-[16px] rounded-bl-[16px]">Identity</th>
                <th className="px-8 py-5">Email Address</th>
                <th className="px-8 py-5">Privilege Role</th>
                <th className="px-8 py-5">Joined Date</th>
                <th className="px-8 py-5">Account Status</th>
                <th className="px-8 py-5 text-right rounded-tr-[16px] rounded-br-[16px]">Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={container} initial="hidden" animate="show" className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-gray-500">
                    <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-gray-500 font-medium">No users found.</td>
                </tr>
              ) : (
                users.map((user) => (
                  <motion.tr variants={item} key={user.id} className="group hover:bg-white/5 transition-colors cursor-pointer">
                    <td className="px-8 py-5">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-400 to-primary flex items-center justify-center text-xs font-bold text-white shadow-lg mr-3">
                           {user.firstName[0]}{user.lastName[0]}
                        </div>
                        <span className="font-semibold text-white tracking-wide">{user.firstName} {user.lastName}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 font-mono text-xs text-gray-400">{user.email}</td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1.5 rounded-md text-xs font-bold shadow-sm ${user.role === 'ADMIN' ? 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/20' : user.role === 'MENTOR' ? 'bg-purple-400/10 text-purple-400 border border-purple-400/20' : 'bg-blue-400/10 text-blue-400 border border-blue-400/20'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-gray-400 font-medium">{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td className="px-8 py-5">
                      {user.isSuspended ? (
                        <span className="flex items-center text-red-400 text-xs font-bold px-3 py-1.5 bg-red-400/10 rounded-md border border-red-400/20 w-max shadow-sm"><div className="w-1.5 h-1.5 rounded-full bg-red-400 mr-2" />Suspended</span>
                      ) : (
                        <span className="flex items-center text-green-400 text-xs font-bold px-3 py-1.5 bg-green-400/10 rounded-md border border-green-400/20 w-max shadow-sm"><div className="w-1.5 h-1.5 rounded-full bg-green-400 mr-2 animate-pulse" />Active</span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        onClick={() => toggleSuspend(user.id, user.isSuspended)}
                        className={`text-xs font-bold px-4 py-2 rounded-lg transition-all shadow-sm active:scale-95 ${user.isSuspended ? 'bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/30 hover:bg-red-500/20'}`}
                      >
                        {user.isSuspended ? 'Restore' : 'Suspend'}
                      </button>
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
