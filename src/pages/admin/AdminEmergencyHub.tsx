import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Siren, MapPin, Clock, Users, ExternalLink, CheckCircle2, Navigation } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

// Fix Leaflet default icon paths
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

const emergencyIcon = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64," +
    btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42"><path d="M16 0C7.2 0 0 7.2 0 16c0 11 16 26 16 26s16-15 16-26C32 7.2 24.8 0 16 0z" fill="#dc2626"/><circle cx="16" cy="16" r="6" fill="white"/></svg>`),
  iconSize: [32, 42],
  iconAnchor: [16, 42],
  popupAnchor: [0, -42],
});

function parseLocation(description: string | null): { lat: number; lng: number } | null {
  if (!description) return null;
  const m = description.match(/Location:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/i);
  if (!m) return null;
  return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
}

export default function AdminEmergencyHub() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const { data: emergencies = [], isLoading } = useQuery({
    queryKey: ["emergencies"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .eq("priority", "high")
        .neq("status", "resolved")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 10000,
  });

  const withLoc = useMemo(() => {
    const fallbackBase = { lat: 28.6139, lng: 77.209 };
    return emergencies.map((e: any, i: number) => {
      const parsed = parseLocation(e.description);
      const lat = parsed?.lat ?? fallbackBase.lat + i * 0.05 - 0.1;
      const lng = parsed?.lng ?? fallbackBase.lng + i * 0.05 - 0.1;
      return { ...e, lat, lng, hasRealLocation: !!parsed };
    });
  }, [emergencies]);

  // Initialize map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [28.6139, 77.209],
      zoom: 11,
      scrollWheelZoom: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = [];
    };
  }, []);

  // Sync markers when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (withLoc.length === 0) return;

    const bounds: [number, number][] = [];
    withLoc.forEach((e: any) => {
      const marker = L.marker([e.lat, e.lng], { icon: emergencyIcon })
        .addTo(map)
        .bindPopup(
          `<div style="min-width:180px;font-size:12px"><b>${e.title}</b><br/><span style="color:#666">${e.category} • ${e.priority}</span><br/><span style="font-size:10px;color:#888">${e.hasRealLocation ? "📍 Real GPS" : "⚠️ Approximate"}</span><br/><a href="https://www.google.com/maps?q=${e.lat},${e.lng}" target="_blank" style="color:#2563eb">Open in Maps</a></div>`
        )
        .on("click", () => setSelectedId(e.id));
      markersRef.current.push(marker);
      bounds.push([e.lat, e.lng]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50] });
    }
  }, [withLoc]);

  const resolveMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("tickets")
        .update({ status: "resolved", resolved_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Emergency marked as resolved");
      qc.invalidateQueries({ queryKey: ["emergencies"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const dispatchMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tickets").update({ status: "in_progress" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Agent dispatched — status set to in-progress");
      qc.invalidateQueries({ queryKey: ["emergencies"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive text-destructive-foreground shadow-md animate-pulse">
          <Siren className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Emergency Response Hub</h1>
          <p className="text-sm text-muted-foreground">Real-time SOS tracking & dispatch</p>
        </div>
        <Badge className="ml-auto bg-destructive/15 text-destructive border-destructive/30 animate-pulse">
          {withLoc.length} ACTIVE
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden p-0 lg:col-span-2">
          <div ref={mapContainerRef} className="h-[560px] w-full" style={{ background: "#e5e7eb" }} />
        </Card>

        <div className="space-y-3">
          <Card className="border-destructive/30 bg-destructive/5 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Siren className="h-4 w-4 text-destructive" /> Active SOS Alerts
            </h3>
            <div className="max-h-[500px] space-y-2 overflow-y-auto pr-1">
              {isLoading && <p className="text-xs text-muted-foreground">Loading...</p>}
              {!isLoading && withLoc.length === 0 && (
                <p className="text-xs text-muted-foreground">No active emergencies right now.</p>
              )}
              {withLoc.map((e: any) => (
                <div
                  key={e.id}
                  className={`rounded-lg border p-3 transition cursor-pointer ${
                    selectedId === e.id ? "border-destructive bg-destructive/10" : "border-border bg-card"
                  }`}
                  onClick={() => {
                    setSelectedId(e.id);
                    mapRef.current?.setView([e.lat, e.lng], 14);
                  }}
                >
                  <p className="truncate text-xs font-semibold">{e.title}</p>
                  <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {e.lat.toFixed(4)}, {e.lng.toFixed(4)}
                    {!e.hasRealLocation && <span className="text-warning"> (approx)</span>}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {new Date(e.created_at).toLocaleString()}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    <Button
                      size="sm"
                      variant="default"
                      className="h-7 text-[10px]"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        dispatchMutation.mutate(e.id);
                      }}
                      disabled={dispatchMutation.isPending}
                    >
                      <Users className="mr-1 h-3 w-3" />
                      Dispatch
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[10px]" asChild>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        <Navigation className="mr-1 h-3 w-3" />
                        Route
                      </a>
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[10px]" asChild>
                      <a href={`/tickets/${e.id}`} onClick={(ev) => ev.stopPropagation()}>
                        <ExternalLink className="mr-1 h-3 w-3" />
                        Open
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 border-success/40 text-[10px] text-success hover:bg-success/10"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        resolveMutation.mutate(e.id);
                      }}
                      disabled={resolveMutation.isPending}
                    >
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
