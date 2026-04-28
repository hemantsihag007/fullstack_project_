import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import DashboardLayout from "@/layouts/DashboardLayout";
import LoginPage from "@/pages/Login";
import SignupPage from "@/pages/Signup";
import DashboardPage from "@/pages/Dashboard";
import TicketsPage from "@/pages/Tickets";
import TicketDetailPage from "@/pages/TicketDetail";
import AnalyticsPage from "@/pages/Analytics";
import LogsPage from "@/pages/Logs";
import NotificationsPage from "@/pages/Notifications";
import ProfilePage from "@/pages/Profile";
import SettingsPage from "@/pages/Settings";
import AdminPage from "@/pages/Admin";
import AdminLayout from "@/layouts/AdminLayout";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminTickets from "@/pages/admin/AdminTickets";
import AdminAICenter from "@/pages/admin/AdminAICenter";
import AdminEmergencyHub from "@/pages/admin/AdminEmergencyHub";
import AdminAgents from "@/pages/admin/AdminAgents";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminAnalytics from "@/pages/admin/AdminAnalytics";
import AdminReports from "@/pages/admin/AdminReports";
import AdminAuditLogs from "@/pages/admin/AdminAuditLogs";
import AdminSettings from "@/pages/admin/AdminSettings";
import { getPostLoginRoute } from "@/lib/auth-routing";
import ReportsPage from "@/pages/Reports";
import KnowledgeBasePage from "@/pages/KnowledgeBase";
import TeamPage from "@/pages/Team";
import HelpPage from "@/pages/Help";
import AutomationPage from "@/pages/Automation";
import EmailLogsPage from "@/pages/EmailLogs";
import EmailSandboxPage from "@/pages/EmailSandbox";
import NotFound from "@/pages/NotFound";
import Index from "@/pages/Index";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children, portal = "ops" }: { children: React.ReactNode; portal?: "ops" | "admin" }) {
  const { user, loading, roles } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (user) return <Navigate to={getPostLoginRoute(roles, portal)} replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
      <Route path="/admin/login" element={<PublicRoute portal="admin"><LoginPage portal="admin" /></PublicRoute>} />
      <Route path="/admin/signup" element={<PublicRoute portal="admin"><SignupPage portal="admin" /></PublicRoute>} />
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/logs" element={<LogsPage />} />
        <Route path="/automation" element={<AutomationPage />} />
        <Route path="/email-logs" element={<EmailLogsPage />} />
        <Route path="/email-sandbox" element={<EmailSandboxPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      {/* Independent Admin Console */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="tickets" element={<AdminTickets />} />
        <Route path="ai-center" element={<AdminAICenter />} />
        <Route path="emergency" element={<AdminEmergencyHub />} />
        <Route path="agents" element={<AdminAgents />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="legacy" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
