'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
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
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Launch,
  Campaign as CampaignIcon,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface Campaign {
  id: string;
  name: string;
  description?: string;
  status: 'draft' | 'approved' | 'posted';
  postedLink?: string;
  createdAt: string;
}

export default function CampaignsPage() {
  const supabase = createClient();
  
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'draft' | 'approved' | 'posted'>('draft');
  const [postedLink, setPostedLink] = useState('');

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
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
        .from('campaigns')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('created_at', { ascending: false });

      if (data) {
        setCampaigns(data.map((c: any) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          status: c.status,
          postedLink: c.posted_link,
          createdAt: c.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setStatus('draft');
    setPostedLink('');
    setEditingCampaign(null);
  };

  const handleOpenDialog = (campaign?: Campaign) => {
    if (campaign) {
      setEditingCampaign(campaign);
      setName(campaign.name);
      setDescription(campaign.description || '');
      setStatus(campaign.status);
      setPostedLink(campaign.postedLink || '');
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !orgId) return;

    const campaignData = {
      org_id: orgId,
      name,
      description: description || null,
      status,
      posted_link: postedLink || null,
      created_by: user.id,
    };

    if (editingCampaign) {
      await supabase
        .from('campaigns')
        .update(campaignData)
        .eq('id', editingCampaign.id);
    } else {
      await supabase.from('campaigns').insert(campaignData);
    }

    setDialogOpen(false);
    resetForm();
    loadCampaigns();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this campaign?')) {
      await supabase.from('campaigns').delete().eq('id', id);
      loadCampaigns();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'default';
      case 'approved': return 'info';
      case 'posted': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Campaigns
          </Typography>
          <Typography color="text.secondary">
            Organize your marketing campaigns
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          New Campaign
        </Button>
      </Box>

      <Grid container spacing={3}>
        {campaigns.length === 0 ? (
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 6 }}>
                <CampaignIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  No campaigns yet
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  Create your first campaign to organize your marketing content
                </Typography>
                <Button variant="contained" onClick={() => handleOpenDialog()}>
                  Create Campaign
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          campaigns.map((campaign) => (
            <Grid item xs={12} sm={6} md={4} key={campaign.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" fontWeight={600}>
                      {campaign.name}
                    </Typography>
                    <Chip
                      label={campaign.status}
                      size="small"
                      color={getStatusColor(campaign.status) as any}
                    />
                  </Box>
                  
                  {campaign.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {campaign.description}
                    </Typography>
                  )}

                  <Typography variant="caption" color="text.secondary">
                    Created {new Date(campaign.createdAt).toLocaleDateString()}
                  </Typography>

                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2, gap: 1 }}>
                    {campaign.postedLink && (
                      <IconButton
                        size="small"
                        href={campaign.postedLink}
                        target="_blank"
                      >
                        <Launch />
                      </IconButton>
                    )}
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(campaign)}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(campaign.id)}
                      color="error"
                    >
                      <Delete />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingCampaign ? 'Edit Campaign' : 'New Campaign'}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Campaign Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            margin="normal"
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Status</InputLabel>
            <Select
              value={status}
              label="Status"
              onChange={(e) => setStatus(e.target.value as any)}
            >
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="posted">Posted</MenuItem>
            </Select>
          </FormControl>
          {status === 'posted' && (
            <TextField
              fullWidth
              label="Posted Link"
              value={postedLink}
              onChange={(e) => setPostedLink(e.target.value)}
              margin="normal"
              placeholder="https://..."
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!name.trim()}>
            {editingCampaign ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
