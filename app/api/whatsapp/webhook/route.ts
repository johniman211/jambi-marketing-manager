import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { handleAgentMessage } from '@/lib/agent/manager';
import {
  sendWhatsAppMessage,
  verifyWhatsAppSignature,
  getWhatsAppConfig,
  resolveWhatsAppUser,
  type WhatsAppWebhookPayload,
} from '@/lib/channels/whatsapp';

// Webhook verification (GET)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === 'subscribe' && token === verifyToken) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
}

// Webhook events (POST)
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    
    // Verify signature
    const signature = request.headers.get('x-hub-signature-256');
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    
    if (appSecret && signature) {
      if (!verifyWhatsAppSignature(body, signature, appSecret)) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    const payload: WhatsAppWebhookPayload = JSON.parse(body);
    const supabase = createServiceClient();

    // Process webhook events
    if (payload.object === 'whatsapp_business_account') {
      for (const entry of payload.entry) {
        for (const change of entry.changes) {
          if (change.field === 'messages' && change.value.messages) {
            for (const message of change.value.messages) {
              const waId = message.from;
              const phoneNumberId = change.value.metadata.phone_number_id;
              
              // Try to resolve user
              const userInfo = await resolveWhatsAppUser('', waId);
              
              if (!userInfo) {
                // Unknown user - could create a lead or send a default response
                console.log('Unknown WhatsApp user:', waId);
                continue;
              }

              // Check if WhatsApp is enabled for this org
              const config = await getWhatsAppConfig(userInfo.orgId);
              if (!config?.enabled || !config.accessToken) {
                continue;
              }

              // Get message text
              let messageText = '';
              if (message.type === 'text' && message.text) {
                messageText = message.text.body;
              } else if (message.type === 'button' && message.button) {
                messageText = message.button.payload || message.button.text;
              } else if (message.type === 'interactive' && message.interactive) {
                if (message.interactive.button_reply) {
                  messageText = message.interactive.button_reply.title;
                } else if (message.interactive.list_reply) {
                  messageText = message.interactive.list_reply.title;
                }
              }

              if (!messageText) {
                continue;
              }

              try {
                // Process through agent
                const response = await handleAgentMessage({
                  orgId: userInfo.orgId,
                  userId: userInfo.userId,
                  message: messageText,
                  channel: 'whatsapp',
                });

                // Send response
                await sendWhatsAppMessage(
                  config.phoneNumberId!,
                  config.accessToken,
                  waId,
                  response.content
                );
              } catch (error: any) {
                console.error('WhatsApp message processing error:', error);
                
                await sendWhatsAppMessage(
                  config.phoneNumberId!,
                  config.accessToken,
                  waId,
                  'Sorry, I encountered an error. Please try again later.'
                );
              }
            }
          }

          // Handle message status updates
          if (change.field === 'messages' && change.value.statuses) {
            for (const status of change.value.statuses) {
              // Log status updates (delivered, read, etc.)
              console.log('WhatsApp status:', status.status, status.id);
            }
          }
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('WhatsApp webhook error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
