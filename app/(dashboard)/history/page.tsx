'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Visibility,
  Refresh,
  FilterList,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface HistoryItem {
  id: string;
  type: string;
  prompt?: string;
  output: any;
  provider?: string;
  model?: string;
  approved: boolean;
  createdAt: string;
}

export default function HistoryPage() {
  const supabase = createClient();
  
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      const { data } = await supabase
        .from('generations')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (data) {
        setItems(data.map((g: any) => ({
          id: g.id,
          type: g.type,
          prompt: g.prompt,
          output: g.output,
          provider: g.provider,
          model: g.model,
          approved: g.approved,
          createdAt: g.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const handleRerun = async (item: HistoryItem) => {
    if (!item.prompt) return;

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: item.type,
          prompt: item.prompt,
        }),
      });

      if (response.ok) {
        loadHistory();
      }
    } catch (error) {
      console.error('Rerun failed:', error);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesType = filterType === 'all' || item.type === filterType;
    const matchesProvider = filterProvider === 'all' || item.provider === filterProvider;
    return matchesType && matchesProvider;
  });

  const uniqueTypes = [...new Set(items.map(i => i.type))];
  const uniqueProviders = [...new Set(items.map(i => i.provider).filter(Boolean))];

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          History
        </Typography>
        <Typography color="text.secondary">
          View past generations and chat interactions
        </Typography>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <FilterList color="action" />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Type</InputLabel>
            <Select value={filterType} label="Type" onChange={(e) => setFilterType(e.target.value)}>
              <MenuItem value="all">All Types</MenuItem>
              {uniqueTypes.map((type) => (
                <MenuItem key={type} value={type}>{type}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Provider</InputLabel>
            <Select value={filterProvider} label="Provider" onChange={(e) => setFilterProvider(e.target.value)}>
              <MenuItem value="all">All Providers</MenuItem>
              {uniqueProviders.map((provider) => (
                <MenuItem key={provider} value={provider}>{provider}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="body2" color="text.secondary">
            {filteredItems.length} items
          </Typography>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Content Preview</TableCell>
                <TableCell>Provider</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography color="text.secondary" py={4}>
                      No history items
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(item.createdAt).toLocaleTimeString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={item.type} size="small" />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 300 }}>
                      <Typography variant="body2" noWrap>
                        {item.output?.best || JSON.stringify(item.output).slice(0, 100)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {item.provider && (
                        <Chip label={item.provider} size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={item.approved ? 'Approved' : 'Draft'}
                        size="small"
                        color={item.approved ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" onClick={() => setSelectedItem(item)}>
                        <Visibility />
                      </IconButton>
                      {item.prompt && (
                        <IconButton size="small" onClick={() => handleRerun(item)}>
                          <Refresh />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!selectedItem} onClose={() => setSelectedItem(null)} maxWidth="md" fullWidth>
        <DialogTitle>Generation Details</DialogTitle>
        <DialogContent>
          {selectedItem && (
            <Box>
              <Typography variant="subtitle2" color="text.secondary">Type</Typography>
              <Typography sx={{ mb: 2 }}>{selectedItem.type}</Typography>

              {selectedItem.prompt && (
                <>
                  <Typography variant="subtitle2" color="text.secondary">Prompt</Typography>
                  <Typography sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{selectedItem.prompt}</Typography>
                </>
              )}

              <Typography variant="subtitle2" color="text.secondary">Output</Typography>
              <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 1, mb: 2 }}>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                  {selectedItem.output?.best || JSON.stringify(selectedItem.output, null, 2)}
                </Typography>
              </Box>

              {selectedItem.output?.variants?.length > 0 && (
                <>
                  <Typography variant="subtitle2" color="text.secondary">Variants</Typography>
                  {selectedItem.output.variants.map((v: string, i: number) => (
                    <Box key={i} sx={{ bgcolor: 'grey.50', p: 2, borderRadius: 1, mb: 1 }}>
                      <Typography variant="body2">{v}</Typography>
                    </Box>
                  ))}
                </>
              )}

              <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Provider: {selectedItem.provider || 'Unknown'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Model: {selectedItem.model || 'Unknown'}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedItem(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
