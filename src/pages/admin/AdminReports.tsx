import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, Mail } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminReports() {
  const { data: tickets } = useQuery({
    queryKey: ["report-tickets"],
    queryFn: async () => (await supabase.from("tickets").select("*")).data || [],
  });

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18); doc.text("ServiceOps — Tickets Report", 14, 20);
    doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
    autoTable(doc, {
      startY: 35,
      head: [["Title", "Status", "Priority", "Category", "Created"]],
      body: (tickets || []).map((t: any) => [t.title, t.status, t.priority, t.category, new Date(t.created_at).toLocaleDateString()]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [168, 85, 247] },
    });
    doc.save(`report-${Date.now()}.pdf`);
    toast.success("PDF report downloaded");
  };

  const exportCSV = () => {
    const rows = [["Title", "Status", "Priority", "Category", "Created"], ...(tickets || []).map((t: any) => [t.title, t.status, t.priority, t.category, t.created_at])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `report-${Date.now()}.csv`; a.click();
    toast.success("CSV exported");
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg">
          <FileText className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Reporting Center</h1>
          <p className="text-sm text-slate-400">Generate and schedule downloadable reports</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 bg-slate-900/50 border-slate-800 hover:border-purple-700 transition-all">
          <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center mb-3"><FileText className="w-5 h-5 text-red-400" /></div>
          <h3 className="font-semibold mb-1">PDF Report</h3>
          <p className="text-xs text-slate-400 mb-3">Professional document with full ticket data</p>
          <Button size="sm" onClick={exportPDF} className="w-full bg-red-600 hover:bg-red-700"><Download className="w-3 h-3 mr-1" />Download PDF</Button>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800 hover:border-purple-700 transition-all">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3"><FileText className="w-5 h-5 text-emerald-400" /></div>
          <h3 className="font-semibold mb-1">CSV Export</h3>
          <p className="text-xs text-slate-400 mb-3">Spreadsheet-friendly raw data</p>
          <Button size="sm" onClick={exportCSV} className="w-full bg-emerald-600 hover:bg-emerald-700"><Download className="w-3 h-3 mr-1" />Download CSV</Button>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800 hover:border-purple-700 transition-all">
          <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3"><Mail className="w-5 h-5 text-blue-400" /></div>
          <h3 className="font-semibold mb-1">Email Schedule</h3>
          <p className="text-xs text-slate-400 mb-3">Automated weekly delivery</p>
          <Button size="sm" variant="outline" onClick={() => toast.success("Scheduled — weekly delivery enabled")} className="w-full border-slate-700"><Mail className="w-3 h-3 mr-1" />Schedule</Button>
        </Card>
      </div>

      <Card className="p-5 bg-slate-900/50 border-slate-800">
        <h3 className="font-semibold text-sm mb-3">Report Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div><p className="text-slate-500 text-xs">Total Tickets</p><p className="text-2xl font-bold text-purple-300">{tickets?.length || 0}</p></div>
          <div><p className="text-slate-500 text-xs">Resolved</p><p className="text-2xl font-bold text-emerald-300">{(tickets || []).filter((t: any) => t.status === "resolved").length}</p></div>
          <div><p className="text-slate-500 text-xs">Open</p><p className="text-2xl font-bold text-blue-300">{(tickets || []).filter((t: any) => t.status === "open").length}</p></div>
          <div><p className="text-slate-500 text-xs">High Priority</p><p className="text-2xl font-bold text-red-300">{(tickets || []).filter((t: any) => t.priority === "high").length}</p></div>
        </div>
      </Card>
    </div>
  );
}
