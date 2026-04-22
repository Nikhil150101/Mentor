import type { Metadata } from "next";
import { Inter, Roboto } from "next/font/google";
import "./globals.css";
import { Sidebar, TopNav } from "@/components/LayoutClient";

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], variable: '--font-roboto' });

export const metadata: Metadata = {
  title: "Admin | MentorConnect",
  description: "Next-gen MentorConnect Administrator Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${roboto.variable} bg-surface-dim font-sans text-on-surface flex h-screen overflow-hidden selection:bg-primary/30`}>
        {/* Background ambient glow */}
        <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none z-0" />
        <div className="fixed bottom-0 right-0 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[150px] pointer-events-none z-0" />

        <Sidebar />

        <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
          <TopNav />
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
