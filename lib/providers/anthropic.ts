import Anthropic from '@anthropic-ai/sdk';
import type { LLMMessage, LLMResponse, ProviderType } from '@/lib/types';

export async function callAnthropic(
  messages: LLMMessage[],
  apiKey: string,
  model: string = 'claude-3-sonnet-20240229'
): Promise<LLMResponse> {
  const anthropic = new Anthropic({ apiKey });

  const systemMessage = messages.find(m => m.role === 'system');
  const conversationMessages = messages.filter(m => m.role !== 'system');

  const response = await anthropic.messages.create({
    model,
    max_tokens: 4000,
    system: systemMessage?.content || '',
    messages: conversationMessages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
  });

  const textContent = response.content.find(c => c.type === 'text');
  
  return {
    content: textContent?.type === 'text' ? textContent.text : '',
    provider: 'anthropic' as ProviderType,
    model,
    usage: {
      promptTokens: response.usage.input_tokens,
      completionTokens: response.usage.output_tokens,
      totalTokens: response.usage.input_tokens + response.usage.output_tokens,
    },
  };
}

export async function testAnthropicConnection(apiKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    const anthropic = new Anthropic({ apiKey });
    await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }],
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
