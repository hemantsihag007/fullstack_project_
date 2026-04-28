import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Zap, Plus, Trash2, Play, Pause, ArrowRight, Bell, UserPlus, Tag, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface Rule {
  id: string;
  name: string;
  condition: { field: string; operator: string; value: string };
  action: { type: string; value: string };
  enabled: boolean;
}

const DEFAULT_RULES: Rule[] = [
  { id: "1", name: "Billing → Finance Team", condition: { field: "category", operator: "equals", value: "Billing" }, action: { type: "assign", value: "Finance Agent" }, enabled: true },
  { id: "2", name: "High Priority → Notify Admin", condition: { field: "priority", operator: "equals", value: "high" }, action: { type: "notify", value: "admin" }, enabled: true },
  { id: "3", name: "IT Issues → Tech Support", condition: { field: "category", operator: "equals", value: "IT" }, action: { type: "assign", value: "Tech Support" }, enabled: true },
  { id: "4", name: "Complaints → Escalate", condition: { field: "category", operator: "equals", value: "Complaint" }, action: { type: "escalate", value: "Senior Manager" }, enabled: false },
];

export default function AutomationPage() {
  const [rules, setRules] = useState<Rule[]>(DEFAULT_RULES);
  const [open, setOpen] = useState(false);
  const [newRule, setNewRule] = useState<Rule>({
    id: "", name: "",
    condition: { field: "category", operator: "equals", value: "" },
    action: { type: "assign", value: "" },
    enabled: true,
  });

  const toggleRule = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
    toast.success("Rule updated");
  };

  const deleteRule = (id: string) => {
    setRules(rules.filter(r => r.id !== id));
    toast.success("Rule deleted");
  };

  const addRule = () => {
    if (!newRule.name || !newRule.condition.value || !newRule.action.value) {
      toast.error("Fill in all fields");
      return;
    }
    setRules([...rules, { ...newRule, id: Date.now().toString() }]);
    setOpen(false);
    setNewRule({ id: "", name: "", condition: { field: "category", operator: "equals", value: "" }, action: { type: "assign", value: "" }, enabled: true });
    toast.success("Automation rule created!");
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case "assign": return <UserPlus className="w-3.5 h-3.5" />;
      case "notify": return <Bell className="w-3.5 h-3.5" />;
      case "escalate": return <AlertTriangle className="w-3.5 h-3.5" />;
      default: return <Tag className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-primary/10"><Zap className="h-5 w-5 text-primary" /></div>
            <h1 className="text-2xl font-bold">Automation Rules</h1>
          </div>
          <p className="text-muted-foreground text-sm">Auto-assign, notify, and escalate tickets based on conditions</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> New Rule</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Automation Rule</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Rule Name</Label>
                <Input value={newRule.name} onChange={e => setNewRule({ ...newRule, name: e.target.value })} placeholder="e.g., Billing auto-assign" />
              </div>
              <div className="p-4 rounded-lg bg-muted/50 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">When</p>
                <div className="grid grid-cols-3 gap-2">
                  <Select value={newRule.condition.field} onValueChange={v => setNewRule({ ...newRule, condition: { ...newRule.condition, field: v } })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="category">Category</SelectItem>
                      <SelectItem value="priority">Priority</SelectItem>
                      <SelectItem value="status">Status</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={newRule.condition.operator} onValueChange={v => setNewRule({ ...newRule, condition: { ...newRule.condition, operator: v } })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="equals">Equals</SelectItem>
                      <SelectItem value="contains">Contains</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input className="h-8" value={newRule.condition.value} onChange={e => setNewRule({ ...newRule, condition: { ...newRule.condition, value: e.target.value } })} placeholder="Value" />
                </div>
              </div>
              <div className="p-4 rounded-lg bg-primary/5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Then</p>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={newRule.action.type} onValueChange={v => setNewRule({ ...newRule, action: { ...newRule.action, type: v } })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="assign">Assign to Agent</SelectItem>
                      <SelectItem value="notify">Notify</SelectItem>
                      <SelectItem value="escalate">Escalate</SelectItem>
                      <SelectItem value="tag">Add Tag</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input className="h-8" value={newRule.action.value} onChange={e => setNewRule({ ...newRule, action: { ...newRule.action, value: e.target.value } })} placeholder="Target" />
                </div>
              </div>
              <Button onClick={addRule} className="w-full">Create Rule</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success/10"><Play className="w-4 h-4 text-success" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Active Rules</p><p className="text-xl font-bold">{rules.filter(r => r.enabled).length}</p></div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-muted"><Pause className="w-4 h-4 text-muted-foreground" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Paused</p><p className="text-xl font-bold">{rules.filter(r => !r.enabled).length}</p></div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><Zap className="w-4 h-4 text-primary" /></div>
            <div><p className="text-[10px] text-muted-foreground uppercase">Total Rules</p><p className="text-xl font-bold">{rules.length}</p></div>
          </CardContent>
        </Card>
      </div>

      {/* Rules Table */}
      <Card className="glass-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">Rule</TableHead>
              <TableHead className="font-semibold">Condition</TableHead>
              <TableHead className="font-semibold">Action</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold text-right">Controls</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.map(rule => (
              <TableRow key={rule.id} className={`transition-colors ${!rule.enabled ? "opacity-50" : ""}`}>
                <TableCell className="font-medium text-sm">{rule.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs">
                    <Badge variant="outline" className="text-[10px]">{rule.condition.field}</Badge>
                    <span className="text-muted-foreground">{rule.condition.operator}</span>
                    <Badge className="text-[10px]">{rule.condition.value}</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs">
                    {getActionIcon(rule.action.type)}
                    <span className="capitalize">{rule.action.type}</span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground" />
                    <span className="font-medium">{rule.action.value}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Switch checked={rule.enabled} onCheckedChange={() => toggleRule(rule.id)} />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteRule(rule.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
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
