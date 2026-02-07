import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { publishPhotoPost, getFacebookConfig } from '@/lib/channels/facebook';
import { sendWhatsAppMessage, sendWhatsAppTemplate, getWhatsAppConfig } from '@/lib/channels/whatsapp';
import { sendTelegramMessage, getBotToken } from '@/lib/channels/telegram';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; action: string } }
) {
  try {
    const supabase = createClient();
    const serviceClient = createServiceClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { id, action } = params;

    // Get approval
    const { data: approval, error: approvalError } = await serviceClient
      .from('approvals')
      .select('*')
      .eq('id', id)
      .single();

    if (approvalError || !approval) {
      return NextResponse.json({ error: 'Approval not found' }, { status: 404 });
    }

    // Verify user has access to this org
    if (user) {
      const { data: membership } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.id)
        .eq('org_id', approval.org_id)
        .single();

      if (!membership) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    }

    if (action === 'approve') {
      // Update approval status
      await serviceClient
        .from('approvals')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user?.id,
        })
        .eq('id', id);

      // Execute the approval
      await executeApproval(approval, serviceClient);

      return NextResponse.json({ success: true, status: 'approved' });
    }

    if (action === 'reject' || action === 'skip') {
      await serviceClient
        .from('approvals')
        .update({ status: 'rejected' })
        .eq('id', id);

      return NextResponse.json({ success: true, status: 'rejected' });
    }

    if (action === 'execute') {
      // Execute already approved approval
      if (approval.status !== 'approved') {
        return NextResponse.json({ error: 'Approval not approved' }, { status: 400 });
      }

      await executeApproval(approval, serviceClient);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Approval action error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function executeApproval(approval: any, supabase: any) {
  const { type, payload, org_id, channel } = approval;

  switch (type) {
    case 'fb_post': {
      const fbConfig = await getFacebookConfig(org_id);
      if (!fbConfig?.connected || !fbConfig.pageId || !fbConfig.pageToken) {
        throw new Error('Facebook not connected');
      }

      if (payload.image_url) {
        const result = await publishPhotoPost(
          fbConfig.pageId,
          fbConfig.pageToken,
          payload.image_url,
          payload.content
        );

        // Update approval with result
        await supabase
          .from('approvals')
          .update({
            payload: { ...payload, post_id: result.postId || result.id },
          })
          .eq('id', approval.id);

        // Update campaign if linked
        if (payload.campaign_id) {
          await supabase
            .from('campaigns')
            .update({
              status: 'posted',
              posted_link: `https://facebook.com/${result.postId || result.id}`,
            })
            .eq('id', payload.campaign_id);
        }
      }
      break;
    }

    case 'whatsapp_followup': {
      const waConfig = await getWhatsAppConfig(org_id);
      if (!waConfig?.enabled || !waConfig.phoneNumberId || !waConfig.accessToken) {
        throw new Error('WhatsApp not configured');
      }

      if (payload.template_name) {
        await sendWhatsAppTemplate(
          waConfig.phoneNumberId,
          waConfig.accessToken,
          payload.to,
          payload.template_name,
          payload.language || 'en',
          payload.components
        );
      } else {
        await sendWhatsAppMessage(
          waConfig.phoneNumberId,
          waConfig.accessToken,
          payload.to,
          payload.content
        );
      }

      // Update lead last contact
      if (payload.lead_id) {
        await supabase
          .from('leads')
          .update({ last_contact: new Date().toISOString() })
          .eq('id', payload.lead_id);
      }
      break;
    }

    case 'telegram_message': {
      const botToken = await getBotToken(org_id);
      if (!botToken) {
        throw new Error('Telegram not configured');
      }

      await sendTelegramMessage(botToken, payload.chat_id, payload.content);
      break;
    }

    default:
      console.log('Unknown approval type:', type);
  }
}
