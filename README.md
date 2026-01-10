# Capsule

Capsule is a capture → reflection → execution system focused on daily and weekly reviews. It helps you turn reflection into action by capturing thoughts, tasks, and links; reflecting daily on what mattered, what's unresolved, and what's next; and generating weekly summaries that convert recurring unresolved items into actionable tasks.

## What is Capsule?

Capsule is a personal knowledge management system that helps you capture, organize, and retrieve information efficiently. It supports multiple entry types (notes, links, tasks, screenshots, voice recordings), semantic search, AI-powered auto-tagging, and a beautiful, intuitive interface.

## Core Loop

- **Capture** thoughts, tasks, and links throughout the day
- **Reflect daily** on what mattered, what's unresolved, and what's next
- **Generate weekly summaries** that synthesize daily reflections
- **Convert unresolved items** into tasks for execution
- **Review everything** in the Timeline for context and patterns

## Features

### Core Features
- **Multiple Entry Types**: Notes, Links, Tasks, Screenshots, Voice recordings, Daily Reflections, and Weekly Reviews
- **Rich Metadata**: Tags, people, mood, energy levels, and custom metadata
- **Powerful Search**: Keyword search with optional semantic search using embeddings
- **Timeline View**: Chronological view of all entries organized by day
- **Today Dashboard**: Quick overview of today's entries with filters
- **Task Management**: Task completion tracking with "Open Loops" panel
- **Entry Editing**: Full CRUD operations with keyboard shortcuts
- **Command Palette**: Quick navigation and entry creation (⌘K)
- **Daily Review**: Structured reflection system to review yesterday and plan for today
- **Weekly Review**: Synthesize daily reflections into weekly summaries with themes, wins, and patterns

### AI Features (Optional)
- **Auto-Tagging**: Automatically suggest tags, people, and summaries using Ollama
- **Semantic Search**: Find semantically similar entries using embeddings
- **Configurable**: Works with or without AI - hash-based fallback ensures functionality

### Daily Review Mode

Daily Review is a structured reflection system that helps you process yesterday's entries and plan for today. It compounds value by creating connections between your daily captures and building a habit of reflection.

**What it does:**
- Reviews yesterday's entries in a focused feed
- Prompts you to reflect on three key questions:
  - **What mattered?** - Identify the most important things from yesterday
  - **What's unresolved?** - Note what's still hanging or needs attention
  - **What's next?** - Plan your focus for today
- Links specific entries to your reflection, creating a web of connections
- Stores reflections as special entries that can be searched and referenced

**How to use:**
1. Navigate to **Review** in the sidebar or use the command palette (⌘K → "Daily Review: Yesterday")
2. Review yesterday's entries in the left panel - check boxes to include entries in your reflection
3. Fill in the three reflection sections on the right
4. Save your review (⌘Enter) - it will be created as a Reflection entry for today
5. View your saved reflection in the Timeline or search for it later

**Why it compounds value:**
- **Pattern Recognition**: Regular reviews help you spot patterns in your work and life
- **Context Building**: Linking entries to reflections creates rich context for future searches
- **Momentum Tracking**: See what you've accomplished and what's carrying forward
- **Knowledge Graph**: Reflections act as nodes connecting related entries across time
- **Habit Formation**: The daily practice builds a valuable archive of your thinking and growth

**Entry Points:**
- **Dashboard**: "Review Yesterday" button (top right) - changes to "View Today's Review" if already completed
- **Command Palette**: ⌘K → "Daily Review: Yesterday" or "Daily Review: View Latest Reflection"
- **Reminder Card**: Appears on Dashboard after 6pm if yesterday had 3+ entries and no reflection exists yet

**Keyboard Shortcuts:**
- `/` - Focus "What mattered?" textarea
- ⌘Enter (or Ctrl+Enter) - Save daily review

### Weekly Review Mode

Weekly Review synthesizes your daily reflections into a comprehensive weekly summary, helping you identify patterns, themes, and recurring issues across the week.

**What it does:**
- Aggregates all daily reflections from the current week (Monday-Sunday)
- Generates a structured summary with:
  - **What Stood Out**: 6-10 key insights from the week
  - **Wins**: 3-6 notable accomplishments
  - **Recurring Unresolved**: Up to 10 deduplicated items that appeared multiple times
  - **Themes**: 3-6 short labels capturing the week's focus areas
- Links the weekly review to all included daily reflections
- Provides week statistics (entries, tasks, top tags, top people)
- Stores as a special `WEEKLY_REFLECTION` entry type

**How it's generated:**
1. Navigate to **Weekly** in the sidebar
2. Review the list of daily reflections for the current week
3. Select which reflections to include (all selected by default)
4. Click "Generate Weekly Review" or "Regenerate" if one already exists
5. The system:
   - Fetches selected daily reflection content
   - Generates summary using AI (if enabled) or deterministic fallback
   - Creates/updates the weekly reflection entry
   - Links all selected daily reflections via `WeeklyLink` relationships
6. View the generated summary and statistics on the page
7. Access the full review in Timeline or Search

**AI Optional Behavior:**
- **With AI (Ollama enabled)**: Uses the configured Ollama model to generate rich, contextual summaries from reflection content
- **Without AI (fallback)**: Uses deterministic algorithms to:
  - Extract unresolved items from "What's Unresolved" sections
  - Deduplicate and rank by frequency
  - Extract wins from "What Mattered" first sentences
  - Identify themes from keyword frequency analysis
  - Generate summary bullets from patterns
- The system automatically falls back to deterministic mode if AI is unavailable or fails
- Both methods produce valid summaries stored in `rawMeta.weeklySummary`

**Data Model:**
- **Entry Type**: `WEEKLY_REFLECTION` - Special entry type for weekly reviews
- **weekKey**: ISO week format (e.g., "2025-W52") - stored in Entry.weekKey
- **dayKey**: Set to today's dayKey when created (for timeline display)
- **rawMeta.weeklySummary**: Contains the generated summary structure:
  ```json
  {
    "summary": ["bullet 1", "bullet 2", ...],
    "recurringUnresolved": ["item 1", "item 2", ...],
    "themes": ["theme1", "theme2", ...],
    "wins": ["win 1", "win 2", ...],
    "generatedAt": "ISO timestamp",
    "generatedBy": "ai" | "fallback"
  }
  ```
- **rawMeta.weekStartDayKey** / **rawMeta.weekEndDayKey**: Week range boundaries
- **rawMeta.linkedCount**: Number of daily reflections included
- **WeeklyLink**: Junction table connecting weekly reviews to daily reflections
  - `weeklyId` → WEEKLY_REFLECTION entry
  - `dailyReflectionId` → REFLECTION entry
- **Guardrails**: Only one weekly reflection per weekKey (updates existing if present)

**Entry Points:**
- **Sidebar**: "Weekly" navigation item
- **Timeline**: Weekly reviews appear with distinct badge and week range
- **Search**: Filter by "Weekly reviews" type or use quick filter pill

**Why it compounds value:**
- **Higher-Level Patterns**: See themes and patterns that emerge across days
- **Recurring Issues**: Identify unresolved items that persist across the week
- **Progress Tracking**: Compare weekly summaries to track growth and changes
- **Contextual Navigation**: Click through from weekly review to linked daily reflections
- **Knowledge Synthesis**: Weekly reviews become higher-level nodes in your knowledge graph

### Data Management
- **Export/Import**: Full data export/import in JSON format
- **Data Integrity**: Automatic integrity checks after import
- **Deduplication**: Smart merging of tags, people, and entries during import

## Running Locally

### Using SQLite (Default)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Switch to SQLite schema:**
   ```bash
   npm run db:use-sqlite
   ```

3. **Set DATABASE_URL (optional, defaults to file:./dev.db):**
   ```bash
   export DATABASE_URL="file:./dev.db"
   ```

4. **Run database migrations:**
   ```bash
   npm run db:migrate:dev
   ```

5. **Start dev server:**
   ```bash
   npm run dev
   ```

6. **Open [http://localhost:3000](http://localhost:3000)** in your browser

### Using Postgres Locally

1. **Set DATABASE_URL:**
   ```bash
   export DATABASE_URL="postgresql://user:password@localhost:5432/capsule"
   ```

2. **Switch to Postgres schema:**
   ```bash
   npm run db:use-postgres
   ```

3. **Run migrations:**
   ```bash
   npm run db:migrate:dev
   ```

### Prerequisites
- Node.js 18+ and npm
- SQLite (included with Prisma) OR Postgres (for production-like local dev)

### Additional Setup

- **Generate Prisma Client:**
   ```bash
   npm run db:generate
   ```

- **Seed with sample data (optional):**
   ```bash
   npm run db:seed
   ```

### Database Commands

- `npm run db:generate` - Generate Prisma Client
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio (database GUI)
- `npm run db:reset` - Reset database (deletes all data)
- `npm run reset-seed` - Reset database and reseed (useful for development)

## Optional Ollama Setup

Capsule can optionally use [Ollama](https://ollama.com) for AI-powered features:

1. **Install Ollama:**
   ```bash
   # macOS
   brew install ollama

   # Or download from https://ollama.com
   ```

2. **Start Ollama:**
   ```bash
   ollama serve
   ```

3. **Pull a model (recommended: llama3.1):**
   ```bash
   ollama pull llama3.1
   ```

4. **Configure in Capsule:**
   - Go to Settings → AI Auto-Tagging
   - Enable "Enable AI auto-tagging"
   - Set model name (e.g., `llama3.1`)
   - Set base URL (default: `http://localhost:11434`)
   - Click "Test Connection"

### AI Features Without Ollama

Capsule works perfectly fine without Ollama:
- Semantic search uses hash-based embeddings (deterministic but not semantically meaningful)
- Auto-tagging is disabled
- All other features work normally

## Project Structure

```
capsule/
├── app/                    # Next.js app directory
│   ├── actions/            # Server actions
│   ├── api/                # API routes
│   ├── capture/            # Capture page
│   ├── review/             # Daily Review page
│   ├── weekly/             # Weekly Review page
│   ├── search/             # Search page
│   ├── settings/           # Settings page
│   └── timeline/           # Timeline page
├── components/             # React components
│   ├── ui/                 # shadcn/ui components
│   └── ...                 # Feature components
├── lib/                    # Utility functions
├── prisma/                 # Prisma schema and migrations
│   ├── schema.prisma       # Database schema
│   ├── seed.ts             # Seed script
│   └── migrations/         # Migration files
└── scripts/               # Utility scripts
```

## Troubleshooting

### Database Issues

**Problem**: Database locked or migration errors
```bash
# Solution: Reset and reseed
npm run reset-seed
```

**Problem**: Prisma Client out of sync
```bash
# Solution: Regenerate Prisma Client
npm run db:generate
```

### Ollama Connection Issues

**Problem**: "Failed to connect to Ollama"
- Ensure Ollama is running: `ollama serve`
- Check the base URL in settings (default: `http://localhost:11434`)
- Verify the model exists: `ollama list`
- Try pulling the model again: `ollama pull llama3.1`

**Problem**: Embeddings endpoint not found
- Some Ollama models don't support `/api/embeddings`
- Capsule will automatically fall back to hash-based embeddings
- This is expected behavior and doesn't affect functionality

### Build Issues

**Problem**: TypeScript errors
```bash
# Solution: Regenerate Prisma Client
npm run db:generate
npm run build
```

**Problem**: Module not found errors
```bash
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Performance Issues

**Problem**: Slow semantic search
- Semantic search processes up to 200 candidates
- For large datasets, consider disabling semantic boost
- Hash-based embeddings are faster but less accurate

**Problem**: Slow import/export
- Large datasets may take time to process
- Import is sequential (not batched) for data integrity
- Consider exporting/importing in smaller chunks

## Version Bump Protocol

When releasing a new version:

1. **Update version in `package.json`:**
   ```json
   {
     "version": "0.2.0"
   }
   ```

2. **Create a migration for schema changes:**
   ```bash
   npm run db:migrate -- --name descriptive_name
   ```

3. **Update export version in `app/actions/export.ts`:**
   ```typescript
   const exportData = {
     version: "0.2.0",  // Update this
     // ...
   }
   ```

4. **Update import schema in `app/actions/import.ts` if needed:**
   - Add backward compatibility for older export versions
   - Update validation schemas if data structure changed

5. **Update README.md:**
   - Document new features
   - Update version references
   - Add migration notes if breaking changes

6. **Test thoroughly:**
   - Export from old version
   - Import into new version
   - Verify data integrity
   - Test all features

7. **Create git tag:**
   ```bash
   git tag -a v0.2.0 -m "Version 0.2.0"
   git push origin v0.2.0
   ```

### Breaking Changes

If a version includes breaking changes:
- Increment major version (e.g., 0.1.0 → 0.2.0)
- Document migration steps in README
- Provide migration script if needed
- Maintain backward compatibility in import for at least one major version

## Development

### Tech Stack
- **Framework**: Next.js 16 (App Router)
- **Database**: SQLite with Prisma ORM
- **UI**: React 19, Tailwind CSS, shadcn/ui
- **Forms**: React Hook Form + Zod validation
- **AI**: Ollama (optional)

### Key Dependencies
- `next` - React framework
- `prisma` - Database ORM
- `@prisma/client` - Prisma Client
- `zod` - Schema validation
- `react-hook-form` - Form management
- `cmdk` - Command palette
- `sonner` - Toast notifications

## Version

**Current: v0.1.1** — Stable Daily + Weekly Review loop with project management, timeline organization, and reflection-to-action workflows.

## Shipping Checklist

### Pre-Deployment

**Environment Check:**
- Ensure there's no stray `package-lock.json` above the repo root (e.g., in home directory)
  - Next.js may incorrectly detect workspace root if multiple lockfiles exist
  - Only `/Users/fren/capsule/package-lock.json` should be present

1. **Bump Version:**
   ```bash
   # Update version in package.json
   # Update version in app/actions/export.ts (line 60: version: "1.0")
   ```

2. **Database Migrations:**
   ```bash
   # Generate migration (if schema changed)
   npm run db:migrate -- --name descriptive_name
   
   # Deploy migrations to production
   npx prisma migrate deploy
   ```

3. **Environment Variables:**
   - `DATABASE_URL` - Database connection string
     - **Production (Postgres)**: `postgresql://user:password@host:5432/database`
     - **Local (SQLite)**: `file:./dev.db` or `file:./prisma/dev.db`
   - `NEXT_PUBLIC_BASE_URL` - Base URL for API calls (optional, defaults to localhost:3000)
   - `VERCEL_URL` - Auto-set by Vercel (used for internal API calls)

4. **Build & Test:**
   ```bash
   npm run build
   npm run start  # Test production build locally
   ```

### Production Deployment

1. **Set Environment Variables in Vercel:**
   - `DATABASE_URL` - Postgres connection string (e.g., from Vercel Postgres or external provider)

2. **Deploy:**
   ```bash
   # Vercel (recommended)
   vercel --prod
   ```
   - Prisma Client is generated automatically via `postinstall` script during build

3. **Run Migrations:**
   ```bash
   # After deployment, run migrations
   vercel env pull  # Get production env vars locally
   npx prisma migrate deploy
   ```
   - Or use Vercel's post-deploy hook to run migrations automatically

4. **Verify Deployment:**
   - Check health endpoint: `https://your-app.vercel.app/api/health`
   - Should return: `{"status":"ok","database":"connected"}`

### Deploying to Vercel

**Required Environment Variables:**
- `DATABASE_URL` - Postgres connection string (required)
  - Use Vercel Postgres or external provider (e.g., Neon, Supabase)
  - Format: `postgresql://user:password@host:5432/database`

**Migration Steps:**
1. Ensure schema is set to Postgres: `npm run db:use-postgres`
2. Commit schema changes
3. Deploy to Vercel: `vercel --prod`
4. After deployment, run migrations:
   ```bash
   vercel env pull  # Get production env vars
   npm run db:migrate:deploy
   ```

**Smoke Test Checklist:**
- [ ] Health check: `curl https://your-app.vercel.app/api/health`
- [ ] Create capture
- [ ] Run daily review
- [ ] Generate weekly preview
- [ ] Regenerate with confirm
- [ ] Convert unresolved to tasks
- [ ] Verify in timeline

### Smoke Tests

Run these tests to verify core functionality:

1. **Create Capture:**
   - Navigate to `/capture`
   - Create a new note with title and content
   - Verify it appears in Today dashboard
   - Verify it appears in Timeline

2. **Run Daily Review:**
   - Navigate to `/review`
   - Complete a daily review with all three sections
   - Save and verify it appears in Timeline
   - Verify it's linked to entries

3. **Generate Weekly Preview:**
   - Navigate to `/weekly`
   - Verify "Week in progress" badge shows (if current week)
   - Generate a weekly preview
   - Verify "Preview" chip appears in status
   - Verify preview appears in Timeline with correct formatting

4. **Regenerate with Confirm:**
   - On `/weekly` with existing preview
   - Click "Regenerate Preview"
   - Verify confirmation dialog appears
   - Confirm and verify regeneration succeeds

5. **Convert Unresolved to Tasks:**
   - On `/weekly` with daily reviews containing "What's Unresolved"
   - Use "Weekly Closure" section
   - Select items and convert to tasks
   - Verify tasks appear in Today dashboard
   - Verify tasks have `weekly_review` tag

6. **Verify in Timeline:**
   - Navigate to `/timeline`
   - Verify weekly review entry shows:
     - "Weekly Review" badge
     - Week range (e.g., "2025-W52 (Dec 22–Dec 28)")
     - "Preview" chip if applicable
     - Clean first paragraph snippet (no markdown headers)
   - Click weekly review and verify entry detail drawer opens
   - Verify all entries are clickable and open drawer

### Post-Deployment

- [ ] Health check passes: `curl https://your-app.vercel.app/api/health`
- [ ] All smoke tests pass
- [ ] Database migrations applied successfully
- [ ] No console errors in production
- [ ] Performance is acceptable
- [ ] All routes accessible
- [ ] Search functionality works
- [ ] AI features work (if enabled)

## License

Private - All rights reserved

## Support

For issues, questions, or contributions, please open an issue in the repository.
