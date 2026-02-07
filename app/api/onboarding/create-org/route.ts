import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const supabase = createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Use service role client to bypass RLS
    const serviceClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { name, slug } = await request.json();

    // Create organization
    const { data: org, error: orgError } = await serviceClient
      .from('organizations')
      .insert({
        name: name || 'My Organization',
        slug: slug || `org-${Date.now()}`,
      })
      .select()
      .single();

    if (orgError) {
      console.error('Org creation error:', orgError);
      return NextResponse.json({ error: orgError.message }, { status: 500 });
    }

    // Add user as owner
    const { error: memberError } = await serviceClient
      .from('org_members')
      .insert({
        org_id: org.id,
        user_id: user.id,
        role: 'owner',
      });

    if (memberError) {
      console.error('Member creation error:', memberError);
      return NextResponse.json({ error: memberError.message }, { status: 500 });
    }

    return NextResponse.json({ org });
  } catch (error) {
    console.error('Create org error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
