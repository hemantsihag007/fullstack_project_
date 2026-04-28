import { TopNavbar } from "@/components/TopNavbar";
import { Outlet } from "react-router-dom";
import SOSButton from "@/components/SOSButton";

export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <TopNavbar />
      <main className="mx-auto w-full max-w-[1600px] flex-1 animate-fade-in p-4 md:p-6">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} ServiceOps Lite — Smart Ticket & Request System</p>
          <p>v2.0</p>
        </div>
      </footer>
      <SOSButton />
    </div>
  );
}
