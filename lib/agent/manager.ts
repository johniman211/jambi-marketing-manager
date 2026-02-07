import { createServiceClient } from '@/lib/supabase/server';
import { callLLM, getProviderConfig } from '@/lib/providers';
import { retrieveMemory, formatMemoryForPrompt, storeExperienceMemory } from './memory';
import { SYSTEM_PROMPT, validateAgentOutput, enforceSimpleEnglish } from './policies';
import { FACEBOOK_SKILL, parseFacebookOutput } from './skills/facebook';
import { WHATSAPP_SKILL, parseWhatsAppOutput } from './skills/whatsapp';
import { TIKTOK_SKILL, parseTikTokOutput } from './skills/tiktok';
import { PARTNERSHIP_SKILL, parsePartnershipOutput } from './skills/partnership';
import type { AgentOutput, LLMMessage, ChatMessage, ApprovalRequest } from '@/lib/types';

export type SkillType = 'facebook' | 'whatsapp' | 'tiktok' | 'partnership' | 'offer' | 'ads' | 'calendar' | 'image_prompt' | 'general';

interface AgentRequest {
  orgId: string;
  userId: string;
  message: string;
  channel: 'dashboard' | 'telegram' | 'whatsapp';
  skill?: SkillType;
  leadId?: string;
  metadata?: Record<string, any>;
}

interface AgentResponse {
  content: string;
  output: AgentOutput;
  actions?: Array<{
    type: string;
    label: string;
    approvalId?: string;
    payload?: Record<string, any>;
  }>;
  contextUsed: string[];
  provider?: string;
  model?: string;
}

const SKILLS: Record<SkillType, any> = {
  facebook: FACEBOOK_SKILL,
  whatsapp: WHATSAPP_SKILL,
  tiktok: TIKTOK_SKILL,
  partnership: PARTNERSHIP_SKILL,
  offer: PARTNERSHIP_SKILL,
  ads: FACEBOOK_SKILL,
  calendar: null,
  image_prompt: null,
  general: null,
};

function detectSkill(message: string): SkillType {
  const lower = message.toLowerCase();
  
  if (lower.includes('facebook') || lower.includes('fb post')) return 'facebook';
  if (lower.includes('whatsapp') || lower.includes('follow-up') || lower.includes('followup')) return 'whatsapp';
  if (lower.includes('tiktok') || lower.includes('video script')) return 'tiktok';
  if (lower.includes('partner') || lower.includes('outreach')) return 'partnership';
  if (lower.includes('offer') || lower.includes('promotion') || lower.includes('discount')) return 'offer';
  if (lower.includes('ad ') || lower.includes('ads') || lower.includes('advertisement')) return 'ads';
  if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('plan')) return 'calendar';
  if (lower.includes('image') || lower.includes('picture') || lower.includes('graphic')) return 'image_prompt';
  
  return 'general';
}

function buildSystemPrompt(skill: SkillType, founderProfile: any): string {
  let prompt = SYSTEM_PROMPT;
  
  // Add skill-specific instructions
  const skillConfig = SKILLS[skill];
  if (skillConfig?.systemPrompt) {
    prompt += '\n\n' + skillConfig.systemPrompt;
  }
  
  // Add founder profile context
  if (founderProfile) {
    prompt += '\n\n=== FOUNDER PREFERENCES ===';
    if (founderProfile.work_hours) prompt += `\nWork hours: ${founderProfile.work_hours}`;
    if (founderProfile.reminder_strictness) prompt += `\nReminder preference: ${founderProfile.reminder_strictness}`;
    if (founderProfile.language_preference) prompt += `\nLanguage: ${founderProfile.language_preference}`;
    if (founderProfile.business_one_liner) prompt += `\nBusiness tagline: ${founderProfile.business_one_liner}`;
    if (founderProfile.whatsapp_number) prompt += `\nWhatsApp: ${founderProfile.whatsapp_number}`;
    if (founderProfile.main_site_url) prompt += `\nWebsite: ${founderProfile.main_site_url}`;
    if (founderProfile.book_demo_url) prompt += `\nDemo booking: ${founderProfile.book_demo_url}`;
  }
  
  return prompt;
}

function parseOutput(rawContent: string, skill: SkillType): AgentOutput {
  // Try to parse as JSON first
  const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        best: parsed.best || rawContent,
        variants: parsed.variants || [],
        hooks: parsed.hooks || [],
        ctas: parsed.ctas || [],
        next_actions: parsed.next_actions || [],
        approvals_needed: parsed.approvals_needed || [],
        image_plan: parsed.image_plan,
        context_used: parsed.context_used || [],
      };
    } catch {}
  }
  
  // Use skill-specific parser
  switch (skill) {
    case 'facebook':
    case 'ads':
      return parseFacebookOutput(rawContent);
    case 'whatsapp':
      return parseWhatsAppOutput(rawContent);
    case 'tiktok':
      return parseTikTokOutput(rawContent);
    case 'partnership':
    case 'offer':
      return parsePartnershipOutput(rawContent);
    default:
      return {
        best: rawContent,
        variants: [],
        hooks: [],
        ctas: [],
        next_actions: [],
      };
  }
}

export async function handleAgentMessage(request: AgentRequest): Promise<AgentResponse> {
  const supabase = createServiceClient();
  const { orgId, userId, message, channel, leadId, metadata } = request;
  
  // Store user message
  await supabase.from('chat_messages').insert({
    org_id: orgId,
    sender: 'user',
    channel,
    content: message,
    metadata,
    created_by: userId,
  });
  
  // Get founder profile
  const { data: founderProfile } = await supabase
    .from('founder_profiles')
    .select('*')
    .eq('org_id', orgId)
    .single();
  
  // Get integration settings
  const { data: settings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('org_id', orgId)
    .single();
  
  const providerConfig = getProviderConfig(settings);
  
  // Detect skill from message
  const skill = request.skill || detectSkill(message);
  
  // Retrieve relevant memory
  const memory = await retrieveMemory(orgId, message, {
    includeLeadContext: leadId,
    maxResults: 5,
  });
  
  // Build messages for LLM
  const systemPrompt = buildSystemPrompt(skill, founderProfile);
  const memoryContext = formatMemoryForPrompt(memory);
  
  const messages: LLMMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `CONTEXT:\n${memoryContext}\n\nUSER REQUEST:\n${message}\n\nRespond with JSON format as specified.` },
  ];
  
  // Get recent chat history for context
  const { data: recentMessages } = await supabase
    .from('chat_messages')
    .select('sender, content')
    .eq('org_id', orgId)
    .eq('channel', channel)
    .order('created_at', { ascending: false })
    .limit(6);
  
  if (recentMessages && recentMessages.length > 1) {
    const historyMessages: LLMMessage[] = recentMessages
      .reverse()
      .slice(0, -1)
      .map((m: any) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.content,
      }));
    
    messages.splice(1, 0, ...historyMessages);
  }
  
  // Call LLM
  let llmResponse;
  try {
    llmResponse = await callLLM(messages, providerConfig);
  } catch (error: any) {
    // Return error message
    const errorResponse: AgentResponse = {
      content: `Sorry, I could not process your request. ${error.message}. Please check your AI provider settings.`,
      output: {
        best: '',
        variants: [],
        hooks: [],
        ctas: [],
        next_actions: ['Check Settings > Integrations'],
      },
      contextUsed: [],
    };
    
    await supabase.from('chat_messages').insert({
      org_id: orgId,
      sender: 'agent',
      channel,
      content: errorResponse.content,
      metadata: { error: error.message },
    });
    
    return errorResponse;
  }
  
  // Parse output
  const output = parseOutput(llmResponse.content, skill);
  
  // Validate output
  const validation = validateAgentOutput(output.best);
  if (!validation.valid) {
    output.next_actions = [
      ...(output.next_actions || []),
      ...validation.errors.map(e => `Fix: ${e}`),
    ];
  }
  
  // Enforce simple English
  output.best = enforceSimpleEnglish(output.best);
  if (output.variants) {
    output.variants = output.variants.map(v => enforceSimpleEnglish(v));
  }
  
  // Create approvals if needed
  const actions: AgentResponse['actions'] = [];
  
  if (output.approvals_needed && output.approvals_needed.length > 0) {
    for (const approval of output.approvals_needed) {
      const { data: newApproval } = await supabase
        .from('approvals')
        .insert({
          org_id: orgId,
          type: approval.type,
          payload: approval.payload,
          channel: approval.channel || channel,
          status: 'pending',
        })
        .select()
        .single();
      
      if (newApproval) {
        actions.push({
          type: 'approve',
          label: `Approve ${approval.type}`,
          approvalId: newApproval.id,
          payload: approval.payload,
        });
        actions.push({
          type: 'edit',
          label: 'Edit',
          approvalId: newApproval.id,
        });
        actions.push({
          type: 'skip',
          label: 'Skip',
          approvalId: newApproval.id,
        });
      }
    }
  }
  
  // Auto-create approval for content that looks like a post
  if (skill === 'facebook' && output.best && !output.approvals_needed?.length) {
    const { data: autoApproval } = await supabase
      .from('approvals')
      .insert({
        org_id: orgId,
        type: 'fb_post',
        payload: {
          content: output.best,
          image_plan: output.image_plan,
        },
        channel: 'facebook',
        status: 'pending',
      })
      .select()
      .single();
    
    if (autoApproval) {
      actions.push(
        { type: 'approve', label: 'Approve & Post', approvalId: autoApproval.id },
        { type: 'edit', label: 'Edit', approvalId: autoApproval.id },
        { type: 'skip', label: 'Skip', approvalId: autoApproval.id }
      );
    }
  }
  
  // Store agent response
  const responseContent = output.best || llmResponse.content;
  
  await supabase.from('chat_messages').insert({
    org_id: orgId,
    sender: 'agent',
    channel,
    content: responseContent,
    metadata: {
      output,
      provider: llmResponse.provider,
      model: llmResponse.model,
    },
    actions: actions.length > 0 ? actions : null,
  });
  
  // Store experience if this was a good interaction
  if (output.best && validation.valid) {
    await storeExperienceMemory(
      orgId,
      `User asked: ${message}\nAgent created: ${output.best}`,
      { skill, channel },
      userId
    );
  }
  
  // Build context used list
  const contextUsed: string[] = [];
  if (memory.truthMemory.length > 0) {
    contextUsed.push(`${memory.truthMemory.length} brand assets`);
  }
  if (memory.experienceMemory.length > 0) {
    contextUsed.push(`${memory.experienceMemory.length} past experiences`);
  }
  if (memory.recentGenerations.length > 0) {
    contextUsed.push(`${memory.recentGenerations.length} recent generations`);
  }
  if (memory.leadContext) {
    contextUsed.push('Lead context');
  }
  
  return {
    content: responseContent,
    output,
    actions: actions.length > 0 ? actions : undefined,
    contextUsed,
    provider: llmResponse.provider,
    model: llmResponse.model,
  };
}

export async function generateContent(
  orgId: string,
  userId: string,
  type: SkillType,
  prompt: string
): Promise<AgentOutput> {
  const response = await handleAgentMessage({
    orgId,
    userId,
    message: prompt,
    channel: 'dashboard',
    skill: type,
  });
  
  return response.output;
}
