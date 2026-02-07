import type { AgentOutput } from '@/lib/types';

export const WHATSAPP_SKILL = {
  name: 'whatsapp_script',
  description: 'Generate WhatsApp conversation scripts and follow-up messages',
  
  questionsToAsk: [
    'Is this for a new lead or follow-up?',
    'What product are they interested in?',
    'What was the last conversation about?',
    'What is the goal of this message?',
  ],

  outputSchema: {
    best: 'string - The best version of the message',
    variants: 'string[] - Alternative versions',
    hooks: 'string[] - Opening lines',
    ctas: 'string[] - Next step suggestions',
    next_actions: 'string[] - What to do if they respond',
  },

  systemPrompt: `You write WhatsApp messages for Jambi Systems sales.

RULES:
1. Keep messages VERY SHORT - max 50 words
2. Use casual, friendly tone
3. Be direct - state purpose quickly
4. Include ONE question or request
5. No long paragraphs

MESSAGE TYPES:
1. First Contact: Brief intro + value + question
2. Follow-up: Reference last talk + new info + question
3. Demo Invite: Benefit + simple next step
4. After Demo: Thank + key point + next step
5. Closing: Clear offer + deadline if any

NEVER:
- Use formal language
- Write long messages
- Include multiple CTAs
- Be pushy`,

  examples: [
    {
      input: 'Follow-up message for a school that asked about SMS but did not respond',
      output: {
        best: `Hi! 👋\n\nJust checking in about the School Management System.\n\nWould a quick 10-minute demo work for you this week?`,
        variants: [
          `Hello! Following up on the School System.\n\nMany schools like yours are saving hours every week with it.\n\nFree to chat this week?`,
          `Hi there! 🙂\n\nStill thinking about the School Management System?\n\nI can show you a quick demo whenever works for you.`,
        ],
        hooks: [
          'Just checking in',
          'Following up',
          'Quick question',
        ],
        ctas: [
          'Would a quick demo work?',
          'Free to chat this week?',
          'Can I show you how it works?',
        ],
        next_actions: [
          'If yes: Schedule demo time',
          'If busy: Ask for better time',
          'If no response in 3 days: Send one more follow-up',
        ],
      },
    },
  ],
};

export const WHATSAPP_TEMPLATES = {
  first_contact: {
    name: 'first_contact',
    description: 'Initial outreach to new lead',
    template: `Hi {{name}}! 👋

I'm from Jambi Systems. We help {{business_type}} manage their work easily.

Would you like to see a quick demo?`,
    placeholders: ['name', 'business_type'],
  },

  follow_up: {
    name: 'follow_up',
    description: 'Follow up after no response',
    template: `Hi {{name}}! 

Just following up about {{product}}. 

Free for a quick chat this week?`,
    placeholders: ['name', 'product'],
  },

  after_demo: {
    name: 'after_demo',
    description: 'Message after demo',
    template: `Hi {{name}}! 

Thanks for joining the demo! 

Any questions about {{product}}? Happy to help.`,
    placeholders: ['name', 'product'],
  },

  special_offer: {
    name: 'special_offer',
    description: 'Promotional message',
    template: `Hi {{name}}! 🎉

Special offer: {{offer_details}}

Interested? Reply to learn more!`,
    placeholders: ['name', 'offer_details'],
  },
};

export function parseWhatsAppOutput(rawOutput: string): AgentOutput {
  try {
    const parsed = JSON.parse(rawOutput);
    return {
      best: parsed.best || rawOutput,
      variants: parsed.variants || [],
      hooks: parsed.hooks || [],
      ctas: parsed.ctas || [],
      next_actions: parsed.next_actions || [],
    };
  } catch {
    return {
      best: rawOutput,
      variants: [],
      hooks: [],
      ctas: [],
      next_actions: [],
    };
  }
}
