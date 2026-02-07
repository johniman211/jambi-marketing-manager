'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  Avatar,
  IconButton,
  CircularProgress,
  Chip,
  Collapse,
  Paper,
} from '@mui/material';
import {
  Send,
  SmartToy,
  Person,
  ExpandMore,
  ExpandLess,
  CheckCircle,
  Edit,
  Close,
} from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  createdAt: Date;
  actions?: Array<{
    type: string;
    label: string;
    approvalId?: string;
  }>;
  metadata?: {
    output?: any;
    contextUsed?: string[];
  };
}

export default function TalkToManagerPage() {
  const supabase = createClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [showContext, setShowContext] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.id)
        .single();

      if (membership) {
        setOrgId(membership.org_id);
        loadMessages(membership.org_id);
      }
    }
    init();
  }, [supabase]);

  const loadMessages = async (orgId: string) => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('org_id', orgId)
      .eq('channel', 'dashboard')
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      setMessages(data.reverse().map((m: any) => ({
        id: m.id,
        sender: m.sender,
        content: m.content,
        createdAt: new Date(m.created_at),
        actions: m.actions,
        metadata: m.metadata,
      })));
    }
    setLoadingMessages(false);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !orgId || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      sender: 'user',
      content: userMessage,
      createdAt: new Date(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          channel: 'dashboard',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      // Reload messages to get proper IDs
      await loadMessages(orgId);
    } catch (error: any) {
      // Add error message
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        sender: 'agent',
        content: `Sorry, something went wrong: ${error.message}`,
        createdAt: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: any) => {
    if (!action.approvalId) return;

    try {
      const response = await fetch(`/api/approvals/${action.approvalId}/${action.type}`, {
        method: 'POST',
      });

      if (response.ok) {
        // Reload messages
        if (orgId) await loadMessages(orgId);
      }
    } catch (error) {
      console.error('Action failed:', error);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Box sx={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight={600}>
          Talk to Manager
        </Typography>
        <Typography color="text.secondary">
          Chat with your AI Marketing Manager
        </Typography>
      </Box>

      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Messages Area */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {loadingMessages ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : messages.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <SmartToy sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                Start a conversation
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ask me to create posts, follow-ups, or help with marketing tasks
              </Typography>
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
                {[
                  'Create a Facebook post about School System',
                  'Write a follow-up for a lead',
                  'Generate a partnership outreach',
                  'Plan this week\'s content',
                ].map((suggestion) => (
                  <Chip
                    key={suggestion}
                    label={suggestion}
                    onClick={() => setInput(suggestion)}
                    variant="outlined"
                    size="small"
                  />
                ))}
              </Box>
            </Box>
          ) : (
            <>
              {messages.map((message) => (
                <Box
                  key={message.id}
                  sx={{
                    display: 'flex',
                    justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                    mb: 2,
                  }}
                >
                  <Box sx={{ maxWidth: '80%' }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                      {message.sender === 'agent' && (
                        <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                          <SmartToy sx={{ fontSize: 18 }} />
                        </Avatar>
                      )}
                      <Box>
                        <Paper
                          sx={{
                            p: 2,
                            bgcolor: message.sender === 'user' ? 'primary.main' : 'grey.100',
                            color: message.sender === 'user' ? 'white' : 'text.primary',
                            borderRadius: 2,
                          }}
                        >
                          <Typography
                            variant="body1"
                            sx={{ whiteSpace: 'pre-wrap' }}
                          >
                            {message.content}
                          </Typography>
                        </Paper>
                        
                        {/* Actions */}
                        {message.actions && message.actions.length > 0 && (
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            {message.actions.map((action, i) => (
                              <Button
                                key={i}
                                size="small"
                                variant={action.type === 'approve' ? 'contained' : 'outlined'}
                                color={action.type === 'skip' ? 'inherit' : 'primary'}
                                startIcon={
                                  action.type === 'approve' ? <CheckCircle /> :
                                  action.type === 'edit' ? <Edit /> :
                                  <Close />
                                }
                                onClick={() => handleAction(action)}
                              >
                                {action.label}
                              </Button>
                            ))}
                          </Box>
                        )}

                        {/* Context toggle */}
                        {message.metadata?.contextUsed && message.metadata.contextUsed.length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <Button
                              size="small"
                              onClick={() => setShowContext(showContext === message.id ? null : message.id)}
                              endIcon={showContext === message.id ? <ExpandLess /> : <ExpandMore />}
                            >
                              Context used
                            </Button>
                            <Collapse in={showContext === message.id}>
                              <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                                {message.metadata.contextUsed.map((ctx, i) => (
                                  <Typography key={i} variant="caption" display="block">
                                    • {ctx}
                                  </Typography>
                                ))}
                              </Box>
                            </Collapse>
                          </Box>
                        )}

                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                          {formatTime(message.createdAt)}
                        </Typography>
                      </Box>
                      {message.sender === 'user' && (
                        <Avatar sx={{ bgcolor: 'secondary.main', width: 32, height: 32 }}>
                          <Person sx={{ fontSize: 18 }} />
                        </Avatar>
                      )}
                    </Box>
                  </Box>
                </Box>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </Box>

        {/* Input Area */}
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              disabled={loading}
              multiline
              maxRows={4}
              size="small"
            />
            <Button
              variant="contained"
              onClick={handleSend}
              disabled={!input.trim() || loading}
              sx={{ minWidth: 48 }}
            >
              {loading ? <CircularProgress size={24} /> : <Send />}
            </Button>
          </Box>
        </Box>
      </Card>
    </Box>
  );
}
