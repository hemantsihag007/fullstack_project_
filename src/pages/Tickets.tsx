import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/hooks/useActivityLog";
import { analyzeTicketContent, findDuplicates, SmartSuggestion } from "@/hooks/useSmartTicket";
import { useAiAssist } from "@/hooks/useAiAssist";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Plus, Search, Download, Loader2, Brain, AlertTriangle, ArrowUpDown,
  ChevronLeft, ChevronRight, Eye, Copy, Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { pickAgentForTicket, agentColor } from "@/lib/demo-agents";

const PAGE_SIZE = 15;

export default function TicketsPage() {
  const { user, isAdmin, isAgent } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState<"created_at" | "priority" | "status">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState({
    status: searchParams.get("status") || "all",
    priority: "all",
    category: "all",
    search: searchParams.get("search") || "",
    dateFrom: "",
    dateTo: "",
  });
  const [newTicket, setNewTicket] = useState({
    title: "", description: "", category: "General", priority: "medium",
  });
  const [smartSuggestion, setSmartSuggestion] = useState<SmartSuggestion | null>(null);
  const [duplicates, setDuplicates] = useState<{ id: string; title: string; similarity: number }[]>([]);
  const { getAnalysis, loading: aiAnalyzing } = useAiAssist();
  const [aiResult, setAiResult] = useState<{ category: string; priority: string; reasoning: string } | null>(null);

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets", filters],
    queryFn: async () => {
      let q = supabase.from("tickets").select("*").order("created_at", { ascending: false });
      if (filters.status !== "all") q = q.eq("status", filters.status as any);
      if (filters.priority !== "all") q = q.eq("priority", filters.priority as any);
      if (filters.category !== "all") q = q.eq("category", filters.category as any);
      if (filters.search) q = q.ilike("title", `%${filters.search}%`);
      if (filters.dateFrom) q = q.gte("created_at", filters.dateFrom);
      if (filters.dateTo) q = q.lte("created_at", `${filters.dateTo}T23:59:59`);
      const { data } = await q;
      return data || [];
    },
  });

  // Smart analysis on title/description change
  useEffect(() => {
    const text = `${newTicket.title} ${newTicket.description}`;
    if (text.trim().length > 5) {
      const suggestion = analyzeTicketContent(newTicket.title, newTicket.description);
      setSmartSuggestion(suggestion.confidence > 0 ? suggestion : null);
      const dupes = findDuplicates(newTicket.title, tickets.map((t) => ({ id: t.id, title: t.title, status: t.status })));
      setDuplicates(dupes);
    } else {
      setSmartSuggestion(null);
      setDuplicates([]);
    }
  }, [newTicket.title, newTicket.description, tickets]);

  const applySuggestion = () => {
    if (smartSuggestion) {
      setNewTicket((prev) => ({
        ...prev,
        category: smartSuggestion.category,
        priority: smartSuggestion.priority,
      }));
      toast.success("AI suggestion applied!");
    }
  };

  const sortedTickets = useMemo(() => {
    const sorted = [...tickets].sort((a, b) => {
      if (sortField === "created_at") {
        return sortDir === "desc" ? b.created_at.localeCompare(a.created_at) : a.created_at.localeCompare(b.created_at);
      }
      if (sortField === "priority") {
        const order = { high: 3, medium: 2, low: 1 };
        const diff = (order[b.priority] || 0) - (order[a.priority] || 0);
        return sortDir === "desc" ? diff : -diff;
      }
      return 0;
    });
    return sorted;
  }, [tickets, sortField, sortDir]);

  const totalPages = Math.ceil(sortedTickets.length / PAGE_SIZE);
  const paginatedTickets = sortedTickets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const createTicket = useMutation({
    mutationFn: async () => {
      const slaHours = newTicket.priority === "high" ? 4 : newTicket.priority === "medium" ? 8 : 24;
      const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase.from("tickets").insert({
        title: newTicket.title,
        description: newTicket.description,
        category: newTicket.category as any,
        priority: newTicket.priority as any,
        created_by: user!.id,
        sla_deadline: slaDeadline,
      }).select().single();
      if (error) throw error;
      await logActivity("ticket_created", "ticket", data.id, { title: newTicket.title, category: newTicket.category, priority: newTicket.priority });

      // 🤖 AI auto-assignment to a demo agent (deterministic per ticket)
      const agent = pickAgentForTicket(data.id, newTicket.category);
      await supabase.from("notifications").insert({
        user_id: user!.id,
        title: "Ticket assigned",
        message: `Your ticket "${newTicket.title}" has been auto-assigned to ${agent.name} (${agent.specialty} specialist).`,
        type: "success",
        link: `/tickets/${data.id}`,
      });
      return { ...data, agentName: agent.name };
    },
    onSuccess: (data: any) => {
      toast.success(`Ticket assigned to ${data.agentName}`, {
        description: "AI matched the best available agent based on category.",
      });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setOpen(false);
      setNewTicket({ title: "", description: "", category: "General", priority: "medium" });
      setSmartSuggestion(null);
      setDuplicates([]);
      navigate(`/tickets/${data.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const exportCSV = () => {
    const headers = ["ID", "Title", "Category", "Priority", "Status", "Created", "SLA Deadline", "Resolved At"];
    const rows = tickets.map((t) => [t.id, `"${t.title}"`, t.category, t.priority, t.status, t.created_at, t.sla_deadline || "", t.resolved_at || ""]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `tickets_${format(new Date(), "yyyyMMdd")}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success("Tickets exported!");
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  const isOverdue = (t: any) => t.sla_deadline && new Date(t.sla_deadline) < new Date() && t.status !== "resolved" && t.status !== "closed";

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tickets</h1>
          <p className="text-muted-foreground text-sm">{tickets.length} ticket(s) found</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> New Ticket</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Create New Ticket</DialogTitle></DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createTicket.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={newTicket.title} onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })} required maxLength={255} placeholder="Brief description of the issue" />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={newTicket.description} onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })} required rows={4} maxLength={2000} placeholder="Provide details about the issue..." />
                </div>

                {/* Smart AI Suggestion */}
                {smartSuggestion && smartSuggestion.confidence > 0 && (
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2 animate-fade-in">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-primary">AI Smart Suggestion</span>
                      <Badge variant="outline" className="text-[10px]">{Math.round(smartSuggestion.confidence * 100)}% match</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Detected keywords: {smartSuggestion.matchedKeywords.join(", ")}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge className="text-xs">{smartSuggestion.category}</Badge>
                      <Badge className={`text-xs ${smartSuggestion.priority === "high" ? "bg-destructive" : smartSuggestion.priority === "medium" ? "bg-warning" : "bg-success"}`}>
                        {smartSuggestion.priority}
                      </Badge>
                      <Button type="button" variant="outline" size="sm" className="ml-auto text-xs h-7" onClick={applySuggestion}>
                        <Sparkles className="w-3 h-3 mr-1" /> Apply
                      </Button>
                    </div>
                  </div>
                )}

                {/* Real AI Analysis */}
                {newTicket.title.length > 5 && (
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" className="text-xs gap-1" onClick={async () => {
                      const result = await getAnalysis(newTicket.title, newTicket.description);
                      if (result) {
                        setAiResult(result);
                        setNewTicket(prev => ({ ...prev, category: result.category, priority: result.priority }));
                        toast.success("🧠 AI analysis applied!");
                      }
                    }} disabled={aiAnalyzing}>
                      {aiAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Brain className="w-3 h-3" />} AI Analyze
                    </Button>
                    {aiResult && (
                      <span className="text-[10px] text-muted-foreground">{aiResult.reasoning}</span>
                    )}
                  </div>
                )}

                {/* Duplicate Detection */}
                {duplicates.length > 0 && (
                  <div className="p-3 rounded-lg bg-warning/5 border border-warning/20 space-y-2 animate-fade-in">
                    <div className="flex items-center gap-2">
                      <Copy className="w-4 h-4 text-warning" />
                      <span className="text-sm font-medium text-warning">Possible Duplicates</span>
                    </div>
                    {duplicates.map((d) => (
                      <div key={d.id} className="flex items-center gap-2 text-xs">
                        <span className="truncate text-muted-foreground">{d.title}</span>
                        <Badge variant="outline" className="text-[9px] shrink-0">{Math.round(d.similarity * 100)}%</Badge>
                        <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px] shrink-0" onClick={() => navigate(`/tickets/${d.id}`)}>
                          <Eye className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={newTicket.category} onValueChange={(v) => setNewTicket({ ...newTicket, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["IT", "Billing", "Complaint", "General"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select value={newTicket.priority} onValueChange={(v) => setNewTicket({ ...newTicket, priority: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["low", "medium", "high"].map((p) => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createTicket.isPending}>
                  {createTicket.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Ticket
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search tickets..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className="h-8" />
            </div>
            <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
              <SelectTrigger className="w-[130px] h-8"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {["open", "in_progress", "resolved", "closed"].map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.priority} onValueChange={(v) => setFilters({ ...filters, priority: v })}>
              <SelectTrigger className="w-[130px] h-8"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                {["low", "medium", "high"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.category} onValueChange={(v) => setFilters({ ...filters, category: v })}>
              <SelectTrigger className="w-[130px] h-8"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {["IT", "Billing", "Complaint", "General"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} className="h-8 w-[140px]" placeholder="From" />
            <Input type="date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} className="h-8 w-[140px]" placeholder="To" />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="font-semibold">Title</TableHead>
                  <TableHead className="font-semibold">Category</TableHead>
                  <TableHead className="font-semibold cursor-pointer select-none" onClick={() => toggleSort("priority")}>
                    <span className="flex items-center gap-1">Priority <ArrowUpDown className="w-3 h-3" /></span>
                  </TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Assigned to</TableHead>
                  <TableHead className="font-semibold">SLA</TableHead>
                  <TableHead className="font-semibold cursor-pointer select-none" onClick={() => toggleSort("created_at")}>
                    <span className="flex items-center gap-1">Created <ArrowUpDown className="w-3 h-3" /></span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedTickets.map((t) => {
                  const agent = pickAgentForTicket(t.id, t.category);
                  return (
                  <TableRow
                    key={t.id}
                    className={`cursor-pointer table-row-hover ${isOverdue(t) ? "bg-destructive/5" : ""}`}
                    onClick={() => navigate(`/tickets/${t.id}`)}
                  >
                    <TableCell className="font-medium max-w-[250px]">
                      <div className="flex items-center gap-2">
                        {isOverdue(t) && <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0 animate-pulse" />}
                        <span className="truncate">{t.title}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{t.category}</Badge></TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[10px] ${t.priority === "high" ? "priority-high" : t.priority === "medium" ? "priority-medium" : "priority-low"}`}>
                        {t.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[10px] ${t.status === "open" ? "status-open" : t.status === "in_progress" ? "status-in-progress" : t.status === "resolved" ? "status-resolved" : "status-closed"}`}>
                        {t.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${agentColor(agent.name)} flex items-center justify-center text-[9px] font-bold text-white shrink-0`}>
                          {agent.initials}
                        </div>
                        <span className="text-xs font-medium truncate max-w-[120px]">{agent.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {t.sla_deadline ? (
                        <span className={isOverdue(t) ? "text-destructive font-medium" : ""}>
                          {format(new Date(t.sla_deadline), "MMM dd, HH:mm")}
                        </span>
                      ) : "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{format(new Date(t.created_at), "MMM dd, yyyy")}</TableCell>
                  </TableRow>
                  );
                })}
                {tickets.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No tickets found</TableCell></TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t">
                <p className="text-xs text-muted-foreground">
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, sortedTickets.length)} of {sortedTickets.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                    <Button key={p} variant={page === p ? "default" : "outline"} size="sm" className="w-8 h-8 p-0" onClick={() => setPage(p)}>
                      {p}
                    </Button>
                  ))}
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
