import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { encrypt } from '@/lib/crypto';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      telegramToken,
      telegramSecret,
      waEnabled,
      waPhoneNumberId,
      waWabaId,
      waVerifyToken,
      waAppSecret,
    } = body;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const updateData: any = {
      telegram_webhook_secret: telegramSecret || null,
      whatsapp_enabled: waEnabled,
      whatsapp_phone_number_id: waPhoneNumberId || null,
      whatsapp_waba_id: waWabaId || null,
      whatsapp_verify_token: waVerifyToken || null,
    };

    if (telegramToken) {
      updateData.telegram_bot_token_enc = encrypt(telegramToken);
    }
    if (waAppSecret) {
      updateData.whatsapp_app_secret_enc = encrypt(waAppSecret);
    }

    const { data: existing } = await supabase
      .from('channel_settings')
      .select('id')
      .eq('org_id', membership.org_id)
      .single();

    if (existing) {
      await supabase
        .from('channel_settings')
        .update(updateData)
        .eq('org_id', membership.org_id);
    } else {
      await supabase
        .from('channel_settings')
        .insert({
          org_id: membership.org_id,
          ...updateData,
        });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Channel settings save error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
