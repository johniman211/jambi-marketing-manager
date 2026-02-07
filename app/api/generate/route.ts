import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateContent } from '@/lib/agent/manager';
import type { SkillType } from '@/lib/agent/manager';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { type, prompt } = body;

    if (!type || !prompt) {
      return NextResponse.json({ error: 'Type and prompt are required' }, { status: 400 });
    }

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const output = await generateContent(
      membership.org_id,
      user.id,
      type as SkillType,
      prompt
    );

    return NextResponse.json({
      output,
      provider: 'auto',
      model: 'default',
    });
  } catch (error: any) {
    console.error('Generate API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
