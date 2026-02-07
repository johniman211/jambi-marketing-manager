import { createServiceClient } from '@/lib/supabase/server';
import { decrypt } from '@/lib/crypto';

interface FacebookPageInfo {
  id: string;
  name: string;
  accessToken: string;
}

export async function exchangeCodeForToken(
  code: string,
  redirectUri: string,
  appId?: string,
  appSecret?: string
): Promise<string> {
  const clientId = appId || process.env.META_APP_ID || process.env.FACEBOOK_APP_ID;
  const clientSecret = appSecret || process.env.META_APP_SECRET || process.env.FACEBOOK_APP_SECRET;
  
  if (!clientId || !clientSecret) {
    throw new Error('Facebook app credentials not configured');
  }
  
  const url = new URL('https://graph.facebook.com/v18.0/oauth/access_token');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('client_secret', clientSecret);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code', code);
  
  const response = await fetch(url.toString());
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook token exchange error: ${error}`);
  }
  
  const data = await response.json();
  
  return data.access_token;
}

export async function getLongLivedToken(
  shortLivedToken: string,
  appId?: string,
  appSecret?: string
): Promise<string> {
  const clientId = appId || process.env.META_APP_ID || process.env.FACEBOOK_APP_ID;
  const clientSecret = appSecret || process.env.META_APP_SECRET || process.env.FACEBOOK_APP_SECRET;
  
  if (!clientId || !clientSecret) {
    throw new Error('Facebook app credentials not configured');
  }
  
  const url = new URL('https://graph.facebook.com/v18.0/oauth/access_token');
  url.searchParams.set('grant_type', 'fb_exchange_token');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('client_secret', clientSecret);
  url.searchParams.set('fb_exchange_token', shortLivedToken);
  
  const response = await fetch(url.toString());
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook long-lived token error: ${error}`);
  }
  
  const data = await response.json();
  
  return data.access_token;
}

export async function getPages(accessToken: string): Promise<Array<{ id: string; name: string; access_token: string }>> {
  return getUserPages(accessToken).then(pages => 
    pages.map(p => ({ id: p.id, name: p.name, access_token: p.accessToken }))
  );
}

export async function getUserPages(accessToken: string): Promise<FacebookPageInfo[]> {
  const url = `https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook pages error: ${error}`);
  }
  
  const data = await response.json();
  
  return (data.data || []).map((page: any) => ({
    id: page.id,
    name: page.name,
    accessToken: page.access_token,
  }));
}

export async function publishPhotoPost(
  pageId: string,
  pageAccessToken: string,
  photoUrl: string,
  caption: string,
  published: boolean = true
): Promise<{ id: string; postId?: string }> {
  const url = `https://graph.facebook.com/v18.0/${pageId}/photos`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: photoUrl,
      caption,
      published,
      access_token: pageAccessToken,
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook photo post error: ${error}`);
  }
  
  const data = await response.json();
  
  return {
    id: data.id,
    postId: data.post_id,
  };
}

export async function publishTextPost(
  pageId: string,
  pageAccessToken: string,
  message: string,
  published: boolean = true
): Promise<{ id: string }> {
  const url = `https://graph.facebook.com/v18.0/${pageId}/feed`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      published,
      access_token: pageAccessToken,
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook text post error: ${error}`);
  }
  
  return response.json();
}

export async function getPostInsights(
  postId: string,
  pageAccessToken: string
): Promise<{
  likes: number;
  comments: number;
  shares: number;
  reach?: number;
}> {
  const url = `https://graph.facebook.com/v18.0/${postId}?fields=likes.summary(true),comments.summary(true),shares&access_token=${pageAccessToken}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Facebook insights error: ${error}`);
  }
  
  const data = await response.json();
  
  return {
    likes: data.likes?.summary?.total_count || 0,
    comments: data.comments?.summary?.total_count || 0,
    shares: data.shares?.count || 0,
  };
}

export async function getFacebookConfig(orgId: string): Promise<{
  connected: boolean;
  pageId?: string;
  pageToken?: string;
} | null> {
  const supabase = createServiceClient();
  
  const { data: settings } = await supabase
    .from('channel_settings')
    .select('facebook_connected, facebook_page_id, facebook_page_token_enc')
    .eq('org_id', orgId)
    .single();
  
  if (!settings) {
    return null;
  }
  
  let pageToken: string | undefined;
  if (settings.facebook_page_token_enc) {
    try {
      pageToken = decrypt(settings.facebook_page_token_enc);
    } catch {}
  }
  
  return {
    connected: settings.facebook_connected,
    pageId: settings.facebook_page_id,
    pageToken,
  };
}

export function getOAuthUrl(redirectUri: string, state: string): string {
  const appId = process.env.META_APP_ID || process.env.FACEBOOK_APP_ID;
  
  if (!appId) {
    throw new Error('Facebook APP_ID not configured');
  }
  
  const scopes = [
    'pages_show_list',
    'pages_read_engagement',
    'pages_manage_posts',
    'pages_manage_metadata',
  ].join(',');
  
  const url = new URL('https://www.facebook.com/v18.0/dialog/oauth');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('state', state);
  url.searchParams.set('scope', scopes);
  
  return url.toString();
}

export async function saveFacebookConfig(
  orgId: string,
  config: {
    pageId: string;
    pageName: string;
    pageToken: string;
    userToken: string;
  }
): Promise<void> {
  const supabase = createServiceClient();
  const { encrypt } = await import('@/lib/crypto');
  
  const updateData = {
    facebook_connected: true,
    facebook_page_id: config.pageId,
    facebook_page_name: config.pageName,
    facebook_page_token_enc: encrypt(config.pageToken),
    facebook_user_token_enc: encrypt(config.userToken),
  };
  
  const { data: existing } = await supabase
    .from('channel_settings')
    .select('id')
    .eq('org_id', orgId)
    .single();
  
  if (existing) {
    await supabase
      .from('channel_settings')
      .update(updateData)
      .eq('org_id', orgId);
  } else {
    await supabase
      .from('channel_settings')
      .insert({
        org_id: orgId,
        ...updateData,
      });
  }
}
