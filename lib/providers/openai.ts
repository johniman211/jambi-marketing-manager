import OpenAI from 'openai';
import type { LLMMessage, LLMResponse, ProviderType } from '@/lib/types';

export async function callOpenAI(
  messages: LLMMessage[],
  apiKey: string,
  model: string = 'gpt-4-turbo-preview'
): Promise<LLMResponse> {
  const openai = new OpenAI({ apiKey });

  const response = await openai.chat.completions.create({
    model,
    messages: messages.map(m => ({
      role: m.role,
      content: m.content,
    })),
    temperature: 0.7,
    max_tokens: 4000,
  });

  const choice = response.choices[0];
  
  return {
    content: choice.message.content || '',
    provider: 'openai' as ProviderType,
    model,
    usage: response.usage ? {
      promptTokens: response.usage.prompt_tokens,
      completionTokens: response.usage.completion_tokens,
      totalTokens: response.usage.total_tokens,
    } : undefined,
  };
}

export async function createOpenAIEmbedding(
  text: string,
  apiKey: string,
  model: string = 'text-embedding-3-small'
): Promise<number[]> {
  const openai = new OpenAI({ apiKey });

  const response = await openai.embeddings.create({
    model,
    input: text,
  });

  return response.data[0].embedding;
}

export async function testOpenAIConnection(apiKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    const openai = new OpenAI({ apiKey });
    await openai.models.list();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
