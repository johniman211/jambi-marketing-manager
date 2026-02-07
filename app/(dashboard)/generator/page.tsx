'use client';

import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Chip,
  Grid,
  Divider,
} from '@mui/material';
import { AutoAwesome, ContentCopy, Check, Save } from '@mui/icons-material';

const TABS = [
  { label: 'Facebook', value: 'facebook' },
  { label: 'Ads', value: 'ads' },
  { label: 'WhatsApp Scripts', value: 'whatsapp' },
  { label: 'TikTok Scripts', value: 'tiktok' },
  { label: 'Calendar', value: 'calendar' },
  { label: 'Image Prompts', value: 'image_prompt' },
  { label: 'Partnerships', value: 'partnership' },
  { label: 'Offers', value: 'offer' },
];

export default function GeneratorPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: TABS[activeTab].value,
          prompt: prompt.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (!result) return;

    try {
      await fetch('/api/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: TABS[activeTab].value,
          prompt,
          output: result.output,
          provider: result.provider,
          model: result.model,
        }),
      });
    } catch (err) {
      console.error('Failed to save generation');
    }
  };

  const getPlaceholder = () => {
    switch (TABS[activeTab].value) {
      case 'facebook':
        return 'E.g., Create a post about School Management System highlighting easy fee tracking';
      case 'whatsapp':
        return 'E.g., Write a follow-up message for a school that showed interest but did not respond';
      case 'tiktok':
        return 'E.g., Create a 30-second script about NGO Management System';
      case 'partnership':
        return 'E.g., Write an outreach message to an IT consultant who works with NGOs';
      case 'offer':
        return 'E.g., Create a 20% discount offer for new schools signing up this month';
      case 'ads':
        return 'E.g., Create a Facebook ad for Clinic Management System targeting healthcare providers';
      case 'calendar':
        return 'E.g., Plan content for this week focusing on School Management System';
      case 'image_prompt':
        return 'E.g., Create an image concept for a post about easy school management';
      default:
        return 'Describe what you want to create...';
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Content Generator
        </Typography>
        <Typography color="text.secondary">
          Generate marketing content with AI assistance
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {TABS.map((tab) => (
            <Tab key={tab.value} label={tab.label} />
          ))}
        </Tabs>

        <CardContent>
          <TextField
            fullWidth
            multiline
            rows={4}
            placeholder={getPlaceholder()}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            sx={{ mb: 2 }}
          />

          <Button
            variant="contained"
            size="large"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AutoAwesome />}
            onClick={handleGenerate}
            disabled={!prompt.trim() || loading}
          >
            {loading ? 'Generating...' : 'Generate'}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {result && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight={600}>
                Generated Content
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  startIcon={copied ? <Check /> : <ContentCopy />}
                  onClick={() => handleCopy(result.output?.best || result.content)}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Save />}
                  onClick={handleSave}
                >
                  Save
                </Button>
              </Box>
            </Box>

            {/* Best Version */}
            <Paper sx={{ p: 2, bgcolor: 'primary.light', color: 'white', mb: 2 }}>
              <Typography variant="subtitle2" sx={{ opacity: 0.9, mb: 1 }}>
                Best Version
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                {result.output?.best || result.content}
              </Typography>
            </Paper>

            {/* Variants */}
            {result.output?.variants?.length > 0 && (
              <>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 3, mb: 1 }}>
                  Alternative Versions
                </Typography>
                <Grid container spacing={2}>
                  {result.output.variants.map((variant: string, i: number) => (
                    <Grid item xs={12} md={6} key={i}>
                      <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                          {variant}
                        </Typography>
                        <Button
                          size="small"
                          sx={{ mt: 1 }}
                          onClick={() => handleCopy(variant)}
                        >
                          Copy
                        </Button>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </>
            )}

            {/* Hooks */}
            {result.output?.hooks?.length > 0 && (
              <>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 3, mb: 1 }}>
                  Hooks / Opening Lines
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {result.output.hooks.map((hook: string, i: number) => (
                    <Chip
                      key={i}
                      label={hook}
                      onClick={() => handleCopy(hook)}
                      variant="outlined"
                    />
                  ))}
                </Box>
              </>
            )}

            {/* CTAs */}
            {result.output?.ctas?.length > 0 && (
              <>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 3, mb: 1 }}>
                  Call to Actions
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {result.output.ctas.map((cta: string, i: number) => (
                    <Chip
                      key={i}
                      label={cta}
                      onClick={() => handleCopy(cta)}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </>
            )}

            {/* Image Plan */}
            {result.output?.image_plan && (
              <>
                <Divider sx={{ my: 3 }} />
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Image Template Plan
                </Typography>
                <Paper sx={{ p: 2, bgcolor: 'info.light', color: 'info.contrastText' }}>
                  <Typography variant="body2">
                    <strong>Headline:</strong> {result.output.image_plan.headline}
                  </Typography>
                  {result.output.image_plan.bullets?.length > 0 && (
                    <Box sx={{ mt: 1 }}>
                      <strong>Bullets:</strong>
                      <ul style={{ margin: '4px 0', paddingLeft: 20 }}>
                        {result.output.image_plan.bullets.map((b: string, i: number) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </Box>
                  )}
                  <Typography variant="body2">
                    <strong>CTA:</strong> {result.output.image_plan.cta}
                  </Typography>
                </Paper>
              </>
            )}

            {/* Next Actions */}
            {result.output?.next_actions?.length > 0 && (
              <>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 3, mb: 1 }}>
                  Suggested Next Steps
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {result.output.next_actions.map((action: string, i: number) => (
                    <Chip key={i} label={action} size="small" />
                  ))}
                </Box>
              </>
            )}

            {/* Provider Info */}
            <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                Generated using {result.provider} ({result.model})
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
