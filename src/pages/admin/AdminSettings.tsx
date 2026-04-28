import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Clock, Bell, Shield } from "lucide-react";
import { toast } from "sonner";

export default function AdminSettings() {
  const [slaHigh, setSlaHigh] = useState("60");
  const [slaMedium, setSlaMedium] = useState("240");
  const [slaLow, setSlaLow] = useState("1440");
  const [autoEscalate, setAutoEscalate] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 flex items-center justify-center shadow-lg">
          <Settings className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-sm text-slate-400">Configure SLA, escalation, and notifications</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-amber-400" />SLA Rules (minutes)</h3>
          <div className="space-y-3">
            <div><Label className="text-xs">High Priority</Label><Input type="number" value={slaHigh} onChange={(e) => setSlaHigh(e.target.value)} className="bg-slate-800 border-slate-700 mt-1" /></div>
            <div><Label className="text-xs">Medium Priority</Label><Input type="number" value={slaMedium} onChange={(e) => setSlaMedium(e.target.value)} className="bg-slate-800 border-slate-700 mt-1" /></div>
            <div><Label className="text-xs">Low Priority</Label><Input type="number" value={slaLow} onChange={(e) => setSlaLow(e.target.value)} className="bg-slate-800 border-slate-700 mt-1" /></div>
          </div>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800">
          <h3 className="font-semibold flex items-center gap-2 mb-4"><Shield className="w-4 h-4 text-purple-400" />Escalation Engine</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between"><Label className="text-xs">Auto-escalate on SLA breach</Label><Switch checked={autoEscalate} onCheckedChange={setAutoEscalate} /></div>
            <div className="flex items-center justify-between"><Label className="text-xs">Email notifications</Label><Switch checked={emailNotif} onCheckedChange={setEmailNotif} /></div>
            <div className="pt-2 text-[11px] text-slate-400">
              <p className="font-semibold text-slate-300 mb-1">Escalation Path:</p>
              <p>Agent → Supervisor → Admin → Super Admin</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 bg-slate-900/50 border-slate-800 lg:col-span-2">
          <h3 className="font-semibold flex items-center gap-2 mb-4"><Bell className="w-4 h-4 text-blue-400" />Categories & Priority Levels</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {["IT", "Billing", "Complaint", "General"].map((c) => <div key={c} className="p-2 bg-slate-800/60 rounded text-center text-xs">{c}</div>)}
          </div>
        </Card>
      </div>

      <Button onClick={() => toast.success("Settings saved")} className="bg-gradient-to-r from-purple-500 to-blue-500">Save Configuration</Button>
    </div>
  );
}
