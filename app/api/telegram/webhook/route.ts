import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { handleAgentMessage } from '@/lib/agent/manager';
import {
  sendTelegramMessage,
  getBotToken,
  resolveTelegramUser,
  createApprovalKeyboard,
  answerCallbackQuery,
  type TelegramUpdate,
} from '@/lib/channels/telegram';

export async function POST(request: NextRequest) {
  try {
    // Verify webhook secret if configured
    const secretToken = request.headers.get('x-telegram-bot-api-secret-token');
    const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    
    if (expectedSecret && secretToken !== expectedSecret) {
      return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
    }

    const update: TelegramUpdate = await request.json();
    const supabase = createServiceClient();

    // Handle callback queries (approval buttons)
    if (update.callback_query) {
      const callbackData = update.callback_query.data;
      const [action, approvalId] = callbackData.split(':');
      const telegramUserId = update.callback_query.from.id;

      // Resolve user
      const userInfo = await resolveTelegramUser('', telegramUserId);
      if (!userInfo) {
        await answerCallbackQuery(
          process.env.TELEGRAM_BOT_TOKEN!,
          update.callback_query.id,
          'Please link your account first'
        );
        return NextResponse.json({ ok: true });
      }

      const botToken = await getBotToken(userInfo.orgId);
      if (!botToken) {
        return NextResponse.json({ ok: true });
      }

      // Handle approval action
      if (action === 'approve') {
        await supabase
          .from('approvals')
          .update({
            status: 'approved',
            approved_at: new Date().toISOString(),
            approved_by: userInfo.userId,
          })
          .eq('id', approvalId);

        await answerCallbackQuery(botToken, update.callback_query.id, '✅ Approved!');
        
        // Execute the approval (e.g., post to Facebook)
        await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/approvals/${approvalId}/execute`, {
          method: 'POST',
        });
      } else if (action === 'skip') {
        await supabase
          .from('approvals')
          .update({ status: 'rejected' })
          .eq('id', approvalId);

        await answerCallbackQuery(botToken, update.callback_query.id, '❌ Skipped');
      }

      return NextResponse.json({ ok: true });
    }

    // Handle regular messages
    if (update.message?.text) {
      const telegramUserId = update.message.from.id;
      const chatId = update.message.chat.id;
      const text = update.message.text;

      // Resolve user
      const userInfo = await resolveTelegramUser('', telegramUserId);
      
      if (!userInfo) {
        // User not linked - check if this is a link code
        if (text.startsWith('/start ')) {
          const code = text.replace('/start ', '').trim();
          
          // Look up pending link code
          const { data: pendingLink } = await supabase
            .from('user_channels')
            .select('*')
            .eq('channel', 'telegram')
            .eq('external_id', code)
            .single();

          if (pendingLink) {
            // Update with actual telegram ID
            await supabase
              .from('user_channels')
              .update({
                external_id: telegramUserId.toString(),
                metadata: {
                  username: update.message.from.username,
                  firstName: update.message.from.first_name,
                  lastName: update.message.from.last_name,
                },
              })
              .eq('id', pendingLink.id);

            const botToken = await getBotToken(pendingLink.org_id);
            if (botToken) {
              await sendTelegramMessage(
                botToken,
                chatId,
                '✅ Account linked successfully! You can now chat with your Marketing Manager here.'
              );
            }
            return NextResponse.json({ ok: true });
          }
        }

        // Send link instructions
        const defaultBotToken = process.env.TELEGRAM_BOT_TOKEN;
        if (defaultBotToken) {
          await sendTelegramMessage(
            defaultBotToken,
            chatId,
            'Welcome! To use this bot, please link your account from the Jambi Marketing Manager dashboard.\n\nGo to Settings > Channels > Telegram and follow the instructions.'
          );
        }
        return NextResponse.json({ ok: true });
      }

      // User is linked - process message through agent
      const botToken = await getBotToken(userInfo.orgId);
      if (!botToken) {
        return NextResponse.json({ ok: true });
      }

      try {
        const response = await handleAgentMessage({
          orgId: userInfo.orgId,
          userId: userInfo.userId,
          message: text,
          channel: 'telegram',
        });

        // Send response
        let replyMarkup = undefined;
        if (response.actions && response.actions.length > 0) {
          const approvalAction = response.actions.find(a => a.approvalId);
          if (approvalAction?.approvalId) {
            replyMarkup = createApprovalKeyboard(approvalAction.approvalId);
          }
        }

        await sendTelegramMessage(botToken, chatId, response.content, {
          replyMarkup,
        });
      } catch (error: any) {
        await sendTelegramMessage(
          botToken,
          chatId,
          `Sorry, I encountered an error: ${error.message}`
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('Telegram webhook error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
