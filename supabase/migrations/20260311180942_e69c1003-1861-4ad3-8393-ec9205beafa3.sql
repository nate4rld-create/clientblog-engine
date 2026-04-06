
ALTER TABLE public.clients 
  ADD COLUMN IF NOT EXISTS posts_per_week integer NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS generation_day integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS auto_approve boolean NOT NULL DEFAULT false;

-- Enable extensions for cron jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Allow service role to insert publish_logs (edge functions use service role)
CREATE POLICY "Service role can insert publish logs"
  ON public.publish_logs
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow service role to insert/update blog_posts
CREATE POLICY "Service role can manage blog posts"
  ON public.blog_posts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow service role to read/update clients
CREATE POLICY "Service role can read clients"
  ON public.clients
  FOR SELECT
  TO service_role
  USING (true);

-- Allow service role to read brand profiles
CREATE POLICY "Service role can read brand profiles"
  ON public.client_brand_profiles
  FOR SELECT
  TO service_role
  USING (true);

-- Allow service role to read/update topics
CREATE POLICY "Service role can manage topics"
  ON public.topics_queue
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Allow service role to read integrations
CREATE POLICY "Service role can read integrations"
  ON public.client_integrations
  FOR SELECT
  TO service_role
  USING (true);
