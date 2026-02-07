import { createServiceClient } from '@/lib/supabase/server';
import { decrypt } from '@/lib/crypto';

interface TelegramMessage {
  message_id: number;
  from: {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
  };
  chat: {
    id: number;
    type: string;
  };
  text?: string;
  date: number;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: {
    id: string;
    from: { id: number };
    message: TelegramMessage;
    data: string;
  };
}

export async function sendTelegramMessage(
  botToken: string,
  chatId: number | string,
  text: string,
  options?: {
    parseMode?: 'HTML' | 'Markdown' | 'MarkdownV2';
    replyMarkup?: any;
  }
): Promise<any> {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  
  const body: any = {
    chat_id: chatId,
    text,
  };
  
  if (options?.parseMode) {
    body.parse_mode = options.parseMode;
  }
  
  if (options?.replyMarkup) {
    body.reply_markup = JSON.stringify(options.replyMarkup);
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Telegram API error: ${error}`);
  }
  
  return response.json();
}

export async function sendTelegramPhoto(
  botToken: string,
  chatId: number | string,
  photo: string,
  caption?: string,
  options?: {
    parseMode?: 'HTML' | 'Markdown' | 'MarkdownV2';
    replyMarkup?: any;
  }
): Promise<any> {
  const url = `https://api.telegram.org/bot${botToken}/sendPhoto`;
  
  const body: any = {
    chat_id: chatId,
    photo,
  };
  
  if (caption) {
    body.caption = caption;
  }
  
  if (options?.parseMode) {
    body.parse_mode = options.parseMode;
  }
  
  if (options?.replyMarkup) {
    body.reply_markup = JSON.stringify(options.replyMarkup);
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Telegram API error: ${error}`);
  }
  
  return response.json();
}

export async function setTelegramWebhook(
  botToken: string,
  webhookUrl: string,
  secretToken?: string
): Promise<any> {
  const url = `https://api.telegram.org/bot${botToken}/setWebhook`;
  
  const body: any = {
    url: webhookUrl,
  };
  
  if (secretToken) {
    body.secret_token = secretToken;
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  
  return response.json();
}

export async function answerCallbackQuery(
  botToken: string,
  callbackQueryId: string,
  text?: string
): Promise<any> {
  const url = `https://api.telegram.org/bot${botToken}/answerCallbackQuery`;
  
  const body: any = {
    callback_query_id: callbackQueryId,
  };
  
  if (text) {
    body.text = text;
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  
  return response.json();
}

export function createApprovalKeyboard(approvalId: string) {
  return {
    inline_keyboard: [
      [
        { text: '✅ Approve', callback_data: `approve:${approvalId}` },
        { text: '✏️ Edit', callback_data: `edit:${approvalId}` },
        { text: '❌ Skip', callback_data: `skip:${approvalId}` },
      ],
    ],
  };
}

export async function getBotToken(orgId: string): Promise<string | null> {
  // First check environment variable
  if (process.env.TELEGRAM_BOT_TOKEN) {
    return process.env.TELEGRAM_BOT_TOKEN;
  }
  
  // Then check database
  const supabase = createServiceClient();
  const { data: settings } = await supabase
    .from('channel_settings')
    .select('telegram_bot_token_enc')
    .eq('org_id', orgId)
    .single();
  
  if (settings?.telegram_bot_token_enc) {
    return decrypt(settings.telegram_bot_token_enc);
  }
  
  return null;
}

export async function resolveTelegramUser(
  orgId: string,
  telegramUserId: number
): Promise<{ userId: string; orgId: string } | null> {
  const supabase = createServiceClient();
  
  const { data } = await supabase
    .from('user_channels')
    .select('user_id, org_id')
    .eq('channel', 'telegram')
    .eq('external_id', telegramUserId.toString())
    .single();
  
  if (data) {
    return { userId: data.user_id, orgId: data.org_id };
  }
  
  return null;
}

export async function linkTelegramUser(
  orgId: string,
  userId: string,
  telegramUserId: number,
  metadata?: Record<string, any>
): Promise<void> {
  const supabase = createServiceClient();
  
  await supabase.from('user_channels').upsert({
    org_id: orgId,
    user_id: userId,
    channel: 'telegram',
    external_id: telegramUserId.toString(),
    metadata,
  });
}

export function generateLinkCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export { TelegramUpdate, TelegramMessage };
