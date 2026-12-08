// Social media icons + links for CeylonTraders

// Open a WhatsApp chat with a number (with an opening line already typed)
export const waLink = (number, text = 'Hey I am From Ceylon Traders Website') =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const SOCIALS = {
  // Group invite links (never displayed as text — only opened on click)
  whatsapp1: 'https://chat.whatsapp.com/IUArtw6y3rjJQJ4MVXG8tm?s=cl&p=i&iam=2',
  // direct chat with the main support number — used by every WhatsApp icon
  whatsappDirect: waLink('94722660999'),
  // sign-in help + "waiting for approval" — always the number, never a group
  whatsappHelp: waLink('94722660999', 'Hi CeylonTraders, I need help signing in to my account'),
  whatsappApproval: waLink(
    '94722660999',
    'Hi CeylonTraders, my trading ID is still waiting for approval'
  ),
  whatsappNumber: '+94 72 266 0999',
  whatsapp2: waLink('94767369158'),
  telegram: 'https://t.me/ceylonTraderssl',
  facebook: 'https://www.facebook.com/share/1E8ZQ3AC7v/?mibextid=wwXIfr',
  instagram: 'https://www.instagram.com/ceylon_traders44?bqrl=eDY3aXo2dnp1OHN6',
  tiktok: 'https://www.tiktok.com/@ceylontraders0?_r=1&_t=ZS-9C1ak9Bzf56',
  youtube: 'https://youtube.com/@ceylontraders-n2l?si=FCBmn8HI-VOzNn4x',
  email: 'mailto:ceylontraders379@gmail.com',
};

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

export function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M22.05 3.2c.5-.2 1 .3.86.9l-3.1 14.2c-.14.66-.85.9-1.38.5l-3.86-2.9-1.95 2.06c-.34.36-.98.2-1.1-.27l-1.06-4.1-3.9-1.25c-.86-.28-.87-1.4-.02-1.7L22.05 3.2Z" />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M13.6 21.5v-7.6h2.6l.4-3h-3v-1.9c0-.87.24-1.46 1.5-1.46h1.6V4.85c-.28-.04-1.23-.12-2.33-.12-2.3 0-3.88 1.4-3.88 3.99v2.18H7.7v3h2.5v7.6h3.4Z" />
    </svg>
  );
}

export function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z" />
    </svg>
  );
}

export function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M23.5 6.9a3 3 0 0 0-2.1-2.1C19.5 4.3 12 4.3 12 4.3s-7.5 0-9.4.5A3 3 0 0 0 .5 6.9C0 8.8 0 12 0 12s0 3.2.5 5.1a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.1.5-5.1s0-3.2-.5-5.1ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z" />
    </svg>
  );
}

export function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.2c3.2 0 3.6 0 4.9.07 1.2.06 1.8.25 2.2.42.6.22 1 .48 1.4.9.4.4.7.85.9 1.4.2.44.36 1.06.42 2.2.06 1.3.07 1.7.07 4.9s0 3.6-.07 4.9c-.06 1.2-.25 1.8-.42 2.2a3.9 3.9 0 0 1-.9 1.4c-.4.4-.85.7-1.4.9-.44.2-1.06.36-2.2.42-1.3.06-1.7.07-4.9.07s-3.6 0-4.9-.07c-1.2-.06-1.8-.25-2.2-.42a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.2-.44-.36-1.06-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.9c.06-1.2.25-1.8.42-2.2.22-.6.48-1 .9-1.4.4-.4.85-.7 1.4-.9.44-.2 1.06-.36 2.2-.42C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.7.07-1 .04-1.5.2-1.9.35-.4.15-.7.34-1 .63-.3.3-.5.6-.63 1-.14.4-.3.9-.35 1.9C3.4 9.15 3.4 9.55 3.4 12s0 2.85.07 4.05c.05 1 .2 1.5.35 1.9.15.4.34.7.63 1 .3.3.6.5 1 .63.4.14.9.3 1.9.35 1.2.06 1.6.07 4.7.07s3.5 0 4.7-.07c1-.05 1.5-.2 1.9-.35.4-.15.7-.34 1-.63.3-.3.5-.6.63-1 .14-.4.3-.9.35-1.9.06-1.2.07-1.6.07-4.05s0-2.85-.07-4.05c-.05-1-.2-1.5-.35-1.9a2.2 2.2 0 0 0-.63-1c-.3-.3-.6-.48-1-.63-.4-.14-.9-.3-1.9-.35-1.2-.06-1.6-.07-4.7-.07Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 8.08a3.18 3.18 0 1 0 0-6.36 3.18 3.18 0 0 0 0 6.36Zm6.24-8.28a1.14 1.14 0 1 1-2.28 0 1.14 1.14 0 0 1 2.28 0Z" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3 4.5h18A2.5 2.5 0 0 1 23.5 7v10a2.5 2.5 0 0 1-2.5 2.5H3A2.5 2.5 0 0 1 .5 17V7A2.5 2.5 0 0 1 3 4.5Zm.838 2L12 12.29 20.162 6.5H3.838ZM21.5 8.716l-9.06 6.422a.75.75 0 0 1-.88 0L2.5 8.716V17a.5.5 0 0 0 .5.5h18a.5.5 0 0 0 .5-.5V8.716Z"
      />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M14.5 3.5h6v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.2 3.8 11 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 14.5v4.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V6.3a1.8 1.8 0 0 1 1.8-1.8h4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// One row, used by the footer, the dashboard and the contact page.
const ITEMS = [
  { key: 'whatsapp', label: 'WhatsApp', href: SOCIALS.whatsappDirect, Icon: WhatsAppIcon, external: true },
  { key: 'youtube', label: 'YouTube', href: SOCIALS.youtube, Icon: YouTubeIcon, external: true },
  { key: 'facebook', label: 'Facebook', href: SOCIALS.facebook, Icon: FacebookIcon, external: true },
  { key: 'instagram', label: 'Instagram', href: SOCIALS.instagram, Icon: InstagramIcon, external: true },
  { key: 'tiktok', label: 'TikTok', href: SOCIALS.tiktok, Icon: TikTokIcon, external: true },
  { key: 'telegram', label: 'Telegram', href: SOCIALS.telegram, Icon: TelegramIcon, external: true },
  { key: 'email', label: 'Email', href: SOCIALS.email, Icon: MailIcon, external: false },
];

export function SocialRow() {
  return (
    <div className="social-row">
      {ITEMS.map(({ key, label, href, Icon, external }) => (
        <a
          key={key}
          className="social-btn"
          href={href}
          title={label}
          aria-label={label}
          {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
        >
          <Icon />
        </a>
      ))}
    </div>
  );
}
