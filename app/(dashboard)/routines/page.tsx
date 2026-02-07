'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Switch,
  FormControlLabel,
  TextField,
  Button,
  Grid,
  Chip,
  Alert,
} from '@mui/material';
import { Schedule, PlayArrow } from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface Routine {
  id: string;
  type: 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
  config: {
    postsPerWeek?: number;
    partnerOutreachPerWeek?: number;
    followupsPerDay?: number;
    runTime?: string;
  };
  lastRunAt?: string;
}

export default function RoutinesPage() {
  const supabase = createClient();
  
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [orgId, setOrgId] = useState<string | null>(null);

  const defaultConfigs: Record<string, Routine['config']> = {
    daily: { followupsPerDay: 3, runTime: '09:00' },
    weekly: { postsPerWeek: 3, partnerOutreachPerWeek: 2, runTime: '09:00' },
    monthly: { runTime: '09:00' },
  };

  useEffect(() => {
    loadRoutines();
  }, []);

  const loadRoutines = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      setOrgId(membership.org_id);
      
      const { data } = await supabase
        .from('routines')
        .select('*')
        .eq('org_id', membership.org_id);

      const existingRoutines = data || [];
      const allRoutines: Routine[] = ['daily', 'weekly', 'monthly'].map(type => {
        const existing = existingRoutines.find((r: any) => r.type === type);
        return existing ? {
          id: existing.id,
          type: existing.type,
          enabled: existing.enabled,
          config: existing.config,
          lastRunAt: existing.last_run_at,
        } : {
          id: '',
          type: type as 'daily' | 'weekly' | 'monthly',
          enabled: false,
          config: defaultConfigs[type],
        };
      });

      setRoutines(allRoutines);
    }
    setLoading(false);
  };

  const handleToggle = async (type: string, enabled: boolean) => {
    if (!orgId) return;

    const routine = routines.find(r => r.type === type);
    if (!routine) return;

    setSaving(true);

    if (routine.id) {
      await supabase
        .from('routines')
        .update({ enabled })
        .eq('id', routine.id);
    } else {
      await supabase.from('routines').insert({
        org_id: orgId,
        type,
        enabled,
        config: routine.config,
      });
    }

    setRoutines(prev => prev.map(r => 
      r.type === type ? { ...r, enabled } : r
    ));
    setSaving(false);
  };

  const handleConfigChange = (type: string, key: string, value: any) => {
    setRoutines(prev => prev.map(r =>
      r.type === type ? { ...r, config: { ...r.config, [key]: value } } : r
    ));
  };

  const handleSaveConfig = async (type: string) => {
    if (!orgId) return;

    const routine = routines.find(r => r.type === type);
    if (!routine) return;

    setSaving(true);

    if (routine.id) {
      await supabase
        .from('routines')
        .update({ config: routine.config })
        .eq('id', routine.id);
    } else {
      const { data } = await supabase.from('routines').insert({
        org_id: orgId,
        type,
        enabled: routine.enabled,
        config: routine.config,
      }).select().single();

      if (data) {
        setRoutines(prev => prev.map(r =>
          r.type === type ? { ...r, id: data.id } : r
        ));
      }
    }

    setSaving(false);
  };

  const handleRunNow = async (type: string) => {
    try {
      await fetch(`/api/cron/${type}`);
      alert(`${type} routine triggered!`);
      loadRoutines();
    } catch (error) {
      console.error('Failed to run routine:', error);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Routines
        </Typography>
        <Typography color="text.secondary">
          Configure automated marketing tasks
        </Typography>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>
        Routines run automatically at the configured time (default 09:00 Africa/Khartoum).
        They create tasks, generate content drafts, and send summaries.
      </Alert>

      <Grid container spacing={3}>
        {routines.map((routine) => (
          <Grid item xs={12} md={4} key={routine.type}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                    {routine.type} Routine
                  </Typography>
                  <Switch
                    checked={routine.enabled}
                    onChange={(e) => handleToggle(routine.type, e.target.checked)}
                    disabled={saving}
                  />
                </Box>

                {routine.lastRunAt && (
                  <Chip
                    icon={<Schedule />}
                    label={`Last: ${new Date(routine.lastRunAt).toLocaleString()}`}
                    size="small"
                    sx={{ mb: 2 }}
                  />
                )}

                <Box sx={{ mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Run Time"
                    value={routine.config.runTime || '09:00'}
                    onChange={(e) => handleConfigChange(routine.type, 'runTime', e.target.value)}
                    helperText="24-hour format (Africa/Khartoum)"
                    sx={{ mb: 2 }}
                  />

                  {routine.type === 'daily' && (
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Follow-ups per day"
                      value={routine.config.followupsPerDay || 3}
                      onChange={(e) => handleConfigChange(routine.type, 'followupsPerDay', parseInt(e.target.value))}
                    />
                  )}

                  {routine.type === 'weekly' && (
                    <>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Posts per week"
                        value={routine.config.postsPerWeek || 3}
                        onChange={(e) => handleConfigChange(routine.type, 'postsPerWeek', parseInt(e.target.value))}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Partner outreach per week"
                        value={routine.config.partnerOutreachPerWeek || 2}
                        onChange={(e) => handleConfigChange(routine.type, 'partnerOutreachPerWeek', parseInt(e.target.value))}
                      />
                    </>
                  )}
                </Box>

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => handleSaveConfig(routine.type)}
                    disabled={saving}
                  >
                    Save
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<PlayArrow />}
                    onClick={() => handleRunNow(routine.type)}
                    disabled={!routine.enabled}
                  >
                    Run Now
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
