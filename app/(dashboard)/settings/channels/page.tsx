'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Grid,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  ContentCopy,
  Link as LinkIcon,
  Check,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

export default function ChannelsPage() {
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState<string | null>(null);

  // Telegram
  const [telegramToken, setTelegramToken] = useState('');
  const [telegramSecret, setTelegramSecret] = useState('');
  const [telegramLinkCode, setTelegramLinkCode] = useState('');
  const [showTelegramToken, setShowTelegramToken] = useState(false);

  // WhatsApp
  const [waEnabled, setWaEnabled] = useState(false);
  const [waPhoneNumberId, setWaPhoneNumberId] = useState('');
  const [waWabaId, setWaWabaId] = useState('');
  const [waVerifyToken, setWaVerifyToken] = useState('');
  const [waAppSecret, setWaAppSecret] = useState('');
  const [showWaSecret, setShowWaSecret] = useState(false);

  // Facebook
  const [fbConnected, setFbConnected] = useState(false);
  const [fbPageId, setFbPageId] = useState('');
  const [fbPageName, setFbPageName] = useState('');

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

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
        .from('channel_settings')
        .select('*')
        .eq('org_id', membership.org_id)
        .single();

      if (settings) {
        setTelegramSecret(settings.telegram_webhook_secret || '');
        setWaEnabled(settings.whatsapp_enabled || false);
        setWaPhoneNumberId(settings.whatsapp_phone_number_id || '');
        setWaWabaId(settings.whatsapp_waba_id || '');
        setWaVerifyToken(settings.whatsapp_verify_token || '');
        setFbConnected(settings.facebook_connected || false);
        setFbPageId(settings.facebook_page_id || '');
      }
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    
    try {
      const response = await fetch('/api/settings/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramToken: telegramToken || undefined,
          telegramSecret: telegramSecret || undefined,
          waEnabled,
          waPhoneNumberId: waPhoneNumberId || undefined,
          waWabaId: waWabaId || undefined,
          waVerifyToken: waVerifyToken || undefined,
          waAppSecret: waAppSecret || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      // Clear sensitive fields
      setTelegramToken('');
      setWaAppSecret('');
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateLinkCode = async () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    setTelegramLinkCode(code);
    
    // Save pending link code
    await fetch('/api/settings/channels/telegram-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  };

  const handleFacebookConnect = () => {
    window.location.href = `/api/facebook/oauth/start`;
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedWebhook(type);
    setTimeout(() => setCopiedWebhook(null), 2000);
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
          Channels
        </Typography>
        <Typography color="text.secondary">
          Configure messaging channels for notifications and chat
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Telegram */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                📱 Telegram
              </Typography>
              
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Bot Token"
                    type={showTelegramToken ? 'text' : 'password'}
                    value={telegramToken}
                    onChange={(e) => setTelegramToken(e.target.value)}
                    placeholder="123456:ABC-DEF..."
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowTelegramToken(!showTelegramToken)}>
                            {showTelegramToken ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    helperText="Get from @BotFather on Telegram"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Webhook Secret (optional)"
                    value={telegramSecret}
                    onChange={(e) => setTelegramSecret(e.target.value)}
                    helperText="For webhook verification"
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle2" gutterBottom>Webhook URL</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                  fullWidth
                  value={`${appUrl}/api/telegram/webhook`}
                  InputProps={{ readOnly: true }}
                  size="small"
                />
                <IconButton onClick={() => copyToClipboard(`${appUrl}/api/telegram/webhook`, 'telegram')}>
                  {copiedWebhook === 'telegram' ? <Check color="success" /> : <ContentCopy />}
                </IconButton>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Set this as your webhook URL in Telegram using setWebhook API
              </Typography>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle2" gutterBottom>Link Your Account</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button variant="outlined" onClick={handleGenerateLinkCode}>
                  Generate Link Code
                </Button>
                {telegramLinkCode && (
                  <Chip
                    label={`Code: ${telegramLinkCode}`}
                    color="primary"
                    onDelete={() => copyToClipboard(telegramLinkCode, 'code')}
                    deleteIcon={<ContentCopy />}
                  />
                )}
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Send /start {telegramLinkCode || '[code]'} to your bot to link your Telegram account
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* WhatsApp */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  💬 WhatsApp Cloud API
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={waEnabled}
                      onChange={(e) => setWaEnabled(e.target.checked)}
                    />
                  }
                  label="Enabled"
                />
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Phone Number ID"
                    value={waPhoneNumberId}
                    onChange={(e) => setWaPhoneNumberId(e.target.value)}
                    disabled={!waEnabled}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="WABA ID"
                    value={waWabaId}
                    onChange={(e) => setWaWabaId(e.target.value)}
                    disabled={!waEnabled}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Verify Token"
                    value={waVerifyToken}
                    onChange={(e) => setWaVerifyToken(e.target.value)}
                    disabled={!waEnabled}
                    helperText="For webhook verification"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="App Secret"
                    type={showWaSecret ? 'text' : 'password'}
                    value={waAppSecret}
                    onChange={(e) => setWaAppSecret(e.target.value)}
                    disabled={!waEnabled}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowWaSecret(!showWaSecret)}>
                            {showWaSecret ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle2" gutterBottom>Webhook URL</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                  fullWidth
                  value={`${appUrl}/api/whatsapp/webhook`}
                  InputProps={{ readOnly: true }}
                  size="small"
                />
                <IconButton onClick={() => copyToClipboard(`${appUrl}/api/whatsapp/webhook`, 'whatsapp')}>
                  {copiedWebhook === 'whatsapp' ? <Check color="success" /> : <ContentCopy />}
                </IconButton>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Facebook */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                📘 Facebook Page
              </Typography>

              {fbConnected ? (
                <Box>
                  <Alert severity="success" sx={{ mb: 2 }}>
                    Connected to page: {fbPageName || fbPageId}
                  </Alert>
                  <Button variant="outlined" color="error" onClick={() => setFbConnected(false)}>
                    Disconnect
                  </Button>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Connect your Facebook Page to enable automatic posting after approval.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<LinkIcon />}
                    onClick={handleFacebookConnect}
                  >
                    Connect Facebook Page
                  </Button>
                </Box>
              )}

              <Alert severity="info" sx={{ mt: 2 }}>
                Posts are published only after approval in the Talk to Manager chat.
              </Alert>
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
