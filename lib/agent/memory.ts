import { createServiceClient } from '@/lib/supabase/server';
import { createEmbedding, getProviderConfig } from '@/lib/providers';
import type { BrandAsset, IntegrationSettings } from '@/lib/types';

export interface MemoryContext {
  truthMemory: BrandAsset[];
  experienceMemory: Array<{ content: string; similarity: number }>;
  recentGenerations: Array<{ type: string; output: any }>;
  leadContext?: any;
}

export async function retrieveMemory(
  orgId: string,
  query: string,
  options?: {
    includeLeadContext?: string;
    maxResults?: number;
  }
): Promise<MemoryContext> {
  const supabase = createServiceClient();
  const maxResults = options?.maxResults || 5;

  // Get integration settings for embedding
  const { data: settings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('org_id', orgId)
    .single();

  const providerConfig = getProviderConfig(settings as IntegrationSettings | null);

  // 1. Get Truth Memory (brand assets)
  const { data: brandAssets } = await supabase
    .from('brand_assets')
    .select('*')
    .eq('org_id', orgId)
    .limit(20);

  // 2. Get Experience Memory via vector similarity
  let experienceMemory: Array<{ content: string; similarity: number }> = [];
  
  try {
    const embedding = await createEmbedding(query, providerConfig);
    
    if (embedding.length > 0) {
      const { data: vectorResults } = await supabase.rpc('match_experience_memory', {
        query_embedding: embedding,
        match_threshold: 0.7,
        match_count: maxResults,
        filter_org_id: orgId,
      });

      experienceMemory = (vectorResults || []).map((r: any) => ({
        content: r.content,
        similarity: r.similarity,
      }));
    }
  } catch (error) {
    // Fallback to keyword search if embeddings not available
    const keywords = query.toLowerCase().split(' ').filter(w => w.length > 3);
    
    if (keywords.length > 0) {
      const { data: keywordResults } = await supabase
        .from('experience_memory')
        .select('content')
        .eq('org_id', orgId)
        .or(keywords.map(k => `content.ilike.%${k}%`).join(','))
        .limit(maxResults);

      experienceMemory = (keywordResults || []).map((r: any) => ({
        content: r.content,
        similarity: 0.5, // Default similarity for keyword matches
      }));
    }
  }

  // 3. Get recent approved generations
  const { data: recentGenerations } = await supabase
    .from('generations')
    .select('type, output')
    .eq('org_id', orgId)
    .eq('approved', true)
    .order('created_at', { ascending: false })
    .limit(5);

  // 4. Get lead context if requested
  let leadContext = null;
  if (options?.includeLeadContext) {
    const { data: lead } = await supabase
      .from('leads')
      .select('*')
      .eq('id', options.includeLeadContext)
      .eq('org_id', orgId)
      .single();
    
    leadContext = lead;
  }

  return {
    truthMemory: (brandAssets || []) as BrandAsset[],
    experienceMemory,
    recentGenerations: recentGenerations || [],
    leadContext,
  };
}

export async function storeExperienceMemory(
  orgId: string,
  content: string,
  metadata: Record<string, any>,
  userId: string
): Promise<void> {
  const supabase = createServiceClient();

  // Get provider config for embedding
  const { data: settings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('org_id', orgId)
    .single();

  const providerConfig = getProviderConfig(settings as IntegrationSettings | null);

  let embedding: number[] = [];
  try {
    embedding = await createEmbedding(content, providerConfig);
  } catch (error) {
    // Continue without embedding
  }

  const insertData: any = {
    org_id: orgId,
    content,
    metadata,
    created_by: userId,
  };

  if (embedding.length > 0) {
    insertData.embedding = embedding;
  }

  await supabase.from('experience_memory').insert(insertData);
}

export function formatMemoryForPrompt(memory: MemoryContext): string {
  const sections: string[] = [];

  // Truth Memory
  if (memory.truthMemory.length > 0) {
    sections.push('=== BRAND KNOWLEDGE ===');
    for (const asset of memory.truthMemory) {
      sections.push(`[${asset.type.toUpperCase()}] ${asset.title}:`);
      sections.push(asset.content);
      sections.push('');
    }
  }

  // Experience Memory
  if (memory.experienceMemory.length > 0) {
    sections.push('=== PAST EXPERIENCES ===');
    for (const exp of memory.experienceMemory) {
      sections.push(exp.content);
      sections.push('');
    }
  }

  // Recent Generations
  if (memory.recentGenerations.length > 0) {
    sections.push('=== RECENT APPROVED CONTENT ===');
    for (const gen of memory.recentGenerations) {
      sections.push(`[${gen.type}]: ${gen.output?.best || JSON.stringify(gen.output).slice(0, 200)}`);
    }
  }

  // Lead Context
  if (memory.leadContext) {
    sections.push('=== LEAD CONTEXT ===');
    sections.push(`Name: ${memory.leadContext.name}`);
    sections.push(`Company: ${memory.leadContext.company || 'Unknown'}`);
    sections.push(`Stage: ${memory.leadContext.stage}`);
    sections.push(`Notes: ${memory.leadContext.notes || 'None'}`);
  }

  return sections.join('\n');
}
