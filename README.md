# ClientBlog Engine

Automated blog generation and publishing platform for digital agencies. Manages multi-client blog content with AI-powered generation, approval workflows, and cross-platform publishing.

## Features

- Multi-client management dashboard
- AI-powered blog post generation (via DeepSeek)
- Content approval workflow
- Publishing to WordPress, Webflow, Shopify, and REST APIs
- Brand voice profiles per client
- Content calendar and topic queue
- Analytics and publish logs

## Tech Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Supabase (PostgreSQL + Auth)
- **AI**: DeepSeek API (OpenAI-compatible)
- **Cron**: Node.js scheduler for automated generation and publishing

## Quick Start

```bash
npm install
cp .env.example .env
# Fill in your Supabase and DeepSeek credentials in .env
npm run dev
```

## Full Deployment

See [SETUP.md](./SETUP.md) for complete VPS deployment instructions.
