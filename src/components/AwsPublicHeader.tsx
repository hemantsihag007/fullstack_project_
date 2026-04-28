import { Link, useNavigate } from "react-router-dom";
import { Search, ChevronRight, X, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getPostLoginRoute } from "@/lib/auth-routing";

/**
 * ComplianceQuest-inspired public header:
 *  - Navy top utility bar with promo + rounded "Calculate ROI now" CTA
 *  - White main bar with logo, primary nav, support links and orange pill CTA
 */
export default function AwsPublicHeader() {
  const { user, roles, loading } = useAuth();
  const navigate = useNavigate();
  const dashHref = !loading && user ? getPostLoginRoute(roles) : null;
  const [showPromo, setShowPromo] = useState(true);

  return (
    <header className="w-full">
      {/* Top navy promo strip */}
      {showPromo && (
        <div className="aws-topbar">
          <div className="mx-auto flex max-w-[1400px] items-center justify-center gap-6 px-4 py-2.5 text-sm">
            <p className="hidden font-medium md:block">
              Discover smarter support with our AI Triage Demo
            </p>
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[hsl(var(--brand-navy))] shadow-sm hover:bg-white/90 transition"
            >
              <ChevronRight className="h-4 w-4" /> Try ServiceOps free
            </Link>
            <button
              onClick={() => setShowPromo(false)}
              className="ml-auto opacity-80 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main white bar */}
      <div className="cq-header">
        <div className="mx-auto flex max-w-[1400px] items-center gap-8 px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(var(--brand-navy))] text-white text-sm font-extrabold">
              S
            </div>
            <span className="text-lg font-bold text-foreground">
              SERVICE<span className="text-primary">OPS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-foreground md:flex">
            <a href="#features" className="flex items-center gap-1 hover:text-primary">
              Products <ChevronDown className="h-3.5 w-3.5" />
            </a>
            <a href="#how" className="flex items-center gap-1 hover:text-primary">
              AI <ChevronDown className="h-3.5 w-3.5" />
            </a>
            <a href="#features" className="flex items-center gap-1 hover:text-primary">
              Solutions <ChevronDown className="h-3.5 w-3.5" />
            </a>
            <a href="#testimonials" className="flex items-center gap-1 hover:text-primary">
              Resources <ChevronDown className="h-3.5 w-3.5" />
            </a>
            <a href="#faq" className="hover:text-primary">Pricing</a>
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <Link to="/help" className="hidden text-sm font-medium text-foreground hover:text-primary lg:inline">
              Support
            </Link>
            <span className="hidden text-muted-foreground lg:inline">|</span>
            <Link to="/help" className="hidden text-sm font-medium text-foreground hover:text-primary lg:inline">
              Contact Us
            </Link>

            {dashHref ? (
              <Link to={dashHref} className="cq-cta-pill">
                <ChevronRight className="h-4 w-4" /> Open Console
              </Link>
            ) : (
              <Link to="/signup" className="cq-cta-pill">
                <ChevronRight className="h-4 w-4" /> Get Started
              </Link>
            )}

            <button
              onClick={() => navigate("/tickets")}
              className="text-foreground hover:text-primary"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
