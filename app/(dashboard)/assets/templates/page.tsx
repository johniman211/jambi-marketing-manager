'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Add,
  Delete,
  Visibility,
  Image as ImageIcon,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface ImageTemplate {
  id: string;
  name: string;
  headline: string;
  bullets: string[];
  cta: string;
  productName?: string;
  footer?: string;
  previewUrl?: string;
  createdAt: string;
}

export default function AssetsTemplatesPage() {
  const supabase = createClient();
  
  const [templates, setTemplates] = useState<ImageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [headline, setHeadline] = useState('');
  const [bullets, setBullets] = useState('');
  const [cta, setCta] = useState('Contact Us Today!');
  const [productName, setProductName] = useState('');
  const [footer, setFooter] = useState('');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      const { data } = await supabase
        .from('image_templates')
        .select('*')
        .eq('org_id', membership.org_id)
        .order('created_at', { ascending: false });

      if (data) {
        setTemplates(data.map((t: any) => ({
          id: t.id,
          name: t.name,
          headline: t.headline,
          bullets: t.bullets || [],
          cta: t.cta,
          productName: t.product_name,
          footer: t.footer,
          previewUrl: t.preview_url,
          createdAt: t.created_at,
        })));
      }
    }
    setLoading(false);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/images/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline,
          bullets: bullets.split('\n').filter(Boolean),
          cta,
          productName: productName || undefined,
          footer: footer || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate image');
      }

      setPreviewUrl(data.url);
      loadTemplates();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this template?')) {
      await supabase.from('image_templates').delete().eq('id', id);
      loadTemplates();
    }
  };

  const resetForm = () => {
    setHeadline('');
    setBullets('');
    setCta('Contact Us Today!');
    setProductName('');
    setFooter('');
    setPreviewUrl(null);
    setError(null);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Assets & Templates
          </Typography>
          <Typography color="text.secondary">
            Manage image templates for Facebook posts
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => { resetForm(); setDialogOpen(true); }}
        >
          Create Template
        </Button>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>
        Templates are rendered as 1080x1080 PNG images with blue tech styling for Facebook posts.
      </Alert>

      <Grid container spacing={3}>
        {templates.length === 0 ? (
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 6 }}>
                <ImageIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  No templates yet
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  Create your first image template for Facebook posts
                </Typography>
                <Button variant="contained" onClick={() => setDialogOpen(true)}>
                  Create Template
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ) : (
          templates.map((template) => (
            <Grid item xs={12} sm={6} md={4} key={template.id}>
              <Card>
                {template.previewUrl && (
                  <Box
                    component="img"
                    src={template.previewUrl}
                    alt={template.name}
                    sx={{
                      width: '100%',
                      height: 200,
                      objectFit: 'cover',
                    }}
                  />
                )}
                <CardContent>
                  <Typography variant="subtitle1" fontWeight={600} noWrap>
                    {template.headline}
                  </Typography>
                  {template.productName && (
                    <Typography variant="body2" color="primary">
                      {template.productName}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    Created {new Date(template.createdAt).toLocaleDateString()}
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                    {template.previewUrl && (
                      <IconButton
                        size="small"
                        href={template.previewUrl}
                        target="_blank"
                      >
                        <Visibility />
                      </IconButton>
                    )}
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(template.id)}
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

      {/* Create Template Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Image Template</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Main headline for the image"
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Product Name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., School Management System"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Bullet Points (one per line)"
                value={bullets}
                onChange={(e) => setBullets(e.target.value)}
                placeholder="Easy to use&#10;Save time&#10;Affordable"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Call to Action"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="Contact Us Today!"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Footer Text"
                value={footer}
                onChange={(e) => setFooter(e.target.value)}
                placeholder="Optional footer text"
              />
            </Grid>
          </Grid>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          {previewUrl && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>Preview:</Typography>
              <Box
                component="img"
                src={previewUrl}
                alt="Preview"
                sx={{ width: '100%', maxWidth: 400, borderRadius: 2 }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={!headline.trim() || generating}
          >
            {generating ? <CircularProgress size={24} /> : 'Generate Image'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
