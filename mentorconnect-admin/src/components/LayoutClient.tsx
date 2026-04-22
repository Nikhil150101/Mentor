"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, GraduationCap, Settings, LogOut, Calendar, AlertTriangle, CreditCard, DollarSign, Video } from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/", icon: <Home size={20} />, label: "Dashboard" },
    { href: "/users", icon: <Users size={20} />, label: "All Users" },
    { href: "/mentors", icon: <GraduationCap size={20} />, label: "Mentors" },
    { href: "/sessions", icon: <Video size={20} />, label: "Live Sessions" },
    { href: "/bookings", icon: <Calendar size={20} />, label: "Bookings" },
    { href: "/disputes", icon: <AlertTriangle size={20} />, label: "Disputes" },
    { href: "/transactions", icon: <DollarSign size={20} />, label: "Transactions" },
    { href: "/settings", icon: <Settings size={20} />, label: "Settings" },
  ];

  return (
    <aside className="w-64 bg-surface-container-low flex flex-col relative z-20">
      {/* Logo Area */}
      <div className="h-20 flex items-center px-6 bg-surface-container/30">
        <Image src="/logo.png" alt="MentorConnect Logo" width={32} height={32} className="rounded-md shadow-[0_0_15px_rgba(108,99,255,0.5)]" />
        <span className="ml-3 font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-cyan-400">
          MentorConnect
        </span>
      </div>

      <nav className="flex-1 py-8 px-4 space-y-2 relative">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className="relative block">
              <div className={`flex items-center px-4 py-3 text-sm font-medium rounded-[16px] transition-all duration-300 z-10 relative ${
                isActive ? "text-primary" : "text-on-surface-variant hover:text-white"
              }`}>
                <span className={`mr-3 transition-colors ${isActive ? "text-primary" : "text-on-surface-variant"}`}>{item.icon}</span>
                {item.label}
              </div>
              {isActive && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute inset-0 bg-primary/10 rounded-[16px] z-0 shadow-ambient"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Profile / Logout */}
      <div className="p-4 bg-surface-container/30 mt-auto">
        <button className="group flex items-center w-full px-4 py-3 text-sm font-medium text-on-surface-variant rounded-[16px] hover:bg-error-container/20 hover:text-error transition-all">
          <LogOut size={20} className="mr-3 group-hover:block transition-colors" />
          Secure Logout
        </button>
      </div>
    </aside>
  );
}

export function TopNav() {
  return (
    <header className="h-20 bg-surface-container/70 backdrop-blur-2xl flex items-center justify-between px-8 sticky top-0 z-10 w-full shadow-ambient">
      <h1 className="text-xl font-semibold text-white tracking-wide">Command Center</h1>
      <div className="flex items-center gap-4">
        {/* Glow orb background effect */}
        <div className="absolute top-0 right-20 w-32 h-32 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-3 px-4 py-2 bg-surface-container-high rounded-full cursor-pointer hover:bg-surface-container-highest transition-colors ghost-border">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-400 to-primary flex items-center justify-center text-xs font-bold text-white shadow-ambient">
            AD
          </div>
          <span className="text-sm font-medium pr-2 text-on-surface">System Admin</span>
        </div>
      </div>
    </header>
  );
}

export function PageTransition({ children, routeKey }: { children: React.ReactNode, routeKey: string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        initial={{ y: 20, opacity: 0, filter: "blur(5px)" }}
        animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
        exit={{ y: -20, opacity: 0, filter: "blur(5px)" }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full h-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
