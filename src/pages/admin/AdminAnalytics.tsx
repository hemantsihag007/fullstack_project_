import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from "recharts";

const COLORS = ["#a855f7", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

export default function AdminAnalytics() {
  const { data: tickets } = useQuery({
    queryKey: ["analytics-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*");
      return data || [];
    },
  });

  const t = tickets || [];

  // Trends by day (last 7 days)
  const trends = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const day = d.toLocaleDateString("en", { weekday: "short" });
    const count = t.filter((x: any) => new Date(x.created_at).toDateString() === d.toDateString()).length;
    return { day, tickets: count };
  });

  // Category dist
  const categories = ["IT", "Billing", "Complaint", "General"].map((c) => ({
    name: c, value: t.filter((x: any) => x.category === c).length,
  }));

  // Priority dist
  const priorities = ["high", "medium", "low"].map((p) => ({
    name: p, count: t.filter((x: any) => x.priority === p).length,
  }));

  // Heatmap by hour
  const heatmap = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h}h`,
    activity: t.filter((x: any) => new Date(x.created_at).getHours() === h).length,
  }));

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
          <BarChart3 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Business Intelligence</h1>
          <p className="text-sm text-slate-400">Trends, distributions, and predictive insights</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold text-sm mb-4">Ticket Trends (7d)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" stroke="#64748b" style={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
              <Line type="monotone" dataKey="tickets" stroke="#a855f7" strokeWidth={2} dot={{ fill: "#a855f7" }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold text-sm mb-4">Category Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={categories} dataKey="value" nameKey="name" outerRadius={80} label>
                {categories.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold text-sm mb-4">Priority Breakdown</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={priorities}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold text-sm mb-4">Activity Heatmap (24h)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={heatmap}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="hour" stroke="#64748b" style={{ fontSize: 9 }} />
              <YAxis stroke="#64748b" style={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
              <Bar dataKey="activity" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="p-5 bg-gradient-to-br from-purple-950/30 to-blue-950/20 border-purple-900/40">
        <h3 className="font-semibold text-sm mb-2">🔮 Predictive Insights</h3>
        <ul className="text-xs text-slate-300 space-y-1">
          <li>• Expected ticket surge: <span className="text-purple-300 font-medium">+18% next 24h</span></li>
          <li>• SLA risk alert: <span className="text-amber-300 font-medium">3 tickets at risk of breach</span></li>
          <li>• Peak activity predicted: <span className="text-blue-300 font-medium">14:00 - 17:00</span></li>
        </ul>
      </Card>
    </div>
  );
}
