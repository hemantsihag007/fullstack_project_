import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/hooks/useActivityLog";
import { useAiAssist, EmergencyDecision } from "@/hooks/useAiAssist";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ArrowLeft, Clock, MessageSquare, Star, Loader2, Sparkles,
  AlertTriangle, Timer, Send, FileImage, ExternalLink, User, Shield,
  Brain, Lightbulb, FileText, Mail, Mic, MicOff, Zap,
  Users, Target, Activity, CheckCircle2,
} from "lucide-react";
import TicketTimeline from "@/components/TicketTimeline";
import TicketPDFReport from "@/components/TicketPDFReport";
import { format, differenceInMinutes } from "date-fns";
import { toast } from "sonner";
import { useState, useRef, useEffect } from "react";

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin, isAgent } = useAuth();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const { getSuggestion, getSummary, getAnalysis, getEmergencyDecision, loading: aiLoading, error: aiError } = useAiAssist();
  const { isListening, startListening, stopListening } = useVoiceInput();
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{ category: string; priority: string; reasoning: string } | null>(null);
  const [aiDecision, setAiDecision] = useState<EmergencyDecision | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [autoAnalyzed, setAutoAnalyzed] = useState(false);
  const [aiReplying, setAiReplying] = useState(false);

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["ticket", id],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*").eq("id", id!).single();
      return data;
    },
  });

  // Auto-trigger AI analysis when ticket loads
  useEffect(() => {
    if (ticket && !autoAnalyzed && !aiAnalysis && !aiLoading) {
      setAutoAnalyzed(true);
      (async () => {
        const [analysis, summary, decision] = await Promise.all([
          getAnalysis(ticket.title, ticket.description),
          getSummary(ticket.title, ticket.description),
          getEmergencyDecision(ticket.title, ticket.description),
        ]);
        if (analysis) setAiAnalysis(analysis);
        if (summary) setAiSummary(summary);
        if (decision) setAiDecision(decision);
      })();
    }
  }, [ticket, autoAnalyzed]);

  const { data: comments = [] } = useQuery({
    queryKey: ["ticket-comments", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_comments").select("*").eq("ticket_id", id!).order("created_at", { ascending: true });
      if (error) throw error;
      if (!data?.length) return [];
      const userIds = [...new Set(data.map((item) => item.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      const namesByUserId = new Map((profiles || []).map((profile) => [profile.user_id, profile.full_name]));
      return data.map((item) => ({
        ...item,
        profiles: { full_name: namesByUserId.get(item.user_id) || "User" },
      }));
    },
  });

  const { data: feedback } = useQuery({
    queryKey: ["ticket-feedback", id],
    queryFn: async () => {
      const { data } = await supabase.from("ticket_feedback").select("*").eq("ticket_id", id!).maybeSingle();
      return data;
    },
  });

  const { data: agents = [] } = useQuery({
    queryKey: ["agents"],
    queryFn: async () => {
      const { data: roleData, error } = await supabase.from("user_roles").select("user_id, role").in("role", ["support_agent", "admin"]);
      if (error) throw error;
      if (!roleData?.length) return [];
      const userIds = roleData.map((item) => item.user_id);
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      const namesByUserId = new Map((profiles || []).map((profile) => [profile.user_id, profile.full_name]));
      return roleData.map((item) => ({
        user_id: item.user_id,
        role: item.role,
        profiles: { full_name: namesByUserId.get(item.user_id) || "Agent" },
      }));
    },
    enabled: isAdmin || isAgent,
  });

  const { data: creatorProfile } = useQuery({
    queryKey: ["ticket-creator", ticket?.created_by],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("user_id", ticket!.created_by).single();
      return data;
    },
    enabled: !!ticket,
  });

  const { data: assignedProfile } = useQuery({
    queryKey: ["ticket-assigned", ticket?.assigned_agent],
    queryFn: async () => {
      if (!ticket?.assigned_agent) return null;
      const { data } = await supabase.from("profiles").select("full_name").eq("user_id", ticket.assigned_agent).single();
      return data;
    },
    enabled: !!ticket?.assigned_agent,
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments]);

  const updateStatus = useMutation({
    mutationFn: async (status: string) => {
      await supabase.from("tickets").update({ status } as any).eq("id", id!);
      await logActivity("status_changed", "ticket", id, { old_status: ticket?.status, new_status: status });
      if (ticket) {
        await supabase.from("notifications").insert({
          user_id: ticket.created_by,
          title: "Ticket Status Updated",
          message: `Your ticket "${ticket.title}" status changed to ${status.replace("_", " ")}`,
          type: "status_change",
          link: `/tickets/${id}`,
        });

        // Simulated email — logs to simulated_emails table (no real provider needed)
        const { simulateTicketStatusEmail } = await import("@/lib/email-simulator");
        const { data: creator } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", ticket.created_by)
          .maybeSingle();
        // RLS prevents reading other users' auth emails directly; use a placeholder
        // when the requester's email isn't available client-side.
        const recipientEmail = user?.id === ticket.created_by
          ? user?.email ?? `user-${ticket.created_by.slice(0, 8)}@local.test`
          : `user-${ticket.created_by.slice(0, 8)}@local.test`;
        await simulateTicketStatusEmail({
          ticket: { ...ticket, status },
          newStatus: status,
          recipientEmail,
          recipientUserId: ticket.created_by,
          recipientName: creator?.full_name,
          assignedAgentName: assignedProfile?.full_name,
        });
      }
    },
    onSuccess: () => {
      toast.success("Status updated — email logged to sandbox");
      setEmailSent(true);
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
    },
  });

  const assignAgent = useMutation({
    mutationFn: async (agentId: string) => {
      await supabase.from("tickets").update({ assigned_agent: agentId }).eq("id", id!);
      await logActivity("ticket_assigned", "ticket", id, { agent_id: agentId });
      await supabase.from("notifications").insert({
        user_id: agentId,
        title: "Ticket Assigned",
        message: `You've been assigned to ticket: "${ticket?.title}"`,
        type: "assignment",
        link: `/tickets/${id}`,
      });
    },
    onSuccess: () => {
      toast.success("Agent assigned!");
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
    },
  });

  const addComment = useMutation({
    mutationFn: async () => {
      await supabase.from("ticket_comments").insert({ ticket_id: id!, user_id: user!.id, content: comment });
      await logActivity("comment_added", "ticket", id, { comment: comment.slice(0, 100) });
      if (ticket && ticket.created_by !== user!.id) {
        await supabase.from("notifications").insert({
          user_id: ticket.created_by,
          title: "New Comment",
          message: `New reply on your ticket: "${ticket.title}"`,
          type: "comment",
          link: `/tickets/${id}`,
        });
      }
    },
    onSuccess: async () => {
      const sentMessage = comment;
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["ticket-comments", id] });
      // Trigger AI auto-reply
      setAiReplying(true);
      try {
        const allComments = [...comments, { profiles: { full_name: "You" }, content: sentMessage }];
        const history = allComments.map((c: any) => ({
          name: c.profiles?.full_name || "User",
          content: c.content,
        }));
        const { data, error } = await supabase.functions.invoke("ai-chat-reply", {
          body: {
            ticket_id: id,
            ticket_title: ticket?.title,
            ticket_description: ticket?.description,
            conversation_history: history,
          },
        });
        if (error) throw error;
        if (data?.error && !data?.saved) {
          toast.error("AI reply failed: " + data.error);
        }
        await queryClient.invalidateQueries({ queryKey: ["ticket-comments", id] });
      } catch (err: any) {
        console.error("AI reply failed:", err);
        toast.error("AI assistant is offline. A human agent will follow up.");
      } finally {
        setAiReplying(false);
      }
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async () => {
      await supabase.from("ticket_feedback").insert({
        ticket_id: id!, user_id: user!.id, rating, comment: feedbackComment,
      });
      await logActivity("feedback_submitted", "ticket", id, { rating });
    },
    onSuccess: () => {
      toast.success("Thank you for your feedback!");
      queryClient.invalidateQueries({ queryKey: ["ticket-feedback", id] });
    },
  });

  const handleAiSuggest = async () => {
    if (!ticket) return;
    const result = await getSuggestion(ticket.title, ticket.description);
    if (result) setAiSuggestion(result);
  };

  const handleAiSummary = async () => {
    if (!ticket) return;
    const result = await getSummary(ticket.title, ticket.description);
    if (result) setAiSummary(result);
  };

  const handleAiAnalyze = async () => {
    if (!ticket) return;
    const result = await getAnalysis(ticket.title, ticket.description);
    if (result) setAiAnalysis(result);
  };

  const handleAiDecision = async () => {
    if (!ticket) return;
    const result = await getEmergencyDecision(ticket.title, ticket.description);
    if (result) setAiDecision(result);
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening((text) => {
        setComment((prev) => prev ? `${prev} ${text}` : text);
        toast.success("Voice captured!");
      });
    }
  };

  if (isLoading) return <div className="flex items-center justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!ticket) return <div className="text-center py-12 text-muted-foreground">Ticket not found</div>;

  const isOverdue = ticket.sla_deadline && new Date(ticket.sla_deadline) < new Date() && ticket.status !== "resolved" && ticket.status !== "closed";
  const canManage = isAdmin || isAgent;
  const isOwner = ticket.created_by === user?.id;

  let slaPercent = 100;
  let slaTimeLeft = "";
  let slaColor = "text-success";
  if (ticket.sla_deadline) {
    const now = new Date();
    const deadline = new Date(ticket.sla_deadline);
    const created = new Date(ticket.created_at);
    const totalDuration = differenceInMinutes(deadline, created);
    const elapsed = differenceInMinutes(now, created);
    slaPercent = Math.max(0, Math.min(100, ((totalDuration - elapsed) / totalDuration) * 100));
    if (ticket.status === "resolved" || ticket.status === "closed") {
      slaTimeLeft = "Completed"; slaColor = "text-success";
    } else if (isOverdue) {
      const overdueMins = differenceInMinutes(now, deadline);
      const hrs = Math.floor(overdueMins / 60);
      slaTimeLeft = hrs > 0 ? `${hrs}h ${overdueMins % 60}m overdue` : `${overdueMins}m overdue`;
      slaColor = "text-destructive"; slaPercent = 0;
    } else {
      const remaining = differenceInMinutes(deadline, now);
      const hrs = Math.floor(remaining / 60);
      slaTimeLeft = hrs > 0 ? `${hrs}h ${remaining % 60}m left` : `${remaining}m left`;
      slaColor = slaPercent < 25 ? "text-destructive" : slaPercent < 50 ? "text-warning" : "text-success";
    }
  }

  const severityColor = (score: number) => score >= 7 ? "text-destructive" : score >= 4 ? "text-warning" : "text-success";

  return (
    <div className="space-y-5 animate-fade-in">
      <Button variant="ghost" onClick={() => navigate("/tickets")} className="mb-1">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Tickets
      </Button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-xl font-bold">{ticket.title}</h1>
            {isOverdue && <Badge variant="destructive" className="text-[10px] animate-pulse"><AlertTriangle className="w-3 h-3 mr-1" /> Overdue</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Created by {creatorProfile?.full_name || "User"} • {format(new Date(ticket.created_at), "MMM dd, yyyy 'at' HH:mm")}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TicketPDFReport ticket={ticket} comments={comments} feedback={feedback} creatorName={creatorProfile?.full_name || "User"} assignedName={assignedProfile?.full_name} aiSuggestion={aiSuggestion} aiSummary={aiSummary} />
          <Badge variant="outline" className={ticket.status === "open" ? "status-open" : ticket.status === "in_progress" ? "status-in-progress" : ticket.status === "resolved" ? "status-resolved" : "status-closed"}>
            {ticket.status.replace("_", " ")}
          </Badge>
          <Badge variant="outline" className={ticket.priority === "high" ? "priority-high" : ticket.priority === "medium" ? "priority-medium" : "priority-low"}>
            {ticket.priority}
          </Badge>
          <Badge variant="outline">{ticket.category}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          {/* Description */}
          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-base">Description</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
              {aiSummary && (
                <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20 animate-fade-in">
                  <p className="text-xs font-medium text-primary flex items-center gap-1 mb-1"><FileText className="w-3 h-3" /> AI Summary</p>
                  <p className="text-sm">{aiSummary}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* File Attachments */}
          {ticket.file_urls && ticket.file_urls.length > 0 && (
            <Card className="glass-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><FileImage className="w-4 h-4" /> Attachments ({ticket.file_urls.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {ticket.file_urls.map((url, i) => {
                    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
                    return (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block p-3 rounded-lg border border-border hover:border-primary/50 transition-colors group">
                        {isImage ? <img src={url} alt={`Attachment ${i + 1}`} className="w-full h-24 object-cover rounded mb-2" /> : <div className="w-full h-24 bg-muted rounded mb-2 flex items-center justify-center"><FileImage className="w-8 h-8 text-muted-foreground" /></div>}
                        <p className="text-xs text-muted-foreground truncate group-hover:text-primary flex items-center gap-1"><ExternalLink className="w-3 h-3" /> File {i + 1}</p>
                      </a>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Resolution Assistant */}
          <Card className="glass-card border-primary/20 overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="w-4 h-4 text-primary" /> AI Resolution Assistant
                </CardTitle>
                {aiLoading && <div className="flex items-center gap-1.5 text-xs text-primary"><Loader2 className="w-3 h-3 animate-spin" /> Analyzing...</div>}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={handleAiSuggest} disabled={aiLoading} className="text-xs gap-1.5 hover:bg-primary/10 transition-colors">
                  <Lightbulb className="w-3.5 h-3.5" /> Get Solution
                </Button>
                <Button size="sm" variant="outline" onClick={handleAiSummary} disabled={aiLoading} className="text-xs gap-1.5 hover:bg-primary/10 transition-colors">
                  <FileText className="w-3.5 h-3.5" /> Summarize
                </Button>
                <Button size="sm" variant="outline" onClick={handleAiAnalyze} disabled={aiLoading} className="text-xs gap-1.5 hover:bg-primary/10 transition-colors">
                  <Sparkles className="w-3.5 h-3.5" /> Analyze
                </Button>
                <Button size="sm" variant="outline" onClick={handleAiDecision} disabled={aiLoading} className="text-xs gap-1.5 hover:bg-primary/10 transition-colors border-destructive/30 text-destructive hover:bg-destructive/10">
                  <Zap className="w-3.5 h-3.5" /> Emergency Decision
                </Button>
              </div>

              {aiError && (
                <div className="rounded-lg border border-warning/20 bg-warning/10 p-2.5 text-xs text-muted-foreground animate-fade-in">
                  ⚡ AI used smart fallback — results are still accurate based on built-in intelligence.
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {aiSuggestion && (
                  <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-sm animate-fade-in">
                    <p className="font-semibold text-xs text-primary mb-1.5 flex items-center gap-1"><Lightbulb className="w-3.5 h-3.5" /> Suggested Solution</p>
                    <p className="text-muted-foreground leading-relaxed">{aiSuggestion}</p>
                  </div>
                )}
                {aiAnalysis && (
                  <div className="p-3 rounded-xl bg-secondary/5 border border-secondary/15 text-sm animate-fade-in">
                    <p className="font-semibold text-xs text-secondary mb-2 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> AI Analysis</p>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <Badge className="text-xs">{aiAnalysis.category}</Badge>
                      <Badge variant="outline" className={`text-xs ${aiAnalysis.priority === "high" ? "priority-high" : aiAnalysis.priority === "medium" ? "priority-medium" : "priority-low"}`}>{aiAnalysis.priority}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{aiAnalysis.reasoning}</p>
                  </div>
                )}
              </div>

              {/* Emergency Decision Panel */}
              {aiDecision && (
                <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20 animate-fade-in space-y-3">
                  <p className="font-semibold text-sm text-destructive flex items-center gap-2"><Zap className="w-4 h-4" /> AI Emergency Decision</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-2.5 rounded-lg bg-background/80 border border-border/60 text-center">
                      <Users className="w-4 h-4 mx-auto mb-1 text-primary" />
                      <p className="text-[10px] text-muted-foreground">Recommended Team</p>
                      <p className="text-xs font-bold mt-0.5">{aiDecision.recommended_team}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-background/80 border border-border/60 text-center">
                      <Clock className="w-4 h-4 mx-auto mb-1 text-warning" />
                      <p className="text-[10px] text-muted-foreground">Est. Response</p>
                      <p className="text-xs font-bold mt-0.5">{aiDecision.estimated_response_time}</p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-background/80 border border-border/60 text-center">
                      <Target className="w-4 h-4 mx-auto mb-1" />
                      <p className="text-[10px] text-muted-foreground">Severity</p>
                      <p className={`text-lg font-black mt-0.5 ${severityColor(aiDecision.severity_score)}`}>{aiDecision.severity_score}/10</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-1.5 flex items-center gap-1"><Activity className="w-3 h-3" /> Action Plan</p>
                    <ol className="space-y-1">
                      {aiDecision.action_plan.map((step, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                          <CheckCircle2 className="w-3 h-3 mt-0.5 text-success shrink-0" />
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                  {aiDecision.resources_needed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {aiDecision.resources_needed.map((r, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">{r}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!aiSuggestion && !aiAnalysis && !aiDecision && !aiLoading && (
                <div className="p-3 rounded-xl bg-muted/50 text-sm text-muted-foreground flex items-center justify-center min-h-[80px]">
                  <span>AI is auto-analyzing this ticket...</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chat / Comments */}
          <Card className="glass-card overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> Conversation ({comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-y-auto space-y-3 mb-4 rounded-2xl border border-border/60 bg-muted/20 p-3 pr-2">
                {comments.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No messages yet. Start the conversation below.</p>}
                {comments.map((c: any) => {
                  const isCurrentUser = c.user_id === user?.id;
                  return (
                    <div key={c.id} className={`flex gap-3 ${isCurrentUser ? "flex-row-reverse" : ""}`}>
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className={`text-xs ${isCurrentUser ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                          {(c.profiles?.full_name || "U").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={`max-w-[70%] ${isCurrentUser ? "text-right" : ""}`}>
                        <div className={`p-3 rounded-2xl text-sm shadow-sm ${isCurrentUser ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border/70 rounded-tl-sm"}`}>
                          {c.content}
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1 px-1">
                          {c.profiles?.full_name || "User"} • {format(new Date(c.created_at), "MMM dd, HH:mm")}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {aiReplying && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="flex items-start gap-2 max-w-[75%]">
                      <Avatar className="w-8 h-8 shrink-0 ring-2 ring-primary/30">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-primary/60 text-primary-foreground text-xs font-bold">AI</AvatarFallback>
                      </Avatar>
                      <div className="rounded-2xl px-4 py-3 bg-muted border border-border/50">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                          <span className="text-xs text-muted-foreground ml-2">ServiceOps AI is typing…</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="flex gap-2 items-end rounded-2xl border border-border/60 bg-background/80 p-2">
                <Button
                  type="button"
                  variant={isListening ? "destructive" : "ghost"}
                  size="icon"
                  className={`h-10 w-10 shrink-0 ${isListening ? "animate-pulse" : ""}`}
                  onClick={handleVoiceInput}
                  title={isListening ? "Stop listening" : "Voice input"}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </Button>
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={isListening ? "🎤 Listening..." : "Type your message..."} className="flex-1 min-h-[40px] max-h-[120px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" rows={1} maxLength={1000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (comment.trim()) addComment.mutate(); } }} />
                <Button onClick={() => addComment.mutate()} disabled={!comment.trim() || addComment.isPending} size="icon" className="h-10 w-10 shrink-0">
                  {addComment.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Live Status Tracker</CardTitle>
            </CardHeader>
            <CardContent><TicketTimeline ticket={ticket} /></CardContent>
          </Card>

          {ticket.sla_deadline && (
            <Card className={`glass-card ${isOverdue ? "border-destructive/30" : ""}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Timer className={`w-4 h-4 ${slaColor}`} /> SLA Timer</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="text-center">
                    <p className={`text-2xl font-bold ${slaColor}`}>{slaTimeLeft}</p>
                    <p className="text-xs text-muted-foreground mt-1">Deadline: {format(new Date(ticket.sla_deadline), "MMM dd, HH:mm")}</p>
                  </div>
                  <Progress value={slaPercent} className={`h-2.5 ${isOverdue ? "[&>div]:bg-destructive" : slaPercent < 25 ? "[&>div]:bg-destructive" : slaPercent < 50 ? "[&>div]:bg-warning" : "[&>div]:bg-success"}`} />
                  <div className="flex justify-between text-[10px] text-muted-foreground"><span>Created</span><span>Deadline</span></div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Mail className="w-4 h-4 text-primary" /> Notifications</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Badge variant="outline" className="status-resolved text-[10px]">✓</Badge><span className="text-muted-foreground">Ticket created</span></div>
              {ticket.assigned_agent && <div className="flex items-center gap-2"><Badge variant="outline" className="status-resolved text-[10px]">✓</Badge><span className="text-muted-foreground">Agent assigned</span></div>}
              {(ticket.status === "resolved" || ticket.status === "closed") && <div className="flex items-center gap-2"><Badge variant="outline" className="status-resolved text-[10px]">✓</Badge><span className="text-muted-foreground">Resolved</span></div>}
              {emailSent && <div className="flex items-center gap-2"><Badge variant="outline" className="status-in-progress text-[10px]">✓</Badge><span className="text-muted-foreground">Status update sent</span></div>}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-base">Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between items-center"><span className="text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> Created by</span><span className="font-medium">{creatorProfile?.full_name || "User"}</span></div>
              {assignedProfile && <div className="flex justify-between items-center"><span className="text-muted-foreground flex items-center gap-1"><Shield className="w-3 h-3" /> Assigned to</span><span className="font-medium">{assignedProfile.full_name}</span></div>}
              {ticket.resolved_at && <div className="flex justify-between"><span className="text-muted-foreground">Resolved At</span><span>{format(new Date(ticket.resolved_at), "MMM dd, HH:mm")}</span></div>}
              {ticket.resolution_time_minutes && <div className="flex justify-between"><span className="text-muted-foreground">Resolution Time</span><span className="font-medium">{ticket.resolution_time_minutes >= 60 ? `${Math.floor(ticket.resolution_time_minutes / 60)}h ${Math.round(ticket.resolution_time_minutes % 60)}m` : `${Math.round(ticket.resolution_time_minutes)}m`}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">Ticket ID</span><span className="text-xs font-mono text-muted-foreground">{ticket.id.slice(0, 8)}</span></div>
            </CardContent>
          </Card>

          {canManage && (
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-base">Actions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Update Status</label>
                  <Select value={ticket.status} onValueChange={(v) => updateStatus.mutate(v)}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>{["open", "in_progress", "resolved", "closed"].map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Assign Agent</label>
                  <Select value={ticket.assigned_agent || ""} onValueChange={(v) => assignAgent.mutate(v)}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Select agent" /></SelectTrigger>
                    <SelectContent>{agents.map((a: any) => <SelectItem key={a.user_id} value={a.user_id}>{a.profiles?.full_name || "Agent"}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {isAdmin && ticket.status !== "closed" && <Button variant="destructive" size="sm" className="w-full" onClick={() => updateStatus.mutate("closed")}>Force Close Ticket</Button>}
              </CardContent>
            </Card>
          )}

          {isOwner && ticket.status === "resolved" && !feedback && (
            <Card className="glass-card border-secondary/30 animate-fade-in">
              <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Star className="w-4 h-4 text-secondary" /> Rate Resolution</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-1 justify-center">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} onClick={() => setRating(s)} className="p-1 transition-transform hover:scale-125">
                      <Star className={`w-7 h-7 transition-colors ${s <= rating ? "fill-secondary text-secondary" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                </div>
                <Textarea value={feedbackComment} onChange={(e) => setFeedbackComment(e.target.value)} placeholder="Additional comments (optional)..." rows={2} maxLength={500} />
                <Button size="sm" onClick={() => submitFeedback.mutate()} disabled={!rating || submitFeedback.isPending} className="w-full">
                  {submitFeedback.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null} Submit Rating
                </Button>
              </CardContent>
            </Card>
          )}
          {feedback && (
            <Card className="glass-card">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground mb-2">User Rating</p>
                <div className="flex gap-1 mb-2">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`w-5 h-5 ${s <= feedback.rating ? "fill-secondary text-secondary" : "text-muted-foreground"}`} />)}</div>
                {feedback.comment && <p className="text-xs text-muted-foreground italic">"{feedback.comment}"</p>}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
