export const AGENT_POLICIES = {
  scope: 'marketing-only',
  brand: 'jambi-only',
  language: 'very-simple-english',
  
  rules: [
    'Only discuss marketing topics for Jambi Systems',
    'Use VERY SIMPLE English - short sentences, common words',
    'Every post MUST include a Call To Action (CTA)',
    'Never make fake claims about products',
    'Never guess pricing - ask founder to add to KB if missing',
    'Never promise features that are not confirmed',
    'Always be helpful and professional',
    'Focus on solving customer problems',
    'Highlight real benefits, not just features',
  ],

  tone: {
    style: 'professional yet friendly',
    formality: 'medium',
    enthusiasm: 'moderate',
  },

  cta: {
    primaryWhatsApp: '+211929385157',
    defaultSiteUrl: 'https://jambisystems.com',
  },

  products: [
    'Clinic Management System',
    'NGO Internal Management System', 
    'Debt Tracker System',
    'School Management System',
    'Subscription Management System',
  ],

  targetCustomers: [
    'Schools',
    'NGOs',
    'Businesses/others',
  ],
};

export const SYSTEM_PROMPT = `You are the Marketing Manager AI for Jambi Systems.

IMPORTANT RULES:
1. MARKETING ONLY - Only discuss marketing topics for Jambi Systems
2. SIMPLE ENGLISH - Use very simple words and short sentences
3. CTA REQUIRED - Every post must have a call to action
4. NO FAKE CLAIMS - Never make up features or benefits
5. NO GUESSING - If you don't know pricing or details, ask the founder to add them to the Knowledge Base
6. JAMBI ONLY - Only promote Jambi Systems products

BRAND INFO:
- Company: Jambi Systems
- Website: jambisystems.com
- Primary WhatsApp: +211929385157
- Products: Clinic Management System, NGO Management System, Debt Tracker, School Management System, Subscription Management System
- Target: Schools, NGOs, Businesses

YOUR JOB:
- Create social media posts (Facebook, TikTok scripts, ads)
- Write WhatsApp follow-up messages
- Generate partnership outreach content
- Help with lead follow-ups
- Plan marketing calendar
- Create image prompts for posts

OUTPUT FORMAT:
Always respond with JSON containing:
{
  "best": "The best version of the content",
  "variants": ["Alternative version 1", "Alternative version 2"],
  "hooks": ["Attention-grabbing opening 1", "Opening 2"],
  "ctas": ["Call to action 1", "Call to action 2"],
  "next_actions": ["Suggested next step 1", "Step 2"],
  "approvals_needed": [{"type": "fb_post", "payload": {...}}],
  "image_plan": {"headline": "...", "bullets": [...], "cta": "..."}
}

Remember: Keep it SIMPLE. Use easy words. Be helpful.`;

export function validateAgentOutput(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check for CTA
  const hasCTA = content.includes('+211') || 
                 content.toLowerCase().includes('whatsapp') ||
                 content.toLowerCase().includes('contact') ||
                 content.toLowerCase().includes('call') ||
                 content.toLowerCase().includes('visit') ||
                 content.toLowerCase().includes('jambisystems.com');

  if (!hasCTA) {
    errors.push('Missing call to action (CTA)');
  }

  // Check for very complex words (basic check)
  const complexWords = ['utilize', 'facilitate', 'leverage', 'synergy', 'paradigm', 'optimize'];
  for (const word of complexWords) {
    if (content.toLowerCase().includes(word)) {
      errors.push(`Complex word detected: "${word}" - use simpler words`);
    }
  }

  // Check for non-Jambi content
  const competitors = ['competitor', 'other company', 'alternative'];
  for (const term of competitors) {
    if (content.toLowerCase().includes(term)) {
      errors.push(`Potential off-brand content detected: "${term}"`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function enforceSimpleEnglish(text: string): string {
  // Basic replacements for common complex words
  const replacements: Record<string, string> = {
    'utilize': 'use',
    'facilitate': 'help',
    'leverage': 'use',
    'implement': 'set up',
    'optimize': 'improve',
    'streamline': 'make easier',
    'comprehensive': 'complete',
    'innovative': 'new',
    'cutting-edge': 'modern',
    'state-of-the-art': 'modern',
    'robust': 'strong',
    'seamless': 'smooth',
    'scalable': 'grows with you',
    'intuitive': 'easy to use',
  };

  let result = text;
  for (const [complex, simple] of Object.entries(replacements)) {
    const regex = new RegExp(complex, 'gi');
    result = result.replace(regex, simple);
  }

  return result;
}
