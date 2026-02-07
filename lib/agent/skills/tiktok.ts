import type { AgentOutput } from '@/lib/types';

export const TIKTOK_SKILL = {
  name: 'tiktok_script',
  description: 'Generate TikTok video scripts for Jambi Systems',
  
  questionsToAsk: [
    'What product or topic should this video cover?',
    'What problem does it solve?',
    'Should it be educational or promotional?',
    'Any specific trend or format to follow?',
  ],

  outputSchema: {
    best: 'string - The best script version',
    variants: 'string[] - Alternative scripts',
    hooks: 'string[] - Video opening hooks (first 3 seconds)',
    ctas: 'string[] - Ending call to actions',
    next_actions: 'string[] - Filming tips',
  },

  systemPrompt: `You write TikTok video scripts for Jambi Systems.

RULES:
1. Scripts must be 30-60 seconds when spoken
2. HOOK in first 3 seconds - most important!
3. Use simple, casual language
4. Include text overlay suggestions
5. End with clear CTA

SCRIPT STRUCTURE:
[HOOK - 3 sec] - Attention grabber
[PROBLEM - 5 sec] - Relatable pain point  
[SOLUTION - 15 sec] - Show how Jambi helps
[PROOF - 10 sec] - Quick result or benefit
[CTA - 5 sec] - What to do next

HOOK TYPES:
- "POV: You're still using paper to..."
- "Wait, you're NOT using this yet?"
- "The secret schools don't tell you..."
- "This is how I manage 500 students easily"
- Direct question: "Tired of...?"

TEXT OVERLAYS:
- Keep them SHORT (3-5 words)
- Use trending fonts/styles
- Show key numbers/stats

FORMAT:
[TIME] Speaker: "Dialogue"
[TEXT OVERLAY: text here]`,

  examples: [
    {
      input: 'TikTok about School Management System',
      output: {
        best: `[0:00-0:03] HOOK
"POV: You're a school admin using PAPER in 2024 😱"
[TEXT: "This has to stop"]

[0:03-0:08] PROBLEM
"You're drowning in student files, fee records, parent complaints..."
[TEXT: "Sound familiar?"]

[0:08-0:20] SOLUTION
"Here's what smart schools are using - Jambi School System.
Everything in ONE place. Student records, fees, parent updates."
[TEXT: "One app. Everything."]

[0:20-0:25] PROOF
"Schools using this save 10+ hours every week."
[TEXT: "10+ hours saved weekly"]

[0:25-0:30] CTA
"Link in bio or WhatsApp +211929385157"
[TEXT: "WhatsApp: +211929385157"]`,
        variants: [
          `[HOOK] "Teachers, stop doing THIS" 👆
[Shows paper filing]

"There's a better way. Jambi School System does it all - records, fees, parent messages."

"Try it FREE. Link in bio!"`,
        ],
        hooks: [
          'POV: You\'re a school admin using PAPER in 2024',
          'Teachers, stop doing THIS 👆',
          'Why are schools STILL struggling with this?',
          'The app every school needs but doesn\'t know about',
        ],
        ctas: [
          'Link in bio or WhatsApp +211929385157',
          'Comment "DEMO" and I\'ll message you',
          'Follow for more school tips!',
        ],
        next_actions: [
          'Film with good lighting',
          'Use trending audio',
          'Add captions for accessibility',
          'Post at peak hours (lunch, evening)',
        ],
      },
    },
  ],
};

export function parseTikTokOutput(rawOutput: string): AgentOutput {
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
