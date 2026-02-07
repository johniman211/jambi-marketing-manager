import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { handleAgentMessage } from '@/lib/agent/manager';
import { sendTelegramMessage, getBotToken } from '@/lib/channels/telegram';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const supabase = createServiceClient();

    const { data: routines } = await supabase
      .from('routines')
      .select('*, organizations(*)')
      .eq('type', 'monthly')
      .eq('enabled', true);

    if (!routines || routines.length === 0) {
      return NextResponse.json({ message: 'No monthly routines configured' });
    }

    const results = [];
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    for (const routine of routines) {
      const orgId = routine.org_id;
      
      try {
        const { data: owner } = await supabase
          .from('org_members')
          .select('user_id')
          .eq('org_id', orgId)
          .eq('role', 'owner')
          .single();

        if (!owner) continue;

        // Get monthly stats
        const { count: totalPosts } = await supabase
          .from('generations')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('approved', true)
          .gte('created_at', oneMonthAgo.toISOString());

        const { count: totalLeads } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .gte('created_at', oneMonthAgo.toISOString());

        const { count: wonDeals } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('stage', 'won')
          .gte('updated_at', oneMonthAgo.toISOString());

        const { count: lostDeals } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('stage', 'lost')
          .gte('updated_at', oneMonthAgo.toISOString());

        // Generate monthly analysis
        const agentResponse = await handleAgentMessage({
          orgId,
          userId: owner.user_id,
          message: `Generate monthly marketing report and next month's strategy. This month: ${totalPosts || 0} posts created, ${totalLeads || 0} leads, ${wonDeals || 0} won, ${lostDeals || 0} lost. What worked? What should we change?`,
          channel: 'dashboard',
          skill: 'calendar',
        });

        // Send notification
        const botToken = await getBotToken(orgId);
        if (botToken) {
          const { data: userChannel } = await supabase
            .from('user_channels')
            .select('external_id')
            .eq('org_id', orgId)
            .eq('user_id', owner.user_id)
            .eq('channel', 'telegram')
            .single();

          if (userChannel) {
            await sendTelegramMessage(
              botToken,
              userChannel.external_id,
              `📈 Monthly Report\n\n` +
              `Posts: ${totalPosts || 0}\n` +
              `Leads: ${totalLeads || 0}\n` +
              `Won: ${wonDeals || 0}\n` +
              `Lost: ${lostDeals || 0}\n\n` +
              `Analysis:\n${agentResponse.content.slice(0, 500)}...`
            );
          }
        }

        await supabase
          .from('routines')
          .update({ last_run_at: new Date().toISOString() })
          .eq('id', routine.id);

        results.push({ orgId, status: 'success' });
      } catch (error: any) {
        results.push({ orgId, status: 'error', error: error.message });
      }
    }

    return NextResponse.json({ 
      message: 'Monthly routine completed',
      results 
    });
  } catch (error: any) {
    console.error('Monthly cron error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
