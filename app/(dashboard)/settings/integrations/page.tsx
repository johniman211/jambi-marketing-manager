'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Grid,
  Chip,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Check,
  Close,
  PlayArrow,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

type ProviderStrategy = 'openai' | 'anthropic' | 'local' | 'auto' | 'dual-check';

export default function IntegrationsPage() {
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; error?: string }>>({});
  
  const [strategy, setStrategy] = useState<ProviderStrategy>('auto');
  const [openaiKey, setOpenaiKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [localUrl, setLocalUrl] = useState('');
  const [localKey, setLocalKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [showAnthropicKey, setShowAnthropicKey] = useState(false);
  const [showLocalKey, setShowLocalKey] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: membership } = await supabase
      .from('org_members')
      .select('org_id')
      .eq('user_id', user.id)
      .single();

    if (membership) {
      const { data: settings } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('org_id', membership.org_id)
        .single();

      if (settings) {
        setStrategy(settings.provider_strategy || 'auto');
        setLocalUrl(settings.local_llm_url || '');
        setSelectedModel(settings.selected_model || '');
        // Note: encrypted keys are not returned to client for security
      }
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    
    try {
      const response = await fetch('/api/settings/integrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy,
          openaiKey: openaiKey || undefined,
          anthropicKey: anthropicKey || undefined,
          localUrl: localUrl || undefined,
          localKey: localKey || undefined,
          selectedModel: selectedModel || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      // Clear sensitive fields after save
      setOpenaiKey('');
      setAnthropicKey('');
      setLocalKey('');
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (provider: 'openai' | 'anthropic' | 'local') => {
    setTesting(provider);
    setTestResults(prev => ({ ...prev, [provider]: { success: false } }));

    try {
      const response = await fetch('/api/settings/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });

      const result = await response.json();
      setTestResults(prev => ({ ...prev, [provider]: result }));
    } catch (error: any) {
      setTestResults(prev => ({ ...prev, [provider]: { success: false, error: error.message } }));
    } finally {
      setTesting(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Integrations
        </Typography>
        <Typography color="text.secondary">
          Configure AI providers for content generation
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Provider Strategy */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Provider Strategy
              </Typography>
              <FormControl fullWidth sx={{ mt: 2 }}>
                <InputLabel>Strategy</InputLabel>
                <Select
                  value={strategy}
                  label="Strategy"
                  onChange={(e) => setStrategy(e.target.value as ProviderStrategy)}
                >
                  <MenuItem value="auto">Auto - Use best available</MenuItem>
                  <MenuItem value="openai">OpenAI Only</MenuItem>
                  <MenuItem value="anthropic">Anthropic Only</MenuItem>
                  <MenuItem value="local">Local LLM Only</MenuItem>
                  <MenuItem value="dual-check">Dual Check - Compare outputs</MenuItem>
                </Select>
              </FormControl>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Auto will prefer OpenAI, then Anthropic, then Local if configured.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* OpenAI */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  OpenAI
                </Typography>
                {testResults.openai && (
                  <Chip
                    icon={testResults.openai.success ? <Check /> : <Close />}
                    label={testResults.openai.success ? 'Connected' : 'Failed'}
                    color={testResults.openai.success ? 'success' : 'error'}
                    size="small"
                  />
                )}
              </Box>
              <TextField
                fullWidth
                label="API Key"
                type={showOpenaiKey ? 'text' : 'password'}
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
                placeholder="sk-..."
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowOpenaiKey(!showOpenaiKey)}>
                        {showOpenaiKey ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                helperText="Leave empty to use existing key or environment variable"
              />
              <Button
                sx={{ mt: 2 }}
                startIcon={testing === 'openai' ? <CircularProgress size={16} /> : <PlayArrow />}
                onClick={() => handleTest('openai')}
                disabled={testing !== null}
              >
                Test Connection
              </Button>
              {testResults.openai?.error && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {testResults.openai.error}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Anthropic */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  Anthropic
                </Typography>
                {testResults.anthropic && (
                  <Chip
                    icon={testResults.anthropic.success ? <Check /> : <Close />}
                    label={testResults.anthropic.success ? 'Connected' : 'Failed'}
                    color={testResults.anthropic.success ? 'success' : 'error'}
                    size="small"
                  />
                )}
              </Box>
              <TextField
                fullWidth
                label="API Key"
                type={showAnthropicKey ? 'text' : 'password'}
                value={anthropicKey}
                onChange={(e) => setAnthropicKey(e.target.value)}
                placeholder="sk-ant-..."
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowAnthropicKey(!showAnthropicKey)}>
                        {showAnthropicKey ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                helperText="Leave empty to use existing key or environment variable"
              />
              <Button
                sx={{ mt: 2 }}
                startIcon={testing === 'anthropic' ? <CircularProgress size={16} /> : <PlayArrow />}
                onClick={() => handleTest('anthropic')}
                disabled={testing !== null}
              >
                Test Connection
              </Button>
              {testResults.anthropic?.error && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {testResults.anthropic.error}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Local LLM */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  Local LLM (Ollama / vLLM / OpenAI-compatible)
                </Typography>
                {testResults.local && (
                  <Chip
                    icon={testResults.local.success ? <Check /> : <Close />}
                    label={testResults.local.success ? 'Connected' : 'Failed'}
                    color={testResults.local.success ? 'success' : 'error'}
                    size="small"
                  />
                )}
              </Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Base URL"
                    value={localUrl}
                    onChange={(e) => setLocalUrl(e.target.value)}
                    placeholder="http://localhost:11434 or http://localhost:8000"
                    helperText="Ollama or OpenAI-compatible endpoint"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="API Key (optional)"
                    type={showLocalKey ? 'text' : 'password'}
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowLocalKey(!showLocalKey)}>
                            {showLocalKey ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Model Name"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    placeholder="llama2, mistral, gpt-4, etc."
                    helperText="Model to use for generation"
                  />
                </Grid>
              </Grid>
              <Button
                sx={{ mt: 2 }}
                startIcon={testing === 'local' ? <CircularProgress size={16} /> : <PlayArrow />}
                onClick={() => handleTest('local')}
                disabled={testing !== null || !localUrl}
              >
                Test Connection
              </Button>
              {testResults.local?.error && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {testResults.local.error}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Save Button */}
        <Grid item xs={12}>
          <Button
            variant="contained"
            size="large"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <CircularProgress size={24} /> : 'Save Settings'}
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}
