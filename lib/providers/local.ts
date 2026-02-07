import type { LLMMessage, LLMResponse, ProviderType } from '@/lib/types';

interface LocalLLMConfig {
  baseUrl: string;
  apiKey?: string;
  model?: string;
}

export async function callLocalLLM(
  messages: LLMMessage[],
  config: LocalLLMConfig
): Promise<LLMResponse> {
  const { baseUrl, apiKey, model = 'default' } = config;

  // Support OpenAI-compatible endpoints (vLLM, LocalAI, etc.)
  const url = baseUrl.endsWith('/v1/chat/completions') 
    ? baseUrl 
    : `${baseUrl.replace(/\/$/, '')}/v1/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Local LLM error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const choice = data.choices?.[0];

  return {
    content: choice?.message?.content || '',
    provider: 'local' as ProviderType,
    model,
    usage: data.usage ? {
      promptTokens: data.usage.prompt_tokens || 0,
      completionTokens: data.usage.completion_tokens || 0,
      totalTokens: data.usage.total_tokens || 0,
    } : undefined,
  };
}

export async function callOllamaLLM(
  messages: LLMMessage[],
  config: LocalLLMConfig
): Promise<LLMResponse> {
  const { baseUrl, model = 'llama2' } = config;

  // Ollama uses a different API format
  const url = `${baseUrl.replace(/\/$/, '')}/api/chat`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      stream: false,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ollama error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  return {
    content: data.message?.content || '',
    provider: 'local' as ProviderType,
    model,
  };
}

export async function createLocalEmbedding(
  text: string,
  config: LocalLLMConfig
): Promise<number[]> {
  const { baseUrl, apiKey, model = 'text-embedding-ada-002' } = config;

  // Try OpenAI-compatible embeddings endpoint first
  const url = `${baseUrl.replace(/\/$/, '')}/v1/embeddings`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      input: text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Local embeddings error: ${response.status}`);
  }

  const data = await response.json();
  return data.data?.[0]?.embedding || [];
}

export async function testLocalConnection(config: LocalLLMConfig): Promise<{ success: boolean; error?: string }> {
  try {
    await callLocalLLM(
      [{ role: 'user', content: 'Hi' }],
      { ...config, model: config.model || 'default' }
    );
    return { success: true };
  } catch (error: any) {
    // Try Ollama format
    try {
      await callOllamaLLM(
        [{ role: 'user', content: 'Hi' }],
        { ...config, model: config.model || 'llama2' }
      );
      return { success: true };
    } catch (ollamaError: any) {
      return { success: false, error: error.message };
    }
  }
}
