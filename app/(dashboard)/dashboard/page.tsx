import { createClient } from '@/lib/supabase/server';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import {
  TrendingUp,
  People,
  Campaign,
  CheckCircle,
  Schedule,
  Add,
} from '@mui/icons-material';
import Link from 'next/link';

async function getDashboardData(orgId: string) {
  const supabase = createClient();
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const [
    { count: pendingApprovals },
    { count: totalLeads },
    { count: newLeadsToday },
    { data: recentReminders },
    { data: routines },
  ] = await Promise.all([
    supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'pending'),
    supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId),
    supabase.from('leads').select('*', { count: 'exact', head: true }).eq('org_id', orgId).gte('created_at', today.toISOString()),
    supabase.from('reminders').select('*').eq('org_id', orgId).eq('status', 'pending').order('due_at', { ascending: true }).limit(5),
    supabase.from('routines').select('*').eq('org_id', orgId),
  ]);

  return {
    pendingApprovals: pendingApprovals || 0,
    totalLeads: totalLeads || 0,
    newLeadsToday: newLeadsToday || 0,
    recentReminders: recentReminders || [],
    routines: routines || [],
  };
}

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  const { data: membership } = await supabase
    .from('org_members')
    .select('org_id')
    .eq('user_id', user?.id)
    .single();

  const orgId = membership?.org_id;
  
  if (!orgId) {
    return <Box p={3}><Typography>Organization not found</Typography></Box>;
  }

  const data = await getDashboardData(orgId);

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={600}>
          Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back! Here is your marketing overview.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Stats Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Schedule color="warning" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Pending Approvals
                </Typography>
              </Box>
              <Typography variant="h4" fontWeight={600}>
                {data.pendingApprovals}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <People color="primary" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Total Leads
                </Typography>
              </Box>
              <Typography variant="h4" fontWeight={600}>
                {data.totalLeads}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <TrendingUp color="success" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  New Leads Today
                </Typography>
              </Box>
              <Typography variant="h4" fontWeight={600}>
                {data.newLeadsToday}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Campaign color="secondary" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Active Routines
                </Typography>
              </Box>
              <Typography variant="h4" fontWeight={600}>
                {data.routines.filter((r: any) => r.enabled).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Quick Actions
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Button
                    component={Link}
                    href="/generator"
                    variant="outlined"
                    fullWidth
                    startIcon={<Add />}
                  >
                    Generate Post
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    component={Link}
                    href="/leads"
                    variant="outlined"
                    fullWidth
                    startIcon={<People />}
                  >
                    Add Lead
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    component={Link}
                    href="/talk-to-manager"
                    variant="outlined"
                    fullWidth
                    startIcon={<Campaign />}
                  >
                    Talk to Manager
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    component={Link}
                    href="/routines"
                    variant="outlined"
                    fullWidth
                    startIcon={<Schedule />}
                  >
                    View Routines
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Today's Tasks */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Today&apos;s Reminders
              </Typography>
              {data.recentReminders.length === 0 ? (
                <Typography color="text.secondary">No pending reminders</Typography>
              ) : (
                <List dense>
                  {data.recentReminders.map((reminder: any) => (
                    <ListItem key={reminder.id}>
                      <ListItemIcon>
                        <CheckCircle color="action" />
                      </ListItemIcon>
                      <ListItemText
                        primary={reminder.title}
                        secondary={reminder.due_at ? new Date(reminder.due_at).toLocaleDateString() : 'No due date'}
                      />
                      <Chip
                        label={reminder.priority}
                        size="small"
                        color={
                          reminder.priority === 'high' ? 'error' :
                          reminder.priority === 'medium' ? 'warning' : 'default'
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              )}
              <Button
                component={Link}
                href="/reminders"
                size="small"
                sx={{ mt: 1 }}
              >
                View All Reminders
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Routine Status */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Routine Status
              </Typography>
              <Grid container spacing={2}>
                {['daily', 'weekly', 'monthly'].map((type) => {
                  const routine = data.routines.find((r: any) => r.type === type);
                  return (
                    <Grid item xs={12} sm={4} key={type}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          bgcolor: routine?.enabled ? 'success.light' : 'grey.100',
                          color: routine?.enabled ? 'success.contrastText' : 'text.secondary',
                        }}
                      >
                        <Typography variant="subtitle1" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                          {type} Routine
                        </Typography>
                        <Typography variant="body2">
                          {routine?.enabled ? 'Active' : 'Not configured'}
                        </Typography>
                        {routine?.last_run_at && (
                          <Typography variant="caption">
                            Last run: {new Date(routine.last_run_at).toLocaleString()}
                          </Typography>
                        )}
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
