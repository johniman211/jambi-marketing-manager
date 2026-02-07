import { callOpenAI, createOpenAIEmbedding, testOpenAIConnection } from './openai';
import { callAnthropic, testAnthropicConnection } from './anthropic';
import { callLocalLLM, callOllamaLLM, createLocalEmbedding, testLocalConnection } from './local';
import { decrypt } from '@/lib/crypto';
import type { LLMMessage, LLMResponse, ProviderType, IntegrationSettings } from '@/lib/types';

export type ProviderStrategy = 'openai' | 'anthropic' | 'local' | 'auto' | 'dual-check';

interface ProviderConfig {
  strategy: ProviderStrategy;
  openaiKey?: string;
  anthropicKey?: string;
  localUrl?: string;
  localKey?: string;
  model?: string;
}

function decryptIfNeeded(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return decrypt(value);
  } catch {
    return value; // Already decrypted or env var
  }
}

export function getProviderConfig(settings: IntegrationSettings | null): ProviderConfig {
  const openaiEnv = process.env.OPENAI_API_KEY;
  const anthropicEnv = process.env.ANTHROPIC_API_KEY;
  const localUrlEnv = process.env.LOCAL_LLM_BASE_URL;
  const localKeyEnv = process.env.LOCAL_LLM_API_KEY;

  return {
    strategy: (settings?.providerStrategy as ProviderStrategy) || 'auto',
    openaiKey: decryptIfNeeded(settings?.openaiKeyEnc) || openaiEnv,
    anthropicKey: decryptIfNeeded(settings?.anthropicKeyEnc) || anthropicEnv,
    localUrl: settings?.localLlmUrl || localUrlEnv,
    localKey: decryptIfNeeded(settings?.localLlmKeyEnc) || localKeyEnv,
    model: settings?.selectedModel,
  };
}

export async function callLLM(
  messages: LLMMessage[],
  config: ProviderConfig
): Promise<LLMResponse> {
  const { strategy, openaiKey, anthropicKey, localUrl, localKey, model } = config;

  // Determine which provider to use
  let provider: ProviderType | null = null;

  switch (strategy) {
    case 'openai':
      if (openaiKey) provider = 'openai';
      break;
    case 'anthropic':
      if (anthropicKey) provider = 'anthropic';
      break;
    case 'local':
      if (localUrl) provider = 'local';
      break;
    case 'auto':
      // Prefer OpenAI > Anthropic > Local
      if (openaiKey) provider = 'openai';
      else if (anthropicKey) provider = 'anthropic';
      else if (localUrl) provider = 'local';
      break;
    case 'dual-check':
      // Run both and compare (use OpenAI primary, Anthropic for verification)
      if (openaiKey && anthropicKey) {
        const [openaiResult, anthropicResult] = await Promise.all([
          callOpenAI(messages, openaiKey, model),
          callAnthropic(messages, anthropicKey, model),
        ]);
        // Return OpenAI result but could add comparison metadata
        return {
          ...openaiResult,
          content: openaiResult.content,
        };
      }
      if (openaiKey) provider = 'openai';
      else if (anthropicKey) provider = 'anthropic';
      break;
  }

  if (!provider) {
    throw new Error('No LLM provider configured. Please set up at least one provider in Settings > Integrations.');
  }

  switch (provider) {
    case 'openai':
      return callOpenAI(messages, openaiKey!, model);
    case 'anthropic':
      return callAnthropic(messages, anthropicKey!, model);
    case 'local':
      return callLocalLLM(messages, { baseUrl: localUrl!, apiKey: localKey, model });
  }
}

export async function createEmbedding(
  text: string,
  config: ProviderConfig
): Promise<number[]> {
  const { openaiKey, localUrl, localKey } = config;

  // Prefer OpenAI for embeddings, then local
  if (openaiKey) {
    return createOpenAIEmbedding(text, openaiKey);
  }

  if (localUrl) {
    try {
      return await createLocalEmbedding(text, { baseUrl: localUrl, apiKey: localKey });
    } catch {
      // Local doesn't support embeddings, return empty
      return [];
    }
  }

  // No embedding provider available
  return [];
}

export async function testProvider(
  provider: ProviderType,
  config: ProviderConfig
): Promise<{ success: boolean; error?: string }> {
  switch (provider) {
    case 'openai':
      if (!config.openaiKey) return { success: false, error: 'No API key configured' };
      return testOpenAIConnection(config.openaiKey);
    case 'anthropic':
      if (!config.anthropicKey) return { success: false, error: 'No API key configured' };
      return testAnthropicConnection(config.anthropicKey);
    case 'local':
      if (!config.localUrl) return { success: false, error: 'No URL configured' };
      return testLocalConnection({ baseUrl: config.localUrl, apiKey: config.localKey });
  }
}

export { callOpenAI, callAnthropic, callLocalLLM, callOllamaLLM };
