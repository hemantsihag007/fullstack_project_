import { Link } from "react-router-dom";
import { Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";

type PortalMode = "login" | "signup";
type PortalType = "ops" | "admin";

interface PortalSwitcherProps {
  activePortal: PortalType;
  mode: PortalMode;
}

const portalConfig = {
  ops: {
    icon: Users,
    title: "User & Agent Portal",
    description: "Tickets, support, and emergency requests",
    href: {
      login: "/login",
      signup: "/signup",
    },
  },
  admin: {
    icon: Shield,
    title: "Admin Console",
    description: "Independent control center for admins",
    href: {
      login: "/admin/login",
      signup: "/admin/signup",
    },
  },
} as const;

export function PortalSwitcher({ activePortal, mode }: PortalSwitcherProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {Object.entries(portalConfig).map(([key, portal]) => {
        const isActive = key === activePortal;
        const Icon = portal.icon;

        return (
          <Link
            key={key}
            to={portal.href[mode]}
            className={cn(
              "group rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card/90",
              isActive ? "border-primary/40 bg-primary/10 shadow-lg shadow-primary/10" : "border-border/70 bg-card/70"
            )}
          >
            <div className="flex items-start gap-3">
              <div className={cn("rounded-xl border p-2.5", isActive ? "border-primary/30 bg-primary/15 text-primary" : "border-border bg-muted text-muted-foreground group-hover:text-primary") }>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{portal.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{portal.description}</p>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}