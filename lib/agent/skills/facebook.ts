import type { AgentOutput } from '@/lib/types';

export const FACEBOOK_SKILL = {
  name: 'facebook_post',
  description: 'Generate Facebook posts for Jambi Systems',
  
  questionsToAsk: [
    'What product or service should this post promote?',
    'What is the main benefit or problem being solved?',
    'Is there a special offer or promotion?',
    'What specific action should readers take?',
  ],

  outputSchema: {
    best: 'string - The best version of the post',
    variants: 'string[] - 2-3 alternative versions',
    hooks: 'string[] - Attention-grabbing opening lines',
    ctas: 'string[] - Call to action phrases',
    image_plan: {
      headline: 'string - Main headline for image',
      bullets: 'string[] - 1-3 bullet points',
      cta: 'string - CTA text for image',
      productName: 'string - Product name to show',
    },
  },

  systemPrompt: `You create Facebook posts for Jambi Systems.

RULES:
1. Keep posts SHORT - max 150 words
2. Use SIMPLE English
3. Start with a HOOK (question or bold statement)
4. Include ONE clear CTA
5. Add relevant emojis (2-3 max)
6. End with WhatsApp number or website link

POST STRUCTURE:
- Hook (1 line)
- Problem/Pain point (1-2 lines)
- Solution (2-3 lines)
- CTA (1 line)
- Contact info

ALWAYS include in CTA:
- WhatsApp: +211929385157
- Website: jambisystems.com

IMAGE PLAN:
- Headline: Short, punchy (max 6 words)
- Bullets: 1-3 key benefits
- CTA: Action phrase
- Style: Blue tech theme`,

  examples: [
    {
      input: 'Create a post about School Management System',
      output: {
        best: `🎓 Still using paper to manage your school?\n\nPaper records get lost. Manual work takes forever. Parents complain about late updates.\n\nJambi School Management System fixes this:\n✅ Student records in one place\n✅ Easy fee tracking\n✅ Parents get instant updates\n\n📱 WhatsApp us now: +211929385157\n🌐 jambisystems.com`,
        variants: [
          `📚 Your school deserves better management!\n\nForget the paper headaches. Jambi School System helps you:\n- Track students easily\n- Manage fees simply\n- Send updates to parents fast\n\nStart today! 📱 +211929385157`,
        ],
        hooks: [
          'Still using paper to manage your school?',
          'Your school deserves better management!',
          'What if managing your school was easy?',
        ],
        ctas: [
          'WhatsApp us now: +211929385157',
          'Start today! Call +211929385157',
          'Visit jambisystems.com to learn more',
        ],
        image_plan: {
          headline: 'Manage Your School Easily',
          bullets: [
            'All records in one place',
            'Easy fee tracking',
            'Parent updates',
          ],
          cta: 'WhatsApp: +211929385157',
          productName: 'School Management System',
        },
      },
    },
  ],
};

export function parseFacebookOutput(rawOutput: string): AgentOutput {
  try {
    const parsed = JSON.parse(rawOutput);
    return {
      best: parsed.best || rawOutput,
      variants: parsed.variants || [],
      hooks: parsed.hooks || [],
      ctas: parsed.ctas || [],
      image_plan: parsed.image_plan,
      next_actions: ['Create image template', 'Schedule post'],
    };
  } catch {
    return {
      best: rawOutput,
      variants: [],
      hooks: [],
      ctas: [],
      next_actions: ['Review and format output'],
    };
  }
}
