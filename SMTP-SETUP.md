# CeylonTraders — SMTP / Email Setup Guide

මේ guide එකෙන් CeylonTraders site එකේ **email notifications** වැඩ කරන විදිය හදාගන්න පුළුවන්.

---

## 1. මේ email එක යන්නේ කවදද?

Existing Member කෙනෙක් register වෙද්දී, එයා දෙන Platform ID එක Admin Panel එකේ **Saved IDs** වල නැත්නම්,
Admin ට මේ email එක යනවා:

```
Subject: Waiting To Approve Id Access CeylonTraders

Name-
Email-
Platform-
Id-
```

Email එක යන්නේ **Admin → Email** tab එකේ දාන **Notification email** එකට (default: `ceylontraders379@gmail.com`).

---

## 2. Gmail SMTP Setup (නොමිලේ, පහසුම)

### Step A — 2-Step Verification ON කරන්න

1. https://myaccount.google.com/security එකට යන්න (ඔබේ Gmail account එකෙන් login වෙලා)
2. **2-Step Verification** → **Turn on**
3. Phone number එක දීලා complete කරන්න

> ⚠️ මේක ON කරලා නැතුව **App Password** එකක් හදන්න බැහැ.

### Step B — App Password එකක් හදන්න

1. https://myaccount.google.com/apppasswords එකට යන්න
2. App name එකට `CeylonTraders` කියලා type කරන්න
3. **Create** ඔබන්න
4. එන **16-character password** එක copy කරන්න

එක පේන විදිය (අතර මැද space තිබ්බත් ප්‍රශ්නයක් නැහැ):

```
abcd efgh ijkl mnop
```

> 🔒 මේක ඔබේ **සාමාන්‍ය Gmail password එක නෙවෙයි**. මේක විතරයි මෙතන දාන්න ඕන.

### Step C — Admin Panel එකේ දාන්න

1. https://ceylowebitkorginal.vercel.app/admin එකට ගිහින් login වෙන්න
2. වම් පැත්තේ **Email** tab එක ඔබන්න
3. මේ විදියට පුරවන්න:

| Field | දාන්නේ |
|---|---|
| **Notification email** | `ceylontraders379@gmail.com` |
| **SMTP host** | `smtp.gmail.com` |
| **SMTP port** | `587` |
| **SMTP user** | `ceylontraders379@gmail.com` |
| **SMTP password** | Step B එකේ copy කරපු **16-character App Password** |
| **From address** | `CeylonTraders <ceylontraders379@gmail.com>` |
| **Secure connection (SSL)** | ✅ **තියන්නේ නැතුව** (port 587 නිසා) |

4. **Save settings** ඔබන්න
5. **Send test email** ඔබන්න

`Test email sent — check your inbox.` කියලා ආවා නම් — **හරි!** 🎉
Gmail inbox එකේ (Spam folder එකත්) බලන්න.

---

## 3. වෙනත් SMTP Providers (Gmail වැඩ නොකරනවා නම්)

| Provider | Host | Port | Secure | Free limit |
|---|---|---|---|---|
| **Gmail** | `smtp.gmail.com` | `587` | ❌ | ~500/day |
| **Zoho Mail** | `smtp.zoho.com` | `465` | ✅ | හොඳයි |
| **Brevo (Sendinblue)** | `smtp-relay.brevo.com` | `587` | ❌ | 300/day |
| **Resend** | `smtp.resend.com` | `465` | ✅ | 3,000/month |
| **Mailgun** | `smtp.mailgun.org` | `587` | ❌ | trial |

> Port **465** දානවා නම් **"Secure connection (SSL)"** ✅ tick කරන්න.
> Port **587** දානවා නම් tick කරන්නේ **නැතුව**.

---

## 4. Errors — මොකක්ද කරන්නේ

| Error message | හේතුව | විසඳුම |
|---|---|---|
| **"Gmail rejected the login…"** | App Password එක වැරදි / 2FA off | Step A + B ආයෙ කරන්න. සාමාන්‍ය Gmail password එක දාලා ඇත්නම් ඒක App Password එකට මාරු කරන්න |
| **"Could not reach the SMTP server"** | Host/port වැරදි | `smtp.gmail.com` + `587` දාලා තියෙනවද බලන්න |
| **"The server certificate could not be verified"** | Port / SSL ගැළපීමක් නැහැ | Port `465` + Secure connection ✅ |
| **"No SMTP settings found"** | Save කරලා නැහැ | Setting පුරවලා **Save settings** ඔබන්න |
| **Email යනවා නමුත් inbox එකේ නැහැ** | Spam folder | **Spam** folder එක බලලා "Not spam" කරන්න |

---

## 5. SMTP වැඩ කරනවද කියලා කොහොමද දැනගන්නේ

**Admin → Email → Send test email**

- ✅ `Test email sent — check your inbox.` → හරි
- ❌ Error message එකක් ආවා → උඩ table එකේ බලන්න

Test email එක ගියාම, පස්සේ **Existing Member** කෙනෙක් approve නොවුණ ID එකකින් register කරලා බලන්න — Admin ට notification email එක යා යුතුයි.

---

## 6. Security notes

- App Password එක **කිසිම කෙනෙකුට** දෙන්න එපා. ඒක Supabase database එකේ (`site_settings` table) save වෙනවා, කොහෙවත් public නෙවෙයි.
- Site එකේ කිසිම page එකක SMTP details පේන්නේ නැහැ — Admin Panel එකේ විතරයි.
- App Password එක leak වුණා කියලා හිතුනොත්, Google Account එකෙන් ඒක **Revoke** කරලා අලුත් එකක් හදන්න.
