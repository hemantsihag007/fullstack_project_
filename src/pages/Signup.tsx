import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PortalSwitcher } from "@/components/auth/PortalSwitcher";
import { toast } from "sonner";
import { Loader2, ShieldAlert } from "lucide-react";
import AwsPublicHeader from "@/components/AwsPublicHeader";
import AwsFooter from "@/components/AwsFooter";

type SignupPageProps = { portal?: "ops" | "admin" };

export default function SignupPage({ portal = "ops" }: SignupPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await Promise.race([
        supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, requested_portal: portal },
            emailRedirectTo: window.location.origin,
          },
        }),
        new Promise<{ error: Error }>((resolve) => window.setTimeout(() => resolve({ error: new Error("Signup is taking too long. Please check your connection and try again.") }), 10000)),
      ]);

      if (error) toast.error(error.message);
      else {
        toast.success(portal === "admin" ? "Account created. Admin access will work after your role is assigned." : "Account created! Check your email to verify.");
        navigate(portal === "admin" ? "/admin/login" : "/login", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AwsPublicHeader />
      <main className="flex-1">
        <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-10 px-4 py-12 lg:grid-cols-2">
          <div>
            <h1 className="text-3xl font-bold">
              {portal === "admin" ? "Sign up for the Admin Console" : "Create a Free Account"}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Get up to $200 in onboarding credits. No credit card required. Start raising tickets and trying the
              Admin Console in under a minute.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Free Tier: 50 tickets / month",
                "AI triage and conversational resolver included",
                "Independent admin console with audit logs",
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(var(--aws-orange))]" />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-md border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold">
              {portal === "admin" ? "Admin Sign Up" : "Sign up"}
            </h2>

            <div className="mt-4">
              <PortalSwitcher activePortal={portal} mode="signup" />
            </div>

            {portal === "admin" && (
              <div className="mt-4 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-muted-foreground">
                <ShieldAlert className="mt-0.5 h-4 w-4 text-[hsl(36_100%_42%)]" />
                <p>Admin roles are protected. This page creates the account, but admin access must still be granted by an existing admin.</p>
              </div>
            )}

            <form onSubmit={handleSignup} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" placeholder="John Doe" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="Min 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="h-10" />
              </div>
              <Button type="submit" className="aws-btn-orange h-10 w-full rounded-md" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {portal === "admin" ? "Create Admin Account" : "Create Free Account"}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to={portal === "admin" ? "/admin/login" : "/login"} className="aws-link font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
      <AwsFooter />
    </div>
  );
}
