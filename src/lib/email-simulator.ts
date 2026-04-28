// Local email simulation — logs ticket emails to the `simulated_emails` table
// instead of sending real ones. View them at /email-sandbox.
// Switch SIMULATION_ENABLED to false (or remove call sites) once a real
// email provider is configured.

import { supabase } from "@/integrations/supabase/client";

export const SIMULATION_ENABLED = true;

type TicketLike = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  assigned_agent: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  sla_deadline: string | null;
  created_by: string;
};

interface SendArgs {
  ticket: TicketLike;
  newStatus: string;
  recipientEmail: string;
  recipientUserId: string;
  recipientName?: string | null;
  assignedAgentName?: string | null;
}

const fmt = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString() : "—";

function buildContent(args: SendArgs) {
  const { ticket, newStatus, recipientName, assignedAgentName } = args;
  const subject = `[Ticket #${ticket.id.slice(0, 8)}] Status updated to ${newStatus.replace("_", " ")}`;

  const lines = [
    `Hello ${recipientName || "there"},`,
    "",
    `Your support ticket has been updated to status: ${newStatus.toUpperCase()}.`,
    "",
    "── Ticket details ──",
    `Title:           ${ticket.title}`,
    `Description:     ${ticket.description}`,
    `Category:        ${ticket.category}`,
    `Priority:        ${ticket.priority}`,
    `Status:          ${newStatus}`,
    `Assigned agent:  ${assignedAgentName || (ticket.assigned_agent ? "Assigned" : "Unassigned")}`,
    `Created at:      ${fmt(ticket.created_at)}`,
    `Last updated:    ${fmt(ticket.updated_at)}`,
    `Resolved at:     ${fmt(ticket.resolved_at)}`,
    `SLA deadline:    ${fmt(ticket.sla_deadline)}`,
    "",
    "Thank you for using ServiceOps.",
  ];
  const text = lines.join("\n");

  const html = `<!doctype html>
<html><body style="font-family:Arial,sans-serif;background:#f6f7f9;padding:24px;color:#0f172a">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;padding:28px;border:1px solid #e2e8f0">
    <h1 style="margin:0 0 8px;font-size:20px">Your ticket was updated</h1>
    <p style="margin:0 0 18px;color:#475569">Hello ${recipientName || "there"}, your ticket status is now <strong>${newStatus.replace("_", " ")}</strong>.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tbody>
        ${[
          ["Title", ticket.title],
          ["Description", ticket.description],
          ["Category", ticket.category],
          ["Priority", ticket.priority],
          ["Status", newStatus],
          ["Assigned agent", assignedAgentName || (ticket.assigned_agent ? "Assigned" : "Unassigned")],
          ["Created at", fmt(ticket.created_at)],
          ["Last updated", fmt(ticket.updated_at)],
          ["Resolved at", fmt(ticket.resolved_at)],
          ["SLA deadline", fmt(ticket.sla_deadline)],
        ]
          .map(
            ([k, v]) => `<tr>
              <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;width:160px">${k}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9">${String(v).replace(/[<>]/g, "")}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px">This is a simulated email logged in development mode (no real email was sent).</p>
  </div>
</body></html>`;

  return { subject, text, html };
}

/**
 * Logs a "ticket status updated" email to the simulated_emails table.
 * Returns the inserted row id, or null if simulation is disabled / failed.
 */
export async function simulateTicketStatusEmail(args: SendArgs): Promise<string | null> {
  if (!SIMULATION_ENABLED) return null;

  const { subject, text, html } = buildContent(args);
  const { data, error } = await supabase
    .from("simulated_emails")
    .insert({
      recipient_email: args.recipientEmail,
      recipient_user_id: args.recipientUserId,
      subject,
      body_html: html,
      body_text: text,
      template_name: args.newStatus === "resolved" ? "ticket-resolved" : "ticket-status-changed",
      ticket_id: args.ticket.id,
      ticket_snapshot: { ...args.ticket, status: args.newStatus },
    })
    .select("id")
    .single();

  if (error) {
    console.warn("[email-simulator] failed to log:", error.message);
    return null;
  }
  return data?.id ?? null;
}
