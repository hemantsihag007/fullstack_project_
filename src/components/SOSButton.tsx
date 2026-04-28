import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/hooks/useActivityLog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Loader2, MapPin, Siren, Shield } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export default function SOSButton() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        toast.success("Location captured!");
      },
      () => {
        setLocating(false);
        toast.error("Could not get location");
      },
      { timeout: 10000 }
    );
  };

  const createSOS = useMutation({
    mutationFn: async () => {
      const locationStr = location ? `\n\n📍 Location: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}\nhttps://maps.google.com/?q=${location.lat},${location.lng}` : "";
      const { data, error } = await supabase.from("tickets").insert({
        title: "🚨 SOS EMERGENCY ALERT",
        description: `EMERGENCY REQUEST\n\n${details || "Immediate assistance required."}\n${locationStr}`,
        category: "General" as any,
        priority: "high" as any,
        created_by: user!.id,
        sla_deadline: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(),
      }).select().single();
      if (error) throw error;
      await logActivity("sos_emergency", "ticket", data.id, { type: "emergency", location });
      // Notify all admins
      const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "admin");
      if (admins?.length) {
        await supabase.from("notifications").insert(
          admins.map((a) => ({
            user_id: a.user_id,
            title: "🚨 SOS Emergency Alert",
            message: "A user triggered an SOS emergency alert. Immediate action required!",
            type: "emergency",
            link: `/tickets/${data.id}`,
          }))
        );
      }
      return data;
    },
    onSuccess: (data) => {
      toast.success("🚨 Emergency ticket created! Admins have been notified.");
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-tickets"] });
      setOpen(false);
      setDetails("");
      setLocation(null);
      navigate(`/tickets/${data.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <Button
        variant="destructive"
        size="lg"
        className="fixed bottom-6 right-6 z-50 h-16 w-16 rounded-full shadow-2xl animate-pulse hover:animate-none hover:scale-110 transition-transform"
        onClick={() => { setOpen(true); getLocation(); }}
      >
        <Siren className="w-7 h-7" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5 animate-pulse" /> SOS Emergency
            </DialogTitle>
            <DialogDescription>
              This will create a high-priority emergency ticket and notify all administrators immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-destructive" />
                {locating ? (
                  <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Getting location...</span>
                ) : location ? (
                  <span className="text-success">📍 Location captured: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                ) : (
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={getLocation}>Capture Location</Button>
                )}
              </div>
            </div>
            <Textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the emergency (optional)..."
              rows={3}
              maxLength={500}
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="w-3 h-3" /> All admins will be notified instantly
            </div>
            <Button
              variant="destructive"
              className="w-full text-base font-semibold h-12"
              onClick={() => createSOS.mutate()}
              disabled={createSOS.isPending}
            >
              {createSOS.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Siren className="w-5 h-5 mr-2" />}
              Send Emergency Alert
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
