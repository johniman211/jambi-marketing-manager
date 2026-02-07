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
  Tabs,
  Tab,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Search,
  FilterList,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

const ASSET_TYPES = [
  { value: 'product', label: 'Product', color: '#1976d2' },
  { value: 'offer', label: 'Offer', color: '#9c27b0' },
  { value: 'audience', label: 'Audience', color: '#2e7d32' },
  { value: 'tone', label: 'Tone', color: '#ed6c02' },
  { value: 'rules', label: 'Rules', color: '#d32f2f' },
  { value: 'proof', label: 'Proof', color: '#0288d1' },
  { value: 'faq', label: 'FAQ', color: '#7b1fa2' },
  { value: 'examples', label: 'Examples', color: '#388e3c' },
];

interface BrandAsset {
  id: string;
  type: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}

export default function KnowledgeBasePage() {
  const supabase = createClient();
  
  const [assets, setAssets] = useState<BrandAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<BrandAsset | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [type, setType] = useState('product');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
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
        .from('brand_assets')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('created_at', { ascending: false });

      if (data) {
        setAssets(data.map((a: any) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          content: a.content,
          tags: a.tags || [],
          createdAt: a.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const resetForm = () => {
    setType('product');
    setTitle('');
    setContent('');
    setTags('');
    setEditingAsset(null);
  };

  const handleOpenDialog = (asset?: BrandAsset) => {
    if (asset) {
      setEditingAsset(asset);
      setType(asset.type);
      setTitle(asset.title);
      setContent(asset.content);
      setTags(asset.tags.join(', '));
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !orgId) return;

    const assetData = {
      org_id: orgId,
      type,
      title,
      content,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      created_by: user.id,
    };

    if (editingAsset) {
      await supabase
        .from('brand_assets')
        .update(assetData)
        .eq('id', editingAsset.id);
    } else {
      await supabase.from('brand_assets').insert(assetData);
    }

    setDialogOpen(false);
    resetForm();
    loadAssets();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this asset?')) {
      await supabase.from('brand_assets').delete().eq('id', id);
      loadAssets();
    }
  };

  const getTypeColor = (assetType: string) => {
    return ASSET_TYPES.find(t => t.value === assetType)?.color || '#666';
  };

  const filteredAssets = assets.filter(asset => {
    const matchesType = filterType === 'all' || asset.type === filterType;
    const matchesSearch = searchQuery === '' || 
      asset.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Knowledge Base
          </Typography>
          <Typography color="text.secondary">
            Brand assets and marketing content library
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Add Asset
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
            sx={{ minWidth: 250 }}
          />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={filterType}
              label="Type"
              onChange={(e) => setFilterType(e.target.value)}
            >
              <MenuItem value="all">All Types</MenuItem>
              {ASSET_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="body2" color="text.secondary">
            {filteredAssets.length} assets
          </Typography>
        </CardContent>
      </Card>

      {/* Assets Grid */}
      <Grid container spacing={2}>
        {filteredAssets.length === 0 ? (
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 6 }}>
                <Typography color="text.secondary">
                  {searchQuery || filterType !== 'all' 
                    ? 'No assets match your filters'
                    : 'No assets yet. Add your first brand asset!'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          filteredAssets.map((asset) => (
            <Grid item xs={12} sm={6} md={4} key={asset.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Chip
                      label={ASSET_TYPES.find(t => t.value === asset.type)?.label || asset.type}
                      size="small"
                      sx={{ bgcolor: getTypeColor(asset.type), color: 'white' }}
                    />
                    <Box>
                      <IconButton size="small" onClick={() => handleOpenDialog(asset)}>
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDelete(asset.id)} color="error">
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                  
                  <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                    {asset.title}
                  </Typography>
                  
                  <Typography 
                    variant="body2" 
                    color="text.secondary"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 4,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {asset.content}
                  </Typography>

                  {asset.tags.length > 0 && (
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 2 }}>
                      {asset.tags.slice(0, 3).map((tag, i) => (
                        <Chip key={i} label={tag} size="small" variant="outlined" />
                      ))}
                      {asset.tags.length > 3 && (
                        <Chip label={`+${asset.tags.length - 3}`} size="small" variant="outlined" />
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingAsset ? 'Edit Asset' : 'Add New Asset'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Type</InputLabel>
                <Select
                  value={type}
                  label="Type"
                  onChange={(e) => setType(e.target.value)}
                >
                  {ASSET_TYPES.map((t) => (
                    <MenuItem key={t.value} value={t.value}>
                      {t.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={8}
                label="Content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Tags (comma separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g., school, features, pricing"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleSave} 
            disabled={!title.trim() || !content.trim()}
          >
            {editingAsset ? 'Update' : 'Add Asset'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
