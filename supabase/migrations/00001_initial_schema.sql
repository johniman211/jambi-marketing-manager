-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization members
CREATE TABLE IF NOT EXISTS org_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT DEFAULT 'member',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, user_id)
);

-- Founder profiles
CREATE TABLE IF NOT EXISTS founder_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT,
  work_hours TEXT,
  reminder_strictness TEXT,
  priorities TEXT[],
  language_preference TEXT DEFAULT 'en',
  business_one_liner TEXT,
  business_description TEXT,
  differentiation TEXT,
  mission TEXT,
  whatsapp_number TEXT,
  demo_steps TEXT,
  deployment_time TEXT,
  payment_methods TEXT[],
  support_policy TEXT,
  ideal_partners TEXT,
  partner_offer TEXT,
  three_year_goal TEXT,
  memory_vault TEXT,
  main_site_url TEXT DEFAULT 'https://jambisystems.com',
  book_demo_url TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  understanding_approved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  founder_profile_id UUID NOT NULL REFERENCES founder_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target_user TEXT,
  problems TEXT[],
  features TEXT[],
  price_range TEXT,
  do_not_promise TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Onboarding versions
CREATE TABLE IF NOT EXISTS onboarding_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  version INT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Brand assets (Truth Memory)
CREATE TABLE IF NOT EXISTS brand_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Experience memory with vector embeddings
CREATE TABLE IF NOT EXISTS experience_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(1536),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Create index for vector similarity search
CREATE INDEX IF NOT EXISTS experience_memory_embedding_idx ON experience_memory 
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  channel TEXT DEFAULT 'dashboard',
  content TEXT NOT NULL,
  metadata JSONB,
  actions JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

-- Leads
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  company TEXT,
  source TEXT,
  stage TEXT DEFAULT 'new',
  notes TEXT,
  next_action TEXT,
  next_action_at TIMESTAMPTZ,
  last_contact TIMESTAMPTZ,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'draft',
  posted_link TEXT,
  assets JSONB,
  generations UUID[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Generations
CREATE TABLE IF NOT EXISTS generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  prompt TEXT,
  output JSONB NOT NULL,
  provider TEXT,
  model TEXT,
  approved BOOLEAN DEFAULT FALSE,
  campaign_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Approvals
CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT DEFAULT 'pending',
  channel TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  approved_by UUID
);

-- Routines
CREATE TABLE IF NOT EXISTS routines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  config JSONB NOT NULL,
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, type)
);

-- Reminders
CREATE TABLE IF NOT EXISTS reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'medium',
  source TEXT DEFAULT 'manual',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- User channels (linking external accounts)
CREATE TABLE IF NOT EXISTS user_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  channel TEXT NOT NULL,
  external_id TEXT NOT NULL,
  metadata JSONB,
  linked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, channel, external_id)
);

-- Integration settings
CREATE TABLE IF NOT EXISTS integration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider_strategy TEXT DEFAULT 'auto',
  openai_key_enc TEXT,
  anthropic_key_enc TEXT,
  local_llm_url TEXT,
  local_llm_key_enc TEXT,
  selected_model TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Channel settings
CREATE TABLE IF NOT EXISTS channel_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  telegram_bot_token_enc TEXT,
  telegram_webhook_secret TEXT,
  whatsapp_enabled BOOLEAN DEFAULT FALSE,
  whatsapp_phone_number_id TEXT,
  whatsapp_waba_id TEXT,
  whatsapp_verify_token TEXT,
  whatsapp_app_secret_enc TEXT,
  facebook_page_id TEXT,
  facebook_page_token_enc TEXT,
  facebook_connected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- WhatsApp templates
CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  language TEXT DEFAULT 'en',
  placeholders TEXT[],
  category TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, name)
);

-- Image templates
CREATE TABLE IF NOT EXISTS image_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  headline TEXT,
  bullets TEXT[],
  cta TEXT,
  product_name TEXT,
  footer TEXT,
  storage_path TEXT,
  preview_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE founder_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies: org members can access their org's data

-- Organizations: members can view their orgs
CREATE POLICY "org_member_select" ON organizations
  FOR SELECT USING (
    id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid())
  );

CREATE POLICY "org_member_update" ON organizations
  FOR UPDATE USING (
    id IN (SELECT org_id FROM org_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

-- Generic policy function for org-scoped tables (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION is_org_member(check_org_id UUID) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM org_members WHERE org_id = check_org_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to get user's org_ids (bypasses RLS)
CREATE OR REPLACE FUNCTION get_user_org_ids() RETURNS SETOF UUID AS $$
BEGIN
  RETURN QUERY SELECT org_id FROM org_members WHERE user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Org members: members can view their org's members (uses function to avoid recursion)
CREATE POLICY "org_members_select" ON org_members
  FOR SELECT USING (
    user_id = auth.uid() OR org_id IN (SELECT get_user_org_ids())
  );

CREATE POLICY "org_members_insert" ON org_members
  FOR INSERT WITH CHECK (
    -- Allow admins/owners to add members, or allow first member (org creator)
    EXISTS (
      SELECT 1 FROM org_members m 
      WHERE m.org_id = org_members.org_id 
      AND m.user_id = auth.uid() 
      AND m.role IN ('owner', 'admin')
    )
    OR NOT EXISTS (SELECT 1 FROM org_members m WHERE m.org_id = org_members.org_id)
  );

-- Founder profiles policies
CREATE POLICY "founder_profiles_select" ON founder_profiles
  FOR SELECT USING (is_org_member(org_id));
CREATE POLICY "founder_profiles_insert" ON founder_profiles
  FOR INSERT WITH CHECK (is_org_member(org_id));
CREATE POLICY "founder_profiles_update" ON founder_profiles
  FOR UPDATE USING (is_org_member(org_id));
CREATE POLICY "founder_profiles_delete" ON founder_profiles
  FOR DELETE USING (is_org_member(org_id));

-- Products policies
CREATE POLICY "products_select" ON products
  FOR SELECT USING (
    founder_profile_id IN (SELECT id FROM founder_profiles WHERE is_org_member(org_id))
  );
CREATE POLICY "products_insert" ON products
  FOR INSERT WITH CHECK (
    founder_profile_id IN (SELECT id FROM founder_profiles WHERE is_org_member(org_id))
  );
CREATE POLICY "products_update" ON products
  FOR UPDATE USING (
    founder_profile_id IN (SELECT id FROM founder_profiles WHERE is_org_member(org_id))
  );
CREATE POLICY "products_delete" ON products
  FOR DELETE USING (
    founder_profile_id IN (SELECT id FROM founder_profiles WHERE is_org_member(org_id))
  );

-- Onboarding versions policies
CREATE POLICY "onboarding_versions_select" ON onboarding_versions
  FOR SELECT USING (is_org_member(org_id));
CREATE POLICY "onboarding_versions_insert" ON onboarding_versions
  FOR INSERT WITH CHECK (is_org_member(org_id));

-- Brand assets policies
CREATE POLICY "brand_assets_all" ON brand_assets
  FOR ALL USING (is_org_member(org_id));

-- Experience memory policies
CREATE POLICY "experience_memory_all" ON experience_memory
  FOR ALL USING (is_org_member(org_id));

-- Chat messages policies
CREATE POLICY "chat_messages_all" ON chat_messages
  FOR ALL USING (is_org_member(org_id));

-- Leads policies
CREATE POLICY "leads_all" ON leads
  FOR ALL USING (is_org_member(org_id));

-- Campaigns policies
CREATE POLICY "campaigns_all" ON campaigns
  FOR ALL USING (is_org_member(org_id));

-- Generations policies
CREATE POLICY "generations_all" ON generations
  FOR ALL USING (is_org_member(org_id));

-- Approvals policies
CREATE POLICY "approvals_all" ON approvals
  FOR ALL USING (is_org_member(org_id));

-- Routines policies
CREATE POLICY "routines_all" ON routines
  FOR ALL USING (is_org_member(org_id));

-- Reminders policies
CREATE POLICY "reminders_all" ON reminders
  FOR ALL USING (is_org_member(org_id));

-- User channels policies
CREATE POLICY "user_channels_all" ON user_channels
  FOR ALL USING (is_org_member(org_id));

-- Integration settings policies
CREATE POLICY "integration_settings_all" ON integration_settings
  FOR ALL USING (is_org_member(org_id));

-- Channel settings policies
CREATE POLICY "channel_settings_all" ON channel_settings
  FOR ALL USING (is_org_member(org_id));

-- WhatsApp templates policies
CREATE POLICY "whatsapp_templates_all" ON whatsapp_templates
  FOR ALL USING (is_org_member(org_id));

-- Image templates policies
CREATE POLICY "image_templates_all" ON image_templates
  FOR ALL USING (is_org_member(org_id));

-- Function to search experience memory by vector similarity
CREATE OR REPLACE FUNCTION match_experience_memory(
  query_embedding vector(1536),
  match_threshold float,
  match_count int,
  filter_org_id uuid
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    experience_memory.id,
    experience_memory.content,
    experience_memory.metadata,
    1 - (experience_memory.embedding <=> query_embedding) as similarity
  FROM experience_memory
  WHERE experience_memory.org_id = filter_org_id
    AND 1 - (experience_memory.embedding <=> query_embedding) > match_threshold
  ORDER BY experience_memory.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Updated at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_founder_profiles_updated_at BEFORE UPDATE ON founder_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_brand_assets_updated_at BEFORE UPDATE ON brand_assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON campaigns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_routines_updated_at BEFORE UPDATE ON routines
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reminders_updated_at BEFORE UPDATE ON reminders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_integration_settings_updated_at BEFORE UPDATE ON integration_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_channel_settings_updated_at BEFORE UPDATE ON channel_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_whatsapp_templates_updated_at BEFORE UPDATE ON whatsapp_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_image_templates_updated_at BEFORE UPDATE ON image_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
