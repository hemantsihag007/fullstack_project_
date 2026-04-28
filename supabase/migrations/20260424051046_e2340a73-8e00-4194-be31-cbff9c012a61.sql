-- Create table to simulate email delivery during local/dev testing
CREATE TABLE public.simulated_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email text NOT NULL,
  recipient_user_id uuid,
  subject text NOT NULL,
  body_html text NOT NULL,
  body_text text NOT NULL,
  template_name text NOT NULL DEFAULT 'ticket-resolved',
  ticket_id uuid,
  ticket_snapshot jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_simulated_emails_created_at ON public.simulated_emails (created_at DESC);
CREATE INDEX idx_simulated_emails_recipient_user_id ON public.simulated_emails (recipient_user_id);
CREATE INDEX idx_simulated_emails_ticket_id ON public.simulated_emails (ticket_id);

ALTER TABLE public.simulated_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all simulated emails"
  ON public.simulated_emails FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Agents can view all simulated emails"
  ON public.simulated_emails FOR SELECT
  USING (public.has_role(auth.uid(), 'support_agent'::public.app_role));

CREATE POLICY "Users can view own simulated emails"
  ON public.simulated_emails FOR SELECT
  USING (auth.uid() = recipient_user_id);

CREATE POLICY "Authenticated can insert simulated emails"
  ON public.simulated_emails FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);