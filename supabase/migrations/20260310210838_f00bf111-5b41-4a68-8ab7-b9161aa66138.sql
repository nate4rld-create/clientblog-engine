
-- Timestamp update function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- User roles
CREATE TYPE public.app_role AS ENUM ('admin', 'team_member', 'client_viewer');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'admin',
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile + admin role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Workspaces
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can manage workspaces" ON public.workspaces FOR ALL USING (auth.uid() = owner_id);

CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON public.workspaces FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Clients
CREATE TYPE public.client_status AS ENUM ('active', 'paused', 'approval_required', 'integration_error', 'archived');

CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  business_name TEXT NOT NULL,
  website_url TEXT,
  primary_contact TEXT,
  niche TEXT,
  target_locations TEXT[],
  target_services TEXT[],
  target_keywords TEXT[],
  internal_notes TEXT,
  publishing_frequency TEXT DEFAULT 'daily',
  preferred_publish_time TIME DEFAULT '09:00',
  timezone TEXT DEFAULT 'UTC',
  status client_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage clients in their workspaces" ON public.clients FOR ALL
  USING (workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid()));

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Client Brand Profiles
CREATE TABLE public.client_brand_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL UNIQUE,
  tone_of_voice TEXT,
  writing_style TEXT,
  reading_level TEXT DEFAULT 'general',
  point_of_view TEXT DEFAULT 'third_person',
  words_to_use TEXT[],
  words_to_avoid TEXT[],
  cta_style TEXT,
  audience_persona TEXT,
  location_relevance TEXT,
  internal_linking_prefs TEXT,
  competitor_notes TEXT,
  author_persona TEXT,
  eeat_notes TEXT,
  formatting_prefs TEXT,
  faq_preference BOOLEAN DEFAULT true,
  desired_article_length INTEGER DEFAULT 1500,
  seo_intensity TEXT DEFAULT 'moderate',
  originality_guidance TEXT,
  compliance_notes TEXT,
  brand_voice_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.client_brand_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage brand profiles" ON public.client_brand_profiles FOR ALL
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

CREATE TRIGGER update_brand_profiles_updated_at BEFORE UPDATE ON public.client_brand_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Client Integrations
CREATE TYPE public.platform_type AS ENUM ('wordpress', 'webflow', 'shopify', 'rest_api', 'manual');

CREATE TABLE public.client_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  platform platform_type NOT NULL DEFAULT 'wordpress',
  site_url TEXT,
  api_endpoint TEXT,
  encrypted_credentials JSONB DEFAULT '{}',
  collection_id TEXT,
  publish_status_mapping JSONB DEFAULT '{}',
  category_mapping JSONB DEFAULT '{}',
  author_mapping JSONB DEFAULT '{}',
  connection_status TEXT DEFAULT 'not_configured',
  last_successful_publish TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.client_integrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage integrations" ON public.client_integrations FOR ALL
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

CREATE TRIGGER update_integrations_updated_at BEFORE UPDATE ON public.client_integrations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Blog Posts
CREATE TYPE public.post_status AS ENUM ('queued', 'generating', 'draft', 'pending_approval', 'approved', 'scheduled', 'publishing', 'published', 'failed', 'archived');

CREATE TABLE public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  slug TEXT,
  meta_title TEXT,
  meta_description TEXT,
  excerpt TEXT,
  body TEXT,
  faq_section JSONB,
  cta_section TEXT,
  featured_image_prompt TEXT,
  featured_image_url TEXT,
  categories TEXT[],
  tags TEXT[],
  internal_link_suggestions TEXT[],
  status post_status NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_url TEXT,
  platform_post_id TEXT,
  approval_status TEXT DEFAULT 'none',
  approved_by UUID REFERENCES auth.users(id),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage blog posts" ON public.blog_posts FOR ALL
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Publish Logs
CREATE TABLE public.publish_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_post_id UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL,
  response_data JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.publish_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view publish logs" ON public.publish_logs FOR SELECT
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

-- Topics Queue
CREATE TABLE public.topics_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  topic TEXT NOT NULL,
  keywords TEXT[],
  category TEXT,
  priority INTEGER DEFAULT 0,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.topics_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage topics" ON public.topics_queue FOR ALL
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

-- Approvals
CREATE TABLE public.approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_post_id UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage approvals" ON public.approvals FOR ALL
  USING (blog_post_id IN (SELECT id FROM public.blog_posts WHERE client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid()))));

CREATE TRIGGER update_approvals_updated_at BEFORE UPDATE ON public.approvals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  type TEXT DEFAULT 'info',
  read BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- Content Strategy
CREATE TABLE public.client_content_strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL UNIQUE,
  primary_categories TEXT[],
  supporting_categories TEXT[],
  keyword_clusters JSONB DEFAULT '[]',
  content_pillars TEXT[],
  local_seo_targets TEXT[],
  service_page_topics TEXT[],
  seasonal_topics TEXT[],
  excluded_topics TEXT[],
  competitor_opportunities TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.client_content_strategies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage content strategies" ON public.client_content_strategies FOR ALL
  USING (client_id IN (SELECT id FROM public.clients WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())));

CREATE TRIGGER update_content_strategies_updated_at BEFORE UPDATE ON public.client_content_strategies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS for user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
