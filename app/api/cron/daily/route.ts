import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { handleAgentMessage } from '@/lib/agent/manager';
import { sendEmail, generateDailySummaryEmail } from '@/lib/email';
import { sendTelegramMessage, getBotToken } from '@/lib/channels/telegram';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (Vercel Cron)
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      // Allow without auth in dev
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const supabase = createServiceClient();

    // Get all organizations with daily routine enabled
    const { data: routines } = await supabase
      .from('routines')
      .select('*, organizations(*)')
      .eq('type', 'daily')
      .eq('enabled', true);

    if (!routines || routines.length === 0) {
      return NextResponse.json({ message: 'No daily routines configured' });
    }

    const results = [];

    for (const routine of routines) {
      const orgId = routine.org_id;
      
      try {
        // Get org owner
        const { data: owner } = await supabase
          .from('org_members')
          .select('user_id')
          .eq('org_id', orgId)
          .eq('role', 'owner')
          .single();

        if (!owner) continue;

        // Get founder profile for email
        const { data: profile } = await supabase
          .from('founder_profiles')
          .select('*')
          .eq('org_id', orgId)
          .single();

        // Generate daily plan via agent
        const agentResponse = await handleAgentMessage({
          orgId,
          userId: owner.user_id,
          message: 'Generate today\'s marketing plan. What should I post today? Any follow-ups needed? Create a Facebook post draft if appropriate.',
          channel: 'dashboard',
          skill: 'calendar',
        });

        // Get pending tasks and approvals
        const { data: pendingApprovals } = await supabase
          .from('approvals')
          .select('*')
          .eq('org_id', orgId)
          .eq('status', 'pending');

        const { data: reminders } = await supabase
          .from('reminders')
          .select('*')
          .eq('org_id', orgId)
          .eq('status', 'pending')
          .order('due_at', { ascending: true })
          .limit(5);

        // Create daily reminder
        await supabase.from('reminders').insert({
          org_id: orgId,
          title: 'Daily Marketing Tasks',
          description: agentResponse.output?.next_actions?.join('\n') || 'Check your dashboard for today\'s tasks',
          status: 'pending',
          priority: 'medium',
          source: 'routine',
          created_by: owner.user_id,
        });

        // Send Telegram notification if configured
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
              `🌅 Good morning!\n\n${agentResponse.content.slice(0, 500)}...\n\nCheck your dashboard for full details.`
            );
          }
        }

        // Update routine last run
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
      message: 'Daily routine completed',
      results 
    });
  } catch (error: any) {
    console.error('Daily cron error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
