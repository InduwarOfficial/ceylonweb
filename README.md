# 🚀 CeylonTraders — Complete Website

Forex & Crypto Trading Community Website (Exness, Neex, Mexc, Weex) — Next.js + Supabase + Vercel

---

## ✨ තියෙන Features

| Feature | විස්තරය |
|---|---|
| **Home Page** | ලස්සන Hero Section, Glass Cards, Animations, Platforms, Why Us, How It Works, FAQ |
| **Register Popup** | Register Click කරාම New Member / Existing Member තෝරන්න පුළුවන් Animated Popup එකක් |
| **New Member** | Name, Email, Phone, City, Birthday, Password (Confirm එක්ක) |
| **Existing Member** | ඒවාට අමතරව Platform (Exness/Neex/Mexc/Weex) + Dynamic ID Field (`Enter Your Neex Id` / `Enter Your Mexc Uid` වගේ) |
| **Sign In** | Email + Password. ID Approve වෙන්න තියෙනවනම් Glass Waiting Message එක: *"Your Neex Id Not Approved By Admin"* |
| **Admin Panel** | `/admin` — Dashboard, Members (Enable/Disable), ID Section, Approve Section, Email/SMTP Settings, Feedbacks, Messages |
| **ID System** | Admin Manual ID Add කරාම ඒ ID එකට ගැලපෙන Members ලා Auto Approve වෙනවා |
| **Email Notification** | Pending ID එකක් තියෙනවනම් Admin ට SMTP හරහා Email එකක් යනවා (Template එක ඇතුළුව) |
| **Contact Page** | `/contact` — Form + Contact Info |
| **Live Chat Bot** | පහළ දකුණු පැත්තේ Floating Chat Widget එකක් |
| **Social Media** | WhatsApp, Telegram, Facebook, TikTok, Mail Icons |
| **Feedback** | Members ලාට Feedback දාන්න පුළුවන්, Home Page එකේ පෙන්නනවා |
| **Member Dashboard** | Sign In කරාම `/dashboard` එකට යනවා |

---

## 🛠️ Step-by-Step Deployment Guide

### Step 1: Supabase Project එකක් හදන්න
1. [supabase.com](https://supabase.com) ගිහින් අලුත් Project එකක් හදන්න (නම: `ceylontraders`)
2. Project එක Ready වුණාම **SQL Editor** → **New Query** → `supabase/schema.sql` file එකේ තියෙන SQL එක Copy කරලා **Run** කරන්න
3. **Project Settings → API** වලින් මේවා Copy කරගන්න:
   - Project URL
   - `anon` public key
   - `service_role` secret key ⚠️ (කාටත් පෙන්නන්න එපා)

### Step 2: Code එක GitHub වලට දාන්න
1. මේ `ceylon-traders` folder එක GitHub Repo එකක් විදියට Push කරන්න
   ```bash
   git init
   git add .
   git commit -m "CeylonTraders Website"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/ceylon-traders.git
   git push -u origin main
   ```

### Step 3: Vercel වල Deploy කරන්න
1. [vercel.com](https://vercel.com) ගිහින් **Add New → Project** → ඔබේ GitHub Repo එක තෝරන්න
2. **Environment Variables** වලට මේවා දාන්න:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL එක |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key එක |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key එක |
   | `SESSION_SECRET` | දිග Random String එකක් (උදා: `openssl rand -hex 32` වලින් හදන්න) |
   | `ADMIN_EMAIL` | ඔබේ Admin Email එක (උදා: `admin@ceylontraders.com`) |
   | `ADMIN_PASSWORD` | ⚠️ **අනිවාර්යයෙන්ම වෙනස් කරන්න!** |

3. **Deploy** ඔබන්න → 2-3 විනාඩියකින් Website එක Live වෙනවා 🎉

### Step 4: Admin Panel එකට යන්න
- Website එකේ URL එකට `/admin` දාලා යන්න (උදා: `https://ceylon-traders.vercel.app/admin`)
- `ADMIN_EMAIL` සහ `ADMIN_PASSWORD` එකෙන් Login වෙන්න

### Step 5: Email / SMTP Settings දාන්න
1. Admin Panel → **Email** Section එකට යන්න
2. Admin Notification Email එක දාන්න (උදා: `ceylontraders379@gmail.com`)
3. SMTP Settings පුරවන්න:
   - **Gmail නම්:** Host `smtp.gmail.com`, Port `587`, User ඔබේ Gmail එක, Password = **App Password** එකක්
     - Gmail App Password හදන්න: Google Account → Security → 2-Step Verification ON කරන්න → App Passwords → අලුත් එකක් හදන්න
   - **Test Email** Button එක ඔබලා වැඩ කරනවද බලන්න
4. **Save** කරන්න

---

## 🔄 වැඩ කරන විදිය (Workflow)

```
Existing Member Register
        │
        ▼
ID එක Admin Panel → ID Section එකේ Saved වෙලා තියෙනවද?
        │
   ┌────┴────┐
   │         │
  ඔව්        නැහැ
   │         │
   ▼         ▼
Approved   Pending
   │         │
   │         ├─► Admin ට Email යනවා (SMTP හරහා)
   │         └─► Sign In කරද්දි "Your {Platform} Id Not Approved By Admin" පෙන්නනවා
   ▼
Sign In කරන්න පුළුවන් ✅
```

**Admin ට පුළුවන්:**
- **ID Section:** Manual ID Add කරන්න → ඒ ID එකට ගැලපෙන Pending Members ලා **Auto Approve** වෙනවා
- **Approve Section:** Pending Members ලගේ Platform + ID Edit කරලා Save / Approve / Reject කරන්න
- **Members Section:** හැමෝම බලන්න, Enable / Disable කරන්න, Delete කරන්න
- **Email Section:** Notification Email එක සහ SMTP Settings වෙනස් කරන්න

---

## 📞 Contact Info (Site එකේ තියෙනවා)

- ✈️ Telegram: [@CeylonTraders18](https://t.me/CeylonTraders18)
- 📱 WhatsApp: +94 72 266 0999 / +94 76 736 9158
- 📧 Email: ceylontraders379@gmail.com

## 🔗 Affiliate Links වෙනස් කරන්න ඕන නම්

`app/page.jsx` එකේ `PLATFORMS` Array එකේ `url` වලට ඔබේ Affiliate Links දාන්න.
`components/Footer.jsx` එකේද ඒ Links තියෙනවා.

## 📁 Project Structure

```
ceylon-traders/
├── app/
│   ├── page.jsx              # Home Page (Hero, Platforms, Feedback, FAQ)
│   ├── contact/page.jsx      # Contact Page
│   ├── dashboard/page.jsx    # Member Dashboard (Sign In කරාම)
│   ├── admin/page.jsx        # Admin Panel
│   ├── admin/login/page.jsx  # Admin Login
│   └── api/                  # Backend API Routes
│       ├── auth/             # Register, Login, Logout, Me
│       ├── admin/            # Members, IDs, Approve, Settings
│       ├── feedback/         # Feedback Submit + List
│       └── contact/          # Contact Messages
├── components/               # Navbar, AuthModal, LiveChat, Footer, SocialIcons
├── lib/                      # Supabase, Auth (Session), Mailer (SMTP)
└── supabase/schema.sql       # Database Tables
```

---

## ⚠️ වැදගත්

- `ADMIN_PASSWORD` එක Deploy කරාම අනිවාර්යයෙන්ම වෙනස් කරන්න!
- `SUPABASE_SERVICE_ROLE_KEY` එක කාටත් Share කරන්න එපා — Server එකේ විතරක් තියෙන්න ඕන
- Trading වල අවදානමක් තියෙනවා — Members ලාට ඒ ගැන දැනුවත් කරන්න
