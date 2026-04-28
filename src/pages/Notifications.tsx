import { useNotifications } from "@/hooks/useNotifications";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

export default function NotificationsPage() {
  const { notifications, isLoading, markAsRead, markAllAsRead, unreadCount } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="space-y-4 animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground text-sm">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllAsRead.mutate()}>
            <CheckCheck className="w-4 h-4 mr-1" /> Mark All Read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n.id} className={`glass-card cursor-pointer transition-colors hover:bg-muted/50 ${!n.is_read ? "border-primary/30 bg-primary/5" : ""}`}
              onClick={() => { markAsRead.mutate(n.id); if (n.link) navigate(n.link); }}>
              <CardContent className="p-4 flex items-start gap-3">
                <div className={`p-2 rounded-lg ${!n.is_read ? "bg-primary/10" : "bg-muted"}`}>
                  <Bell className={`w-4 h-4 ${!n.is_read ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{n.title}</p>
                    {!n.is_read && <Badge className="bg-primary h-2 w-2 p-0 rounded-full" />}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{format(new Date(n.created_at), "MMM dd, yyyy 'at' HH:mm")}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          {notifications.length === 0 && (
            <Card className="glass-card"><CardContent className="p-8 text-center text-muted-foreground">No notifications yet</CardContent></Card>
          )}
        </div>
      )}
    </div>
  );
}
