import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Flag } from "lucide-react";
import { toast } from "sonner";

export default function AdminUsers() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const [profiles, roles, tickets] = await Promise.all([
        supabase.from("profiles").select("*"),
        supabase.from("user_roles").select("*"),
        supabase.from("tickets").select("created_by"),
      ]);
      return { profiles: profiles.data || [], roles: roles.data || [], tickets: tickets.data || [] };
    },
  });

  const updateRole = async (userId: string, newRole: string) => {
    await supabase.from("user_roles").delete().eq("user_id", userId);
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: newRole as any });
    if (error) toast.error(error.message);
    else { toast.success("Role updated"); qc.invalidateQueries({ queryKey: ["admin-users"] }); }
  };

  const users = (data?.profiles || []).map((p: any) => {
    const userRoles = (data?.roles || []).filter((r: any) => r.user_id === p.user_id).map((r: any) => r.role);
    const ticketCount = (data?.tickets || []).filter((t: any) => t.created_by === p.user_id).length;
    return { ...p, role: userRoles[0] || "user", ticketCount };
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg">
          <Users className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-sm text-slate-400">{users.length} total users</p>
        </div>
      </div>

      <Card className="p-5 bg-slate-900/50 border-slate-800">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800">
              <TableHead className="text-slate-400">Name</TableHead>
              <TableHead className="text-slate-400">Phone</TableHead>
              <TableHead className="text-slate-400">Tickets</TableHead>
              <TableHead className="text-slate-400">Role</TableHead>
              <TableHead className="text-slate-400">Joined</TableHead>
              <TableHead className="text-slate-400">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u: any) => (
              <TableRow key={u.user_id} className="border-slate-800">
                <TableCell className="font-medium">{u.full_name || "—"}</TableCell>
                <TableCell className="text-slate-400">{u.phone || "—"}</TableCell>
                <TableCell><Badge variant="outline" className="bg-slate-800 border-slate-700">{u.ticketCount}</Badge></TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => updateRole(u.user_id, v)}>
                    <SelectTrigger className="w-32 h-8 bg-slate-800 border-slate-700 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="support_agent">Agent</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-slate-400 text-xs">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Button size="sm" variant="ghost" className="h-7 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10">
                    <Flag className="w-3 h-3 mr-1" />Flag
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
