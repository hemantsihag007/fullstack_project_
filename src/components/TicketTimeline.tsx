import { CheckCircle, Circle, Clock, AlertTriangle, ArrowRight } from "lucide-react";
import { format } from "date-fns";

interface TimelineStep {
  label: string;
  status: "completed" | "active" | "pending";
  time?: string;
  icon: React.ReactNode;
}

interface Props {
  ticket: {
    status: string;
    created_at: string;
    updated_at: string;
    resolved_at?: string | null;
    assigned_agent?: string | null;
    sla_deadline?: string | null;
  };
}

export default function TicketTimeline({ ticket }: Props) {
  const statusOrder = ["open", "in_progress", "resolved", "closed"];
  const currentIdx = statusOrder.indexOf(ticket.status);

  const steps: TimelineStep[] = [
    {
      label: "Request Received",
      status: "completed",
      time: format(new Date(ticket.created_at), "MMM dd, HH:mm"),
      icon: <CheckCircle className="w-4 h-4" />,
    },
    {
      label: "Team Assigned",
      status: currentIdx >= 1 ? "completed" : ticket.assigned_agent ? "completed" : "pending",
      time: ticket.assigned_agent && currentIdx >= 1 ? format(new Date(ticket.updated_at), "MMM dd, HH:mm") : undefined,
      icon: currentIdx >= 1 || ticket.assigned_agent ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />,
    },
    {
      label: "In Progress",
      status: currentIdx >= 1 ? (currentIdx === 1 ? "active" : "completed") : "pending",
      icon: currentIdx >= 1 ? (currentIdx === 1 ? <Clock className="w-4 h-4 animate-pulse" /> : <CheckCircle className="w-4 h-4" />) : <Circle className="w-4 h-4" />,
    },
    {
      label: "Resolved",
      status: currentIdx >= 2 ? "completed" : "pending",
      time: ticket.resolved_at ? format(new Date(ticket.resolved_at), "MMM dd, HH:mm") : undefined,
      icon: currentIdx >= 2 ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />,
    },
    {
      label: "Closed",
      status: currentIdx >= 3 ? "completed" : "pending",
      icon: currentIdx >= 3 ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />,
    },
  ];

  const isOverdue = ticket.sla_deadline && new Date(ticket.sla_deadline) < new Date() && currentIdx < 2;

  return (
    <div className="space-y-1">
      {isOverdue && (
        <div className="flex items-center gap-2 text-destructive text-xs mb-3 p-2 rounded-lg bg-destructive/10 border border-destructive/20 animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5" /> SLA Deadline Exceeded
        </div>
      )}
      <div className="relative">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-start gap-3 relative">
            {/* Vertical line */}
            {i < steps.length - 1 && (
              <div className={`absolute left-[11px] top-7 w-0.5 h-[calc(100%-4px)] ${
                step.status === "completed" ? "bg-success" : "bg-border"
              }`} />
            )}
            {/* Icon */}
            <div className={`relative z-10 flex items-center justify-center w-6 h-6 rounded-full border-2 shrink-0 transition-all duration-500 ${
              step.status === "completed"
                ? "bg-success/10 border-success text-success"
                : step.status === "active"
                ? "bg-primary/10 border-primary text-primary animate-pulse"
                : "bg-muted border-border text-muted-foreground"
            }`}>
              {step.icon}
            </div>
            {/* Content */}
            <div className={`pb-6 ${i === steps.length - 1 ? "pb-0" : ""}`}>
              <p className={`text-sm font-medium ${
                step.status === "completed" ? "text-success" : step.status === "active" ? "text-primary" : "text-muted-foreground"
              }`}>
                {step.label}
              </p>
              {step.time && (
                <p className="text-[10px] text-muted-foreground mt-0.5">{step.time}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
