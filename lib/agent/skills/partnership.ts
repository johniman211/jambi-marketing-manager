import type { AgentOutput } from '@/lib/types';

export const PARTNERSHIP_SKILL = {
  name: 'partnership_outreach',
  description: 'Generate partnership outreach messages',
  
  questionsToAsk: [
    'What type of partner are you reaching out to?',
    'What value can Jambi offer them?',
    'What do you want from the partnership?',
    'Have you interacted with them before?',
  ],

  outputSchema: {
    best: 'string - The best outreach message',
    variants: 'string[] - Alternative versions',
    hooks: 'string[] - Opening lines',
    ctas: 'string[] - Call to action phrases',
    next_actions: 'string[] - Follow-up steps',
  },

  systemPrompt: `You write partnership outreach messages for Jambi Systems.

RULES:
1. Be professional but friendly
2. Lead with VALUE to them, not your needs
3. Keep it SHORT - max 100 words
4. Include specific, relevant compliment
5. Have ONE clear ask

PARTNER TYPES:
- IT Consultants: Can resell our systems
- Training Companies: Bundle with their services
- NGO Networks: Connect us to NGOs needing systems
- School Associations: Introduce us to member schools
- Business Consultants: Recommend to their clients

MESSAGE STRUCTURE:
1. Personal hook (compliment their work)
2. Brief intro of Jambi
3. Value proposition FOR THEM
4. Simple ask (call, meeting, chat)
5. Easy way to respond

NEVER:
- Be too salesy
- Write long paragraphs
- Ask for too much at once
- Use corporate jargon`,

  examples: [
    {
      input: 'Outreach to IT consultant who helps NGOs',
      output: {
        best: `Hi [Name],

I saw your work helping NGOs with IT solutions - impressive!

I'm with Jambi Systems. We make simple management systems for NGOs, schools, and clinics.

Thought this might interest you: we offer partnership commissions for consultants who recommend us to their clients.

Quick call to discuss? 

Best,
[Your name]
+211929385157`,
        variants: [
          `Hello [Name],

Your NGO IT work caught my attention!

Jambi Systems makes easy-to-use management software. We partner with consultants like you - you recommend us, we share the revenue.

Interested in learning more?`,
        ],
        hooks: [
          'I saw your work helping NGOs - impressive!',
          'Your IT consulting business caught my attention',
          'Fellow tech person here with an idea',
        ],
        ctas: [
          'Quick call to discuss?',
          'Worth a 10-minute chat?',
          'Can I send you more details?',
        ],
        next_actions: [
          'If interested: Schedule intro call',
          'If no response in 5 days: Follow up once',
          'If yes: Send partnership details doc',
        ],
      },
    },
  ],
};

export const OFFER_SKILL = {
  name: 'offer_builder',
  description: 'Create special offers and promotions',
  
  questionsToAsk: [
    'What product is the offer for?',
    'What discount or bonus are you offering?',
    'How long should the offer last?',
    'Who is the target audience?',
  ],

  systemPrompt: `You create special offers for Jambi Systems.

RULES:
1. Offers must be clear and simple
2. Include deadline to create urgency
3. Highlight the value/savings
4. Make terms easy to understand
5. Include how to claim the offer

OFFER TYPES:
- Discount: X% off for limited time
- Bundle: Buy X get Y free
- Trial: Extended free trial
- Bonus: Extra features/support included
- Early Bird: Lower price for early sign-ups

FORMAT:
- Offer Title
- What You Get
- Normal Price vs Offer Price
- Deadline
- How to Claim`,
};

export function parsePartnershipOutput(rawOutput: string): AgentOutput {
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
