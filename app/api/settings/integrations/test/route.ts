import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { testProvider, getProviderConfig } from '@/lib/providers';
import type { ProviderType } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { provider } = body;

    if (!provider || !['openai', 'anthropic', 'local'].includes(provider)) {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 });
    }

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('org_id', membership.org_id)
      .single();

    const config = getProviderConfig(settings);
    const result = await testProvider(provider as ProviderType, config);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Provider test error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
