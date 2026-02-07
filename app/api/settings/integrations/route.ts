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
    const { strategy, openaiKey, anthropicKey, localUrl, localKey, selectedModel } = body;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const updateData: any = {
      provider_strategy: strategy,
      local_llm_url: localUrl || null,
      selected_model: selectedModel || null,
    };

    // Encrypt keys if provided
    if (openaiKey) {
      updateData.openai_key_enc = encrypt(openaiKey);
    }
    if (anthropicKey) {
      updateData.anthropic_key_enc = encrypt(anthropicKey);
    }
    if (localKey) {
      updateData.local_llm_key_enc = encrypt(localKey);
    }

    // Upsert settings
    const { data: existing } = await supabase
      .from('integration_settings')
      .select('id')
      .eq('org_id', membership.org_id)
      .single();

    if (existing) {
      await supabase
        .from('integration_settings')
        .update(updateData)
        .eq('org_id', membership.org_id);
    } else {
      await supabase
        .from('integration_settings')
        .insert({
          org_id: membership.org_id,
          ...updateData,
        });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Settings save error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
