import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mail, Search, Loader2, Inbox, Code, Eye } from "lucide-react";
import { format } from "date-fns";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function EmailSandbox() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: emails = [], isLoading, refetch } = useQuery({
    queryKey: ["simulated-emails"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("simulated_emails")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = emails.filter(
    (e) =>
      !search ||
      e.subject.toLowerCase().includes(search.toLowerCase()) ||
      e.recipient_email.toLowerCase().includes(search.toLowerCase()),
  );

  const selected = filtered.find((e) => e.id === selectedId) || filtered[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Mail className="w-6 h-6 text-primary" /> Email Sandbox
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Local email-simulation mode. Every "sent" email is logged here — no real provider needed.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[380px,1fr] gap-4">
        {/* List */}
        <Card className="flex flex-col h-[calc(100vh-220px)]">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-1.5">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search subject or recipient..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
              />
            </div>
          </CardHeader>
          <ScrollArea className="flex-1">
            <CardContent className="space-y-1 pt-0">
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted-foreground">
                  <Inbox className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  No emails yet. Update a ticket's status to trigger one.
                </div>
              ) : (
                filtered.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => setSelectedId(e.id)}
                    className={`w-full text-left rounded-md border p-3 transition ${
                      selected?.id === e.id
                        ? "border-primary/40 bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px]">
                        {e.template_name}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {format(new Date(e.created_at), "MMM d, HH:mm")}
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate">{e.subject}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      To: {e.recipient_email}
                    </p>
                  </button>
                ))
              )}
            </CardContent>
          </ScrollArea>
        </Card>

        {/* Detail */}
        <Card className="h-[calc(100vh-220px)] overflow-hidden">
          {selected ? (
            <>
              <CardHeader className="border-b">
                <CardTitle className="text-base">{selected.subject}</CardTitle>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                  <span>To: <strong className="text-foreground">{selected.recipient_email}</strong></span>
                  <span>•</span>
                  <span>{format(new Date(selected.created_at), "PPpp")}</span>
                  <span>•</span>
                  <Badge variant="outline" className="text-[10px]">{selected.template_name}</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0 h-[calc(100%-90px)]">
                <Tabs defaultValue="preview" className="h-full flex flex-col">
                  <TabsList className="m-3 w-fit">
                    <TabsTrigger value="preview" className="text-xs">
                      <Eye className="w-3 h-3 mr-1" /> Preview
                    </TabsTrigger>
                    <TabsTrigger value="text" className="text-xs">Plain text</TabsTrigger>
                    <TabsTrigger value="html" className="text-xs">
                      <Code className="w-3 h-3 mr-1" /> HTML
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="preview" className="flex-1 m-0 overflow-auto">
                    <iframe
                      title="Email preview"
                      srcDoc={selected.body_html}
                      className="w-full h-full border-0 bg-background"
                    />
                  </TabsContent>
                  <TabsContent value="text" className="flex-1 m-0 overflow-auto">
                    <pre className="p-4 text-xs whitespace-pre-wrap font-mono">{selected.body_text}</pre>
                  </TabsContent>
                  <TabsContent value="html" className="flex-1 m-0 overflow-auto">
                    <pre className="p-4 text-xs whitespace-pre-wrap font-mono text-muted-foreground">
                      {selected.body_html}
                    </pre>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Select an email to preview
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
