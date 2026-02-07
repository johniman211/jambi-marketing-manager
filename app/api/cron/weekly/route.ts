import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { handleAgentMessage } from '@/lib/agent/manager';
import { sendEmail, generateWeeklySummaryEmail } from '@/lib/email';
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
      .eq('type', 'weekly')
      .eq('enabled', true);

    if (!routines || routines.length === 0) {
      return NextResponse.json({ message: 'No weekly routines configured' });
    }

    const results = [];
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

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

        // Get weekly stats
        const { count: postsCreated } = await supabase
          .from('generations')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('approved', true)
          .gte('created_at', oneWeekAgo.toISOString());

        const { count: leadsGenerated } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .gte('created_at', oneWeekAgo.toISOString());

        const { count: demosScheduled } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('stage', 'demo')
          .gte('updated_at', oneWeekAgo.toISOString());

        const { count: followupsSent } = await supabase
          .from('chat_messages')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', orgId)
          .eq('channel', 'whatsapp')
          .eq('sender', 'agent')
          .gte('created_at', oneWeekAgo.toISOString());

        // Generate weekly plan
        const agentResponse = await handleAgentMessage({
          orgId,
          userId: owner.user_id,
          message: `Generate weekly marketing plan. This week we had: ${postsCreated || 0} posts, ${leadsGenerated || 0} new leads, ${demosScheduled || 0} demos. What should we focus on next week?`,
          channel: 'dashboard',
          skill: 'calendar',
        });

        // Send Telegram summary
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
              `📊 Weekly Summary\n\n` +
              `Posts: ${postsCreated || 0}\n` +
              `New Leads: ${leadsGenerated || 0}\n` +
              `Demos: ${demosScheduled || 0}\n` +
              `Follow-ups: ${followupsSent || 0}\n\n` +
              `Next week plan:\n${agentResponse.content.slice(0, 400)}...`
            );
          }
        }

        // Update routine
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
      message: 'Weekly routine completed',
      results 
    });
  } catch (error: any) {
    console.error('Weekly cron error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
