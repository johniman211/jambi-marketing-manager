import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createPostImage } from '@/lib/image/render';
import type { ImagePlan } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { headline, bullets, cta, productName, footer } = body;

    if (!headline) {
      return NextResponse.json({ error: 'Headline is required' }, { status: 400 });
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

    // Get founder profile for contact info
    const { data: profile } = await supabase
      .from('founder_profiles')
      .select('whatsapp_number, main_site_url')
      .eq('org_id', membership.org_id)
      .single();

    const imagePlan: ImagePlan = {
      headline,
      bullets: bullets || [],
      cta: cta || 'Contact Us Today!',
      productName,
      footer,
    };

    const imageUrl = await createPostImage(membership.org_id, imagePlan, profile);

    // Save to image_templates table
    await supabase.from('image_templates').insert({
      org_id: membership.org_id,
      name: headline.slice(0, 50),
      headline,
      bullets: bullets || [],
      cta,
      product_name: productName,
      footer,
      preview_url: imageUrl,
      created_by: user.id,
    });

    return NextResponse.json({
      success: true,
      url: imageUrl,
    });
  } catch (error: any) {
    console.error('Image render error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
