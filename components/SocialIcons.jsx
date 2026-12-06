// Social Media Icons + Links (CeylonTraders)
export const SOCIALS = {
  whatsapp1: 'https://wa.me/94722660999',
  whatsapp2: 'https://wa.me/94767369158',
  telegram: 'https://t.me/CeylonTraders18',
  facebook: 'https://www.facebook.com/CeylonTraders',
  tiktok: 'https://www.tiktok.com/@ceylontraders',
  email: 'mailto:ceylontraders379@gmail.com',
};

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.1 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35zM12.04 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88zm8.42-18.3A11.82 11.82 0 0 0 12.04 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.48-8.41z" />
    </svg>
  );
}

export function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11.94 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.95 6.9-1.67 7.88c-.13.57-.47.71-.95.44l-2.63-1.94-1.27 1.22c-.14.14-.26.26-.53.26l.19-2.7 4.92-4.44c.21-.19-.05-.3-.33-.11l-6.08 3.83-2.62-.82c-.57-.18-.58-.57.12-.84l10.24-3.95c.47-.17.87.11.72.87z" />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07z" />
    </svg>
  );
}

export function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M24 5.46v13.08c0 .83-.67 1.5-1.5 1.5H1.5A1.5 1.5 0 0 1 0 18.54V5.46c0-.83.67-1.5 1.5-1.5h21c.83 0 1.5.67 1.5 1.5zm-1.5.54L12 12.38 1.5 6v12.54h21V6z" />
    </svg>
  );
}

export function SocialRow() {
  return (
    <div className="social-row">
      <a className="social-btn" href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp">
        <WhatsAppIcon />
      </a>
      <a className="social-btn" href={SOCIALS.telegram} target="_blank" rel="noreferrer" title="Telegram @CeylonTraders18" aria-label="Telegram">
        <TelegramIcon />
      </a>
      <a className="social-btn" href={SOCIALS.facebook} target="_blank" rel="noreferrer" title="Facebook" aria-label="Facebook">
        <FacebookIcon />
      </a>
      <a className="social-btn" href={SOCIALS.tiktok} target="_blank" rel="noreferrer" title="TikTok" aria-label="TikTok">
        <TikTokIcon />
      </a>
      <a className="social-btn" href={SOCIALS.email} title="Email" aria-label="Email">
        <MailIcon />
      </a>
    </div>
  );
}
