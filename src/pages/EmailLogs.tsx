import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, CheckCircle, Clock, AlertTriangle, Download, Send } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

interface EmailLog {
  id: string;
  to: string;
  subject: string;
  type: "ticket_created" | "status_updated" | "ticket_resolved" | "assigned";
  status: "sent" | "pending" | "failed";
  sentAt: string;
}

const MOCK_EMAILS: EmailLog[] = [
  { id: "1", to: "user@example.com", subject: "Ticket #1234 Created - Payment Issue", type: "ticket_created", status: "sent", sentAt: new Date(Date.now() - 3600000).toISOString() },
  { id: "2", to: "agent@company.com", subject: "New ticket assigned: Login Error", type: "assigned", status: "sent", sentAt: new Date(Date.now() - 7200000).toISOString() },
  { id: "3", to: "user@example.com", subject: "Ticket #1235 Status → In Progress", type: "status_updated", status: "sent", sentAt: new Date(Date.now() - 10800000).toISOString() },
  { id: "4", to: "admin@company.com", subject: "High Priority: Server Down", type: "ticket_created", status: "sent", sentAt: new Date(Date.now() - 14400000).toISOString() },
  { id: "5", to: "user2@example.com", subject: "Ticket #1230 Resolved ✓", type: "ticket_resolved", status: "sent", sentAt: new Date(Date.now() - 18000000).toISOString() },
  { id: "6", to: "user3@example.com", subject: "Ticket #1228 Status → Resolved", type: "status_updated", status: "pending", sentAt: new Date(Date.now() - 21600000).toISOString() },
  { id: "7", to: "support@company.com", subject: "Escalated: Billing Complaint", type: "ticket_created", status: "failed", sentAt: new Date(Date.now() - 25200000).toISOString() },
];

export default function EmailLogsPage() {
  const [filter, setFilter] = useState("all");

  const filtered = filter === "all" ? MOCK_EMAILS : MOCK_EMAILS.filter(e => e.type === filter);

  const stats = {
    sent: MOCK_EMAILS.filter(e => e.status === "sent").length,
    pending: MOCK_EMAILS.filter(e => e.status === "pending").length,
    failed: MOCK_EMAILS.filter(e => e.status === "failed").length,
  };

  const exportCSV = () => {
    const headers = ["To", "Subject", "Type", "Status", "Sent At"];
    const rows = MOCK_EMAILS.map(e => [e.to, `"${e.subject}"`, e.type, e.status, e.sentAt]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "email_logs.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Email logs exported!");
  };

  const resend = (id: string) => {
    toast.success("Email resent successfully! ✉️");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-info/10"><Mail className="h-5 w-5 text-info" /></div>
            <h1 className="text-2xl font-bold">Email Logs</h1>
          </div>
          <p className="text-muted-foreground text-sm">Track all system email notifications</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV}><Download className="w-4 h-4 mr-1" /> Export</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success/10"><CheckCircle className="w-4 h-4 text-success" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Sent</p><p className="text-xl font-bold">{stats.sent}</p></div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10"><Clock className="w-4 h-4 text-warning" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Pending</p><p className="text-xl font-bold">{stats.pending}</p></div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-destructive/10"><AlertTriangle className="w-4 h-4 text-destructive" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Failed</p><p className="text-xl font-bold">{stats.failed}</p></div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px] h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="ticket_created">Ticket Created</SelectItem>
            <SelectItem value="status_updated">Status Updated</SelectItem>
            <SelectItem value="ticket_resolved">Ticket Resolved</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="glass-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">Recipient</TableHead>
              <TableHead className="font-semibold">Subject</TableHead>
              <TableHead className="font-semibold">Type</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Time</TableHead>
              <TableHead className="font-semibold text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(email => (
              <TableRow key={email.id} className="hover:bg-muted/50 transition-colors">
                <TableCell className="text-sm">{email.to}</TableCell>
                <TableCell className="text-sm font-medium max-w-[250px] truncate">{email.subject}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-[10px] capitalize">{email.type.replace(/_/g, " ")}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-[10px] ${email.status === "sent" ? "status-resolved" : email.status === "pending" ? "status-in-progress" : "priority-high"}`}>
                    {email.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {format(new Date(email.sentAt), "MMM dd, HH:mm")}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => resend(email.id)}>
                    <Send className="w-3 h-3 mr-1" /> Resend
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
