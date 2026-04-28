import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { HelpCircle, MessageSquare, Mail, BookOpen, ExternalLink, ChevronDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const faqs = [
  { q: "How do I create a new ticket?", a: "Navigate to the Tickets page and click 'New Ticket'. Fill in the title, description, category, and priority, then submit." },
  { q: "How long will it take for my ticket to be resolved?", a: "Resolution time depends on the priority. High priority tickets have a 4-hour SLA, Medium 12 hours, and Low 24 hours." },
  { q: "Can I attach files to my ticket?", a: "Yes! When creating or viewing a ticket, you can attach images, PDFs, and documents up to 10MB each." },
  { q: "How do I track my ticket status?", a: "Go to the Tickets page to see all your tickets with their current status. Click on any ticket to see detailed progress." },
  { q: "Who can see my tickets?", a: "Only you and assigned support agents/admins can view your tickets. Your data is private and secure." },
  { q: "How do I change my password?", a: "Go to the Profile page from the user menu and use the password change option." },
];

export default function HelpPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = () => {
    if (!subject || !message) {
      toast.error("Please fill in all fields");
      return;
    }
    toast.success("Your message has been sent! We'll get back to you soon.");
    setSubject("");
    setMessage("");
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div className="text-center">
        <div className="inline-flex p-3 rounded-full bg-primary/10 mb-4">
          <HelpCircle className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Help & Support</h1>
        <p className="text-muted-foreground">Get help with ServiceOps Lite</p>
      </div>

      {/* Quick Links */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass-card hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href = "/knowledge-base"}>
          <CardContent className="pt-6 text-center">
            <BookOpen className="h-8 w-8 text-primary mx-auto mb-2" />
            <h3 className="font-medium">Knowledge Base</h3>
            <p className="text-xs text-muted-foreground mt-1">Browse guides and articles</p>
          </CardContent>
        </Card>
        <Card className="glass-card hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.location.href = "/tickets"}>
          <CardContent className="pt-6 text-center">
            <MessageSquare className="h-8 w-8 text-primary mx-auto mb-2" />
            <h3 className="font-medium">Submit a Ticket</h3>
            <p className="text-xs text-muted-foreground mt-1">Get personalized support</p>
          </CardContent>
        </Card>
        <Card className="glass-card hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <Mail className="h-8 w-8 text-primary mx-auto mb-2" />
            <h3 className="font-medium">Email Us</h3>
            <p className="text-xs text-muted-foreground mt-1">support@serviceops.lite</p>
          </CardContent>
        </Card>
      </div>

      {/* FAQ */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Frequently Asked Questions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {faqs.map((faq, i) => (
            <Collapsible key={i}>
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 rounded-lg hover:bg-accent/50 transition-colors text-left">
                <span className="text-sm font-medium">{faq.q}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 ml-2" />
              </CollapsibleTrigger>
              <CollapsibleContent className="px-3 pb-3">
                <p className="text-sm text-muted-foreground pl-0">{faq.a}</p>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </CardContent>
      </Card>

      {/* Contact Form */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Contact Support</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Textarea placeholder="Describe your issue..." rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button onClick={handleSubmit}>
            <Mail className="h-4 w-4 mr-2" />
            Send Message
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
