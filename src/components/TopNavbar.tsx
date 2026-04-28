import {
  LayoutDashboard, Ticket, BarChart3, Bell, Settings, Shield,
  FileText, LogOut, Menu, BookOpen, PieChart, UsersRound, HelpCircle, Search,
  Zap, Mail, ChevronDown, Sun, Moon,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetTrigger,
} from "@/components/ui/sheet";

export function TopNavbar() {
  const { profile, user, roles, isAdmin, isAgent, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (profile?.full_name || user?.email || "U").slice(0, 2).toUpperCase();
  const roleLabel = roles.includes("admin") ? "Admin" : roles.includes("support_agent") ? "Agent" : "User";

  const mainNav = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Tickets", url: "/tickets", icon: Ticket },
    { title: "Analytics", url: "/analytics", icon: BarChart3 },
    { title: "Reports", url: "/reports", icon: PieChart },
    { title: "Knowledge", url: "/knowledge-base", icon: BookOpen },
    { title: "Team", url: "/team", icon: UsersRound },
  ];
  const mgmtNav = [
    ...(isAdmin || isAgent ? [
      { title: "Automation", url: "/automation", icon: Zap },
      { title: "Logs", url: "/logs", icon: FileText },
      { title: "Emails", url: "/email-logs", icon: Mail },
      { title: "Email Sandbox", url: "/email-sandbox", icon: Mail },
    ] : []),
    ...(isAdmin ? [{ title: "Admin", url: "/admin", icon: Shield }] : []),
  ];
  const allNav = [...mainNav, ...mgmtNav];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-6 px-4">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
            S
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold">ServiceOps</p>
            <p className="text-[10px] text-muted-foreground">Smart Ticket System</p>
          </div>
        </Link>

        <div className="hidden flex-1 max-w-md items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 md:flex">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tickets..."
            className="h-7 w-full border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const q = (e.target as HTMLInputElement).value;
                if (q) navigate(`/tickets?search=${encodeURIComponent(q)}`);
              }
            }}
          />
        </div>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {mainNav.map((item) => (
            <NavLink
              key={item.url}
              to={item.url}
              end={item.url === "/dashboard"}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
              activeClassName="bg-muted text-foreground"
            >
              <item.icon className="h-4 w-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" className="relative" onClick={() => navigate("/notifications")}>
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <Badge className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center bg-destructive p-0 text-[10px] text-destructive-foreground">
                {unreadCount}
              </Badge>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">{initials}</AvatarFallback>
                </Avatar>
                <div className="hidden text-left md:block">
                  <p className="text-xs font-medium">{profile?.full_name || user?.email}</p>
                  <p className="text-[10px] text-muted-foreground">{roleLabel}</p>
                </div>
                <ChevronDown className="hidden h-3 w-3 text-muted-foreground md:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate("/profile")}>Profile</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/settings")}>Settings</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/help")}>Help</DropdownMenuItem>
              {isAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/admin")}>
                    <Shield className="mr-2 h-4 w-4" /> Go to Admin Console
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-4">
              <div className="mt-6 flex flex-col gap-1">
                {allNav.map((item) => (
                  <NavLink key={item.url} to={item.url} end={item.url === "/dashboard"}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                    activeClassName="bg-muted text-foreground"
                    onClick={() => setMobileOpen(false)}>
                    <item.icon className="h-4 w-4" /> <span>{item.title}</span>
                  </NavLink>
                ))}
                <div className="my-2 border-t" />
                <NavLink to="/settings" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted" activeClassName="bg-muted" onClick={() => setMobileOpen(false)}>
                  <Settings className="h-4 w-4" /> <span>Settings</span>
                </NavLink>
                <NavLink to="/help" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted" activeClassName="bg-muted" onClick={() => setMobileOpen(false)}>
                  <HelpCircle className="h-4 w-4" /> <span>Help</span>
                </NavLink>
                <button onClick={() => { signOut(); setMobileOpen(false); }} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10">
                  <LogOut className="h-4 w-4" /> <span>Sign Out</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
