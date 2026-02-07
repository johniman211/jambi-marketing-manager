import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPostInsights, getFacebookConfig } from '@/lib/channels/facebook';

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const postId = request.nextUrl.searchParams.get('post_id');
    
    if (!postId) {
      return NextResponse.json({ error: 'post_id is required' }, { status: 400 });
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Get Facebook config
    const fbConfig = await getFacebookConfig(membership.org_id);
    
    if (!fbConfig?.connected || !fbConfig.pageToken) {
      return NextResponse.json(
        { error: 'Facebook not connected' },
        { status: 400 }
      );
    }

    // Get insights
    const insights = await getPostInsights(postId, fbConfig.pageToken);

    return NextResponse.json(insights);
  } catch (error: any) {
    console.error('Facebook insights error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
