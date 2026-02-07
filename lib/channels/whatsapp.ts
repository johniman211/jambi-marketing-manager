import { createServiceClient } from '@/lib/supabase/server';
import { decrypt } from '@/lib/crypto';
import { createHmac } from 'crypto';

interface WhatsAppMessage {
  from: string;
  id: string;
  timestamp: string;
  type: 'text' | 'image' | 'document' | 'button' | 'interactive';
  text?: { body: string };
  button?: { text: string; payload: string };
  interactive?: {
    type: string;
    button_reply?: { id: string; title: string };
    list_reply?: { id: string; title: string };
  };
}

interface WhatsAppWebhookPayload {
  object: string;
  entry: Array<{
    id: string;
    changes: Array<{
      value: {
        messaging_product: string;
        metadata: {
          display_phone_number: string;
          phone_number_id: string;
        };
        contacts?: Array<{
          profile: { name: string };
          wa_id: string;
        }>;
        messages?: WhatsAppMessage[];
        statuses?: Array<{
          id: string;
          status: string;
          timestamp: string;
          recipient_id: string;
        }>;
      };
      field: string;
    }>;
  }>;
}

export async function sendWhatsAppMessage(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  text: string
): Promise<any> {
  const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { body: text },
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`WhatsApp API error: ${error}`);
  }
  
  return response.json();
}

export async function sendWhatsAppTemplate(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  templateName: string,
  languageCode: string = 'en',
  components?: Array<{
    type: 'header' | 'body' | 'button';
    parameters: Array<{
      type: 'text' | 'image' | 'document';
      text?: string;
      image?: { link: string };
    }>;
  }>
): Promise<any> {
  const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
  
  const template: any = {
    name: templateName,
    language: { code: languageCode },
  };
  
  if (components) {
    template.components = components;
  }
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'template',
      template,
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`WhatsApp Template API error: ${error}`);
  }
  
  return response.json();
}

export async function sendWhatsAppInteractive(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  interactive: {
    type: 'button' | 'list';
    header?: { type: 'text'; text: string };
    body: { text: string };
    footer?: { text: string };
    action: any;
  }
): Promise<any> {
  const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive,
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`WhatsApp Interactive API error: ${error}`);
  }
  
  return response.json();
}

export function verifyWhatsAppSignature(
  payload: string,
  signature: string,
  appSecret: string
): boolean {
  const expectedSignature = createHmac('sha256', appSecret)
    .update(payload)
    .digest('hex');
  
  return `sha256=${expectedSignature}` === signature;
}

export async function getWhatsAppConfig(orgId: string): Promise<{
  enabled: boolean;
  phoneNumberId?: string;
  accessToken?: string;
  verifyToken?: string;
  appSecret?: string;
} | null> {
  const supabase = createServiceClient();
  
  const { data: settings } = await supabase
    .from('channel_settings')
    .select('*')
    .eq('org_id', orgId)
    .single();
  
  if (!settings) {
    return null;
  }
  
  // Use environment variables as fallback
  const phoneNumberId = settings.whatsapp_phone_number_id || process.env.WHATSAPP_PHONE_NUMBER_ID;
  const verifyToken = settings.whatsapp_verify_token || process.env.WHATSAPP_VERIFY_TOKEN;
  
  let accessToken: string | undefined;
  if (settings.whatsapp_app_secret_enc) {
    try {
      accessToken = decrypt(settings.whatsapp_app_secret_enc);
    } catch {}
  }
  
  let appSecret: string | undefined;
  if (process.env.WHATSAPP_APP_SECRET) {
    appSecret = process.env.WHATSAPP_APP_SECRET;
  }
  
  return {
    enabled: settings.whatsapp_enabled,
    phoneNumberId,
    accessToken,
    verifyToken,
    appSecret,
  };
}

export async function resolveWhatsAppUser(
  orgId: string,
  whatsappId: string
): Promise<{ userId: string; orgId: string } | null> {
  const supabase = createServiceClient();
  
  const { data } = await supabase
    .from('user_channels')
    .select('user_id, org_id')
    .eq('channel', 'whatsapp')
    .eq('external_id', whatsappId)
    .single();
  
  if (data) {
    return { userId: data.user_id, orgId: data.org_id };
  }
  
  return null;
}

export async function linkWhatsAppUser(
  orgId: string,
  userId: string,
  whatsappId: string,
  metadata?: Record<string, any>
): Promise<void> {
  const supabase = createServiceClient();
  
  await supabase.from('user_channels').upsert({
    org_id: orgId,
    user_id: userId,
    channel: 'whatsapp',
    external_id: whatsappId,
    metadata,
  });
}

export type { WhatsAppWebhookPayload, WhatsAppMessage };
