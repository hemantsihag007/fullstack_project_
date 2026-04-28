import { Button } from "@/components/ui/button";
import { FileDown, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

interface Props {
  ticket: any;
  comments: any[];
  feedback: any;
  creatorName: string;
  assignedName?: string;
  aiSuggestion?: string | null;
  aiSummary?: string | null;
}

export default function TicketPDFReport({ ticket, comments, feedback, creatorName, assignedName, aiSuggestion, aiSummary }: Props) {
  const [generating, setGenerating] = useState(false);

  const generatePDF = () => {
    setGenerating(true);
    try {
      const statusLabel = ticket.status.replace("_", " ").toUpperCase();
      const priorityLabel = ticket.priority.toUpperCase();
      const createdDate = format(new Date(ticket.created_at), "MMMM dd, yyyy 'at' HH:mm");
      const resolvedDate = ticket.resolved_at ? format(new Date(ticket.resolved_at), "MMMM dd, yyyy 'at' HH:mm") : "N/A";
      const resTime = ticket.resolution_time_minutes
        ? ticket.resolution_time_minutes >= 60
          ? `${Math.floor(ticket.resolution_time_minutes / 60)}h ${Math.round(ticket.resolution_time_minutes % 60)}m`
          : `${Math.round(ticket.resolution_time_minutes)}m`
        : "N/A";
      const slaDeadline = ticket.sla_deadline ? format(new Date(ticket.sla_deadline), "MMMM dd, yyyy 'at' HH:mm") : "N/A";
      const isOverdue = ticket.sla_deadline && new Date(ticket.sla_deadline) < new Date() && ticket.status !== "resolved" && ticket.status !== "closed";

      const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Ticket Report - ${ticket.id.slice(0, 8)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1a1a2e; background: #fff; padding: 40px; line-height: 1.6; }
  .header { background: linear-gradient(135deg, #1e40af, #3b82f6); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; }
  .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
  .header p { opacity: 0.85; font-size: 13px; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .badge-open { background: #dbeafe; color: #1d4ed8; }
  .badge-in_progress { background: #fef3c7; color: #92400e; }
  .badge-resolved { background: #d1fae5; color: #065f46; }
  .badge-closed { background: #e5e7eb; color: #374151; }
  .badge-high { background: #fee2e2; color: #991b1b; }
  .badge-medium { background: #fef3c7; color: #92400e; }
  .badge-low { background: #d1fae5; color: #065f46; }
  .section { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin-bottom: 20px; }
  .section h2 { font-size: 16px; font-weight: 600; color: #1e40af; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .field { }
  .field-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 600; }
  .field-value { font-size: 14px; font-weight: 500; margin-top: 2px; }
  .description { white-space: pre-wrap; font-size: 14px; color: #334155; background: white; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
  .chat-msg { padding: 12px; margin-bottom: 8px; border-radius: 8px; border: 1px solid #e2e8f0; background: white; }
  .chat-sender { font-weight: 600; font-size: 13px; color: #1e40af; }
  .chat-time { font-size: 11px; color: #94a3b8; }
  .chat-text { font-size: 13px; color: #334155; margin-top: 4px; }
  .ai-box { background: linear-gradient(135deg, #eff6ff, #f0fdf4); border: 1px solid #93c5fd; border-radius: 8px; padding: 16px; }
  .ai-box h3 { font-size: 13px; color: #1d4ed8; font-weight: 600; margin-bottom: 6px; }
  .ai-box p { font-size: 13px; color: #334155; }
  .rating { color: #f59e0b; font-size: 20px; letter-spacing: 2px; }
  .overdue { color: #dc2626; font-weight: 600; }
  .footer { text-align: center; color: #94a3b8; font-size: 11px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
  @media print { body { padding: 20px; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="header">
    <h1>📋 Ticket Report</h1>
    <p>ServiceOps Lite • Generated ${format(new Date(), "MMMM dd, yyyy 'at' HH:mm")}</p>
  </div>

  <div class="section">
    <h2>Ticket Information</h2>
    <div style="margin-bottom:12px">
      <span style="font-size:18px;font-weight:700">${ticket.title}</span>
    </div>
    <div style="margin-bottom:16px;display:flex;gap:8px">
      <span class="badge badge-${ticket.status}">${statusLabel}</span>
      <span class="badge badge-${ticket.priority}">${priorityLabel} Priority</span>
      <span class="badge" style="background:#e0e7ff;color:#3730a3">${ticket.category}</span>
    </div>
    <div class="grid">
      <div class="field"><div class="field-label">Ticket ID</div><div class="field-value" style="font-family:monospace;font-size:12px">${ticket.id}</div></div>
      <div class="field"><div class="field-label">Created By</div><div class="field-value">${creatorName}</div></div>
      <div class="field"><div class="field-label">Created At</div><div class="field-value">${createdDate}</div></div>
      <div class="field"><div class="field-label">Assigned To</div><div class="field-value">${assignedName || "Unassigned"}</div></div>
      <div class="field"><div class="field-label">SLA Deadline</div><div class="field-value ${isOverdue ? "overdue" : ""}">${slaDeadline}${isOverdue ? " ⚠️ OVERDUE" : ""}</div></div>
      <div class="field"><div class="field-label">Resolved At</div><div class="field-value">${resolvedDate}</div></div>
      <div class="field"><div class="field-label">Resolution Time</div><div class="field-value">${resTime}</div></div>
    </div>
  </div>

  <div class="section">
    <h2>Description</h2>
    <div class="description">${ticket.description}</div>
  </div>

  ${(aiSuggestion || aiSummary) ? `
  <div class="section">
    <h2>🤖 AI Analysis</h2>
    ${aiSummary ? `<div class="ai-box" style="margin-bottom:12px"><h3>Summary</h3><p>${aiSummary}</p></div>` : ""}
    ${aiSuggestion ? `<div class="ai-box"><h3>Suggested Solution</h3><p>${aiSuggestion}</p></div>` : ""}
  </div>` : ""}

  ${comments.length > 0 ? `
  <div class="section">
    <h2>Conversation (${comments.length} messages)</h2>
    ${comments.map((c: any) => `
      <div class="chat-msg">
        <span class="chat-sender">${c.profiles?.full_name || "User"}</span>
        <span class="chat-time"> • ${format(new Date(c.created_at), "MMM dd, HH:mm")}</span>
        <div class="chat-text">${c.content}</div>
      </div>
    `).join("")}
  </div>` : ""}

  ${feedback ? `
  <div class="section">
    <h2>⭐ User Feedback</h2>
    <div class="rating">${"★".repeat(feedback.rating)}${"☆".repeat(5 - feedback.rating)}</div>
    ${feedback.comment ? `<p style="margin-top:8px;font-size:14px;color:#334155;font-style:italic">"${feedback.comment}"</p>` : ""}
  </div>` : ""}

  <div class="footer">
    <p>ServiceOps Lite — Confidential Report</p>
    <p>This report was auto-generated. For questions, contact your system administrator.</p>
  </div>
</body>
</html>`;

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }
      toast.success("Report generated! Print or save as PDF.");
    } catch {
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={generatePDF} disabled={generating} className="gap-1.5 hover-lift">
      {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
      Download Report
    </Button>
  );
}
