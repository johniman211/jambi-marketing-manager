'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import {
  TrendingUp,
  People,
  Campaign,
  CheckCircle,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface Stats {
  totalPosts: number;
  totalLeads: number;
  demosScheduled: number;
  wonDeals: number;
  followupsSent: number;
  approvalRate: number;
}

export default function ReportsPage() {
  const supabase = createClient();
  
  const [tab, setTab] = useState(0);
  const [weeklyStats, setWeeklyStats] = useState<Stats | null>(null);
  const [monthlyStats, setMonthlyStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [topContent, setTopContent] = useState<any[]>([]);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      const orgId = membership.org_id;
      
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

      // Weekly stats
      const [
        { count: weeklyPosts },
        { count: weeklyLeads },
        { count: weeklyDemos },
        { count: weeklyWon },
        { count: weeklyFollowups },
        { count: weeklyApproved },
        { count: weeklyTotal },
      ] = await Promise.all([
        supabase.from('generations').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('approved', true).gte('created_at', oneWeekAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('created_at', oneWeekAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('stage', 'demo').gte('updated_at', oneWeekAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('stage', 'won').gte('updated_at', oneWeekAgo.toISOString()),
        supabase.from('chat_messages').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('channel', 'whatsapp').eq('sender', 'agent').gte('created_at', oneWeekAgo.toISOString()),
        supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'approved').gte('created_at', oneWeekAgo.toISOString()),
        supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('created_at', oneWeekAgo.toISOString()),
      ]);

      setWeeklyStats({
        totalPosts: weeklyPosts || 0,
        totalLeads: weeklyLeads || 0,
        demosScheduled: weeklyDemos || 0,
        wonDeals: weeklyWon || 0,
        followupsSent: weeklyFollowups || 0,
        approvalRate: weeklyTotal ? Math.round((weeklyApproved || 0) / weeklyTotal * 100) : 0,
      });

      // Monthly stats
      const [
        { count: monthlyPosts },
        { count: monthlyLeads },
        { count: monthlyDemos },
        { count: monthlyWon },
        { count: monthlyFollowups },
        { count: monthlyApproved },
        { count: monthlyTotal },
      ] = await Promise.all([
        supabase.from('generations').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('approved', true).gte('created_at', oneMonthAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('created_at', oneMonthAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('stage', 'demo').gte('updated_at', oneMonthAgo.toISOString()),
        supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('stage', 'won').gte('updated_at', oneMonthAgo.toISOString()),
        supabase.from('chat_messages').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('channel', 'whatsapp').eq('sender', 'agent').gte('created_at', oneMonthAgo.toISOString()),
        supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'approved').gte('created_at', oneMonthAgo.toISOString()),
        supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('created_at', oneMonthAgo.toISOString()),
      ]);

      setMonthlyStats({
        totalPosts: monthlyPosts || 0,
        totalLeads: monthlyLeads || 0,
        demosScheduled: monthlyDemos || 0,
        wonDeals: monthlyWon || 0,
        followupsSent: monthlyFollowups || 0,
        approvalRate: monthlyTotal ? Math.round((monthlyApproved || 0) / monthlyTotal * 100) : 0,
      });

      // Top content
      const { data: generations } = await supabase
        .from('generations')
        .select('*')
        .eq('org_id', orgId)
        .eq('approved', true)
        .order('created_at', { ascending: false })
        .limit(10);

      setTopContent(generations || []);
    }
    setLoading(false);
  };

  const currentStats = tab === 0 ? weeklyStats : monthlyStats;

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Reports
        </Typography>
        <Typography color="text.secondary">
          Performance analytics and insights
        </Typography>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Weekly" />
        <Tab label="Monthly" />
      </Tabs>

      {currentStats && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Campaign color="primary" sx={{ fontSize: 32, mb: 1 }} />
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.totalPosts}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Posts Created
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <People color="info" sx={{ fontSize: 32, mb: 1 }} />
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.totalLeads}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Leads Generated
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <TrendingUp color="warning" sx={{ fontSize: 32, mb: 1 }} />
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.demosScheduled}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Demos Scheduled
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <CheckCircle color="success" sx={{ fontSize: 32, mb: 1 }} />
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.wonDeals}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Deals Won
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.followupsSent}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Follow-ups Sent
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={2}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={600}>
                  {currentStats.approvalRate}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Approval Rate
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Top Content */}
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Recent Approved Content
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Content</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topContent.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} align="center">
                      <Typography color="text.secondary" py={2}>
                        No approved content yet
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  topContent.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        {new Date(item.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Chip label={item.type} size="small" />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 400 }}>
                        <Typography variant="body2" noWrap>
                          {item.output?.best || JSON.stringify(item.output).slice(0, 100)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}
