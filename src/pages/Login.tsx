import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PortalSwitcher } from "@/components/auth/PortalSwitcher";
import { getPostLoginRoute, hasAdminAccess } from "@/lib/auth-routing";
import { toast } from "sonner";
import { Loader2, Shield } from "lucide-react";
import AwsPublicHeader from "@/components/AwsPublicHeader";
import AwsFooter from "@/components/AwsFooter";

type LoginPageProps = { portal?: "ops" | "admin" };

export default function LoginPage({ portal = "ops" }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(error.message);
        return;
      }

      const userId = authData.user?.id;
      if (userId) {
        const rolesResult = await Promise.race([
          supabase.from("user_roles").select("role").eq("user_id", userId),
          new Promise<{ data: null }>((resolve) => window.setTimeout(() => resolve({ data: null }), 7000)),
        ]);
        const userRoles = rolesResult.data?.map((r: any) => r.role) || ["user"];
        if (portal === "admin" && !hasAdminAccess(userRoles)) {
          await supabase.auth.signOut();
          toast.error("This admin portal is only for admin accounts.");
          return;
        }
        toast.success(hasAdminAccess(userRoles) ? "Welcome back, Admin!" : "Welcome back!");
        navigate(getPostLoginRoute(userRoles, portal), { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err: any) {
      toast.error(err?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AwsPublicHeader />

      <main className="flex-1">
        <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-10 px-4 py-12 lg:grid-cols-2">
          {/* Left marketing column */}
          <div>
            <h1 className="text-3xl font-bold">
              {portal === "admin" ? "Sign in to the Admin Console" : "Sign in to your account"}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {portal === "admin"
                ? "Use an admin-authorized account to enter the independent control center."
                : "Get back to your tickets, real-time AI chat and live dashboards."}
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              {[
                "AI triage assigns every ticket in under a second",
                "Conversational AI resolves common issues automatically",
                "Live dashboards for SLA, agent load and category trends",
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(var(--aws-orange))]" />
                  {b}
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-md border border-border bg-muted/40 p-4 text-sm">
              <p className="font-semibold">New to ServiceOps?</p>
              <p className="mt-1 text-muted-foreground">
                Create a free account and get up to $200 in onboarding credits.
              </p>
              <Link
                to={portal === "admin" ? "/admin/signup" : "/signup"}
                className="mt-3 inline-flex items-center rounded-md border border-foreground/30 bg-transparent px-4 py-2 text-sm font-medium hover:bg-background"
              >
                Create a Free Account
              </Link>
            </div>
          </div>

          {/* Right form column */}
          <div className="rounded-md border border-border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              {portal === "admin" && <Shield className="h-4 w-4 text-[hsl(var(--aws-orange))]" />}
              <h2 className="text-lg font-semibold">
                {portal === "admin" ? "Admin Sign In" : "Sign in"}
              </h2>
            </div>

            <PortalSwitcher activePortal={portal} mode="login" />

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-10" />
              </div>
              <Button type="submit" className="aws-btn-orange w-full h-10 rounded-md" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Sign in
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link to={portal === "admin" ? "/admin/signup" : "/signup"} className="aws-link font-medium">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </main>

      <AwsFooter />
    </div>
  );
}
