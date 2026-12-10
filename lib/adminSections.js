// Single source of truth for the admin console sections.
// Shared by the sidebar (client) and the API guards (server), so a new
// section only has to be declared once.

export const ADMIN_SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview' },
  { id: 'members', label: 'Members', group: 'Overview' },
  { id: 'approve', label: 'Approve', group: 'Verification' },
  { id: 'ids', label: 'Saved IDs', group: 'Verification' },
  { id: 'messages', label: 'Messages', group: 'Inbox' },
  { id: 'feedbacks', label: 'Feedback', group: 'Inbox' },
  { id: 'livechats', label: 'Live Chats', group: 'Inbox' },
  { id: 'analysis', label: 'Analysis', group: 'Content' },
  { id: 'guides', label: 'Guides', group: 'Content' },
  { id: 'lessons', label: 'Lessons', group: 'Content' },
  { id: 'pdfs', label: 'Educational PDFs', group: 'Content' },
  { id: 'events', label: 'Events', group: 'Content' },
  { id: 'pnl', label: 'PNL', group: 'Content' },
  { id: 'signals', label: 'Signals', group: 'Content' },
  { id: 'ai', label: 'AI & Bot', group: 'Content' },
  { id: 'email', label: 'Email', group: 'Settings' },
  { id: 'appearance', label: 'Appearance', group: 'Settings' },
  { id: 'images', label: 'Images', group: 'Settings' },
  { id: 'admins', label: 'Admins', group: 'Access' },
];

export const SECTION_IDS = ADMIN_SECTIONS.map((s) => s.id);

// "owner" and the legacy "all" marker both mean every section.
export function hasSection(session, section) {
  if (!session || !session.admin) return false;
  if (session.owner) return true;
  const list = Array.isArray(session.sections) ? session.sections : [];
  if (list.includes('all')) return true;
  return list.includes(section);
}

export function canAny(session, sections) {
  const wanted = Array.isArray(sections) ? sections : [sections];
  return wanted.some((s) => hasSection(session, s));
}
