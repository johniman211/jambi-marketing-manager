'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Message,
  Phone,
  Email,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

const STAGES = [
  { value: 'new', label: 'New', color: 'default' },
  { value: 'interested', label: 'Interested', color: 'info' },
  { value: 'demo', label: 'Demo', color: 'primary' },
  { value: 'negotiating', label: 'Negotiating', color: 'warning' },
  { value: 'won', label: 'Won', color: 'success' },
  { value: 'lost', label: 'Lost', color: 'error' },
];

interface Lead {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  source?: string;
  stage: string;
  notes?: string;
  nextAction?: string;
  nextActionAt?: string;
  lastContact?: string;
  createdAt: string;
}

export default function LeadsPage() {
  const supabase = createClient();
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [source, setSource] = useState('');
  const [stage, setStage] = useState('new');
  const [notes, setNotes] = useState('');
  const [nextAction, setNextAction] = useState('');

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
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
        .from('leads')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('created_at', { ascending: false });

      if (data) {
        setLeads(data.map((l: any) => ({
          id: l.id,
          name: l.name,
          phone: l.phone,
          email: l.email,
          company: l.company,
          source: l.source,
          stage: l.stage,
          notes: l.notes,
          nextAction: l.next_action,
          nextActionAt: l.next_action_at,
          lastContact: l.last_contact,
          createdAt: l.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setCompany('');
    setSource('');
    setStage('new');
    setNotes('');
    setNextAction('');
    setEditingLead(null);
  };

  const handleOpenDialog = (lead?: Lead) => {
    if (lead) {
      setEditingLead(lead);
      setName(lead.name);
      setPhone(lead.phone || '');
      setEmail(lead.email || '');
      setCompany(lead.company || '');
      setSource(lead.source || '');
      setStage(lead.stage);
      setNotes(lead.notes || '');
      setNextAction(lead.nextAction || '');
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !orgId) return;

    const leadData = {
      org_id: orgId,
      name,
      phone: phone || null,
      email: email || null,
      company: company || null,
      source: source || null,
      stage,
      notes: notes || null,
      next_action: nextAction || null,
      created_by: user.id,
    };

    if (editingLead) {
      await supabase
        .from('leads')
        .update(leadData)
        .eq('id', editingLead.id);
    } else {
      await supabase.from('leads').insert(leadData);
    }

    setDialogOpen(false);
    resetForm();
    loadLeads();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this lead?')) {
      await supabase.from('leads').delete().eq('id', id);
      loadLeads();
    }
  };

  const handleGenerateFollowUp = async (lead: Lead) => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a WhatsApp follow-up message for lead: ${lead.name} from ${lead.company || 'unknown company'}. Stage: ${lead.stage}. Notes: ${lead.notes || 'None'}`,
          channel: 'dashboard',
          leadId: lead.id,
        }),
      });

      if (response.ok) {
        alert('Follow-up draft created! Check Talk to Manager.');
      }
    } catch (error) {
      console.error('Failed to generate follow-up:', error);
    }
  };

  const getStageChip = (stage: string) => {
    const stageConfig = STAGES.find(s => s.value === stage) || STAGES[0];
    return (
      <Chip 
        label={stageConfig.label} 
        size="small" 
        color={stageConfig.color as any}
      />
    );
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Leads
          </Typography>
          <Typography color="text.secondary">
            Manage your sales pipeline
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Add Lead
        </Button>
      </Box>

      {/* Pipeline Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {STAGES.map((stageItem) => {
          const count = leads.filter(l => l.stage === stageItem.value).length;
          return (
            <Grid item xs={6} sm={4} md={2} key={stageItem.value}>
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 2 }}>
                  <Typography variant="h4" fontWeight={600}>
                    {count}
                  </Typography>
                  <Chip
                    label={stageItem.label}
                    size="small"
                    color={stageItem.color as any}
                  />
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Leads Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Company</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Stage</TableCell>
                <TableCell>Source</TableCell>
                <TableCell>Next Action</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography color="text.secondary" sx={{ py: 4 }}>
                      No leads yet. Add your first lead!
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <Typography fontWeight={500}>{lead.name}</Typography>
                    </TableCell>
                    <TableCell>{lead.company || '-'}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        {lead.phone && (
                          <IconButton size="small" href={`tel:${lead.phone}`}>
                            <Phone fontSize="small" />
                          </IconButton>
                        )}
                        {lead.email && (
                          <IconButton size="small" href={`mailto:${lead.email}`}>
                            <Email fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>{getStageChip(lead.stage)}</TableCell>
                    <TableCell>{lead.source || '-'}</TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>
                        {lead.nextAction || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleGenerateFollowUp(lead)}
                        title="Generate Follow-up"
                      >
                        <Message />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(lead)}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(lead.id)}
                        color="error"
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingLead ? 'Edit Lead' : 'Add New Lead'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Stage</InputLabel>
                <Select
                  value={stage}
                  label="Stage"
                  onChange={(e) => setStage(e.target.value)}
                >
                  {STAGES.map((s) => (
                    <MenuItem key={s.value} value={s.value}>
                      {s.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g., Facebook, Referral"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Next Action"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g., Schedule demo call"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!name.trim()}>
            {editingLead ? 'Update' : 'Add Lead'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
