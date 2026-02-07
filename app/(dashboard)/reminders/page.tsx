'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Add,
  CheckCircle,
  RadioButtonUnchecked,
  Delete,
  Schedule,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueAt?: string;
  status: 'pending' | 'completed' | 'dismissed';
  priority: 'low' | 'medium' | 'high';
  source: 'manual' | 'agent' | 'routine';
  createdAt: string;
}

export default function RemindersPage() {
  const supabase = createClient();
  
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [orgId, setOrgId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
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
        .from('reminders')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('due_at', { ascending: true, nullsFirst: false });

      if (data) {
        setReminders(data.map((r: any) => ({
          id: r.id,
          title: r.title,
          description: r.description,
          dueAt: r.due_at,
          status: r.status,
          priority: r.priority,
          source: r.source,
          createdAt: r.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const handleAdd = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !orgId) return;

    await supabase.from('reminders').insert({
      org_id: orgId,
      title,
      description: description || null,
      due_at: dueAt || null,
      priority,
      source: 'manual',
      created_by: user.id,
    });

    setDialogOpen(false);
    setTitle('');
    setDescription('');
    setDueAt('');
    setPriority('medium');
    loadReminders();
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    await supabase.from('reminders').update({ status: newStatus }).eq('id', id);
    loadReminders();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('reminders').delete().eq('id', id);
    loadReminders();
  };

  const filteredReminders = reminders.filter(r => {
    if (tab === 0) return r.status === 'pending';
    if (tab === 1) return r.status === 'completed';
    return true;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Reminders
          </Typography>
          <Typography color="text.secondary">
            Track your tasks and to-dos
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setDialogOpen(true)}>
          Add Reminder
        </Button>
      </Box>

      <Card>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label={`Pending (${reminders.filter(r => r.status === 'pending').length})`} />
          <Tab label={`Completed (${reminders.filter(r => r.status === 'completed').length})`} />
          <Tab label="All" />
        </Tabs>

        <CardContent>
          {filteredReminders.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" py={4}>
              No reminders
            </Typography>
          ) : (
            <List>
              {filteredReminders.map((reminder) => (
                <ListItem
                  key={reminder.id}
                  secondaryAction={
                    <IconButton edge="end" onClick={() => handleDelete(reminder.id)}>
                      <Delete />
                    </IconButton>
                  }
                  sx={{ 
                    bgcolor: reminder.status === 'completed' ? 'grey.50' : 'transparent',
                    mb: 1,
                    borderRadius: 1,
                  }}
                >
                  <ListItemIcon>
                    <IconButton onClick={() => handleToggleStatus(reminder.id, reminder.status)}>
                      {reminder.status === 'completed' ? (
                        <CheckCircle color="success" />
                      ) : (
                        <RadioButtonUnchecked />
                      )}
                    </IconButton>
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography
                          sx={{
                            textDecoration: reminder.status === 'completed' ? 'line-through' : 'none',
                          }}
                        >
                          {reminder.title}
                        </Typography>
                        <Chip
                          label={reminder.priority}
                          size="small"
                          color={getPriorityColor(reminder.priority) as any}
                        />
                        {reminder.source !== 'manual' && (
                          <Chip label={reminder.source} size="small" variant="outlined" />
                        )}
                      </Box>
                    }
                    secondary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                        {reminder.description && (
                          <Typography variant="body2" color="text.secondary">
                            {reminder.description}
                          </Typography>
                        )}
                        {reminder.dueAt && (
                          <Chip
                            icon={<Schedule />}
                            label={new Date(reminder.dueAt).toLocaleDateString()}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Reminder</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            margin="normal"
          />
          <TextField
            fullWidth
            type="datetime-local"
            label="Due Date"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            margin="normal"
            InputLabelProps={{ shrink: true }}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Priority</InputLabel>
            <Select value={priority} label="Priority" onChange={(e) => setPriority(e.target.value as any)}>
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAdd} disabled={!title.trim()}>
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
