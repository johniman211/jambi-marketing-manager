import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { publishPhotoPost, getFacebookConfig } from '@/lib/channels/facebook';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { caption, image_url, page_id } = body;

    if (!caption || !image_url) {
      return NextResponse.json(
        { error: 'Caption and image_url are required' },
        { status: 400 }
      );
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
        { error: 'Facebook not connected. Please connect in Settings > Channels.' },
        { status: 400 }
      );
    }

    const pageId = page_id || fbConfig.pageId;
    if (!pageId) {
      return NextResponse.json({ error: 'No page selected' }, { status: 400 });
    }

    // Post to Facebook
    const result = await publishPhotoPost(
      pageId,
      fbConfig.pageToken,
      image_url,
      caption
    );

    return NextResponse.json({
      success: true,
      post_id: result.postId || result.id,
    });
  } catch (error: any) {
    console.error('Facebook post error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
