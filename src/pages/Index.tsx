import { Link } from "react-router-dom";
import {
  ArrowRight, Brain, MessageSquare, Workflow, BarChart3, Shield, Bell,
  CheckCircle2, Sparkles, Siren, Zap, Users, Clock, TrendingUp, Star,
  HelpCircle, Globe, Home, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { getPostLoginRoute } from "@/lib/auth-routing";
import AwsPublicHeader from "@/components/AwsPublicHeader";
import AwsFooter from "@/components/AwsFooter";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";

const FEATURES = [
  { icon: Brain, title: "AI Smart Triage", desc: "Auto-categorize, prioritize and route every ticket to the best agent in under a second." },
  { icon: MessageSquare, title: "Conversational AI", desc: "Real-time replies so users get instant help while agents focus on complex issues." },
  { icon: Workflow, title: "Kanban Board", desc: "Drag-and-drop ticket lifecycle with SLA timers, bulk actions and priority filters." },
  { icon: BarChart3, title: "Live Analytics", desc: "Real-time charts for volume, response time, agent performance and categories." },
  { icon: Shield, title: "Admin Console", desc: "Independent admin panel with RBAC, audit logs and an emergency response hub." },
  { icon: Bell, title: "Instant Notifications", desc: "Users and agents stay in sync with assignment, status and reply alerts." },
  { icon: Siren, title: "SOS Emergency Hub", desc: "One-tap SOS with live GPS map, dispatch and routing for critical incidents." },
  { icon: Zap, title: "Automation Workflows", desc: "Auto-assign, auto-escalate and auto-close based on rules you define." },
  { icon: Globe, title: "Knowledge Base", desc: "Self-serve articles to deflect tickets and empower customers 24/7." },
];

const STEPS = [
  { n: 1, title: "Create your account", desc: "Sign up in seconds — no credit card required." },
  { n: 2, title: "Raise or receive tickets", desc: "Users submit requests, AI categorizes and assigns instantly." },
  { n: 3, title: "Track and resolve", desc: "Manage everything from a clean dashboard with real-time updates." },
];

const STATS = [
  { icon: Clock, value: "< 1s", label: "AI triage time" },
  { icon: TrendingUp, value: "70%", label: "Faster resolution" },
  { icon: Users, value: "24/7", label: "Always-on support" },
  { icon: Shield, value: "100%", label: "Secure & private" },
];

const TESTIMONIALS = [
  { name: "Aarav Sharma", role: "Operations Lead", quote: "AI triage cut our response time by more than half. Our agents finally focus on real problems." },
  { name: "Priya Mehta", role: "IT Manager", quote: "The SOS Emergency Hub is a game-changer. We dispatch the right team instantly with live location." },
  { name: "Rahul Verma", role: "Customer Success", quote: "Clean dashboards, zero learning curve. Our team was productive on day one." },
];

const FAQS = [
  { q: "Is ServiceOps free to use?", a: "Yes — the free tier covers small teams with unlimited tickets, AI triage and full dashboards. Upgrade anytime for advanced automation." },
  { q: "Do I need to install anything?", a: "No. ServiceOps runs entirely in your browser. Just sign up and you're ready to go." },
  { q: "Can admins and users sign in separately?", a: "Yes. There's a dedicated Admin Console portal at /admin/login with role-based access control." },
  { q: "How does the SOS Emergency feature work?", a: "Click the SOS button to instantly create a high-priority ticket with your live GPS coordinates. Admins see it on a real-time map and can dispatch help in one click." },
  { q: "Is my data secure?", a: "All data is encrypted in transit and at rest. Row-level security ensures users only see what they're allowed to." },
];

export default function Index() {
  const { user, roles, loading } = useAuth();
  const dashHref = !loading && user ? getPostLoginRoute(roles) : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <AwsPublicHeader />

      {/* Hero — split layout (text left, product visual right) */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-20">
          {/* Left: copy */}
          <div>
            <nav className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
              <Home className="h-3.5 w-3.5" />
              <span>Products</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-foreground">Smart Ticket Management</span>
            </nav>

            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Smart Ticket Management
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ensure customer delight through end-to-end management of support requests
              from intake to AI triage, agent assignment, resolution, and continuous
              improvement using a modern ticketing system designed for fast-moving teams.
            </p>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Make it easy for your workforce to handle tickets from intake to resolution
              with an integrated, AI-powered platform that boosts productivity and visibility
              across teams.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {dashHref ? (
                <Link to={dashHref} className="cq-cta-pill">
                  <ChevronRight className="h-4 w-4" /> Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="cq-cta-pill">
                    <ChevronRight className="h-4 w-4" /> Get Started Free
                  </Link>
                  <Link to="/login" className="cq-cta-outline">
                    Sign In
                  </Link>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> No credit card</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Free tier</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> AI-powered</span>
            </div>
          </div>

          {/* Right: product visual mock */}
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 cq-hero-orb rounded-full" />
            <div className="relative w-full max-w-xl rounded-xl border border-border bg-card p-2 shadow-2xl">
              <div className="flex items-center gap-1.5 border-b border-border px-3 py-2">
                <div className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                <div className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                <div className="h-2.5 w-2.5 rounded-full bg-success/60" />
                <span className="ml-3 text-xs text-muted-foreground">ServiceOps Console</span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between rounded border border-border bg-muted/40 px-3 py-2 text-xs">
                  <span className="font-semibold text-foreground">TKT-00000234</span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">In Progress</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-2/3 rounded-full bg-primary" />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                  <div className="rounded border border-border bg-card p-2">
                    <p className="text-base font-bold text-foreground">42</p>
                    <p className="text-muted-foreground">Open</p>
                  </div>
                  <div className="rounded border border-border bg-card p-2">
                    <p className="text-base font-bold text-foreground">128</p>
                    <p className="text-muted-foreground">Resolved</p>
                  </div>
                  <div className="rounded border border-border bg-card p-2">
                    <p className="text-base font-bold text-primary">98%</p>
                    <p className="text-muted-foreground">SLA</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {[
                    { t: "Login issue on portal", p: "high" },
                    { t: "Billing question", p: "medium" },
                    { t: "Feature request — dark mode", p: "low" },
                  ].map((r) => (
                    <div key={r.t} className="flex items-center justify-between rounded border border-border px-3 py-2 text-xs">
                      <span className="text-foreground">{r.t}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        r.p === "high" ? "bg-destructive/10 text-destructive"
                        : r.p === "medium" ? "bg-warning/15 text-[hsl(36_100%_35%)]"
                        : "bg-success/10 text-success"
                      }`}>{r.p}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-12 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <s.icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-3xl font-bold">{s.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20">
        <div className="text-center">
          <h2 className="text-3xl font-bold">Everything you need to manage support</h2>
          <p className="mt-3 text-muted-foreground">Built for modern teams who care about speed and quality.</p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SOS Highlight */}
      <section className="border-y border-border bg-destructive/5">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
              <Siren className="h-3.5 w-3.5 animate-pulse" /> EMERGENCY READY
            </div>
            <h2 className="mt-4 text-3xl font-bold">SOS Emergency Hub for critical moments</h2>
            <p className="mt-3 text-muted-foreground">
              One tap creates a high-priority ticket with live GPS coordinates. Admins see every active alert on a real-time map and can dispatch the nearest agent or open turn-by-turn directions in one click.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Live GPS capture from the user's device</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Real-time map with auto-fitting bounds</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> Instant admin notifications</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> One-click dispatch & routing</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-destructive/20 bg-card p-8 shadow-lg">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xl animate-pulse mx-auto">
              <Siren className="h-10 w-10" />
            </div>
            <p className="mt-4 text-center text-sm font-semibold">SOS button always available</p>
            <p className="mt-1 text-center text-xs text-muted-foreground">Floating button on every authenticated screen — emergency help is always one tap away.</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl px-4 py-20">
        <div className="text-center">
          <h2 className="text-3xl font-bold">How it works</h2>
          <p className="mt-3 text-muted-foreground">Get up and running in three simple steps.</p>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-border bg-card p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {s.n}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <div className="text-center">
            <h2 className="text-3xl font-bold">Loved by support teams</h2>
            <p className="mt-3 text-muted-foreground">Here's what our users say.</p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-xl border border-border bg-card p-6">
                <div className="flex gap-1 text-yellow-500">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                </div>
                <p className="mt-4 text-sm italic text-muted-foreground">"{t.quote}"</p>
                <div className="mt-4 border-t border-border pt-4">
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium">
            <HelpCircle className="h-3.5 w-3.5 text-primary" /> Frequently asked questions
          </div>
          <h2 className="mt-4 text-3xl font-bold">Got questions? We've got answers.</h2>
        </div>
        <Accordion type="single" collapsible className="mt-10">
          {FAQS.map((f, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base font-semibold">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-primary/5">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-3xl font-bold">Ready to get started?</h2>
          <p className="mt-3 text-muted-foreground">Join teams using ServiceOps to deliver faster, smarter support.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {dashHref ? (
              <Button size="lg" asChild><Link to={dashHref}>Open Dashboard</Link></Button>
            ) : (
              <>
                <Button size="lg" asChild><Link to="/signup">Create free account</Link></Button>
                <Button size="lg" variant="outline" asChild><Link to="/login">Sign in</Link></Button>
                <Button size="lg" variant="ghost" asChild><Link to="/admin/login">Admin Console</Link></Button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <AwsFooter />
    </div>
  );
}
