import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { exchangeCodeForToken, getLongLivedToken, getPages, saveFacebookConfig } from '@/lib/channels/facebook';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(
        new URL(`/settings/channels?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/settings/channels?error=missing_params', request.url)
      );
    }

    // Decode state
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    const userId = stateData.userId;

    const supabase = createClient();
    
    // Verify user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== userId) {
      return NextResponse.redirect(
        new URL('/settings/channels?error=invalid_user', request.url)
      );
    }

    // Get user's org
    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (!membership) {
      return NextResponse.redirect(
        new URL('/settings/channels?error=no_org', request.url)
      );
    }

    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/facebook/oauth/callback`;
    
    // Exchange code for token
    const shortToken = await exchangeCodeForToken(
      code,
      redirectUri,
      process.env.FACEBOOK_APP_ID!,
      process.env.FACEBOOK_APP_SECRET!
    );

    // Get long-lived token
    const longToken = await getLongLivedToken(
      shortToken,
      process.env.FACEBOOK_APP_ID!,
      process.env.FACEBOOK_APP_SECRET!
    );

    // Get pages
    const pages = await getPages(longToken);

    if (pages.length === 0) {
      return NextResponse.redirect(
        new URL('/settings/channels?error=no_pages', request.url)
      );
    }

    // Use first page (could add page selection UI)
    const page = pages[0];

    // Save config
    await saveFacebookConfig(membership.org_id, {
      pageId: page.id,
      pageName: page.name,
      pageToken: page.access_token,
      userToken: longToken,
    });

    return NextResponse.redirect(
      new URL('/settings/channels?success=facebook_connected', request.url)
    );
  } catch (error: any) {
    console.error('Facebook OAuth callback error:', error);
    return NextResponse.redirect(
      new URL(`/settings/channels?error=${encodeURIComponent(error.message)}`, request.url)
    );
  }
}
