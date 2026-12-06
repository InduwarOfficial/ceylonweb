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
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql` and **Run** it.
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
└── supabase/schema.sql       # Database schema
```

---

## Customising

- **Affiliate links** — edit the `PLATFORMS` array in `app/page.jsx` and the platform links in `components/Footer.jsx` and `app/dashboard/page.jsx`.
- **Contact details** — `components/SocialIcons.jsx` (`SOCIALS`) drives every social link, and `components/Footer.jsx` / `app/contact/page.jsx` show the numbers.
- **Brand colours** — all colours live at the top of `app/globals.css` as CSS variables.

## Security notes

- Set a strong `ADMIN_PASSWORD` before going live.
- Never commit `.env` or share `SUPABASE_SERVICE_ROLE_KEY`.
- RLS is enabled on every table; all database access happens server-side with the service role key.
- Trading carries significant risk. Make sure visitors understand this.
