# CeylonTraders

A minimal, monochrome (black & white) community website for a Forex and Crypto trading group built around **Exness, Neex, Mexc and Weex**.

Built with **Next.js 14 (App Router) + Supabase (Postgres) + Vercel**, with email notifications over SMTP.

---

## Features

| Area | Details |
| --- | --- |
| **Home** | Apple-style hero, glass navigation, scroll animations, platforms, why us, three-step onboarding, feedback, FAQ, CTA |
| **Register popup** | Opens from the navbar or hero. First step offers **New Member** or **Existing Member** |
| **New Member** | Name, Email, Phone, City, Birthday, Password + Confirm Password |
| **Existing Member** | The same fields plus **Platform** (Exness / Neex / Mexc / Weex) and a dynamic ID field — `Enter Your Neex Id`, `Enter Your Exness Id`, `Enter Your Mexc Uid`, `Enter Your Weex Uid` |
| **Sign In** | Email + password. If the platform ID is not verified, an animated glass panel shows *"Your {Platform} Id Not Approved By Admin"* |
| **Admin panel** | `/admin` — Dashboard, Members, Saved IDs, Approve, Email, Feedback, Messages |
| **Members** | Every new and existing member with Name, Email, Phone, platform, status, plus per-member **Enable / Disable / Delete** |
| **Saved IDs** | Add a verified ID manually (platform + ID/UID). Platform can be changed later — the ID itself is locked. IDs can be deleted |
| **Auto approval** | Adding an ID that matches a pending member approves that member instantly |
| **Approve** | Full registration details, editable platform and ID, then Save / Approve / Reject |
| **Email** | Notification address + SMTP host/port/user/password/from, with a test-email button |
| **Contact** | `/contact` page with contact cards, social icons and a message form |
| **Live chat** | Floating support widget with quick replies and a WhatsApp shortcut |
| **Feedback** | Members can submit feedback; the latest entries appear on the homepage |
| **Dashboard** | Members-only area at `/dashboard` after sign in |

---

## How approval works

```
Existing member registers with a platform ID
                │
                ▼
   Is that ID already saved in Admin → Saved IDs?
                │
        ┌───────┴────────┐
       Yes              No
        │                │
        ▼                ▼
    Approved          Pending
        │                │
        │                ├──► Admin receives an email over SMTP
        │                └──► Sign in shows "Your {Platform} Id Not Approved By Admin"
        ▼
   Can sign in
```

An admin clears the pending state in two ways:

1. **Approve section** — review the details, correct the platform or ID, then Approve or Reject.
2. **Saved IDs section** — add the ID manually; any matching pending member is approved automatically.

---

## Deployment

### 1. Create the Supabase project

1. Sign in at [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor → New Query**, paste the whole of `supabase/INSTALL-ALL.sql` and **Run** it once — that single file creates every table, column, index and permission the site needs.
3. From **Project Settings → API**, copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key (server only — never expose this)

### 2. Push the code to GitHub

```bash
git init
git add .
git commit -m "CeylonTraders"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 3. Deploy on Vercel

1. [vercel.com](https://vercel.com) → **Add New → Project** → import the repository.
2. Add these environment variables:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key |
| `SESSION_SECRET` | Long random string (`openssl rand -hex 32`) |
| `ADMIN_EMAIL` | `ceylontraders379@gmail.com` |
| `ADMIN_PASSWORD` | Your own strong password — change this |

3. Deploy.

### 4. Set up email (SMTP)

1. Sign in at `/admin` with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Open the **Email** tab.
3. Notification email: `ceylontraders379@gmail.com`
4. For Gmail: host `smtp.gmail.com`, port `587`, user = your Gmail address, password = a Gmail **App Password** (Google Account → Security → 2-Step Verification → App passwords).
5. Press **Send test email**, then **Save settings**.

---

## AI chat bot + live chat

The floating chat button on every page is a two-mode support window: an **AI assistant** (Google Gemini) and a **human live chat**.

### One-time setup

1. **Database** — run `supabase/livechat.sql` in the Supabase SQL editor. It adds the AI/live-chat columns to `site_settings` and creates the `chat_sessions` + `chat_messages` tables.
2. **Gemini key** — open <https://aistudio.google.com/apikey>, click *Create API key*, then paste it in **Admin → AI & Bot → Gemini API key** and press **Save AI settings**.
3. **Email** — the live-chat notification email goes out through the SMTP settings in **Admin → Email**. Set the address that should receive new chats in **Admin → AI & Bot → Live chat notification email** (defaults to the notification email). Use *Send test live-chat email* to confirm.

### Model resilience

Google retires and overloads Gemini models regularly (you may see “This model is currently experiencing high demand”). The bot is built to never show that to a visitor:

- **Thinking budget off** — Gemini 3.x otherwise spends the reply budget “thinking” and returns an empty message.
- **Hedged requests** — if the preferred model has not answered in 3.5 s the next one starts in parallel (two at a time); first answer wins.
- **Model cooldown** — a model that 503s, times out or is retired is skipped for 4 minutes.
- **Quota aware** — Google's free tier allows roughly **20 messages per model per day**. A 429 is read together with Google's own “retry in 2h 44m” hint, and that model is rested until the reset instead of being hammered. The remaining models keep answering, and questions are spread across them, so the free budget is several times larger than a single model.
- **Reply cache** — a repeated, self-contained question is answered from memory: no API request, no quota, instant reply.
- **Auto-heal** — when a fallback model answers, that name is written back to your settings, so the panel always shows the model that really works.
- **Model health** — Admin → AI & Bot → **Check models** pings every candidate with your saved key, labels each one *ok / quota / congested / key* and lets you switch to a healthy one with one click (default: `gemini-3.6-flash`).
- **Honest messages** — a used-up quota or a congested model no longer shows “the key was rejected”. Only a genuine key problem does, and the widget then points the visitor to Live chat.

### What the bot does

- Reads the visitor's question first, then answers from a built-in CeylonTraders fact sheet (platforms, registration, ID approval, groups, contacts) plus any **extra instructions** you add in the admin panel.
- **Replies in the language of the question** — Sinhala in, Sinhala out; English in, English out (Singlish is answered in English).
- Never invents prices or promises profits, never asks for passwords, and reminds people that trading carries risk.
- If the question is not covered, it offers WhatsApp/Telegram instead of guessing.
- With no API key saved it still works: a built-in answer engine covers the most common questions so the widget is never dead.

### Live chat hand-off

1. The visitor asks for a human (or taps **Live chat**) → the widget asks for **name, email and reason**.
2. Sending the form creates a session, emails the notification inbox and opens the chat window with the header switched to *Live support*.
3. The visitor writes in the same window; an admin answers from **Admin → Live Chats**.
4. When the admin presses **Close chat**, the visitor's window shows *This chat has been closed* and the input is disabled — they can no longer write in that session. A **Chat with the assistant** button takes them straight back to the AI, so they are never stranded.

Sessions are protected by a per-chat token stored in the browser, so one visitor cannot read another visitor's conversation.

## Brand logo

The CeylonTraders lockup (`public/brand/logo.webp`, with `app/icon.png` as the favicon) is used in the navbar, footer, dashboard, register modal and admin panel through one shared component: `components/Logo.jsx`. The artwork carries its own black background, so it sits inside a rounded tile (`size="nav" | "footer" | "admin" | "modal"`) — the aspect ratio is fixed, so it never squashes or wraps.

## Database — one file to run

`supabase/INSTALL-ALL.sql` is the **only** SQL file in the project. It contains every migration from every round — members, saved IDs, site settings (including the hero logo, market backdrop, site background colours and contact address), feedback, contact messages, AI live chat, Analyse Discussion with replies + likes, admin accounts with per-section access, account-creation videos, replaceable images, indexes, helper functions, grants and row level security. Paste the whole file into Supabase → SQL Editor → **Run** once. Every statement is idempotent, so running it again after an update is harmless.

## Feedback

- **Moderated** — an existing member's feedback goes to **Admin → Feedback → Waiting for you** first. Nothing appears on the homepage until you publish it.
- **Edit before publishing** — press **Edit** on any card to rewrite the text, the name or the star rating, then **Save & publish**.
- **Delete / hide** — every card has **Delete** (removes it for good) and **Hide** (takes a published review off the site again).
- **Instant mode** — the switch *“Review feedback before it appears on the site”* can be turned off if you ever want reviews to publish themselves.
- The demo reviews that shipped with the site are gone; the homepage now shows only real, published feedback (or a tidy empty state).
- SQL: `supabase/feedback-moderation.sql`.

## Analyze Discussion

- **Posting** — existing members only. A post goes live for the other members the moment it is published (Admin → Analysis has a “Review new analyses before members see them” switch if you want to hold posts back).
- **My analysis / All analysis** — a tab switch at the top of `/analysis`. *My analysis* shows your own posts with a status chip (Published / Waiting for approval / Rejected) and any note from the admin. Signed-out visitors are asked to sign in.
- **Comments** — one level of threaded replies, plus a like (heart) on every comment with a live count. One like per member: tapping again removes it.
- **Images** — chart screenshots are deleted after `analysis_image_days` (default 7).

SQL to run once: `supabase/analysis.sql`, `supabase/analysis-auto-share.sql` and `supabase/analysis-comments-v2.sql` (replies + comment likes).


A members' chart-analysis board at **`/analysis`**.

- **Who can post:** signed-in **existing members** only (new members and visitors can read but not post or comment).
- **What a post holds:** title, platform, pair/symbol, timeframe, bias (buy / sell / neutral), the written reasoning and an optional chart screenshot.
- **Images** are compressed in the browser to a JPEG under ~1.5 MB, then deleted from the database automatically — the retention window is set in **Admin → Analysis** (default 7 days). A lazy cleanup runs on every read and also exists as the SQL function `ceylon_expire_analysis_images()` if you want a cron job.
- **Approval:** every submission lands in **Admin → Analysis → Waiting for approval**. Approve → it appears in the public feed instantly. Reject or delete removes it. You can also switch on *Publish automatically without review*.
- **Discussion:** every published analysis has its own comment thread (the "chat"), available to existing members.

### Setup

Run `supabase/INSTALL-ALL.sql` once in the Supabase SQL editor — it creates the settings columns and the `analysis_posts` / `analysis_comments` tables.

## SQL — one file, one run

`supabase/INSTALL-ALL.sql` — everything, in the right order, safe to re-run:

1. Grants + default privileges for the API roles
2. `members`, `saved_ids`, `site_settings` (all appearance / email / AI columns)
3. `feedbacks`, `contact_messages`, live chat (`chat_sessions`, `chat_messages`)
4. Analyse Discussion (`analysis_posts`, `analysis_comments`, `analysis_comment_likes`)
5. `admins`, `guide_videos`, replaceable images
6. Indexes, the image-expiry helper, row level security
7. A CHECK block that prints what actually exists

## Project structure

```
ceylon-traders/
├── app/
│   ├── page.jsx              # Home
│   ├── contact/page.jsx      # Contact
│   ├── dashboard/page.jsx    # Member area
│   ├── admin/page.jsx        # Admin panel
│   ├── admin/login/page.jsx  # Admin sign in
│   ├── globals.css           # Design system
│   └── api/                  # auth, admin, feedback, contact routes
├── components/               # Navbar, AuthModal, LiveChat, Footer, SocialIcons
├── lib/                      # Supabase client, session auth, SMTP mailer
└── supabase/INSTALL-ALL.sql  # The whole database — one file
```

---

## Group invite links

The WhatsApp and Telegram group invite links live in `components/SocialIcons.jsx` (`SOCIALS`):

```js
whatsapp1: 'https://chat.whatsapp.com/IUArtw6y3rjJQJ4MVXG8tm?s=cl&p=i&iam=2',
telegram:  'https://t.me/ceylonTraderssl',
```

They are never printed on the page — the tiles and icons simply open them in a new tab. Replace the URLs here when the invite links rotate.

## Customising

- **Affiliate links** — edit the `PLATFORMS` array in `app/page.jsx` and the platform links in `components/Footer.jsx` and `app/dashboard/page.jsx`.
- **Contact details** — `components/SocialIcons.jsx` (`SOCIALS`) drives every social link, and `components/Footer.jsx` / `app/contact/page.jsx` show the numbers.
- **Brand colours** — all colours live at the top of `app/globals.css` as CSS variables.

## Security notes

- Set a strong `ADMIN_PASSWORD` before going live.
- Never commit `.env` or share `SUPABASE_SERVICE_ROLE_KEY`.
- RLS is enabled on every table; all database access happens server-side with the service role key.
- Trading carries significant risk. Make sure visitors understand this.
