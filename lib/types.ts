export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FounderProfile {
  id: string;
  orgId: string;
  role?: string;
  workHours?: string;
  reminderStrictness?: string;
  priorities: string[];
  languagePreference: string;
  businessOneLiner?: string;
  businessDescription?: string;
  differentiation?: string;
  mission?: string;
  whatsappNumber?: string;
  demoSteps?: string;
  deploymentTime?: string;
  paymentMethods: string[];
  supportPolicy?: string;
  idealPartners?: string;
  partnerOffer?: string;
  threeYearGoal?: string;
  memoryVault?: string;
  mainSiteUrl?: string;
  bookDemoUrl?: string;
  onboardingCompleted: boolean;
  understandingApproved: boolean;
}

export interface Product {
  id: string;
  founderProfileId: string;
  name: string;
  targetUser?: string;
  problems: string[];
  features: string[];
  priceRange?: string;
  doNotPromise: string[];
}

export interface Lead {
  id: string;
  orgId: string;
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  source?: string;
  stage: 'new' | 'interested' | 'demo' | 'negotiating' | 'won' | 'lost';
  notes?: string;
  nextAction?: string;
  nextActionAt?: Date;
  lastContact?: Date;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface ChatMessage {
  id: string;
  orgId: string;
  sender: 'user' | 'agent';
  channel: 'dashboard' | 'telegram' | 'whatsapp';
  content: string;
  metadata?: Record<string, any>;
  actions?: AgentAction[];
  createdAt: Date;
  createdBy?: string;
}

export interface AgentAction {
  type: 'approve' | 'edit' | 'skip' | 'send';
  label: string;
  approvalId?: string;
  payload?: Record<string, any>;
}

export interface AgentOutput {
  best: string;
  variants?: string[];
  hooks?: string[];
  ctas?: string[];
  next_actions?: string[];
  approvals_needed?: ApprovalRequest[];
  image_plan?: ImagePlan;
  context_used?: string[];
}

export interface ApprovalRequest {
  type: 'fb_post' | 'whatsapp_followup' | 'telegram_message' | 'email';
  payload: Record<string, any>;
  channel?: string;
}

export interface ImagePlan {
  headline: string;
  bullets: string[];
  cta: string;
  productName?: string;
  footer?: string;
}

export interface BrandAsset {
  id: string;
  orgId: string;
  type: 'product' | 'offer' | 'audience' | 'tone' | 'rules' | 'proof' | 'faq' | 'examples';
  title: string;
  content: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface Generation {
  id: string;
  orgId: string;
  type: string;
  prompt?: string;
  output: AgentOutput;
  provider?: string;
  model?: string;
  approved: boolean;
  campaignId?: string;
  createdAt: Date;
  createdBy: string;
}

export interface Campaign {
  id: string;
  orgId: string;
  name: string;
  description?: string;
  status: 'draft' | 'approved' | 'posted';
  postedLink?: string;
  assets?: Record<string, any>;
  generations: string[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface Approval {
  id: string;
  orgId: string;
  type: string;
  payload: Record<string, any>;
  status: 'pending' | 'approved' | 'rejected';
  channel?: string;
  createdAt: Date;
  approvedAt?: Date;
  approvedBy?: string;
}

export interface Routine {
  id: string;
  orgId: string;
  type: 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
  config: RoutineConfig;
  lastRunAt?: Date;
  nextRunAt?: Date;
}

export interface RoutineConfig {
  postsPerWeek?: number;
  partnerOutreachPerWeek?: number;
  followupsPerDay?: number;
  runTime?: string;
}

export interface Reminder {
  id: string;
  orgId: string;
  title: string;
  description?: string;
  dueAt?: Date;
  status: 'pending' | 'completed' | 'dismissed';
  priority: 'low' | 'medium' | 'high';
  source: 'manual' | 'agent' | 'routine';
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface IntegrationSettings {
  id: string;
  orgId: string;
  providerStrategy: 'openai' | 'anthropic' | 'local' | 'auto' | 'dual-check';
  openaiKeyEnc?: string;
  anthropicKeyEnc?: string;
  localLlmUrl?: string;
  localLlmKeyEnc?: string;
  selectedModel?: string;
}

export interface ChannelSettings {
  id: string;
  orgId: string;
  telegramBotTokenEnc?: string;
  telegramWebhookSecret?: string;
  whatsappEnabled: boolean;
  whatsappPhoneNumberId?: string;
  whatsappWabaId?: string;
  whatsappVerifyToken?: string;
  whatsappAppSecretEnc?: string;
  facebookPageId?: string;
  facebookPageTokenEnc?: string;
  facebookConnected: boolean;
}

export interface WhatsAppTemplate {
  id: string;
  orgId: string;
  name: string;
  language: string;
  placeholders: string[];
  category?: string;
  status: string;
}

export interface OnboardingData {
  step1: {
    role: string;
    workHours: string;
    reminderStrictness: string;
    priorities: string[];
    languagePreference: string;
  };
  step2: {
    businessOneLiner: string;
    businessDescription: string;
    differentiation: string;
    mission: string;
  };
  step3: {
    products: Array<{
      name: string;
      targetUser: string;
      problems: string[];
      features: string[];
      priceRange: string;
      doNotPromise: string[];
    }>;
  };
  step4: {
    whatsappNumber: string;
    demoSteps: string;
    deploymentTime: string;
    paymentMethods: string[];
    supportPolicy: string;
  };
  step5: {
    idealPartners: string;
    partnerOffer: string;
    threeYearGoal: string;
  };
  step6: {
    memoryVault: string;
  };
}

export type ProviderType = 'openai' | 'anthropic' | 'local';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  provider: ProviderType;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
