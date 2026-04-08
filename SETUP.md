# ClientBlog Engine - VPS Deployment Guide

## Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm** (comes with Node.js)
- **PM2** (`npm install -g pm2`)
- **nginx** (for serving the frontend)
- **certbot** (for free SSL via Let's Encrypt)

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL**, **anon key**, and **service role key** from Settings > API
3. Run the database migrations:

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Run all migrations
supabase db push
```

## 2. Get a DeepSeek API Key

1. Go to [platform.deepseek.com](https://platform.deepseek.com)
2. Create an account and add credits ($5-10 is plenty to start)
3. Generate an API key

## 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your actual values:
- `SUPABASE_URL` and `VITE_SUPABASE_URL` - your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - service role key (keep secret, server-side only)
- `VITE_SUPABASE_PUBLISHABLE_KEY` - anon/public key (safe for frontend)
- `DEEPSEEK_API_KEY` - your DeepSeek API key
- `UNSPLASH_ACCESS_KEY` - (optional) for stock photos

## 4. Build the Frontend

```bash
# Install dependencies
npm install

# Build for production
npm run build
```

This creates a `dist/` folder with the static site.

## 5. Set Up the Cron Server

```bash
# Install server dependencies
cd server
npm install
cd ..

# Test it locally
node server/index.js
```

You should see:
```
[server] Cron server running on port 3001
[server] Scheduled jobs:
  - Weekly post generation: Mondays at 6:00 AM
  - Auto-publish check: every 15 minutes
```

## 6. Deploy to VPS

### Copy files to your server

```bash
# From your local machine
rsync -avz --exclude node_modules --exclude .git \
  ./ user@your-vps:/var/www/clientblog/
```

### On the VPS

```bash
cd /var/www/clientblog

# Install frontend dependencies and build
npm install
npm run build

# Install server dependencies
cd server && npm install && cd ..

# Start the cron server with PM2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup  # Follow the output to enable auto-start on reboot
```

### Set up nginx

```bash
# Copy the nginx config
sudo cp deploy/nginx.conf /etc/nginx/sites-available/clientblog
sudo ln -s /etc/nginx/sites-available/clientblog /etc/nginx/sites-enabled/

# Edit the config - replace "your-domain.com" with your actual domain
sudo nano /etc/nginx/sites-available/clientblog

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

### Set up SSL

```bash
sudo certbot --nginx -d your-domain.com
```

## 7. Manual Triggers

The cron server exposes HTTP endpoints for manual triggers:

```bash
# Generate posts for all clients
curl -X POST http://localhost:3001/api/generate-posts

# Generate posts for a specific client
curl -X POST http://localhost:3001/api/generate-posts \
  -H "Content-Type: application/json" \
  -d '{"client_id": "uuid-here"}'

# Run auto-publish now
curl -X POST http://localhost:3001/api/publish

# Health check
curl http://localhost:3001/health
```

## 8. Monitoring

```bash
# View cron server logs
pm2 logs clientblog-cron

# Monitor processes
pm2 monit

# Restart if needed
pm2 restart clientblog-cron
```

## Cron Schedule

| Job | Schedule | Description |
|-----|----------|-------------|
| Post Generation | Mondays 6:00 AM | Generates weekly posts for all active clients |
| Auto-Publish | Every 15 min | Publishes approved posts that are past their scheduled time |

Edit `server/index.js` to adjust the cron schedule if needed.
