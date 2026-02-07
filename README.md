# Jambi Marketing Manager

AI-powered marketing management dashboard for Jambi Systems. A private dashboard application for managing marketing content generation, lead tracking, multi-channel messaging, and automated routines.

## Features

- **AI Content Generation**: Create Facebook posts, WhatsApp scripts, TikTok scripts, partnership outreach, and more
- **Lead Management**: Track leads through your sales pipeline with stages and follow-ups
- **Talk to Manager**: Chat interface to interact with your AI marketing assistant
- **Multi-Channel Integration**: Telegram, WhatsApp Cloud API, Facebook Page publishing
- **Automated Routines**: Daily, weekly, and monthly automated marketing tasks
- **Knowledge Base**: Store brand assets, product info, and content guidelines
- **Image Templates**: Generate branded images for Facebook posts
- **Approval System**: Review and approve AI-generated content before publishing

## Tech Stack

- **Frontend**: Next.js 14+ (App Router), React, Material UI v5, Tailwind CSS
- **Backend**: Next.js API Routes, Supabase (PostgreSQL + Auth)
- **AI Providers**: OpenAI, Anthropic, Local LLM (Ollama/vLLM compatible)
- **Channels**: Telegram Bot API, WhatsApp Cloud API, Facebook Graph API
- **Deployment**: Vercel with Cron Jobs

## Prerequisites

- Node.js 18+
- Supabase account
- OpenAI API key (or Anthropic / Local LLM)
- Optional: Telegram Bot, WhatsApp Business, Facebook Developer accounts

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd jambi-marketing-manager
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

**Required Variables:**

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Encryption (generate with: openssl rand -hex 32)
ENCRYPTION_KEY=your_32_byte_hex_key

# AI Providers (at least one required)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
# Or for local LLM:
LOCAL_LLM_BASE_URL=http://localhost:11434
LOCAL_LLM_API_KEY=optional

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Optional Channel Variables:**

```env
# Telegram
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_WEBHOOK_SECRET=random_secret

# WhatsApp Cloud API
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_VERIFY_TOKEN=random_verify_token
WHATSAPP_APP_SECRET=your_app_secret

# Facebook
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret

# Cron (for Vercel)
CRON_SECRET=random_secret
```

### 3. Database Setup

1. Create a new Supabase project at https://supabase.com

2. Run the migration in `supabase/migrations/00001_initial_schema.sql`:
   - Go to SQL Editor in Supabase dashboard
   - Paste and run the migration file contents
   - This creates all tables, indexes, RLS policies, and extensions

3. Enable Row Level Security (RLS) is already configured in the migration

4. (Optional) Generate Prisma client for type safety:
   ```bash
   npx prisma generate
   ```

### 4. Telegram Setup (Optional)

1. Create a bot with [@BotFather](https://t.me/BotFather)
2. Copy the bot token to `TELEGRAM_BOT_TOKEN`
3. Set the webhook:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url": "https://your-domain.com/api/telegram/webhook", "secret_token": "your_webhook_secret"}'
   ```

### 5. WhatsApp Setup (Optional)

1. Create a Meta Developer account and WhatsApp Business app
2. Configure the webhook URL: `https://your-domain.com/api/whatsapp/webhook`
3. Set the verify token to match `WHATSAPP_VERIFY_TOKEN`
4. Subscribe to the `messages` webhook field

### 6. Facebook Setup (Optional)

1. Create a Facebook App at https://developers.facebook.com
2. Add Facebook Login product
3. Configure OAuth redirect URI: `https://your-domain.com/api/facebook/oauth/callback`
4. Add required permissions: `pages_show_list`, `pages_manage_posts`, etc.

### 7. Run Development Server

```bash
npm run dev
```

Open http://localhost:3000

### 8. Deploy to Vercel

```bash
vercel deploy
```

The `vercel.json` file configures cron jobs for:
- Daily routine: 6 AM UTC (9 AM Africa/Khartoum)
- Weekly routine: Sunday 6 AM UTC
- Monthly routine: 1st of month 6 AM UTC

## Usage

### First-Time Setup

1. Sign up or log in at `/login`
2. Complete the onboarding wizard with your business information
3. Review and approve the Understanding Report
4. Configure AI providers in Settings > Integrations
5. (Optional) Connect channels in Settings > Channels

### Daily Workflow

1. **Check Dashboard**: View pending approvals and today's tasks
2. **Talk to Manager**: Ask your AI to generate content or follow-ups
3. **Review Approvals**: Approve or edit generated content
4. **Manage Leads**: Track and follow up with leads
5. **Run Generator**: Create specific content types on demand

### Content Generation

The AI generates content following these rules:
- Simple English (3rd-6th grade level)
- Always includes a CTA (WhatsApp, website, or demo booking)
- Never makes promises not configured in Knowledge Base
- Focuses only on marketing tasks

## Project Structure

```
├── app/
│   ├── (dashboard)/       # Protected dashboard pages
│   ├── api/               # API routes
│   ├── auth/              # Auth callback
│   ├── login/             # Login page
│   └── onboarding/        # Onboarding wizard
├── components/
│   ├── layout/            # Dashboard layout
│   └── theme.ts           # MUI theme
├── lib/
│   ├── agent/             # AI agent system
│   │   ├── manager.ts     # Main orchestrator
│   │   ├── memory.ts      # Memory retrieval
│   │   ├── policies.ts    # Rules and validation
│   │   └── skills/        # Generation skills
│   ├── channels/          # Channel integrations
│   ├── crypto/            # Encryption utilities
│   ├── email/             # Email sending
│   ├── image/             # Image rendering
│   ├── providers/         # AI provider adapters
│   ├── supabase/          # Supabase clients
│   └── types.ts           # TypeScript types
├── prisma/
│   └── schema.prisma      # Database schema
├── supabase/
│   └── migrations/        # SQL migrations
└── vercel.json            # Cron configuration
```

## Security

- All API keys are encrypted with AES-256-GCM before storing in database
- Row Level Security (RLS) on all database tables
- Server-side authorization checks on all API routes
- No API keys exposed to browser
- Webhook signature verification for Telegram and WhatsApp

## Troubleshooting

**Lint errors about missing modules**: Run `npm install` to install dependencies

**Supabase connection issues**: Verify your environment variables and that RLS is configured

**AI generation failing**: Check that at least one AI provider is configured in Settings > Integrations

**Webhook not receiving messages**: Verify webhook URLs are publicly accessible with valid HTTPS

## License

Private - Jambi Systems © 2024
