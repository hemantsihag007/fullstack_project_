import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Search, FileText, HelpCircle, Zap, Shield, CreditCard, Monitor, ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const articles = [
  {
    category: "Getting Started",
    icon: Zap,
    tone: "primary",
    items: [
      { title: "How to Create a Ticket", description: "Step-by-step guide to submitting your first support ticket", tags: ["beginner", "tickets"], content: ["Open the Tickets page and click New Ticket.", "Write a short title and explain the issue clearly.", "Choose the right category and priority before submitting."] },
      { title: "Understanding Ticket Priorities", description: "Learn when to use Low, Medium, or High priority levels", tags: ["beginner", "priority"], content: ["Use High when service is blocked or business impact is severe.", "Use Medium for important issues with a workaround.", "Use Low for minor requests, general help, or non-urgent changes."] },
      { title: "Tracking Your Ticket Status", description: "How to monitor the progress of your submitted tickets", tags: ["beginner", "status"], content: ["Open any ticket to view the status badge and full timeline.", "Watch the SLA timer to see how close the deadline is.", "Use notifications to track replies, assignments, and status changes."] },
    ],
  },
  {
    category: "Billing & Payments",
    icon: CreditCard,
    tone: "secondary",
    items: [
      { title: "Payment Failed - What to Do", description: "Troubleshooting steps for failed payment transactions", tags: ["billing", "troubleshoot"], content: ["Confirm the card is active and the billing address is correct.", "Check whether your bank blocked the transaction or requested verification.", "Retry the payment and attach any screenshot of the failure message."] },
      { title: "Refund Policy & Process", description: "How to request a refund and expected timelines", tags: ["billing", "refund"], content: ["Provide the invoice or transaction reference in your request.", "Explain the reason for the refund so the team can route it correctly.", "Most reviews are completed after payment verification and policy checks."] },
      { title: "Update Payment Method", description: "Change your billing details and payment preferences", tags: ["billing", "account"], content: ["Open your billing settings from the account area.", "Replace the current card or account details with the new method.", "Save the change and confirm the update before the next billing cycle."] },
    ],
  },
  {
    category: "IT & Technical",
    icon: Monitor,
    tone: "info",
    items: [
      { title: "Reset Your Password", description: "Steps to reset your account password securely", tags: ["IT", "security"], content: ["Use the Forgot Password link on the login page.", "Check your inbox and spam folder for the reset email or OTP.", "Choose a strong password and try signing in again after the reset completes."] },
      { title: "Browser Compatibility", description: "Supported browsers and minimum system requirements", tags: ["IT", "system"], content: ["Use the latest version of Chrome, Edge, or Firefox for best results.", "Clear cached files if pages load incorrectly after an update.", "Attach your browser version when reporting display or form issues."] },
      { title: "VPN & Network Access", description: "Setting up VPN connection for remote work", tags: ["IT", "network"], content: ["Confirm the VPN client is installed and updated.", "Use your work credentials and any required multi-factor verification.", "If the connection fails, include the exact error and your operating system."] },
    ],
  },
  {
    category: "Security & Compliance",
    icon: Shield,
    tone: "warning",
    items: [
      { title: "Two-Factor Authentication", description: "Enable 2FA for enhanced account security", tags: ["security", "account"], content: ["Open your profile or security settings.", "Connect an authenticator app or approved verification method.", "Store your backup codes securely after setup is complete."] },
      { title: "Data Privacy Policy", description: "How we handle and protect your personal data", tags: ["security", "privacy"], content: ["Review what data is collected and why it is needed.", "See how long records are retained and who can access them.", "Use the support team for requests related to data access or deletion."] },
      { title: "Report a Security Incident", description: "Steps to report suspicious activity or breaches", tags: ["security", "incident"], content: ["Create a high-priority ticket immediately with all known facts.", "Attach screenshots, timestamps, and affected accounts if available.", "Do not share sensitive evidence in unsecured channels."] },
    ],
  },
];

export default function KnowledgeBasePage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedArticleTitle, setSelectedArticleTitle] = useState(articles[0].items[0].title);

  const toneClasses = {
    primary: { icon: "text-primary", surface: "bg-primary/10 border-primary/20" },
    secondary: { icon: "text-secondary", surface: "bg-secondary/10 border-secondary/20" },
    info: { icon: "text-info", surface: "bg-info/10 border-info/20" },
    warning: { icon: "text-warning", surface: "bg-warning/10 border-warning/20" },
  } as const;

  const filtered = useMemo(() => articles.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
    ),
  })).filter((cat) => cat.items.length > 0), [search]);

  const flatArticles = filtered.flatMap((category) => category.items.map((item) => ({ ...item, category: category.category, tone: category.tone, icon: category.icon })));
  const selectedArticle = flatArticles.find((article) => article.title === selectedArticleTitle) || flatArticles[0] || null;
  const suggestedArticle = flatArticles[0] || null;
  const totalArticles = articles.reduce((sum, category) => sum + category.items.length, 0);
  const popularTags = [...new Set(articles.flatMap((category) => category.items.flatMap((item) => item.tags)))].slice(0, 6);

  useEffect(() => {
    if (!selectedArticle && flatArticles[0]) setSelectedArticleTitle(flatArticles[0].title);
  }, [flatArticles, selectedArticle]);

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="premium-surface overflow-hidden rounded-[1.75rem] border border-border/60 p-6 md:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Smart help center
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Knowledge Base</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
              Search polished help articles, preview answers instantly, and jump to the best matching resolution faster.
            </p>
            <div className="relative mt-6 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search articles, tags, or common issues..."
                className="h-12 rounded-2xl border-border/70 bg-background/80 pl-10 text-base shadow-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {popularTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSearch(tag)}
                  className="rounded-full border border-border/60 bg-background/70 px-3 py-1 text-xs text-muted-foreground transition-all hover:border-primary/30 hover:text-primary"
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Articles</p><p className="mt-2 text-3xl font-bold">{totalArticles}</p></CardContent></Card>
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Categories</p><p className="mt-2 text-3xl font-bold">{articles.length}</p></CardContent></Card>
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Best match</p><p className="mt-2 line-clamp-2 text-sm font-semibold">{suggestedArticle?.title || "Start typing to find an article"}</p></CardContent></Card>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          {filtered.map((category) => {
            const tone = toneClasses[category.tone as keyof typeof toneClasses];
            return (
              <Card key={category.category} className="glass-card overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border ${tone.surface}`}>
                          <category.icon className={`h-5 w-5 ${tone.icon}`} />
                        </span>
                        {category.category}
                      </CardTitle>
                      <CardDescription className="mt-2">{category.items.length} matching article{category.items.length > 1 ? "s" : ""}</CardDescription>
                    </div>
                    <Badge variant="outline">{category.items.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {category.items.map((article) => (
                    <button
                      key={article.title}
                      type="button"
                      onClick={() => setSelectedArticleTitle(article.title)}
                      className={`group w-full rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-accent/40 ${selectedArticleTitle === article.title ? "border-primary/30 bg-primary/5" : "border-border/60 bg-background/70"}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-muted p-2 transition-colors group-hover:bg-primary/10">
                          <FileText className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="text-sm font-semibold group-hover:text-primary">{article.title}</h3>
                              <p className="mt-1 text-xs leading-5 text-muted-foreground">{article.description}</p>
                            </div>
                            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {article.tags.map((tag) => <Badge key={tag} variant="secondary" className="px-2 py-0.5 text-[10px]">{tag}</Badge>)}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card className="glass-card overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">Article Preview</CardTitle>
                  <CardDescription>Open an article on the left to inspect the details.</CardDescription>
                </div>
                {search && suggestedArticle && <Badge className="gap-1"><Sparkles className="h-3 w-3" /> Best match</Badge>}
              </div>
            </CardHeader>
            <CardContent>
              {selectedArticle ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{selectedArticle.category}</p>
                    <h2 className="mt-2 text-xl font-bold">{selectedArticle.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{selectedArticle.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2">{selectedArticle.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/20 p-4">
                    <p className="text-sm font-semibold">Recommended steps</p>
                    <div className="space-y-3">
                      {selectedArticle.content.map((step, index) => (
                        <div key={step} className="flex gap-3">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{index + 1}</div>
                          <p className="pt-1 text-sm leading-6 text-muted-foreground">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-secondary/5 p-4">
                    <p className="text-sm font-semibold">Still need help?</p>
                    <p className="mt-1 text-sm text-muted-foreground">If this article doesn’t fully solve the issue, create a ticket and mention what you already tried.</p>
                    <Button className="mt-4 gap-2" onClick={() => navigate('/tickets')}>Create support ticket <ArrowRight className="h-4 w-4" /></Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border/70 p-8 text-center">
                  <HelpCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <h3 className="text-lg font-medium">No article selected</h3>
                  <p className="mt-2 text-sm text-muted-foreground">Try another search term or pick one of the suggested tags above.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="rounded-[1.5rem] border border-dashed border-border/70 bg-background/60 py-16 text-center">
          <HelpCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-lg font-medium">No articles found</h3>
          <p className="text-muted-foreground">Try different search terms or browse the tag shortcuts above.</p>
        </div>
      )}
    </div>
  );
}
