'use client';
import Logo from '../../components/Logo';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { backgroundLogo, fitImage, photoForUpload } from '../../lib/image';
import { ADMIN_SECTIONS } from '../../lib/adminSections';
import { SITE_IMAGES } from '../../lib/siteImages';
import { signalPreview, audienceLabel, SIGNAL_AUDIENCES } from '../../lib/signals';

const PLATFORMS = ['Exness', 'Neex', 'Binance', 'Mexc', 'Weex'];

// small line icons, drawn once and reused in the sidebar
const ICONS = {
  dashboard: 'M4 13h6V4H4v9Zm10 7h6v-9h-6v9ZM4 20h6v-4H4v4Zm10-11h6V4h-6v5Z',
  members: 'M16 19v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V19M9.5 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5 9.5v-1.6a3.6 3.6 0 0 0-2.6-3.4M15.5 4.2a3 3 0 0 1 0 5.6',
  ids: 'M4 7h16v10H4zM8 12h5m-5 3h8',
  approve: 'M9 12.5 11.5 15 15.5 9.5M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z',
  email: 'M3 6h18v12H3zM3 7l9 6 9-6',
  feedback: 'M4 5h16v11H9l-5 4V5Z',
  messages: 'M21 15a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9Z',
  analysis: 'M4 19V9m5 10V5m5 14v-7m5 7V3',
  livechats: 'M8 10h8M8 14h5M4 4h16v13H8l-4 4V4Z',
  ai: 'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2m0-12-2 2M8 16l-2 2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  appearance: 'M12 3a9 9 0 1 0 0 18V3Zm0 0a9 9 0 0 1 0 18',
  guides: 'M10 8.5v7l6-3.5-6-3.5ZM4 5h16v14H4z',
  lessons: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Zm3.5 1.5h8M7.5 10h6',
  pdfs: 'M7 3h7l4 4v14H7V3Zm7 0v4h4M9.5 12.5h5M9.5 16h3.5',
  events: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5V19H4V6.5ZM4 10h16M8 3v4m8-4v4M8.5 13.5h3v3h-3z',
  signals: 'M3 17.5 9 11l4 4 7.5-7.5M21 7.5h-4.5M21 7.5V12',
  pnl: 'M4 18.5h16M6.5 15.5V9m4.5 6.5V5.5m4.5 10V11m4.5 4.5V7.5',
  images: 'M4 5h16v14H4zM4 15l4.5-4.5 3 3L15 9l5 5M8 9.2a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z',
  admins: 'M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-7 8v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1M17 8.5l1.5 1.5L21 7.5',
};

const TAB_GROUPS = [
  {
    label: 'Overview',
    tabs: [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'members', label: 'Members' },
    ],
  },
  {
    label: 'Verification',
    tabs: [
      { id: 'approve', label: 'Approve' },
      { id: 'ids', label: 'Saved IDs' },
    ],
  },
  {
    label: 'Inbox',
    tabs: [
      { id: 'messages', label: 'Messages' },
      { id: 'feedbacks', label: 'Feedback' },
      { id: 'livechats', label: 'Live Chats' },
    ],
  },
  {
    label: 'Content',
    tabs: [
      { id: 'analysis', label: 'Analysis' },
      { id: 'guides', label: 'Guides' },
      { id: 'lessons', label: 'Lessons' },
      { id: 'pdfs', label: 'Educational PDFs' },
      { id: 'events', label: 'Events' },
      { id: 'pnl', label: 'PNL' },
      { id: 'signals', label: 'Signals' },
      { id: 'ai', label: 'AI & Bot' },
    ],
  },
  {
    label: 'Settings',
    tabs: [
      { id: 'email', label: 'Email' },
      { id: 'appearance', label: 'Appearance' },
      { id: 'images', label: 'Images' },
    ],
  },
  {
    label: 'Access',
    tabs: [{ id: 'admins', label: 'Admins' }],
  },
  {
    label: 'Account',
    tabs: [{ id: 'account', label: 'My account' }],
  },
];

const TABS = TAB_GROUPS.flatMap((g) => g.tabs);

/* ROUND 53 — the password card is shared by the Admins tab and the account
   tab, so a restricted admin can always change their own password. */
function MyPasswordCard({ me, form, setForm, busy, note, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="adm-pw-card">
      <div className="adm-pw-head">
        <span className="adm-pw-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <rect x="4.5" y="10.5" width="15" height="9.5" rx="2.6" />
            <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
          </svg>
        </span>
        <div>
          <b>My password</b>
          <em>
            Signed in as {me?.email || 'admin'}
            {me?.owner ? ' · owner' : ''}. Change it whenever you like.
          </em>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Current password</label>
          <input
            type="password"
            autoComplete="current-password"
            value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            placeholder="The one you use now"
          />
        </div>
        <div className="form-group">
          <label>New password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            placeholder="At least 6 characters"
          />
        </div>
        <div className="form-group">
          <label>Confirm new password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={form.confirm_password}
            onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
            placeholder="Type it again"
          />
        </div>
      </div>

      {note.text && (
        <div className={note.type === 'ok' ? 'form-success' : 'form-error'}>{note.text}</div>
      )}

      <button className="btn btn-primary btn-sm" disabled={busy}>
        {busy ? <span className="spinner" /> : 'Change my password'}
      </button>
    </form>
  );
}

function TabIcon({ id }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d={ICONS[id] || ICONS.dashboard}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


const EMPTY_SETTINGS = {
  admin_email: '',
  smtp_host: '',
  smtp_port: 587,
  smtp_user: '',
  smtp_from: '',
  sender_email: '',
  sender_name: 'CeylonTraders',
  smtp_secure: false,
  has_pass: false,
  has_gemini: false,
  gemini_model: 'gemini-3.6-flash',
  bot_name: 'CeylonTraders Assistant',
  bot_avatar: '',
  bot_greeting: '',
  bot_instructions: '',
  livechat_email: '',
  contact_email: '',
  hero_logo_opacity: 8,
  livechat_online: true,
  analysis_enabled: true,
  analysis_review: false,
  analysis_auto_approve: true,
  analysis_image_days: 7,
  feedback_review: true,
  market_bg_intensity: 30,
  stat_members: '1000+',
  stat_platforms: '5',
  stat_support: '24/7',
  stat_join: 'Free',
  // ROUND 53
  approval_email: '',
  quick_share_email: '',
  quick_share_enabled: true,
  verify_email: '',
  verify_enabled: true,
  verify_minutes: 30,
};

/* Admin → Appearance: the site background colour range */
const BG_PALETTE = [
  { name: 'Blue', hex: '#cfe0ff' },
  { name: 'Sky', hex: '#d6f0ff' },
  { name: 'Mint', hex: '#cdf2e6' },
  { name: 'Teal', hex: '#c7eee9' },
  { name: 'Lime', hex: '#e2f4cf' },
  { name: 'Sand', hex: '#faedd2' },
  { name: 'Lilac', hex: '#e7d9ff' },
  { name: 'Violet', hex: '#ddd4ff' },
  { name: 'Pink', hex: '#ffdfeb' },
  { name: 'Rose', hex: '#ffd9d9' },
  { name: 'Peach', hex: '#ffe3d1' },
  { name: 'Gold', hex: '#fbecc6' },
  { name: 'Stone', hex: '#e6e6ea' },
  { name: 'Graphite', hex: '#cfd2d8' },
];

/* The colour range used by both the site wash and the home-page wash. */
function BgColourPicker({ colors, onToggle, brightness, setBrightness, emptyNote }) {
  return (
    <>
      <div className="bgc-grid">
        {BG_PALETTE.map((c) => {
          const on = colors.some((x) => String(x).toLowerCase() === c.hex.toLowerCase());
          return (
            <button
              type="button"
              key={c.hex}
              title={c.name}
              aria-label={c.name}
              aria-pressed={on}
              className={`bgc-swatch${on ? ' is-on' : ''}`}
              style={{ background: c.hex }}
              onClick={() => onToggle(c.hex)}
            />
          );
        })}
        <label className="bgc-custom">
          <input
            type="color"
            value={colors[0] || '#cfe0ff'}
            onChange={(e) => onToggle(e.target.value)}
            aria-label="Pick any colour"
          />
          Any colour
        </label>
      </div>

      <div className="bgc-picked">
        {colors.length === 0 ? (
          <span className="form-hint" style={{ margin: 0 }}>
            {emptyNote}
          </span>
        ) : (
          colors.map((c) => (
            <span key={c} className="bgc-chip">
              <i style={{ background: c }} />
              {c}
              <button type="button" onClick={() => onToggle(c)} aria-label={`Remove ${c}`}>
                ✕
              </button>
            </span>
          ))
        )}
      </div>

      <div className="bgc-preview" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => {
          const c = colors[i % Math.max(1, colors.length)] || '#cfe0ff';
          const spots = [
            { left: '-6%', top: '-40%' },
            { right: '-4%', top: '-18%' },
            { left: '18%', bottom: '-46%' },
            { right: '10%', bottom: '-40%' },
          ];
          return (
            <i
              key={i}
              style={{
                width: '72%',
                height: '190%',
                background: `radial-gradient(circle at 50% 50%, ${c} 0%, transparent 72%)`,
                opacity: Math.min(1, (Number(brightness) / 100) * 1.5),
                ...spots[i],
              }}
            />
          );
        })}
        <span>Live preview</span>
      </div>

      <div className="form-group" style={{ marginTop: 18 }}>
        <label>Colour brightness</label>
        <div className="slider-row">
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={brightness}
            onChange={(e) => setBrightness(e.target.value)}
          />
          <span className="slider-value">{brightness}%</span>
        </div>
        <p className="form-hint">
          0% removes the colour wash · 45% is the soft default · 100% is the richest.
        </p>
      </div>

      <div className="slider-presets">
        {[0, 20, 35, 45, 60, 80, 100].map((v) => (
          <button
            key={v}
            type="button"
            className={`chip${String(brightness) === String(v) ? ' is-on' : ''}`}
            onClick={() => setBrightness(v)}
          >
            {v === 0 ? 'Off' : `${v}%`}
          </button>
        ))}
      </div>
    </>
  );
}

const BOT_AVATARS = [
  { label: 'Robot', value: '/bots/bot-1.svg' },
  { label: 'Gradient', value: '/bots/bot-2.svg' },
  { label: 'Bubble', value: '/bots/bot-3.svg' },
];

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState('dashboard');
  const [members, setMembers] = useState([]);
  const [ids, setIds] = useState([]);
  const [pending, setPending] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [health, setHealth] = useState(null);
  const [smtpPass, setSmtpPass] = useState('');
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  // who is signed in and which sections this admin may open
  const [me, setMe] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '', sections: [] });
  // ROUND 53 — every admin can change their own password here
  const [myPw, setMyPw] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [myPwBusy, setMyPwBusy] = useState(false);
  const [myPwNote, setMyPwNote] = useState({ type: '', text: '' });
  const [pwTarget, setPwTarget] = useState(null); // the admin whose password the owner is setting
  const [pwValue, setPwValue] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminsNote, setAdminsNote] = useState('');

  // market candlestick backdrop strength
  const [marketIntensity, setMarketIntensity] = useState(30);
  const [bgColors, setBgColors] = useState(['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb']);
  const [bgBrightness, setBgBrightness] = useState(45);
  // home page can carry its own wash (empty = same colours as the rest of the site)
  const [homeBgColors, setHomeBgColors] = useState([]);
  const [homeBgBrightness, setHomeBgBrightness] = useState(45);
  const [candleSize, setCandleSize] = useState(100);
  const [candleSpeed, setCandleSpeed] = useState(50);
  const [stats, setStats] = useState({
    members: '1000+',
    platforms: '5',
    support: '24/7',
    join: 'Free',
  });
  const [memberQuery, setMemberQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');

  // replaceable site pictures
  const [uiImages, setUiImages] = useState({});
  const [imgBusy, setImgBusy] = useState('');

  // account creation guidance videos
  const [guides, setGuides] = useState([]);

  /* ---- lessons ---- */
  const [lessons, setLessons] = useState([]);
  const [lessonQuestions, setLessonQuestions] = useState([]);
  const [lessonsNote, setLessonsNote] = useState('');
  const [lessonForm, setLessonForm] = useState({
    title: '',
    youtube_url: '',
    summary: '',
    thumbnail: '',
    audience: 'both',
  });
  const [lessonBusy, setLessonBusy] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [replyDraft, setReplyDraft] = useState({});
  const [openQuestion, setOpenQuestion] = useState(null);

  /* ---- educational PDFs ---- */
  const EMPTY_PDF = {
    title: '',
    description: '',
    audience: 'both',
    allow_download: true,
    file_data: '',
    file_name: '',
    size_bytes: 0,
  };
  const [pdfs, setPdfs] = useState([]);
  const [pdfsNote, setPdfsNote] = useState('');
  const [pdfForm, setPdfForm] = useState(EMPTY_PDF);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [editingPdf, setEditingPdf] = useState(null);

  /* ---- ROUND 61: PNL board ---- */
  const today = () => new Date().toISOString().slice(0, 10);
  const [pnlEntries, setPnlEntries] = useState([]);
  const [pnlNote, setPnlNote] = useState('');
  const [pnlBusy, setPnlBusy] = useState(false);
  const [pnlShots, setPnlShots] = useState([]);
  const [pnlKeep, setPnlKeep] = useState([]);
  const [editingPnl, setEditingPnl] = useState(null);
  const [pnlShotBusy, setPnlShotBusy] = useState(false);
  const [pnlForm, setPnlForm] = useState({
    trade_date: today(),
    pips: '',
    profit: '',
    note: '',
  });

  /* ---- events ---- */
  const EMPTY_EVENT = {
    title: '',
    description: '',
    location: '',
    event_date: '',
    image: '',
    link: '',
    published: true,
  };
  const [events, setEvents] = useState([]);
  const [signals, setSignals] = useState([]);
  const [signalsNote, setSignalsNote] = useState('');
  const [signalsSetup, setSignalsSetup] = useState(null);
  const [signalBusy, setSignalBusy] = useState('');
  const [editingSignal, setEditingSignal] = useState(null);
  const [eventsNote, setEventsNote] = useState('');
  const EMPTY_SIGNAL = {
    currency: '',
    direction: 'BUY',
    entry_price: '',
    take_profit_1: '',
    take_profit_2: '',
    take_profit_3: '',
    stop_loss: '',
    audience: 'both',
  };
  const [signalForm, setSignalForm] = useState(EMPTY_SIGNAL);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [eventBusy, setEventBusy] = useState(false);
  const [eventPhotos, setEventPhotos] = useState([]); // freshly picked, not saved yet
  const [eventPhotoBusy, setEventPhotoBusy] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [guidesNote, setGuidesNote] = useState('');
  const [guideBusy, setGuideBusy] = useState(false);
  const emptyGuide = { platform: 'Exness', title: '', youtube_url: '', thumbnail: '' };
  const [guideForm, setGuideForm] = useState(emptyGuide);
  const [guideEdit, setGuideEdit] = useState(null); // { id, ...fields }
  // hero watermark strength, kept as its own state so the slider feels instant
  const [heroOpacity, setHeroOpacity] = useState(8);
  // custom background logo (empty = the built-in CeylonTraders art)
  const [heroLogoUrl, setHeroLogoUrl] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Saved ID form
  const [newId, setNewId] = useState({ platform: '', platform_id: '' });
  const [editPlatform, setEditPlatform] = useState({});

  // Approve edit state
  const [approveEdit, setApproveEdit] = useState({});

  // AI / bot
  const [aiKey, setAiKey] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [testQ, setTestQ] = useState('How do I register on CeylonTraders?');
  const [testA, setTestA] = useState('');
  const [modelChecks, setModelChecks] = useState(null);
  const [checkingModels, setCheckingModels] = useState(false);

  // Feedback moderation
  const [fbEdit, setFbEdit] = useState({});   // id -> { name, message, rating }
  const [fbBusy, setFbBusy] = useState('');

  // Analysis
  const [analysis, setAnalysis] = useState([]);
  const [anBusy, setAnBusy] = useState(false);

  // Live chats
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  // ---- who am I, and what may I open? ----
  const allowed = useCallback(
    (section) => {
      if (!me) return false;
      // changing your own password is never a permission
      if (section === 'account') return true;
      if (me.owner) return true;
      const list = Array.isArray(me.sections) ? me.sections : [];
      return list.includes('all') || list.includes(section);
    },
    [me]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      // the session first: a restricted admin only asks for what they may see,
      // so the console never fires a request it is not allowed to make
      const meRes = await fetch('/api/admin/me');
      if (meRes.status === 401) {
        setSessionExpired(true);
        setTimeout(() => router.push('/admin/login'), 1200);
        return;
      }
      const meData = await meRes.json();
      const admin = meData.admin || null;
      setMe(admin);

      const can = (section) => {
        if (!admin) return false;
        if (admin.owner) return true;
        const list = Array.isArray(admin.sections) ? admin.sections : [];
        return list.includes('all') || list.includes(section);
      };

      const jobs = [];
      jobs.push(
        can('members') || can('dashboard')
          ? adminFetch('/api/admin/members')
          : Promise.resolve(null)
      );
      jobs.push(can('ids') || can('approve') ? adminFetch('/api/admin/ids') : Promise.resolve(null));
      jobs.push(can('approve') ? adminFetch('/api/admin/approve') : Promise.resolve(null));
      jobs.push(
        can('appearance') || can('images') || can('email') || can('ai')
          ? adminFetch('/api/admin/settings')
          : Promise.resolve(null)
      );
      jobs.push(can('feedbacks') ? adminFetch('/api/admin/feedback') : Promise.resolve(null));
      jobs.push(can('messages') ? fetch('/api/contact') : Promise.resolve(null));
      jobs.push(can('dashboard') ? adminFetch('/api/admin/health') : Promise.resolve(null));

      const [mRes, iRes, aRes, sRes, fRes, cRes, hRes] = await Promise.all(jobs);
      const read = async (r) => (r && r.ok ? (await r.json().catch(() => ({}))) : {});

      const [m, i, a, s, f, c, h] = await Promise.all([
        read(mRes),
        read(iRes),
        read(aRes),
        read(sRes),
        read(fRes),
        read(cRes),
        read(hRes),
      ]);

      setMembers(m.members || []);
      setIds(i.ids || []);
      setPending(a.pending || []);
      if (s.settings) {
        setSettings(s.settings);
        if (s.settings.hero_logo_opacity !== undefined)
          setHeroOpacity(s.settings.hero_logo_opacity);
        setHeroLogoUrl(s.settings.hero_logo_url || '');
        if (s.settings.market_bg_intensity !== undefined)
          setMarketIntensity(s.settings.market_bg_intensity);
        if (Array.isArray(s.settings.bg_colors) && s.settings.bg_colors.length)
          setBgColors(s.settings.bg_colors.slice(0, 4));
        if (s.settings.bg_brightness !== undefined) setBgBrightness(s.settings.bg_brightness);
        if (s.settings.market_candle_size !== undefined)
          setCandleSize(s.settings.market_candle_size);
        if (s.settings.market_candle_speed !== undefined)
          setCandleSpeed(s.settings.market_candle_speed);
        if (Array.isArray(s.settings.home_bg_colors)) setHomeBgColors(s.settings.home_bg_colors);
        if (s.settings.home_bg_brightness !== undefined && s.settings.home_bg_brightness !== null)
          setHomeBgBrightness(s.settings.home_bg_brightness);
        setStats({
          members: s.settings.stat_members || '1000+',
          platforms: s.settings.stat_platforms || '5',
          support: s.settings.stat_support || '24/7',
          join: s.settings.stat_join || 'Free',
        });
        setUiImages(
          s.settings.ui_images && typeof s.settings.ui_images === 'object'
            ? s.settings.ui_images
            : {}
        );
      }
      setFeedbacks(f.feedbacks || []);
      setMessages(c.messages || []);
      setHealth(h && h.database ? h : null);
    } catch {
      setError('Could not load data.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);


  // Every admin call goes through here: a 401 means the session cookie is gone
  // (expired, cleared, or a new deploy) — say so plainly and sign in again
  // instead of failing with a cryptic "Admin login required" in a text box.
  async function adminFetch(url, options) {
    const res = await fetch(url, options);
    if (res.status === 401) {
      setSessionExpired(true);
      setTimeout(() => router.push('/admin/login'), 2200);
    }
    return res;
  }

  function flash(successMsg, errorMsg) {
    if (successMsg) {
      setMsg(successMsg);
      setError('');
    }
    if (errorMsg) {
      setError(errorMsg);
      setMsg('');
    }
    setTimeout(() => {
      setMsg('');
      setError('');
    }, 4500);
  }

  async function loadFeedbacks() {
    try {
      const res = await adminFetch('/api/admin/feedback');
      const data = await res.json();
      if (res.ok) setFeedbacks(data.feedbacks || []);
    } catch {
      /* keep what we have */
    }
  }

  function startFbEdit(f) {
    setFbEdit({ ...fbEdit, [f.id]: { name: f.name, message: f.message, rating: f.rating } });
  }

  function cancelFbEdit(id) {
    const next = { ...fbEdit };
    delete next[id];
    setFbEdit(next);
  }

  async function feedbackAction(id, action, extra = {}) {
    setFbBusy(`${id}:${action}`);
    try {
      const res = await adminFetch('/api/admin/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not complete that.');
      if (action === 'update') cancelFbEdit(id);
      await loadFeedbacks();
      flash(
        action === 'delete'
          ? 'Feedback deleted.'
          : action === 'publish'
          ? 'Feedback published on the site.'
          : action === 'unpublish'
          ? 'Feedback hidden from the site.'
          : action === 'reject'
          ? 'Feedback rejected.'
          : 'Feedback saved.'
      );
    } catch (err) {
      flash(null, err.message);
    } finally {
      setFbBusy('');
    }
  }

  // Upload your own bot image: it is squared off and compressed in the browser
  // so the widget stays fast (a few dozen KB, stored with the settings).
  async function uploadBotImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flash(null, 'Please choose a PNG or JPG image.');
      return;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read that image.'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('That file is not a readable image.'));
        image.src = dataUrl;
      });

      const SIZE = 256;
      const canvas = document.createElement('canvas');
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, SIZE, SIZE);
      const side = Math.min(img.width, img.height);
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        SIZE,
        SIZE
      );

      let out = canvas.toDataURL('image/jpeg', 0.86);
      if (out.length > 220000) out = canvas.toDataURL('image/jpeg', 0.7);
      setSettings({ ...settings, bot_avatar: out });
      flash('Image ready — press “Save AI settings” to use it.');
      e.target.value = '';
    } catch (err) {
      flash(null, err.message);
    }
  }

  async function saveFeedbackReview(value) {
    setSettings({ ...settings, feedback_review: value });
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, feedback_review: value, smtp_pass: smtpPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setSettings(data.settings);
      flash(value ? 'New feedback will wait for your approval.' : 'New feedback is published instantly.');
    } catch (err) {
      flash(null, err.message);
    }
  }

  async function logout() {
    // sign out lands on the site itself, not on the admin login screen
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      /* the cookie is cleared either way */
    }
    // a clean load so the cookie state is applied everywhere
    window.location.href = '/';
  }

  /* ---------------- AI & Bot ---------------- */
  async function saveAi(e) {
    e?.preventDefault();
    setAiBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...settings,
          gemini_api_key: aiKey,
          clear_gemini: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setSettings(data.settings);
      setAiKey('');
      flash('AI settings saved. The bot is live on the website.');
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAiBusy(false);
    }
  }

  async function clearAiKey() {
    if (!confirm('Remove the saved Gemini API key? The bot will fall back to built-in answers.'))
      return;
    setAiBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, clear_gemini: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not remove the key.');
      setSettings(data.settings);
      flash('API key removed.');
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAiBusy(false);
    }
  }

  async function testBot() {
    setTestA('');
    setAiBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test-bot', message: testQ }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The bot did not answer.');
      setTestA(data.reply);
    } catch (err) {
      setTestA(`Error: ${err.message}`);
    } finally {
      setAiBusy(false);
    }
  }

  async function checkModels() {
    setCheckingModels(true);
    setModelChecks(null);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-models' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not check the models.');
      setModelChecks(data);
    } catch (err) {
      flash(null, err.message);
    } finally {
      setCheckingModels(false);
    }
  }

  async function useModel(model) {
    setAiBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, gemini_model: model }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setSettings(data.settings);
      flash(`Bot model set to ${model}.`);
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAiBusy(false);
    }
  }

  async function testLiveEmail() {
    setAiBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test-livechat-email' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Email was not sent.');
      flash(data.message || 'Test email sent.');
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAiBusy(false);
    }
  }

  /* ---------------- Analysis ---------------- */
  const loadAnalysis = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/analysis');
      if (!res.ok) return;
      const data = await res.json();
      setAnalysis(data.posts || []);
    } catch {
      /* ignore */
    }
  }, []);

  async function analysisAction(action, id) {
    if (action === 'delete' && !confirm('Delete this analysis permanently?')) return;
    setAnBusy(true);
    try {
      const res = await adminFetch('/api/admin/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not complete that action.');
      flash(data.message || 'Done.');
      loadAnalysis();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAnBusy(false);
    }
  }

  async function saveAnalysisSettings(e) {
    e.preventDefault();
    setAnBusy(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        ...settings,
        hero_logo_opacity: heroOpacity,
        hero_logo_url: heroLogoUrl,
        market_bg_intensity: marketIntensity,
        bg_colors: bgColors,
        bg_brightness: bgBrightness,
        smtp_pass: smtpPass,
      }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setSettings(data.settings);
      flash('Analysis settings saved.');
    } catch (err) {
      flash(null, err.message);
    } finally {
      setAnBusy(false);
    }
  }

  useEffect(() => {
    if (tab === 'analysis' && !loading) loadAnalysis();
  }, [tab, loading, loadAnalysis]);

  /* ---------------- Live chats ---------------- */
  const loadChats = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/livechat');
      if (!res.ok) return;
      const data = await res.json();
      setChats(data.sessions || []);
    } catch {
      /* ignore */
    }
  }, []);

  const openChat = useCallback(async (id) => {
    try {
      const res = await fetch(`/api/admin/livechat?id=${id}`);
      const data = await res.json();
      if (!res.ok) return;
      setActiveChat(data.session);
      setChatMessages(data.messages || []);
    } catch {
      /* ignore */
    }
  }, []);

  async function replyChat(e) {
    e?.preventDefault();
    const text = replyText.trim();
    if (!text || !activeChat) return;
    setChatBusy(true);
    try {
      const res = await adminFetch('/api/admin/livechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reply', id: activeChat.id, text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send.');
      setReplyText('');
      openChat(activeChat.id);
      loadChats();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setChatBusy(false);
    }
  }

  // ROUND 60 — delete straight from the list, without opening the chat first
  async function deleteChat(session) {
    if (!session) return;
    const closed = session.status === 'closed';
    if (
      !confirm(
        closed
          ? `Delete the closed chat with ${session.name || 'this visitor'} and all of its messages? This cannot be undone.`
          : `Delete the open chat with ${session.name || 'this visitor'}? The visitor loses the whole conversation and this cannot be undone.`
      )
    )
      return;
    setChatBusy(true);
    try {
      const res = await adminFetch('/api/admin/livechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: session.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete that chat.');
      if (activeChat?.id === session.id) {
        setActiveChat(null);
        setChatMessages([]);
      }
      flash(data.message || 'Chat deleted.');
      loadChats();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setChatBusy(false);
    }
  }

  async function deleteClosedChats() {
    const closed = chats.filter((c) => c.status === 'closed');
    if (!closed.length) return;
    if (
      !confirm(
        `Delete ${closed.length} closed chat${closed.length === 1 ? '' : 's'} and all of their messages? This cannot be undone.`
      )
    )
      return;
    setChatBusy(true);
    let gone = 0;
    try {
      for (const c of closed) {
        const res = await adminFetch('/api/admin/livechat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id: c.id }),
        });
        if (res.ok) gone += 1;
      }
      if (activeChat?.status === 'closed') {
        setActiveChat(null);
        setChatMessages([]);
      }
      flash(`${gone} closed chat${gone === 1 ? '' : 's'} deleted.`);
      loadChats();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setChatBusy(false);
    }
  }

  async function chatAction(action) {
    if (!activeChat) return;
    if (
      action === 'close' &&
      !confirm('Close this chat? The visitor will no longer be able to write in it.')
    )
      return;
    if (
      action === 'delete' &&
      !confirm(
        'Delete this chat and all of its messages? This cannot be undone — the visitor will lose the conversation.'
      )
    )
      return;
    setChatBusy(true);
    try {
      const res = await adminFetch('/api/admin/livechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, id: activeChat.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not complete that action.');
      flash(data.message || 'Done.');
      if (action === 'delete') {
        setActiveChat(null);
        setChatMessages([]);
        loadChats();
      } else {
        openChat(activeChat.id);
        loadChats();
      }
    } catch (err) {
      flash(null, err.message);
    } finally {
      setChatBusy(false);
    }
  }

  /* poll the chat list while that tab is open */
  useEffect(() => {
    if (tab !== 'livechats' || loading) return;
    loadChats();
    const timer = setInterval(() => {
      loadChats();
      if (activeChat) openChat(activeChat.id);
    }, 5000);
    return () => clearInterval(timer);
  }, [tab, loading, loadChats, openChat, activeChat]);

  /* ---------------- Members ---------------- */
  async function toggleMember(id, current) {
    const res = await adminFetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_enabled: !current }),
    });
    const data = await res.json();
    if (res.ok) {
      flash(`Member ${!current ? 'enabled' : 'disabled'}.`);
      loadAll();
    } else flash(null, data.error);
  }

  async function deleteMember(id) {
    if (!confirm('Delete this member permanently?')) return;
    const res = await adminFetch('/api/admin/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'delete' }),
    });
    if (res.ok) {
      flash('Member deleted.');
      loadAll();
    } else flash(null, 'Could not delete member.');
  }

  /* ---------------- Saved IDs ---------------- */
  async function addId(e) {
    e.preventDefault();
    const res = await adminFetch('/api/admin/ids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newId),
    });
    const data = await res.json();
    if (res.ok) {
      flash(
        `ID saved.${
          data.autoApprovedCount > 0
            ? ` ${data.autoApprovedCount} pending member(s) approved automatically.`
            : ''
        }`
      );
      setNewId({ platform: '', platform_id: '' });
      loadAll();
    } else flash(null, data.error);
  }

  async function changeIdPlatform(id) {
    const platform = editPlatform[id];
    if (!platform) {
      flash(null, 'Choose a platform first.');
      return;
    }
    const res = await adminFetch('/api/admin/ids', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, platform }),
    });
    const data = await res.json();
    if (res.ok) {
      flash('Platform updated. The ID itself cannot be edited.');
      setEditPlatform({ ...editPlatform, [id]: '' });
      loadAll();
    } else flash(null, data.error);
  }

  async function deleteId(id) {
    if (!confirm('Delete this saved ID?')) return;
    const res = await adminFetch('/api/admin/ids', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      flash('Saved ID deleted.');
      loadAll();
    } else flash(null, 'Could not delete ID.');
  }

  /* ---------------- Approve ---------------- */
  async function approveAction(id, action) {
    let body = { id, action };
    // Save and Approve both carry what is typed in the row, so approving never
    // ignores an ID the admin just corrected.
    if (action === 'save' || action === 'approve') {
      const edit = approveEdit[id] || {};
      body = { id, action, platform: edit.platform, platform_id: edit.platform_id };
    }
    const res = await adminFetch('/api/admin/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) {
      if (action === 'approve') {
        if (data.savedId) {
          flash(
            data.savedId.already
              ? `Member approved. ${data.savedId.platform} ${data.savedId.platform_id} was already a saved ID.`
              : `Member approved — ${data.savedId.platform} ${data.savedId.platform_id} added to Saved IDs. They can sign in now.`
          );
        } else {
          flash(data.warning || 'Member approved. They can now sign in.');
        }
      } else if (action === 'reject') {
        flash('Member rejected.');
      } else {
        flash('Changes saved.');
      }
      loadAll();
    } else flash(null, data.error);
  }

  /* ---------------- Appearance ---------------- */
  function toggleBgColor(hex) {
    const clean = String(hex || '').toLowerCase();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(clean)) return;
    setBgColors((prev) => {
      const has = prev.some((c) => String(c).toLowerCase() === clean);
      if (has) return prev.filter((c) => String(c).toLowerCase() !== clean);
      if (prev.length >= 4) {
        flash(null, 'Four colours is the maximum — remove one first.');
        return prev;
      }
      return [...prev, clean];
    });
  }

  function toggleHomeBgColor(hex) {
    const clean = String(hex || '').toLowerCase();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(clean)) return;
    setHomeBgColors((prev) => {
      const has = prev.some((c) => String(c).toLowerCase() === clean);
      if (has) return prev.filter((c) => String(c).toLowerCase() !== clean);
      if (prev.length >= 4) {
        flash(null, 'Four colours is the maximum — remove one first.');
        return prev;
      }
      return [...prev, clean];
    });
  }

  async function onPickLogo(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setLogoBusy(true);
    try {
      const dataUrl = await backgroundLogo(file);
      if (dataUrl.length > 400000) {
        flash(null, 'That logo is too large — try a simpler PNG or JPG under 300 KB.');
      } else {
        setHeroLogoUrl(dataUrl);
        flash('Logo ready — press “Save appearance” to publish it.');
      }
    } catch (err) {
      flash(null, err.message || 'Could not read that picture.');
    } finally {
      setLogoBusy(false);
    }
  }

  /* ---------------- Contact messages ---------------- */
  async function deleteMessage(id) {
    const label = id === 'all' ? 'every contact message' : 'this message';
    if (typeof window !== 'undefined' && !window.confirm(`Delete ${label}? This cannot be undone.`))
      return;
    const res = await adminFetch('/api/contact', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setMessages((prev) => (id === 'all' ? [] : prev.filter((m) => m.id !== id)));
      flash(data.deleted === 'all' ? 'All messages deleted.' : 'Message deleted.');
    } else flash(null, data.error || 'Could not delete that message.');
  }

  /* ---------------- Email settings ---------------- */
  async function saveSettings(e) {
    e.preventDefault();
    const intent =
      (e && e.nativeEvent && e.nativeEvent.submitter && e.nativeEvent.submitter.dataset
        ? e.nativeEvent.submitter.dataset.intent
        : '') || '';
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...settings,
        hero_logo_opacity: heroOpacity,
        hero_logo_url: heroLogoUrl,
        market_bg_intensity: marketIntensity,
        bg_colors: bgColors,
        bg_brightness: bgBrightness,
        smtp_pass: smtpPass,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setSmtpPass('');
      flash(
        intent === 'sender'
          ? 'Sender saved — every email now leaves with it.'
          : intent === 'routes'
            ? 'Saved — each kind of email now uses the mailbox you picked.'
            : 'Email settings saved.'
      );
    } else flash(null, data.error);
  }

  /* ---------------- ROUND 53 — one SMTP per kind of email ---------------- */
  const [mailAccounts, setMailAccounts] = useState([]);
  const [mailPurposes, setMailPurposes] = useState([]);
  const [mailReady, setMailReady] = useState(true);
  const [mailForm, setMailForm] = useState(null);
  const [mailBusy, setMailBusy] = useState('');
  const [mailNote, setMailNote] = useState({ type: '', text: '' });

  const loadMailAccounts = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/mail-accounts');
      const data = await res.json();
      if (!res.ok) return;
      setMailAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setMailPurposes(Array.isArray(data.purposes) ? data.purposes : []);
      setMailReady(data.ready !== false);
    } catch (err) {
      setMailNote({ type: 'error', text: err.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === 'email') loadMailAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function saveMailAccount(e) {
    if (e) e.preventDefault();
    if (!mailForm) return;
    setMailBusy('save');
    setMailNote({ type: '', text: '' });
    try {
      const res = await adminFetch('/api/admin/mail-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', account: mailForm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the account.');
      setMailNote({ type: 'ok', text: data.message || 'Account saved.' });
      setMailForm(null);
      await loadMailAccounts();
    } catch (err) {
      setMailNote({ type: 'error', text: err.message });
    } finally {
      setMailBusy('');
    }
  }

  async function mailAccountAction(action, id, extra = {}) {
    setMailBusy(action + id);
    setMailNote({ type: '', text: '' });
    try {
      const res = await adminFetch('/api/admin/mail-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, id, ...extra }),
      });
      const data = await res.json();
      if (action === 'check') {
        const facts = data.facts
          ? ` (${data.facts.host}:${data.facts.port}, password ${data.facts.password})`
          : '';
        setMailNote({ type: data.ok ? 'ok' : 'error', text: (data.message || '') + facts });
      } else if (!res.ok) {
        setMailNote({ type: 'error', text: data.error || 'That did not work.' });
      } else {
        setMailNote({ type: 'ok', text: data.message || 'Done.' });
      }
      await loadMailAccounts();
    } catch (err) {
      setMailNote({ type: 'error', text: err.message });
    } finally {
      setMailBusy('');
    }
  }

  async function removeMailAccount(account) {
    if (!window.confirm(`Remove “${account.name}”? Emails routed to it go back to the default account.`))
      return;
    setMailBusy('del' + account.id);
    try {
      const res = await adminFetch(`/api/admin/mail-accounts?id=${encodeURIComponent(account.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      setMailNote(
        res.ok
          ? { type: 'ok', text: data.message || 'Account removed.' }
          : { type: 'error', text: data.error || 'Could not remove it.' }
      );
      await loadMailAccounts();
    } catch (err) {
      setMailNote({ type: 'error', text: err.message });
    } finally {
      setMailBusy('');
    }
  }

  function setRoute(purpose, accountId) {
    const routes = { ...(settings.mail_routes || {}) };
    if (accountId) routes[purpose] = accountId;
    else delete routes[purpose];
    setSettings({ ...settings, mail_routes: routes });
  }

  /* ROUND 53 — log in to the SMTP server and report exactly what it says */
  const [smtpCheck, setSmtpCheck] = useState({ busy: false, ok: null, text: '', facts: null });
  async function checkSmtpLogin() {
    setSmtpCheck({ busy: true, ok: null, text: '', facts: null });
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'smtp-check' }),
      });
      const data = await res.json();
      setSmtpCheck({
        busy: false,
        ok: !!data.ok,
        text: data.message || data.error || 'No answer from the server.',
        facts: data.facts || null,
      });
    } catch (err) {
      setSmtpCheck({ busy: false, ok: false, text: err.message || 'Could not reach the server.' });
    }
  }

  async function testEmail() {
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test', to: settings.admin_email }),
    });
    const data = await res.json();
    if (res.ok) flash(data.message);
    else flash(null, data.error);
  }

  /* ---------------- Appearance save (its own message) ---------------- */
  async function saveAppearance(e) {
    e.preventDefault();
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...settings,
        hero_logo_opacity: heroOpacity,
        hero_logo_url: heroLogoUrl,
        market_bg_intensity: marketIntensity,
        market_candle_size: candleSize,
        market_candle_speed: candleSpeed,
        bg_colors: bgColors,
        bg_brightness: bgBrightness,
        home_bg_colors: homeBgColors,
        home_bg_brightness: homeBgBrightness,
        stat_members: stats.members,
        stat_platforms: stats.platforms,
        stat_support: stats.support,
        stat_join: stats.join,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      flash('Appearance saved — the live site has the new look.');
    } else flash(null, data.error || 'Could not save the appearance.');
  }

  async function testEmailTo(address) {
    const to = String(address || '').split(/[,;]/)[0].trim() || settings.admin_email;
    if (!to) {
      flash(null, 'Add the address first, then send the test.');
      return;
    }
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test', to }),
    });
    const data = await res.json();
    if (res.ok) flash(`Test email sent to ${to}.`);
    else flash(null, data.error || 'Could not send the test email.');
  }

  const totalMembers = members.length;
  const newCount = members.filter((m) => m.member_type === 'new').length;
  const existingCount = members.filter((m) => m.member_type === 'existing').length;
  const pendingCount = pending.length;

  // ---- replaceable site pictures ----
  async function replaceImage(slot, file) {
    if (!file) return;
    setImgBusy(slot);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const small = await fitImage(dataUrl, 512, 0.9);
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'image', slot, dataUrl: small }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('', data.error || 'Could not save that picture.');
        return;
      }
      setUiImages(data.ui_images || {});
      flash(data.message || 'Picture updated.');
    } catch {
      flash('', 'Could not save that picture.');
    } finally {
      setImgBusy('');
    }
  }

  async function resetImage(slot) {
    setImgBusy(slot);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'image', slot, dataUrl: '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('', data.error || 'Could not restore the default.');
        return;
      }
      setUiImages(data.ui_images || {});
      flash(data.message || 'Default picture restored.');
    } catch {
      flash('', 'Could not restore the default.');
    } finally {
      setImgBusy('');
    }
  }

  // ---- account creation guidance videos ----
  async function loadGuides() {
    setGuidesNote('');
    try {
      const res = await adminFetch('/api/admin/guides');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not load the guides.');
        return;
      }
      setGuides(data.guides || []);
      if (data.setupRequired)
        setGuidesNote(data.message || 'Run supabase/guides.sql to enable this section.');
    } catch {
      setGuidesNote('Could not load the guides.');
    }
  }

  async function pickGuideThumb(file, target) {
    if (!file) return;
    setGuideBusy(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const small = await fitImage(dataUrl, 960, 0.82);
      if (target === 'new') setGuideForm((f) => ({ ...f, thumbnail: small }));
      else setGuideEdit((g) => ({ ...g, thumbnail: small }));
    } catch {
      setGuidesNote('Could not read that image.');
    } finally {
      setGuideBusy(false);
    }
  }

  /* ------------------------------------------------------------------
     Lessons — name, thumbnail and a YouTube link; members watch them
     in the dashboard and can ask a question under each one.
     ------------------------------------------------------------------ */
  async function loadLessons() {
    try {
      const res = await adminFetch('/api/admin/lessons');
      const data = await res.json();
      if (!res.ok) {
        setLessonsNote(data.error || 'Could not load the lessons.');
        return;
      }
      setLessons(data.lessons || []);
      setLessonQuestions(data.questions || []);
      setLessonsNote(
        data.setupRequired
          ? data.message || 'Run supabase/INSTALL-ALL.sql to enable lessons.'
          : ''
      );
    } catch {
      setLessonsNote('Could not load the lessons.');
    }
  }

  async function pickLessonThumb(file, target) {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
      flash(null, 'Please choose a PNG, JPG or WebP image.');
      return;
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    if (String(dataUrl).length > 400000) {
      flash(null, 'That image is too large — use one under 300 KB.');
      return;
    }
    if (target === 'edit') setEditingLesson((prev) => ({ ...prev, thumbnail: dataUrl }));
    else setLessonForm((prev) => ({ ...prev, thumbnail: dataUrl }));
  }

  async function saveLesson(e) {
    e.preventDefault();
    setLessonsNote('');
    const editing = Boolean(editingLesson && editingLesson.id);
    const payload = editing
      ? {
          id: editingLesson.id,
          title: editingLesson.title,
          youtube_url: editingLesson.youtube_url,
          thumbnail: editingLesson.thumbnail,
          summary: editingLesson.summary,
          audience: editingLesson.audience || 'both',
        }
      : lessonForm;
    if (!String(payload.title || '').trim()) {
      flash(null, 'Give the lesson a name.');
      return;
    }
    if (!String(payload.youtube_url || '').trim()) {
      flash(null, 'Paste the YouTube link.');
      return;
    }
    setLessonBusy(true);
    try {
      const res = await adminFetch('/api/admin/lessons', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(null, data.error || 'Could not save that lesson.');
        return;
      }
      flash(data.message || 'Lesson saved.');
      setLessonForm({ title: '', youtube_url: '', summary: '', thumbnail: '', audience: 'both' });
      setEditingLesson(null);
      loadLessons();
    } catch {
      flash(null, 'Could not save that lesson.');
    } finally {
      setLessonBusy(false);
    }
  }

  async function removeLesson(id) {
    if (!window.confirm('Remove this lesson and every question under it?')) return;
    const res = await adminFetch(`/api/admin/lessons?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not remove that lesson.');
      return;
    }
    flash(data.message || 'Lesson removed.');
    if (editingLesson && editingLesson.id === id) setEditingLesson(null);
    loadLessons();
  }

  async function toggleLessonPublished(lesson) {
    const res = await adminFetch('/api/admin/lessons', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: lesson.id, published: !lesson.published }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not change that lesson.');
      return;
    }
    flash(data.lesson?.published ? 'Lesson is live for members.' : 'Lesson hidden from members.');
    loadLessons();
  }

  async function sendLessonReply(question) {
    const text = String(replyDraft[question.id] || '').trim();
    if (!text) return;
    const res = await adminFetch('/api/admin/lessons/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_id: question.id, body: text }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not send that reply.');
      return;
    }
    flash('Reply sent — the member sees it under the lesson.');
    setReplyDraft((prev) => ({ ...prev, [question.id]: '' }));
    loadLessons();
  }

  async function removeQuestion(question) {
    if (!window.confirm('Remove this question and its replies?')) return;
    const res = await adminFetch(
      `/api/admin/lessons/reply?question=${encodeURIComponent(question.id)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not remove that question.');
      return;
    }
    flash(data.message || 'Question removed.');
    loadLessons();
  }

  // every video keeps its own inbox: questions are grouped under the lesson
  // they belong to, so each video is answered on its own
  function questionsByLesson() {
    const groups = [];
    lessons.forEach((lesson) => {
      const items = lessonQuestions.filter((q) => q.lesson_id === lesson.id);
      if (items.length) groups.push({ key: lesson.id, lesson, items });
    });
    const known = new Set(lessons.map((l) => l.id));
    const orphans = lessonQuestions.filter((q) => !known.has(q.lesson_id));
    if (orphans.length) groups.push({ key: 'orphans', lesson: null, items: orphans });
    return groups;
  }

  /* ---------------- Educational PDFs ---------------- */
  async function loadPdfs() {
    setPdfsNote('');
    try {
      const res = await adminFetch('/api/admin/pdfs');
      const data = await res.json();
      if (!res.ok) {
        setPdfsNote(data.error || 'Could not load the PDF library.');
        return;
      }
      setPdfs(data.pdfs || []);
      if (data.setupRequired) setPdfsNote(data.message || 'Run supabase/INSTALL-ALL.sql to enable PDFs.');
    } catch {
      setPdfsNote('Could not load the PDF library.');
    }
  }

  // read the chosen file once — it travels to the API as base64
  function readPdfFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('Choose a PDF file first.'));
        return;
      }
      const looksPdf =
        file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      if (!looksPdf) {
        reject(new Error('Please choose a PDF file.'));
        return;
      }
      if (file.size > 2_600_000) {
        reject(new Error('That PDF is too large — please keep it under 2.5 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () =>
        resolve({
          file_data: String(reader.result || ''),
          file_name: file.name || 'ceylontraders.pdf',
          size_bytes: file.size || 0,
        });
      reader.onerror = () => reject(new Error('Could not read that file.'));
      reader.readAsDataURL(file);
    });
  }

  async function pickPdfFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPdfsNote('');
    try {
      const picked = await readPdfFile(file);
      setPdfForm((f) => ({ ...f, ...picked }));
    } catch (err) {
      flash(null, err.message);
    }
  }

  // a new file dropped onto an existing row
  async function onPickReplacement(pdf, e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const picked = await readPdfFile(file);
      await replacePdfFile(pdf, picked);
    } catch (err) {
      flash(null, err.message);
    }
  }

  async function savePdf(e) {
    e?.preventDefault();
    setPdfsNote('');
    const title = (editingPdf ? editingPdf.title : pdfForm.title || '').trim();
    if (!title) {
      flash(null, 'Give the PDF a name.');
      return;
    }
    if (!editingPdf && !pdfForm.file_data) {
      flash(null, 'Choose a PDF file first.');
      return;
    }
    setPdfBusy(true);
    try {
      const payload = editingPdf
        ? {
            id: editingPdf.id,
            title: editingPdf.title,
            description: editingPdf.description || '',
            audience: editingPdf.audience || 'both',
            allow_download: editingPdf.allow_download !== false,
          }
        : {
            title,
            description: pdfForm.description,
            audience: pdfForm.audience,
            allow_download: pdfForm.allow_download !== false,
            file_data: pdfForm.file_data,
            file_name: pdfForm.file_name,
            size_bytes: pdfForm.size_bytes,
          };

      const res = await adminFetch('/api/admin/pdfs', {
        method: editingPdf ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(null, data.error || 'Could not save that PDF.');
        return;
      }
      flash(data.message || 'PDF saved.');
      setPdfForm(EMPTY_PDF);
      setEditingPdf(null);
      loadPdfs();
    } catch {
      flash(null, 'Could not save that PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  // swap the file on an existing entry, keeping its name and audience
  async function replacePdfFile(pdf, picked) {
    setPdfBusy(true);
    try {
      const res = await adminFetch('/api/admin/pdfs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: pdf.id, ...picked }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(null, data.error || 'Could not replace that file.');
        return;
      }
      flash('New file is live for members.');
      loadPdfs();
    } catch {
      flash(null, 'Could not replace that file.');
    } finally {
      setPdfBusy(false);
    }
  }

  async function removePdf(pdf) {
    if (!window.confirm(`Remove “${pdf.title}” for everyone?`)) return;
    const res = await adminFetch(`/api/admin/pdfs?id=${encodeURIComponent(pdf.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not remove that PDF.');
      return;
    }
    flash(data.message || 'PDF removed.');
    if (editingPdf?.id === pdf.id) setEditingPdf(null);
    loadPdfs();
  }

  async function togglePdfPublished(pdf) {
    const res = await adminFetch('/api/admin/pdfs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: pdf.id, published: !pdf.published }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(null, data.error || 'Could not change that PDF.');
      return;
    }
    flash(data.pdf?.published ? 'PDF is live for members.' : 'PDF hidden from members.');
    loadPdfs();
  }

  async function togglePdfDownload(pdf) {
    const next = pdf.allow_download === false;
    const res = await adminFetch('/api/admin/pdfs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: pdf.id, allow_download: next }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(null, data.error || 'Could not change that PDF.');
      return;
    }
    flash(next ? 'Members can download this PDF now.' : 'Downloading is off — this PDF only opens in the browser.');
    loadPdfs();
  }

  /* ---------------- Events ---------------- */
  /* ---------------- ROUND 61: PNL board ---------------- */
  async function loadPnl() {
    setPnlNote('');
    try {
      const res = await adminFetch('/api/admin/pnl');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPnlNote(data.error || 'Could not load the PNL entries.');
        return;
      }
      setPnlEntries(data.entries || []);
      if (data.setupRequired) {
        setPnlNote('Run supabase/INSTALL-ALL.sql once to add the PNL tables.');
      }
    } catch {
      setPnlNote('Could not load the PNL entries.');
    }
  }

  // screenshots are shrunk on the admin's own device before they travel
  async function pickPnlShots(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPnlShotBusy(true);
    setPnlNote('');
    try {
      const picked = [];
      const room = 8 - pnlShots.length;
      for (const file of files.slice(0, Math.max(0, room))) {
        try {
          picked.push(await photoForUpload(file, 1400, 0.8));
        } catch (err) {
          flash(null, `${file.name}: ${err.message}`);
        }
      }
      if (files.length > room) {
        flash(null, '8 screenshots per result is the limit — the extra ones were skipped.');
      }
      setPnlShots((list) => [...list, ...picked].slice(0, 8));
    } catch (err) {
      flash(null, err.message || 'Could not read those pictures.');
    } finally {
      setPnlShotBusy(false);
      e.target.value = '';
    }
  }

  async function savePnl(e) {
    e?.preventDefault?.();
    setPnlNote('');
    if (!pnlForm.trade_date) {
      setPnlNote('Pick the date of the result.');
      return;
    }
    const shotCount = pnlShots.length + (editingPnl ? pnlKeep.length : 0);
    if (!shotCount) {
      setPnlNote('Add at least one screenshot — the result needs proof.');
      return;
    }
    setPnlBusy(true);
    try {
      const res = await adminFetch('/api/admin/pnl', {
        method: editingPnl ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingPnl
            ? {
                id: editingPnl.id,
                ...pnlForm,
                published: editingPnl.published !== false,
                keep_images: pnlKeep,
                images: pnlShots,
              }
            : { ...pnlForm, images: pnlShots }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPnlNote(data.error || 'Could not save that result.');
        return;
      }
      flash(data.message || 'Result posted.');
      cancelPnlEdit();
      loadPnl();
    } catch {
      setPnlNote('Could not save that result.');
    } finally {
      setPnlBusy(false);
    }
  }

  function cancelPnlEdit() {
    setEditingPnl(null);
    setPnlKeep([]);
    setPnlShots([]);
    setPnlForm({ trade_date: today(), pips: '', profit: '', note: '' });
    setPnlNote('');
  }

  function startEditPnl(entry) {
    if (!entry) return;
    setEditingPnl(entry);
    setPnlKeep((entry.images || []).map((img) => img.id));
    setPnlShots([]);
    setPnlNote('');
    setPnlForm({
      trade_date: String(entry.trade_date || '').slice(0, 10),
      pips: String(entry.pips ?? ''),
      profit: String(entry.profit ?? ''),
      note: entry.note || '',
    });
    if (typeof document !== 'undefined') {
      document.querySelector('.admin-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // hide / show a result on the site without deleting it
  async function togglePnlPublished(entry) {
    if (!entry) return;
    setPnlBusy(true);
    try {
      const res = await adminFetch('/api/admin/pnl', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: entry.id, toggle: true, published: entry.published === false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not change that result.');
      flash(data.message || 'Done.');
      loadPnl();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setPnlBusy(false);
    }
  }

  async function deletePnl(entry) {
    if (!entry) return;
    if (
      !confirm(
        `Delete the ${entry.trade_date || ''} result and its screenshots? This cannot be undone.`
      )
    )
      return;
    setPnlBusy(true);
    try {
      const res = await adminFetch(`/api/admin/pnl?id=${encodeURIComponent(entry.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete that result.');
      flash(data.message || 'Result deleted.');
      loadPnl();
    } catch (err) {
      flash(null, err.message);
    } finally {
      setPnlBusy(false);
    }
  }

  async function loadEvents() {
    setEventsNote('');
    try {
      const res = await adminFetch('/api/admin/events');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEventsNote(data.error || 'Could not load the events.');
        return;
      }
      setEvents(data.events || []);
      if (data.setupRequired) {
        setEventsNote('Run supabase/INSTALL-ALL.sql once to add the events table.');
      }
    } catch {
      setEventsNote('Could not load the events.');
    }
  }

  // Pick one or many pictures, shrink each on the admin's device, keep them
  // as data URLs until the event is saved.
  async function pickEventPhotos(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setEventPhotoBusy(true);
    setEventsNote('');
    try {
      const picked = [];
      const room = 10 - eventPhotos.length;
      for (const file of files.slice(0, Math.max(0, room))) {
        try {
          picked.push(await photoForUpload(file));
        } catch (err) {
          flash(null, `${file.name}: ${err.message}`);
        }
      }
      if (files.length > room) {
        flash(null, '10 photos per event is the limit — the extra ones were skipped.');
      }
      setEventPhotos((list) => [...list, ...picked].slice(0, 10));
    } catch (err) {
      flash(null, err.message || 'Could not read those pictures.');
    } finally {
      setEventPhotoBusy(false);
      e.target.value = '';
    }
  }

  async function removeEventPhoto(photo) {
    if (!photo?.id) return;
    setEventBusy(true);
    try {
      const res = await adminFetch(`/api/admin/events?photo=${encodeURIComponent(photo.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash(null, data.error || 'Could not remove that photo.');
        return;
      }
      flash('Photo removed.');
      if (editingEvent) {
        setEditingEvent({
          ...editingEvent,
          photos: (editingEvent.photos || []).filter((x) => x.id !== photo.id),
        });
      }
      loadEvents();
    } catch {
      flash(null, 'Could not remove that photo.');
    } finally {
      setEventBusy(false);
    }
  }

  async function saveEvent(e) {
    e?.preventDefault();
    setEventsNote('');
    const src = editingEvent || eventForm;
    const title = String(src.title || '').trim();
    if (!title) {
      flash(null, 'Give the event a title.');
      return;
    }

    const payload = {
      title,
      description: src.description || '',
      location: src.location || '',
      event_date: src.event_date || null,
      image: src.image || '',
      link: src.link || '',
      published: src.published !== false,
    };
    if (eventPhotos.length) payload.photos = eventPhotos;
    if (editingEvent) payload.id = editingEvent.id;

    setEventBusy(true);
    try {
      const res = await adminFetch('/api/admin/events', {
        method: editingEvent ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash(null, data.error || 'Could not save that event.');
        return;
      }
      flash(data.message || (editingEvent ? 'Event updated.' : 'Event published.'));
      setEventForm(EMPTY_EVENT);
      setEventPhotos([]);
      setEditingEvent(null);
      loadEvents();
    } catch {
      flash(null, 'Could not save that event.');
    } finally {
      setEventBusy(false);
    }
  }

  async function removeEvent(ev) {
    if (!window.confirm(`Delete “${ev.title}”?`)) return;
    const res = await adminFetch(`/api/admin/events?id=${encodeURIComponent(ev.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(null, data.error || 'Could not delete that event.');
      return;
    }
    flash('Event deleted.');
    if (editingEvent?.id === ev.id) setEditingEvent(null);
    loadEvents();
  }

  async function toggleEventPublished(ev) {
    const res = await adminFetch('/api/admin/events', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: ev.id, published: !ev.published }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(null, data.error || 'Could not change that event.');
      return;
    }
    flash(data.event?.published ? 'Event is live.' : 'Event hidden.');
    loadEvents();
  }

  function prettyEventDate(value) {
    if (!value) return 'Date to be announced';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  /* ---------------- Signals ---------------- */
  async function loadSignals() {
    setSignalsNote('');
    try {
      const res = await adminFetch('/api/admin/signals');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSignalsNote(data.error || 'Could not load the saved signals.');
        return;
      }
      setSignals(data.signals || []);
      setSignalsSetup(
        data.setupRequired
          ? { sql: data.setupSql || '', projectHost: data.projectHost || '', message: data.message || '' }
          : null
      );
    } catch {
      setSignalsNote('Could not load the saved signals.');
    }
  }

  const currentSignal = editingSignal || signalForm;

  function setSignalField(key, value) {
    if (editingSignal) setEditingSignal({ ...editingSignal, [key]: value });
    else setSignalForm({ ...signalForm, [key]: value });
  }

  function resetSignalForm() {
    setEditingSignal(null);
    setSignalForm(EMPTY_SIGNAL);
    setSignalsNote('');
  }

  function signalPayload(extra = {}) {
    const src = editingSignal || signalForm;
    return {
      currency: src.currency,
      direction: src.direction,
      entry_price: src.entry_price,
      take_profit_1: src.take_profit_1,
      take_profit_2: src.take_profit_2,
      take_profit_3: src.take_profit_3,
      stop_loss: src.stop_loss,
      audience: src.audience,
      ...extra,
    };
  }

  async function sendSignal({ test = false } = {}) {
    setSignalsNote('');
    if (!signalForm.currency.trim()) {
      flash(null, 'Type the currency first — GOLD, EURUSD…');
      return;
    }
    setSignalBusy(test ? 'test' : 'new');
    try {
      const res = await adminFetch('/api/admin/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signalPayload({ test })),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash(null, data.error || 'Could not send that signal.');
        return;
      }
      if (data.setupRequired) {
        setSignalsSetup({
          sql: data.setupSql || '',
          projectHost: data.projectHost || '',
          message: data.message || '',
        });
      }
      flash(data.warning ? `${data.message} ${data.warning}` : data.message);
      if (!test) {
        setSignalForm(EMPTY_SIGNAL);
        loadSignals();
      }
    } catch {
      flash(null, 'Could not send that signal.');
    } finally {
      setSignalBusy('');
    }
  }

  async function saveSignalEdit({ resend = false } = {}) {
    if (!editingSignal) return;
    setSignalsNote('');
    setSignalBusy(resend ? 'reply' : 'save');
    try {
      const res = await adminFetch('/api/admin/signals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signalPayload({ id: editingSignal.id, resend })),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash(null, data.error || 'Could not update that signal.');
        return;
      }
      flash(data.warning ? `${data.message} ${data.warning}` : data.message);
      setEditingSignal(null);
      setSignalForm(EMPTY_SIGNAL);
      loadSignals();
    } catch {
      flash(null, 'Could not update that signal.');
    } finally {
      setSignalBusy('');
    }
  }

  async function emailSignalAgain(signal) {
    setSignalBusy(`again-${signal.id}`);
    try {
      const res = await adminFetch('/api/admin/signals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: signal.id,
          resend: true,
          currency: signal.currency,
          direction: signal.direction,
          entry_price: signal.entry_price,
          take_profit_1: signal.take_profit_1,
          take_profit_2: signal.take_profit_2,
          take_profit_3: signal.take_profit_3,
          stop_loss: signal.stop_loss,
          audience: signal.audience,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash(null, data.error || 'Could not email that signal.');
        return;
      }
      flash(data.warning ? `${data.message} ${data.warning}` : data.message);
      loadSignals();
    } catch {
      flash(null, 'Could not email that signal.');
    } finally {
      setSignalBusy('');
    }
  }

  async function removeSignal(signal) {
    if (!window.confirm(`Delete the ${signal.currency} ${signal.direction} signal?`)) return;
    const res = await adminFetch(`/api/admin/signals?id=${encodeURIComponent(signal.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(null, data.error || 'Could not remove that signal.');
      return;
    }
    flash(data.message || 'Signal removed.');
    if (editingSignal?.id === signal.id) resetSignalForm();
    loadSignals();
  }

  function copySignalText() {
    const text = signalPreview(currentSignal);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => flash('Signal text copied — paste it into the group.'),
        () => flash(null, 'Could not copy. Select the text and copy it manually.')
      );
    }
  }

  function prettyWhen(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function prettySize(bytes) {
    const n = Number(bytes) || 0;
    if (!n) return 'PDF';
    if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function addGuide(e) {
    e.preventDefault();
    setGuidesNote('');
    if (!guideForm.youtube_url.trim()) {
      setGuidesNote('Paste the YouTube link.');
      return;
    }
    setGuideBusy(true);
    try {
      const res = await adminFetch('/api/admin/guides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guideForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not add that video.');
        return;
      }
      setGuideForm(emptyGuide);
      flash(data.message || 'Video added.');
      loadGuides();
    } catch {
      setGuidesNote('Could not add that video.');
    } finally {
      setGuideBusy(false);
    }
  }

  async function pickRowThumb(file, g) {
    if (!file) return;
    setGuideBusy(true);
    setGuidesNote('');
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const small = await fitImage(dataUrl, 960, 0.82);
      const res = await adminFetch('/api/admin/guides', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: g.id, thumbnail: small }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not change that thumbnail.');
        return;
      }
      setGuides((list) => list.map((x) => (x.id === g.id ? { ...x, thumbnail: small } : x)));
      flash('Thumbnail updated.');
    } catch {
      setGuidesNote('Could not change that thumbnail.');
    } finally {
      setGuideBusy(false);
    }
  }

  async function saveGuide() {
    if (!guideEdit) return;
    setGuideBusy(true);
    setGuidesNote('');
    try {
      const res = await adminFetch('/api/admin/guides', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: guideEdit.id,
          platform: guideEdit.platform,
          title: guideEdit.title,
          youtube_url: guideEdit.youtube_url,
          thumbnail: guideEdit.thumbnail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not update that video.');
        return;
      }
      setGuideEdit(null);
      flash(data.message || 'Video updated.');
      loadGuides();
    } catch {
      setGuidesNote('Could not update that video.');
    } finally {
      setGuideBusy(false);
    }
  }

  async function deleteGuide(g) {
    if (!window.confirm(`Remove the ${g.platform} guide?`)) return;
    setGuideBusy(true);
    try {
      const res = await adminFetch(`/api/admin/guides?id=${encodeURIComponent(g.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not remove that video.');
        return;
      }
      setGuides((list) => list.filter((x) => x.id !== g.id));
      flash(data.message || 'Video removed.');
    } catch {
      setGuidesNote('Could not remove that video.');
    } finally {
      setGuideBusy(false);
    }
  }

  async function resetGuideClicks(g) {
    if (!window.confirm(`Reset the view count for ${g.platform}?`)) return;
    setGuideBusy(true);
    try {
      const res = await adminFetch('/api/admin/guides', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: g.id, clicks: 0 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuidesNote(data.error || 'Could not reset that count.');
        return;
      }
      setGuides((list) => list.map((x) => (x.id === g.id ? { ...x, clicks: 0 } : x)));
    } catch {
      setGuidesNote('Could not reset that count.');
    } finally {
      setGuideBusy(false);
    }
  }

  // ---- admin accounts (owner only) ----
  async function loadAdmins() {
    setAdminsNote('');
    try {
      const res = await adminFetch('/api/admin/admins');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminsNote(data.error || 'Could not load admins.');
        return;
      }
      setAdmins(data.admins || []);
      if (data.setupRequired)
        setAdminsNote(data.message || 'Run supabase/admins.sql to enable admin accounts.');
    } catch {
      setAdminsNote('Could not load admins.');
    }
  }

  async function addAdmin(e) {
    e.preventDefault();
    setAdminsNote('');
    if (!adminForm.sections.length) {
      setAdminsNote('Select at least one section for this admin.');
      return;
    }
    setAdminBusy(true);
    try {
      const res = await adminFetch('/api/admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminsNote(data.error || 'Could not add that admin.');
        return;
      }
      setAdminForm({ name: '', email: '', password: '', sections: [] });
      flash(data.message || 'Admin added.');
      loadAdmins();
    } catch {
      setAdminsNote('Could not add that admin.');
    } finally {
      setAdminBusy(false);
    }
  }

  // ROUND 53 — admins are switched off, never deleted
  async function toggleAdminDisabled(a) {
    const next = !a.is_disabled;
    if (
      next &&
      !window.confirm(
        `Disable ${a.name || a.email}? They keep their account but can no longer sign in until you switch it back on.`
      )
    ) {
      return;
    }
    setAdminBusy(true);
    setAdminsNote('');
    try {
      const res = await adminFetch('/api/admin/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: next ? 'disable' : 'enable', id: a.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminsNote(data.error || 'Could not update that admin.');
        return;
      }
      setAdmins((list) =>
        list.map((x) => (x.id === a.id ? { ...x, is_disabled: next } : x))
      );
      flash(data.message || (next ? 'Admin disabled.' : 'Admin enabled.'));
    } catch {
      setAdminsNote('Could not update that admin.');
    } finally {
      setAdminBusy(false);
    }
  }

  async function setAdminPassword(a) {
    const password = pwValue.trim();
    if (password.length < 6) {
      setAdminsNote('The new password must be at least 6 characters.');
      return;
    }
    setAdminBusy(true);
    setAdminsNote('');
    try {
      const res = await adminFetch('/api/admin/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'password', id: a.id, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminsNote(data.error || 'Could not change that password.');
        return;
      }
      flash(data.message || 'Password changed.');
      setPwTarget(null);
      setPwValue('');
    } catch {
      setAdminsNote('Could not change that password.');
    } finally {
      setAdminBusy(false);
    }
  }

  // the admin looking at this screen — owner or not
  async function changeMyPassword(e) {
    e?.preventDefault?.();
    setMyPwNote({ type: '', text: '' });
    if (!myPw.current_password || !myPw.new_password) {
      setMyPwNote({ type: 'error', text: 'Fill in every field.' });
      return;
    }
    if (myPw.new_password !== myPw.confirm_password) {
      setMyPwNote({ type: 'error', text: 'The two new passwords do not match.' });
      return;
    }
    setMyPwBusy(true);
    try {
      const res = await adminFetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(myPw),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMyPwNote({ type: 'error', text: data.error || 'Could not change the password.' });
        return;
      }
      setMyPwNote({ type: 'ok', text: data.message || 'Password changed.' });
      setMyPw({ current_password: '', new_password: '', confirm_password: '' });
    } catch {
      setMyPwNote({ type: 'error', text: 'Could not change the password.' });
    } finally {
      setMyPwBusy(false);
    }
  }

  function toggleAdminSection(id) {
    setAdminForm((f) => ({
      ...f,
      sections: f.sections.includes(id)
        ? f.sections.filter((s) => s !== id)
        : [...f.sections, id],
    }));
  }

  // a restricted admin can never be left looking at a section they cannot open
  useEffect(() => {
    if (!me) return;
    const list = me.owner ? null : Array.isArray(me.sections) ? me.sections : [];
    const ok = (id) => (id === 'account' || me.owner ? true : list.includes('all') || list.includes(id));
    if (ok(tab)) return;
    const first = TABS.find((t) => ok(t.id));
    if (first) setTab(first.id);
  }, [me, tab]);

  useEffect(() => {
    if (tab === 'admins') loadAdmins();
    if (tab === 'guides') loadGuides();
    if (tab === 'lessons') loadLessons();
    if (tab === 'pdfs') loadPdfs();
    if (tab === 'events') loadEvents();
    if (tab === 'pnl') loadPnl();
    if (tab === 'signals') loadSignals();
  }, [tab]);

  const visibleGroups = TAB_GROUPS.map((g) => ({
    ...g,
    tabs: g.tabs.filter((t) => allowed(t.id)),
  })).filter((g) => g.tabs.length);

  const currentTab =
    visibleGroups.flatMap((g) => g.tabs).find((t) => t.id === tab) ||
    visibleGroups[0]?.tabs[0] ||
    TABS[0];

  return (
    <div className="container admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <Link href="/" className="logo">
            <Logo size="admin" />
          </Link>
          <div className="admin-topbar-title">
            <b>Admin console</b>
            <em>{currentTab.label}</em>
          </div>
        </div>
        <div className="admin-topbar-right">
          <span className="admin-live-chip">
            <i aria-hidden="true" />
            Live
          </span>
          <Link href="/" className="btn btn-glass btn-sm">
            View site
          </Link>
          <button className="btn btn-glass btn-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      {sessionExpired && (
        <div className="admin-session-bar">
          <b>Your admin session ended.</b>
          <span>Sign in again to keep working — nothing was lost.</span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => router.push('/admin/login')}
          >
            Sign in again
          </button>
        </div>
      )}

      <div className="admin-layout">
        <aside className="admin-sidebar">
          {visibleGroups.map((group) => (
            <div className="admin-nav-group" key={group.label}>
              <span className="admin-nav-label">{group.label}</span>
              {group.tabs.map((t) => {
                const count =
                  t.id === 'approve'
                    ? pending.length
                    : t.id === 'feedbacks'
                      ? feedbacks.filter((f) => f.status === 'pending').length
                      : t.id === 'messages'
                        ? messages.length
                        : 0;
                return (
                  <button
                    key={t.id}
                    className={tab === t.id ? 'active' : ''}
                    onClick={() => setTab(t.id)}
                  >
                    <TabIcon id={t.id} />
                    <span>{t.label}</span>
                    {count > 0 && <span className="admin-nav-count">{count}</span>}
                  </button>
                );
              })}
            </div>
          ))}

          <div className="admin-sidebar-foot">
            <span className="admin-foot-dot" aria-hidden="true">
              AD
            </span>
            <div>
              <b>CeylonTraders</b>
              <em>{me ? `Signed in as ${me.name}` : 'Signed in as admin'}</em>
            </div>
          </div>
        </aside>

        <main className="admin-main">
          {msg && <div className="form-success">{msg}</div>}
          {error && <div className="form-error">{error}</div>}

          {loading ? (
            <div className="admin-panel" style={{ textAlign: 'center', padding: 70 }}>
              <div className="spinner" style={{ width: 30, height: 30, borderWidth: 3 }} />
              <p style={{ color: 'var(--ink-4)', marginTop: 14, fontSize: 13 }}>Loading</p>
            </div>
          ) : (
            <>
              {/* ================= DASHBOARD ================= */}
              {tab === 'dashboard' && (
                <div className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Dashboard</h2>
                      <p className="panel-sub">
                        Everything happening across the CeylonTraders community, in one place.
                      </p>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => setTab('approve')}>
                      Review approvals
                      {pendingCount > 0 ? ` · ${pendingCount}` : ''}
                    </button>
                  </div>

                  <div className="admin-kpi-row">
                    {[
                      { label: 'Total members', value: totalMembers, hint: `${newCount} new · ${existingCount} existing` },
                      { label: 'Awaiting approval', value: pendingCount, hint: pendingCount ? 'Needs a decision' : 'All clear' },
                      { label: 'Saved IDs', value: ids.length, hint: 'Verified platforms' },
                      { label: 'Open inbox', value: messages.length + feedbacks.filter((f) => f.status === 'pending').length, hint: 'Messages + feedback' },
                    ].map((k) => (
                      <div className="admin-kpi" key={k.label}>
                        <span>{k.label}</span>
                        <b>{k.value}</b>
                        <em>{k.hint}</em>
                      </div>
                    ))}
                  </div>

                  <div className="admin-dash-grid">
                    <div className="admin-card">
                      <div className="admin-card-head">
                        <b>Needs your attention</b>
                      </div>
                      <div className="admin-attention">
                        <button
                          type="button"
                          className="admin-attention-row"
                          onClick={() => setTab('approve')}
                        >
                          <span className={`admin-att-dot${pendingCount ? ' is-on' : ''}`} />
                          <span className="admin-att-label">Members waiting for approval</span>
                          <span className="admin-att-value">{pendingCount}</span>
                        </button>
                        <button
                          type="button"
                          className="admin-attention-row"
                          onClick={() => setTab('feedbacks')}
                        >
                          <span
                            className={`admin-att-dot${
                              feedbacks.some((f) => f.status === 'pending') ? ' is-on' : ''
                            }`}
                          />
                          <span className="admin-att-label">Feedback to publish</span>
                          <span className="admin-att-value">
                            {feedbacks.filter((f) => f.status === 'pending').length}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="admin-attention-row"
                          onClick={() => setTab('messages')}
                        >
                          <span className={`admin-att-dot${messages.length ? ' is-on' : ''}`} />
                          <span className="admin-att-label">Contact messages</span>
                          <span className="admin-att-value">{messages.length}</span>
                        </button>
                        <button
                          type="button"
                          className="admin-attention-row"
                          onClick={() => setTab('livechats')}
                        >
                          <span className="admin-att-dot" />
                          <span className="admin-att-label">Live chat hand-offs</span>
                          <span className="admin-att-value">—</span>
                        </button>
                      </div>
                    </div>

                    <div className="admin-card">
                      <div className="admin-card-head">
                        <b>Community</b>
                      </div>
                      <div className="admin-mini-grid">
                        <div>
                          <b>{members.filter((m) => m.is_enabled).length}</b>
                          <span>Enabled</span>
                        </div>
                        <div>
                          <b>{totalMembers - members.filter((m) => m.is_enabled).length}</b>
                          <span>Disabled</span>
                        </div>
                        <div>
                          <b>{feedbacks.filter((f) => f.status === 'published').length}</b>
                          <span>Live reviews</span>
                        </div>
                        <div>
                          <b>{ids.length}</b>
                          <span>Verified IDs</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {health && (
                    <div className="admin-card" style={{ marginTop: 14 }}>
                      <div className="admin-card-head">
                        <b>System status</b>
                        <span className="admin-mono-pill">{health.url || 'no URL'}</span>
                      </div>

                      <div className="admin-health-badges">
                        <span className={`badge ${health.roleOk ? 'badge-green' : 'badge-outline'}`}>
                          Key role: {health.role}
                        </span>
                        {!health.roleOk && (
                          <span className="badge badge-outline">
                            SUPABASE_SERVICE_ROLE_KEY looks wrong
                          </span>
                        )}
                      </div>

                      <div className="admin-health-grid">
                        {(health.checks || []).map((c) => (
                          <div key={c.table} className="admin-health-row">
                            <span className={`admin-health-dot${c.ok ? ' is-ok' : ' is-bad'}`} />
                            <code>{c.table}</code>
                            <span>{c.ok ? 'OK' : c.error}</span>
                          </div>
                        ))}
                      </div>

                      {health.checks && health.checks.some((c) => !c.ok) && (
                        <p className="admin-hint">
                          Permission errors are fixed by running{' '}
                          <code>supabase/fix-permissions.sql</code> in the Supabase SQL Editor.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="admin-tip">
                    <b>How approval works</b>
                    <span>
                      Approving a member files their platform ID under <b>Saved IDs</b> automatically,
                      so they can sign in straight away — no second step needed.
                    </span>
                  </div>
                </div>
              )}

              {/* ================= MEMBERS ================= */}
              {tab === 'members' && (
                <div className="admin-panel">
                  <h2>Members</h2>
                  <p className="panel-sub">
                    Every new and existing member. Search, filter, then enable or disable access at
                    any time.
                  </p>

                  {(() => {
                    const q = memberQuery.trim().toLowerCase();
                    const matches = (m) => {
                      if (memberFilter === 'new' && m.member_type !== 'new') return false;
                      if (memberFilter === 'existing' && m.member_type !== 'existing') return false;
                      if (memberFilter === 'pending' && m.approval_status === 'approved') return false;
                      if (memberFilter === 'disabled' && m.is_enabled) return false;
                      // ROUND 53 — confirmed address or not
                      if (memberFilter === 'unverified' && m.email_verified) return false;
                      if (memberFilter === 'verified' && !m.email_verified) return false;
                      if (!q) return true;
                      return [m.name, m.email, m.phone, m.city, m.platform, m.platform_id]
                        .filter(Boolean)
                        .some((v) => String(v).toLowerCase().includes(q));
                    };
                    const shown = members.filter(matches);

                    return (
                      <>
                        <div className="members-toolbar">
                          <label className="members-search">
                            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                              <circle
                                cx="11"
                                cy="11"
                                r="6.4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                              />
                              <path
                                d="m16 16 4.2 4.2"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                              />
                            </svg>
                            <input
                              type="search"
                              value={memberQuery}
                              onChange={(e) => setMemberQuery(e.target.value)}
                              placeholder="Search name, email, phone or ID"
                              aria-label="Search members"
                            />
                            {memberQuery && (
                              <button
                                type="button"
                                className="m-clear"
                                onClick={() => setMemberQuery('')}
                                aria-label="Clear search"
                              >
                                ✕
                              </button>
                            )}
                          </label>

                          <div className="members-filters">
                            {[
                              { id: 'all', label: 'All', count: members.length },
                              {
                                id: 'new',
                                label: 'New',
                                count: members.filter((m) => m.member_type === 'new').length,
                              },
                              {
                                id: 'existing',
                                label: 'Existing',
                                count: members.filter((m) => m.member_type === 'existing').length,
                              },
                              {
                                id: 'pending',
                                label: 'Pending',
                                count: members.filter((m) => m.approval_status !== 'approved').length,
                              },
                              {
                                id: 'disabled',
                                label: 'Disabled',
                                count: members.filter((m) => !m.is_enabled).length,
                              },
                              {
                                id: 'unverified',
                                label: 'Email not confirmed',
                                count: members.filter((m) => !m.email_verified).length,
                                tone: 'amber',
                              },
                              {
                                id: 'verified',
                                label: 'Email confirmed',
                                count: members.filter((m) => m.email_verified).length,
                                tone: 'green',
                              },
                            ].map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                className={`m-filter${memberFilter === f.id ? ' is-on' : ''}${
                                  f.tone ? ` is-${f.tone}` : ''
                                }`}
                                onClick={() => setMemberFilter(f.id)}
                              >
                                {f.label}
                                <em>{f.count}</em>
                              </button>
                            ))}
                          </div>
                        </div>

                        {members.length === 0 ? (
                          <div className="empty-state">
                            <div className="big">◎</div>
                            No members yet.
                          </div>
                        ) : shown.length === 0 ? (
                          <div className="empty-state">
                            <div className="big">⌕</div>
                            No member matches “{memberQuery || memberFilter}”.
                          </div>
                        ) : (
                          <div className="table-wrap members-table">
                            <table>
                              <thead>
                                <tr>
                                  <th>Member</th>
                                  <th>Contact</th>
                                  <th>Type</th>
                                  <th>Email</th>
                                  <th>Trading account</th>
                                  <th>Status</th>
                                  <th>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {shown.map((m) => (
                                  <tr key={m.id}>
                                    <td data-label="Member">
                                      <div className="m-person">
                                        <span className="m-avatar">
                                          {m.avatar ? (
                                            <img src={m.avatar} alt="" />
                                          ) : (
                                            String(m.name || '?')
                                              .trim()
                                              .split(/\s+/)
                                              .slice(0, 2)
                                              .map((w) => w[0])
                                              .join('')
                                              .toUpperCase()
                                          )}
                                        </span>
                                        <span className="m-person-text">
                                          <b>{m.name || '—'}</b>
                                          <em>{m.city || 'No city'}</em>
                                        </span>
                                      </div>
                                    </td>
                                    <td data-label="Contact">
                                      <a className="m-mail" href={`mailto:${m.email}`}>
                                        {m.email}
                                      </a>
                                      <em className="m-phone">{m.phone || '—'}</em>
                                    </td>
                                    <td data-label="Type">
                                      <span className={`badge ${m.member_type === 'new' ? 'badge-blue' : 'badge-outline'}`}>
                                        {m.member_type === 'new' ? 'New' : 'Existing'}
                                      </span>
                                    </td>
                                    <td data-label="Email">
                                      <span
                                        className={`m-verified ${m.email_verified ? 'is-ok' : 'is-wait'}`}
                                        title={
                                          m.email_verified
                                            ? m.email_verified_at
                                              ? `Confirmed ${String(m.email_verified_at).slice(0, 10)}`
                                              : 'Email address confirmed'
                                            : 'The member has not typed their code yet'
                                        }
                                      >
                                        <i aria-hidden="true" />
                                        {m.email_verified ? 'Confirmed' : 'Not confirmed'}
                                      </span>
                                    </td>
                                    <td data-label="Trading account">
                                      {m.platform ? (
                                        <div className="m-platform">
                                          <img
                                            src={`/logos/${String(m.platform).toLowerCase()}.png`}
                                            alt=""
                                            aria-hidden="true"
                                          />
                                          <span>
                                            <b>{m.platform}</b>
                                            <em>{m.platform_id || '—'}</em>
                                          </span>
                                        </div>
                                      ) : (
                                        <span style={{ color: 'var(--ink-4)' }}>—</span>
                                      )}
                                    </td>
                                    <td data-label="Status">
                                      <div className="m-status">
                                        <span
                                          className={`badge ${m.is_enabled ? 'badge-green' : 'badge-outline'}`}
                                        >
                                          {m.is_enabled ? 'Enabled' : 'Disabled'}
                                        </span>
                                        <span
                                          className={`badge ${m.approval_status === 'approved' ? 'badge-mint' : 'badge-amber'}`}
                                        >
                                          {m.approval_status || 'pending'}
                                        </span>
                                      </div>
                                    </td>
                                    <td data-label="Actions">
                                      <div className="row-actions">
                                        <button
                                          className={`btn btn-sm ${m.is_enabled ? 'btn-glass' : 'btn-emerald'}`}
                                          onClick={() => toggleMember(m.id, m.is_enabled)}
                                        >
                                          {m.is_enabled ? 'Disable' : 'Enable'}
                                        </button>
                                        <button
                                          className="btn btn-danger btn-sm"
                                          onClick={() => deleteMember(m.id)}
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <p className="members-count">
                          Showing {shown.length} of {members.length} members
                          {memberQuery ? ` · search “${memberQuery}”` : ''}
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}

              {/* ================= SAVED IDs ================= */}
              {tab === 'ids' && (
                <div className="admin-panel">
                  <h2>Saved IDs</h2>
                  <p className="panel-sub">
                    Add verified platform IDs manually. An existing member whose ID matches an entry
                    here is approved automatically. Only the platform can be changed after saving —
                    the ID itself is locked.
                  </p>

                  <form
                    onSubmit={addId}
                    style={{
                      padding: 22,
                      border: '1px solid var(--line-soft)',
                      borderRadius: 'var(--r-lg)',
                      background: 'var(--bg-soft)',
                      marginBottom: 26,
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.4fr) auto',
                        gap: 12,
                        alignItems: 'end',
                      }}
                      className="id-add-row"
                    >
                      <div className="form-group" style={{ margin: 0 }}>
                        <label>Platform</label>
                        <select
                          value={newId.platform}
                          onChange={(e) => setNewId({ ...newId, platform: e.target.value })}
                          required
                        >
                          <option value="">Select</option>
                          {PLATFORMS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label>ID / UID</label>
                        <input
                          value={newId.platform_id}
                          onChange={(e) => setNewId({ ...newId, platform_id: e.target.value })}
                          placeholder="Enter the platform ID or UID"
                          required
                        />
                      </div>
                      <button className="btn btn-primary" type="submit">
                        Save ID
                      </button>
                    </div>
                  </form>

                  {ids.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">◇</div>
                      No saved IDs yet. Add your first one above.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>ID / UID</th>
                            <th>Platform</th>
                            <th>Change platform</th>
                            <th>Added</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ids.map((row) => (
                            <tr key={row.id}>
                              <td>
                                <b style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                                  {row.platform_id}
                                </b>
                              </td>
                              <td>
                                <span className="badge badge-outline">{row.platform}</span>
                              </td>
                              <td>
                                <select
                                  value={editPlatform[row.id] || ''}
                                  onChange={(e) =>
                                    setEditPlatform({ ...editPlatform, [row.id]: e.target.value })
                                  }
                                  className="inline-select"
                                >
                                  <option value="">Select new platform</option>
                                  {PLATFORMS.filter((p) => p !== row.platform).map((p) => (
                                    <option key={p} value={p}>
                                      {p}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-4)' }}>
                                {new Date(row.created_at).toLocaleDateString()}
                              </td>
                              <td>
                                <div className="row-actions">
                                  <button
                                    className="btn btn-glass btn-sm"
                                    onClick={() => changeIdPlatform(row.id)}
                                  >
                                    Update
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => deleteId(row.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ================= APPROVE ================= */}
              {tab === 'approve' && (
                <div className="admin-panel">
                  <h2>Approve</h2>
                  <p className="panel-sub">
                    Registrations waiting for ID verification. Edit the platform or ID, save your
                    changes, then approve or reject.
                  </p>

                  {pending.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">✓</div>
                      Nothing waiting. Every registration has been reviewed.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Registration</th>
                            <th>Platform</th>
                            <th>ID / UID</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pending.map((m) => {
                            const edit = approveEdit[m.id] || {
                              platform: m.platform || '',
                              platform_id: m.platform_id || '',
                            };
                            return (
                              <tr key={m.id}>
                                <td>
                                  <b>{m.name}</b>
                                  <br />
                                  <small style={{ color: 'var(--ink-4)', lineHeight: 1.7 }}>
                                    {m.email}
                                    <br />
                                    {m.phone} · {m.city} · {m.birthday}
                                  </small>
                                </td>
                                <td>
                                  <select
                                    value={edit.platform}
                                    onChange={(e) =>
                                      setApproveEdit({
                                        ...approveEdit,
                                        [m.id]: { ...edit, platform: e.target.value },
                                      })
                                    }
                                    className="inline-select"
                                  >
                                    <option value="">Select</option>
                                    {PLATFORMS.map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <input
                                    value={edit.platform_id}
                                    onChange={(e) =>
                                      setApproveEdit({
                                        ...approveEdit,
                                        [m.id]: { ...edit, platform_id: e.target.value },
                                      })
                                    }
                                    className="inline-input"
                                    placeholder="ID / UID"
                                  />
                                </td>
                                <td>
                                  <div className="row-actions">
                                    <button
                                      className="btn btn-glass btn-sm"
                                      onClick={() => approveAction(m.id, 'save')}
                                    >
                                      Save
                                    </button>
                                    <button
                                      className="btn btn-emerald btn-sm"
                                      onClick={() => approveAction(m.id, 'approve')}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      className="btn btn-danger btn-sm"
                                      onClick={() => approveAction(m.id, 'reject')}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ================= EMAIL ================= */}
              {tab === 'email' && (
                <div className="admin-panel">
                  <h2>Email</h2>
                  <p className="panel-sub">
                    Every notification the site sends leaves through this SMTP account. Choose a
                    separate inbox for approvals, contact messages and live chat below — or keep one
                    address for everything.
                  </p>

                  {/* ================= MAIL ACCOUNTS ================= */}
                  <div className="mail-accts">
                    <div className="form-section">
                      <span>Mail accounts — one SMTP per kind of email</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 16 }}>
                      Add as many mailboxes as you like. Each one can send its own kind of email, so
                      approval alerts can leave from one Gmail account and member codes from
                      another. Nothing here is required: with no accounts, everything keeps using the
                      main SMTP settings below.
                    </p>

                    {!mailReady && (
                      <div className="form-error" style={{ marginBottom: 14 }}>
                        The <code>mail_accounts</code> table is missing — run{' '}
                        <code>supabase/INSTALL-ALL.sql</code> in Supabase, then reload this page.
                      </div>
                    )}

                    {mailNote.text && (
                      <div
                        className={mailNote.type === 'ok' ? 'form-success' : 'form-error'}
                        style={{ marginBottom: 14 }}
                      >
                        {mailNote.text}
                      </div>
                    )}

                    {mailAccounts.length === 0 && mailReady && !mailForm && (
                      <div className="mail-empty">
                        No extra mailboxes yet — every email uses the main SMTP account below.
                      </div>
                    )}

                    {mailAccounts.map((account) => (
                      <div
                        key={account.id}
                        className={`mail-acct${account.enabled ? '' : ' is-off'}`}
                      >
                        <div className="mail-acct-main">
                          <b>{account.name}</b>
                          <em>
                            {account.username || 'no username'} · {account.host}:
                            {account.port}
                            {account.secure ? ' · SSL' : ' · STARTTLS'}
                          </em>
                          <div className="mail-acct-tags">
                            {account.is_default && <span className="mail-tag is-default">Default</span>}
                            {!account.enabled && <span className="mail-tag is-off">Switched off</span>}
                            {!account.has_pass && <span className="mail-tag is-warn">No password</span>}
                            <span className="mail-tag">
                              {account.sender_name || 'CeylonTraders'} &lt;
                              {account.sender_email || account.username}&gt;
                            </span>
                          </div>
                        </div>
                        <div className="mail-acct-actions">
                          <button
                            type="button"
                            className="btn btn-glass btn-sm"
                            onClick={() => {
                              setMailForm({
                                id: account.id,
                                name: account.name,
                                host: account.host,
                                port: account.port,
                                username: account.username,
                                password: '',
                                secure: account.secure,
                                sender_name: account.sender_name,
                                sender_email: account.sender_email,
                                reply_to: account.reply_to,
                                is_default: account.is_default,
                                enabled: account.enabled,
                              });
                              setMailNote({ type: '', text: '' });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-glass btn-sm"
                            disabled={mailBusy === 'check' + account.id}
                            onClick={() => mailAccountAction('check', account.id)}
                          >
                            {mailBusy === 'check' + account.id ? <span className="spinner" /> : 'Check login'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-glass btn-sm"
                            disabled={mailBusy === 'test' + account.id}
                            onClick={() => mailAccountAction('test', account.id)}
                          >
                            {mailBusy === 'test' + account.id ? <span className="spinner" /> : 'Send test'}
                          </button>
                          {!account.is_default && (
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              disabled={mailBusy === 'default' + account.id}
                              onClick={() => mailAccountAction('default', account.id)}
                            >
                              Make default
                            </button>
                          )}
                          {!account.is_default && (
                            <button
                              type="button"
                              className="btn btn-glass btn-sm is-danger"
                              disabled={mailBusy === 'del' + account.id}
                              onClick={() => removeMailAccount(account)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* ---------- add / edit form ---------- */}
                    {mailForm ? (
                      <form className="mail-form" onSubmit={saveMailAccount}>
                        <div className="mail-form-head">
                          <b>{mailForm.id ? 'Edit mailbox' : 'Add a mailbox'}</b>
                          <button
                            type="button"
                            className="mail-form-x"
                            onClick={() => setMailForm(null)}
                            aria-label="Close"
                          >
                            ×
                          </button>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Name in this panel</label>
                            <input
                              value={mailForm.name}
                              onChange={(e) => setMailForm({ ...mailForm, name: e.target.value })}
                              placeholder="Gmail — orders"
                            />
                          </div>
                          <div className="form-group">
                            <label>Username (full email address)</label>
                            <input
                              type="email"
                              value={mailForm.username}
                              onChange={(e) =>
                                setMailForm({ ...mailForm, username: e.target.value })
                              }
                              placeholder="orders@ceylontraders.com"
                            />
                          </div>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>SMTP host</label>
                            <input
                              value={mailForm.host}
                              onChange={(e) => setMailForm({ ...mailForm, host: e.target.value })}
                              placeholder="smtp.gmail.com"
                            />
                          </div>
                          <div className="form-group">
                            <label>Port</label>
                            <input
                              type="number"
                              value={mailForm.port}
                              onChange={(e) =>
                                setMailForm({ ...mailForm, port: e.target.value })
                              }
                              placeholder="587"
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label>
                            Password{' '}
                            {mailForm.id && <span className="field-hint">(blank = keep the saved one)</span>}
                          </label>
                          <input
                            type="password"
                            value={mailForm.password}
                            onChange={(e) =>
                              setMailForm({ ...mailForm, password: e.target.value })
                            }
                            placeholder="16 character App Password for Gmail"
                          />
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Sender name</label>
                            <input
                              value={mailForm.sender_name}
                              onChange={(e) =>
                                setMailForm({ ...mailForm, sender_name: e.target.value })
                              }
                              placeholder="CeylonTraders"
                            />
                          </div>
                          <div className="form-group">
                            <label>Sender email (From)</label>
                            <input
                              type="email"
                              value={mailForm.sender_email}
                              onChange={(e) =>
                                setMailForm({ ...mailForm, sender_email: e.target.value })
                              }
                              placeholder={mailForm.username || 'you@gmail.com'}
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Reply-To (optional)</label>
                          <input
                            type="email"
                            value={mailForm.reply_to}
                            onChange={(e) => setMailForm({ ...mailForm, reply_to: e.target.value })}
                            placeholder="Where a reply should land"
                          />
                        </div>

                        <label className="adm-check">
                          <input
                            type="checkbox"
                            checked={!!mailForm.secure}
                            onChange={(e) => setMailForm({ ...mailForm, secure: e.target.checked })}
                          />
                          Use SSL (port 465). Ports 587 and 25 upgrade on their own.
                        </label>
                        <label className="adm-check">
                          <input
                            type="checkbox"
                            checked={!!mailForm.is_default}
                            onChange={(e) =>
                              setMailForm({ ...mailForm, is_default: e.target.checked })
                            }
                          />
                          Make this the default account
                        </label>
                        <label className="adm-check">
                          <input
                            type="checkbox"
                            checked={mailForm.enabled !== false}
                            onChange={(e) => setMailForm({ ...mailForm, enabled: e.target.checked })}
                          />
                          Switched on
                        </label>

                        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                          <button className="btn btn-primary btn-sm" disabled={mailBusy === 'save'}>
                            {mailBusy === 'save' ? <span className="spinner" /> : 'Save mailbox'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-glass btn-sm"
                            onClick={() => {
                              setMailForm({
                                name: '',
                                host: 'smtp.gmail.com',
                                port: 587,
                                username: '',
                                password: '',
                                secure: false,
                                sender_name: 'CeylonTraders',
                                sender_email: '',
                                reply_to: '',
                                is_default: mailAccounts.length === 0,
                                enabled: true,
                              });
                            }}
                          >
                            Gmail preset
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() =>
                          setMailForm({
                            name: '',
                            host: 'smtp.gmail.com',
                            port: 587,
                            username: '',
                            password: '',
                            secure: false,
                            sender_name: 'CeylonTraders',
                            sender_email: '',
                            reply_to: '',
                            is_default: mailAccounts.length === 0,
                            enabled: true,
                          })
                        }
                        style={{ marginTop: 4 }}
                      >
                        + Add a mailbox
                      </button>
                    )}

                    {/* ---------- which account sends what ---------- */}
                    <form className="mail-routes" onSubmit={saveSettings}>
                      <h3>Which mailbox sends what</h3>
                      <p className="field-hint" style={{ marginTop: -2 }}>
                        Leave a row on <b>Default</b> to use the account marked default (or the main
                        SMTP settings when there is none).
                      </p>

                      {(mailPurposes.length
                        ? mailPurposes
                        : [
                            { id: 'approvals', label: 'New member / ID approval' },
                            { id: 'contact', label: 'Contact messages' },
                            { id: 'livechat', label: 'Live chat requests' },
                            { id: 'quickshare', label: 'Quick share approvals' },
                            { id: 'verify', label: 'Member verification codes' },
                            { id: 'signals', label: 'Signal broadcasts' },
                            { id: 'test', label: 'Test emails' },
                          ]
                      ).map((purpose) => (
                        <div className="mail-route" key={purpose.id}>
                          <div className="mail-route-label">
                            <b>{purpose.label}</b>
                            {purpose.hint && <em>{purpose.hint}</em>}
                          </div>
                          <select
                            value={(settings.mail_routes || {})[purpose.id] || ''}
                            onChange={(e) => setRoute(purpose.id, e.target.value)}
                          >
                            <option value="">Default account</option>
                            {mailAccounts
                              .filter((a) => a.enabled)
                              .map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name}
                                </option>
                              ))}
                          </select>
                        </div>
                      ))}

                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        data-intent="routes"
                        style={{ marginTop: 14 }}
                      >
                        Save which mailbox sends what
                      </button>
                    </form>
                  </div>

                  <form onSubmit={saveSettings} style={{ maxWidth: 620 }}>
                    {/* ROUND 53 — who the mail comes from */}
                    <div className="form-section">
                      <span>Sender — who the mail comes from</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 16 }}>
                      Everything the site sends — approval alerts, contact messages, live chat,
                      quick share and the member verification code — leaves with this name and
                      address.
                    </p>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Sender name</label>
                        <input
                          value={settings.sender_name}
                          onChange={(e) => setSettings({ ...settings, sender_name: e.target.value })}
                          placeholder="CeylonTraders"
                        />
                      </div>
                      <div className="form-group">
                        <label>Sender email (From)</label>
                        <input
                          type="email"
                          value={settings.sender_email}
                          onChange={(e) => setSettings({ ...settings, sender_email: e.target.value })}
                          placeholder={settings.smtp_user || 'you@gmail.com'}
                        />
                      </div>
                    </div>

                    <p className="field-hint sender-hint">
                      Leave it empty to use the SMTP user above — that is always the safe choice for
                      Gmail. Gmail only lets us send <b>as the account you signed in with</b>, so if
                      you type a different address there we still send as the SMTP user and put your
                      address in <b>Reply-To</b> instead. A 16 character App Password is required —
                      not your normal Gmail password.
                    </p>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 26 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        type="submit"
                        data-intent="sender"
                      >
                        Save sender
                      </button>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => {
                          setSettings({
                            ...settings,
                            sender_email: settings.smtp_user || '',
                            sender_name: settings.sender_name || 'CeylonTraders',
                          });
                        }}
                      >
                        Use the SMTP user
                      </button>
                    </div>

                    <div className="form-section">
                      <span>Where each email goes</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 16 }}>
                      Four kinds of email leave this site. Give each one its own inbox, or leave a
                      field empty to fall back to the notification address. More than one address?
                      Separate them with a comma.
                    </p>

                    <div className="form-group">
                      <label>Notification email</label>
                      <input
                        type="email"
                        value={settings.admin_email}
                        onChange={(e) =>
                          setSettings({ ...settings, admin_email: e.target.value })
                        }
                        placeholder="ceylontraders379@gmail.com"
                      />
                      <p className="field-hint">
                        The default inbox — used by any type below that is left empty.
                      </p>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => testEmailTo(settings.admin_email)}
                        style={{ marginTop: 10 }}
                      >
                        Send test
                      </button>
                    </div>

                    <div className="form-group" style={{ marginTop: 22 }}>
                      <label>New member / ID approval email</label>
                      <input
                        type="text"
                        inputMode="email"
                        value={settings.approval_email || ''}
                        onChange={(e) =>
                          setSettings({ ...settings, approval_email: e.target.value })
                        }
                        placeholder="approvals@example.com"
                      />
                      <p className="field-hint">
                        “Waiting To Approve Id Access CeylonTraders” goes here. Empty = notification
                        email.
                      </p>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => testEmailTo(settings.approval_email)}
                        style={{ marginTop: 10 }}
                      >
                        Send test
                      </button>
                    </div>

                    <div className="form-group" style={{ marginTop: 22 }}>
                      <label>Contact messages email</label>
                      <input
                        type="text"
                        inputMode="email"
                        value={settings.contact_email}
                        onChange={(e) =>
                          setSettings({ ...settings, contact_email: e.target.value })
                        }
                        placeholder="orders@example.com, second@example.com"
                      />
                      <p className="field-hint">
                        Name, email, subject and message from the contact page arrive as separate
                        blocks at this address. Empty = notification email.
                      </p>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => testEmailTo(settings.contact_email)}
                        style={{ marginTop: 10 }}
                      >
                        Send test
                      </button>
                    </div>

                    <div className="form-group" style={{ marginTop: 22 }}>
                      <label>Live chat email</label>
                      <input
                        type="text"
                        inputMode="email"
                        value={settings.livechat_email || ''}
                        onChange={(e) =>
                          setSettings({ ...settings, livechat_email: e.target.value })
                        }
                        placeholder="support@example.com"
                      />
                      <p className="field-hint">
                        “New Live Chat Request CeylonTraders” goes here. Empty = notification email.
                      </p>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => testEmailTo(settings.livechat_email)}
                        style={{ marginTop: 10 }}
                      >
                        Send test
                      </button>
                    </div>

                    <div className="form-section" style={{ marginTop: 32 }}>
                      <span>Approval emails</span>
                    </div>

                    <div className="form-group">
                      <label>Quick share email</label>
                      <input
                        type="text"
                        inputMode="email"
                        value={settings.quick_share_email || ''}
                        onChange={(e) =>
                          setSettings({ ...settings, quick_share_email: e.target.value })
                        }
                        placeholder="quick@example.com"
                      />
                      <p className="field-hint">
                        “Quickly Approved Received CeylonTraders” goes here the moment a member
                        presses <b>Click Now</b> under Do You Want Quickly Share? on the Analysis
                        page. Empty = approval email.
                      </p>
                      <label className="adm-check">
                        <input
                          type="checkbox"
                          checked={settings.quick_share_enabled !== false}
                          onChange={(e) =>
                            setSettings({ ...settings, quick_share_enabled: e.target.checked })
                          }
                        />
                        Email me when a member asks for a quick approval
                      </label>
                      <button
                        className="btn btn-glass btn-sm"
                        type="button"
                        onClick={() => testEmailTo(settings.quick_share_email || settings.approval_email)}
                        style={{ marginTop: 10 }}
                      >
                        Send test
                      </button>
                    </div>

                    <div className="form-section" style={{ marginTop: 32 }}>
                      <span>Member email verification</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 14 }}>
                      After registering, the member is emailed a 6 digit code. They type it into
                      their dashboard to confirm the address. This email is separate so it can
                      leave from its own inbox.
                    </p>

                    <div className="form-group">
                      <label>Verification email inbox</label>
                      <input
                        type="text"
                        inputMode="email"
                        value={settings.verify_email || ''}
                        onChange={(e) => setSettings({ ...settings, verify_email: e.target.value })}
                        placeholder="verify@example.com"
                      />
                      <p className="field-hint">
                        “Verify Your Email CeylonTraders” is sent from this address. Empty =
                        notification email.
                      </p>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Code lifetime (minutes)</label>
                        <input
                          type="number"
                          min="5"
                          max="180"
                          value={settings.verify_minutes ?? 30}
                          onChange={(e) =>
                            setSettings({ ...settings, verify_minutes: e.target.value })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Verification</label>
                        <label className="adm-check is-block">
                          <input
                            type="checkbox"
                            checked={settings.verify_enabled !== false}
                            onChange={(e) =>
                              setSettings({ ...settings, verify_enabled: e.target.checked })
                            }
                          />
                          Ask new members to verify their email
                        </label>
                      </div>
                    </div>

                    <button
                      className="btn btn-glass btn-sm"
                      type="button"
                      onClick={() => testEmailTo(settings.verify_email)}
                      style={{ marginBottom: 8 }}
                    >
                      Send test
                    </button>

                    <div className="form-section" style={{ marginTop: 30 }}>
                      <span>SMTP server</span>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP host</label>
                        <input
                          value={settings.smtp_host}
                          onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                          placeholder="smtp.gmail.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>SMTP port</label>
                        <input
                          type="number"
                          value={settings.smtp_port}
                          onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                          placeholder="587"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>SMTP user</label>
                        <input
                          value={settings.smtp_user}
                          onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                          placeholder="you@gmail.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>
                          SMTP password{' '}
                          {settings.has_pass && <span className="badge badge-green">Saved</span>}
                        </label>
                        <input
                          type="password"
                          value={smtpPass}
                          onChange={(e) => setSmtpPass(e.target.value)}
                          placeholder={settings.has_pass ? 'Leave blank to keep current' : 'App password'}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>From address (fallback)</label>
                      <input
                        value={settings.smtp_from}
                        onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                        placeholder={settings.smtp_user || 'you@gmail.com'}
                      />
                      <p className="field-hint">
                        Only used when Sender email at the top is empty. Gmail ignores it anyway and
                        sends as the SMTP user.
                      </p>
                    </div>

                    <div className="form-group">
                      <label
                        style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' }}
                      >
                        <input
                          type="checkbox"
                          checked={settings.smtp_secure}
                          onChange={(e) =>
                            setSettings({ ...settings, smtp_secure: e.target.checked })
                          }
                        />
                        Use a secure connection (SSL — port 465)
                      </label>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                      <button className="btn btn-primary" type="submit">
                        Save settings
                      </button>
                      <button className="btn btn-glass" type="button" onClick={testEmail}>
                        Send test email
                      </button>
                      <button
                        className="btn btn-glass"
                        type="button"
                        onClick={checkSmtpLogin}
                        disabled={smtpCheck.busy}
                      >
                        {smtpCheck.busy ? <span className="spinner" /> : 'Check login'}
                      </button>
                    </div>

                    {(smtpCheck.text || smtpCheck.facts) && (
                      <div className={`smtp-check ${smtpCheck.ok ? 'is-ok' : 'is-bad'}`}>
                        <b>
                          {smtpCheck.ok
                            ? 'Login works — the site can send email.'
                            : 'Login did not work.'}
                        </b>
                        {smtpCheck.text && <p>{smtpCheck.text}</p>}
                        {smtpCheck.facts && (
                          <ul>
                            <li>
                              Host <code>{smtpCheck.facts.host}</code> · port{' '}
                              <code>{smtpCheck.facts.port}</code>
                              {smtpCheck.facts.secure ? ' · SSL' : ' · STARTTLS'}
                            </li>
                            <li>
                              User <code>{smtpCheck.facts.user || '(empty)'}</code>
                            </li>
                            <li>
                              Password <b>{smtpCheck.facts.password}</b>
                              {smtpCheck.facts.spacesStripped ? ' — the spaces were removed' : ''}
                            </li>
                          </ul>
                        )}
                      </div>
                    )}
                  </form>

                  <div
                    style={{
                      marginTop: 26,
                      padding: '18px 20px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--bg-soft)',
                      border: '1px solid var(--line-soft)',
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: 'var(--ink-3)',
                      maxWidth: 620,
                    }}
                  >
                    <b style={{ color: 'var(--ink)' }}>Gmail setup</b>
                    <br />
                    Host <code>smtp.gmail.com</code> · Port <code>587</code> · User: the full Gmail
                    address · Password: a 16 character{' '}
                    <b style={{ color: 'var(--ink)' }}>App Password</b>, not the password you use to
                    sign in to Gmail.
                    <br />
                    <br />
                    <b style={{ color: 'var(--ink)' }}>The App passwords page stays hidden until
                    2-Step Verification is on.</b>{' '}
                    Google Account → Security → 2-Step Verification → turn it on, then come back to
                    Security → App passwords → create one called “CeylonTraders” → copy the 16
                    characters (the spaces Google shows are not part of it — paste them anyway, we
                    remove the spaces). A Workspace account can have App passwords blocked by its
                    admin; if the page is missing after turning 2-Step Verification on, that is why
                    — use another mailbox or a mail service such as Brevo instead.
                  </div>
                </div>
              )}

              {/* ================= FEEDBACK ================= */}
              {tab === 'feedbacks' && (
                <div className="admin-panel">
                  <h2>Feedback</h2>
                  <p className="panel-sub">
                    Feedback written by existing members. Nothing appears on the homepage until you
                    publish it — you can rewrite a message first if it needs tidying.
                  </p>

                  <label className="switch-row" style={{ marginBottom: 22 }}>
                    <input
                      type="checkbox"
                      checked={!!settings.feedback_review}
                      onChange={(e) => saveFeedbackReview(e.target.checked)}
                    />
                    Review feedback before it appears on the site
                    <em className="switch-hint">
                      Off = a member&rsquo;s feedback goes live the moment they send it
                    </em>
                  </label>

                  {(() => {
                    const waiting = feedbacks.filter(
                      (f) => f.status === 'pending'
                    );
                    const published = feedbacks.filter((f) => f.status !== 'pending');

                    const row = (f) => {
                      const editing = fbEdit[f.id];
                      const busy = (a) => fbBusy === `${f.id}:${a}`;
                      return (
                        <div key={f.id} className={`fb-admin-card is-${f.status}`}>
                          <div className="fb-admin-top">
                            <div>
                              {editing ? (
                                <input
                                  className="fb-admin-input"
                                  value={editing.name}
                                  onChange={(e) =>
                                    setFbEdit({
                                      ...fbEdit,
                                      [f.id]: { ...editing, name: e.target.value },
                                    })
                                  }
                                  placeholder="Name"
                                />
                              ) : (
                                <b>{f.name}</b>
                              )}
                              <span className="fb-admin-meta">
                                {f.email || 'member'} ·{' '}
                                {new Date(f.created_at).toLocaleDateString()}
                              </span>
                            </div>

                            <div className="fb-admin-badges">
                              {editing ? (
                                <select
                                  className="fb-admin-select"
                                  value={editing.rating}
                                  onChange={(e) =>
                                    setFbEdit({
                                      ...fbEdit,
                                      [f.id]: { ...editing, rating: Number(e.target.value) },
                                    })
                                  }
                                >
                                  {[5, 4, 3, 2, 1].map((n) => (
                                    <option key={n} value={n}>
                                      {'★'.repeat(n)}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="fb-admin-stars">{'★'.repeat(f.rating)}</span>
                              )}
                              <span className={`fb-status is-${f.status}`}>
                                {f.status === 'pending'
                                  ? 'Waiting'
                                  : f.status === 'rejected'
                                  ? 'Rejected'
                                  : 'On site'}
                              </span>
                            </div>
                          </div>

                          {editing ? (
                            <textarea
                              className="fb-admin-textarea"
                              rows={3}
                              value={editing.message}
                              onChange={(e) =>
                                setFbEdit({
                                  ...fbEdit,
                                  [f.id]: { ...editing, message: e.target.value },
                                })
                              }
                            />
                          ) : (
                            <p className="fb-admin-text">{f.message}</p>
                          )}

                          <div className="fb-admin-actions">
                            {editing ? (
                              <>
                                <button
                                  className="btn btn-primary btn-sm"
                                  disabled={!!fbBusy}
                                  onClick={() =>
                                    feedbackAction(f.id, 'update', {
                                      name: editing.name,
                                      message: editing.message,
                                      rating: editing.rating,
                                      publish: f.status !== 'published',
                                    })
                                  }
                                >
                                  {busy('update') ? <span className="spinner" /> : 'Save & publish'}
                                </button>
                                <button
                                  className="btn btn-glass btn-sm"
                                  disabled={!!fbBusy}
                                  onClick={() => cancelFbEdit(f.id)}
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  className="btn btn-glass btn-sm"
                                  disabled={!!fbBusy}
                                  onClick={() => startFbEdit(f)}
                                >
                                  Edit
                                </button>
                                {f.status === 'pending' ? (
                                  <button
                                    className="btn btn-primary btn-sm"
                                    disabled={!!fbBusy}
                                    onClick={() => feedbackAction(f.id, 'publish')}
                                  >
                                    {busy('publish') ? <span className="spinner" /> : 'Publish'}
                                  </button>
                                ) : (
                                  <button
                                    className="btn btn-glass btn-sm"
                                    disabled={!!fbBusy}
                                    onClick={() => feedbackAction(f.id, 'unpublish')}
                                  >
                                    {busy('unpublish') ? <span className="spinner" /> : 'Hide'}
                                  </button>
                                )}
                                <button
                                  className="btn btn-danger btn-sm"
                                  disabled={!!fbBusy}
                                  onClick={() => {
                                    if (window.confirm('Delete this feedback for good?'))
                                      feedbackAction(f.id, 'delete');
                                  }}
                                >
                                  {busy('delete') ? <span className="spinner" /> : 'Delete'}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    };

                    return (
                      <>
                        <div className="form-section" style={{ marginTop: 10 }}>
                          <span>Waiting for you ({waiting.length})</span>
                        </div>

                        {waiting.length === 0 ? (
                          <div className="empty-state">
                            <div className="big">★</div>
                            Nothing waiting — every feedback is published.
                          </div>
                        ) : (
                          <div className="fb-admin-list">{waiting.map(row)}</div>
                        )}

                        <div className="form-section" style={{ marginTop: 28 }}>
                          <span>On the site ({published.length})</span>
                        </div>

                        {published.length === 0 ? (
                          <div className="empty-state">
                            <div className="big">★</div>
                            No published feedback yet.
                          </div>
                        ) : (
                          <div className="fb-admin-list">{published.map(row)}</div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

              {/* ================= MESSAGES ================= */}
              {tab === 'messages' && (
                <div className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <h2>Messages</h2>
                      <p className="panel-sub">Messages sent through the contact page.</p>
                    </div>
                    {messages.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() => deleteMessage('all')}
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {messages.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">✉</div>
                      No messages yet.
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Subject</th>
                            <th>Message</th>
                            <th>Date</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {messages.map((m) => (
                            <tr key={m.id}>
                              <td>
                                <b>{m.name}</b>
                              </td>
                              <td>{m.email}</td>
                              <td>{m.subject || '—'}</td>
                              <td style={{ maxWidth: 300 }}>{m.message}</td>
                              <td style={{ whiteSpace: 'nowrap', color: 'var(--ink-4)' }}>
                                {new Date(m.created_at).toLocaleDateString()}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => deleteMessage(m.id)}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* ================= ANALYSIS ================= */}
              {tab === 'analysis' && (
                <div className="admin-panel">
                  <h2>Analyze Discussion</h2>
                  <p className="panel-sub">
                    Existing members post chart analysis with a screenshot and it is shared with
                    every other existing member the moment they publish it. Switch on review below if
                    you ever want to check posts first. Images are deleted automatically after the
                    retention window.
                  </p>

                  <form onSubmit={saveAnalysisSettings} className="an-settings">
                    <label className="switch-row">
                      <input
                        type="checkbox"
                        checked={!!settings.analysis_enabled}
                        onChange={(e) =>
                          setSettings({ ...settings, analysis_enabled: e.target.checked })
                        }
                      />
                      Allow members to submit analysis
                    </label>
                    <label className="switch-row">
                      <input
                        type="checkbox"
                        checked={!!settings.analysis_review}
                        onChange={(e) =>
                          setSettings({ ...settings, analysis_review: e.target.checked })
                        }
                      />
                      Review new analyses before members see them
                      <em className="switch-hint">Off = shared with all existing members instantly</em>
                    </label>
                    <div className="switch-row">
                      <span style={{ fontSize: 13 }}>Delete chart images after</span>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={settings.analysis_image_days}
                        onChange={(e) =>
                          setSettings({ ...settings, analysis_image_days: e.target.value })
                        }
                        style={{ width: 64 }}
                      />
                      <span style={{ fontSize: 13 }}>days</span>
                      <button className="btn btn-primary btn-sm" disabled={anBusy}>
                        Save settings
                      </button>
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 28 }}>
                    <span>
                      Waiting for approval (
                      {analysis.filter((p) => p.status === 'pending').length})
                    </span>
                  </div>

                  {analysis.filter((p) => p.status === 'pending').length === 0 ? (
                    <div className="lc-empty">Nothing waiting. Good work.</div>
                  ) : (
                    analysis
                      .filter((p) => p.status === 'pending')
                      .map((p) => (
                        <article key={p.id} className="an-admin-card">
                          <div>
                            {p.image ? (
                              <img src={p.image} alt="" />
                            ) : (
                              <div className="an-admin-noimg">No screenshot</div>
                            )}
                          </div>
                          <div className="an-admin-body">
                            <h4>{p.title}</h4>
                            <div className="an-admin-meta">
                              {p.member_name} · {p.platform || 'Any'} · {p.pair || '—'} ·{' '}
                              {p.timeframe || '—'} · {p.direction} ·{' '}
                              {new Date(p.created_at).toLocaleString()}
                            </div>
                            <p>{p.body}</p>
                            <div className="an-admin-actions">
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => analysisAction('approve', p.id)}
                                disabled={anBusy}
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-glass btn-sm"
                                onClick={() => analysisAction('reject', p.id)}
                                disabled={anBusy}
                              >
                                Reject
                              </button>
                              <button
                                className="btn btn-glass btn-sm"
                                onClick={() => analysisAction('delete', p.id)}
                                disabled={anBusy}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </article>
                      ))
                  )}

                  <div className="form-section" style={{ marginTop: 30 }}>
                    <span>Published ({analysis.filter((p) => p.status === 'approved').length})</span>
                  </div>

                  {analysis.filter((p) => p.status === 'approved').length === 0 ? (
                    <div className="lc-empty">Nothing published yet.</div>
                  ) : (
                    analysis
                      .filter((p) => p.status === 'approved')
                      .map((p) => (
                        <article key={p.id} className="an-admin-card">
                          <div>
                            {p.image ? (
                              <img src={p.image} alt="" />
                            ) : (
                              <div className="an-admin-noimg">Image expired</div>
                            )}
                          </div>
                          <div className="an-admin-body">
                            <h4>{p.title}</h4>
                            <div className="an-admin-meta">
                              {p.member_name} · {p.pair || '—'} · {p.timeframe || '—'} ·{' '}
                              {p.direction} · approved{' '}
                              {p.approved_at ? new Date(p.approved_at).toLocaleDateString() : ''} ·{' '}
                              {p.comments?.length || 0} comments
                            </div>
                            <p>{p.body}</p>
                            <div className="an-admin-actions">
                              <button
                                className="btn btn-glass btn-sm"
                                onClick={() => analysisAction('reject', p.id)}
                                disabled={anBusy}
                              >
                                Unpublish
                              </button>
                              {p.image && (
                                <button
                                  className="btn btn-glass btn-sm"
                                  onClick={() => analysisAction('clear_image', p.id)}
                                  disabled={anBusy}
                                >
                                  Remove image
                                </button>
                              )}
                              <button
                                className="btn btn-glass btn-sm"
                                onClick={() => analysisAction('delete', p.id)}
                                disabled={anBusy}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </article>
                      ))
                  )}
                </div>
              )}

              {/* ================= LIVE CHATS ================= */}
              {tab === 'livechats' && (
                <div className="admin-panel">
                  <h2>Live Chats</h2>
                  <p className="panel-sub">
                    Every visitor who asks for a human opens a chat here. Reply below — the visitor
                    sees your message instantly in the website chat window. Closing a chat ends it
                    for them, and they can still talk to the AI assistant.
                  </p>

                  <div className="lc-admin">
                    <div className="lc-admin-list">
                      <div className="lc-admin-list-head">
                        <span>
                          {chats.length} chat{chats.length === 1 ? '' : 's'}
                        </span>
                        <div className="lc-head-actions">
                          {chats.some((c) => c.status === 'closed') && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={deleteClosedChats}
                              disabled={chatBusy}
                              title="Delete every closed chat and its messages"
                            >
                              Delete closed
                            </button>
                          )}
                          <button className="btn btn-glass btn-sm" onClick={loadChats}>
                            Refresh
                          </button>
                        </div>
                      </div>

                      {chats.length === 0 ? (
                        <div className="lc-empty">No live chats yet.</div>
                      ) : (
                        chats.map((c) => (
                          <div
                            key={c.id}
                            className={`lc-session-row${activeChat?.id === c.id ? ' is-active' : ''}`}
                          >
                          <button
                            className={`lc-session${activeChat?.id === c.id ? ' is-active' : ''}${c.status === 'closed' ? ' is-closed' : ''}`}
                            onClick={() => openChat(c.id)}
                          >
                            <span className="lc-session-top">
                              <b>{c.name}</b>
                              <em className={c.status === 'open' ? 'is-open' : 'is-closed'}>
                                {c.status === 'open' ? 'Open' : 'Closed'}
                              </em>
                            </span>
                            <span className="lc-session-mail">{c.email}</span>
                            <span className="lc-session-reason">{c.reason}</span>
                            <span className="lc-session-time">
                              {new Date(c.updated_at || c.created_at).toLocaleString()}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="lc-row-del"
                            onClick={() => deleteChat(c)}
                            disabled={chatBusy}
                            title={
                              c.status === 'closed'
                                ? 'Delete this closed chat'
                                : 'Delete this chat'
                            }
                            aria-label={`Delete chat with ${c.name || 'visitor'}`}
                          >
                            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M2.8 4.4h10.4M6.3 4.4V3.2a.9.9 0 0 1 .9-.9h1.6a.9.9 0 0 1 .9.9v1.2M4.3 4.4l.6 8a1 1 0 0 0 1 .9h4.2a1 1 0 0 0 1-.9l.6-8" />
                            </svg>
                          </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="lc-admin-chat">
                      {!activeChat ? (
                        <div className="lc-empty">Select a conversation to read and reply.</div>
                      ) : (
                        <>
                          <div className="lc-admin-chat-head">
                            <div>
                              <b>{activeChat.name}</b>
                              <span>{activeChat.email}</span>
                              <span className="lc-admin-reason">{activeChat.reason}</span>
                            </div>
                            <div className="lc-admin-chat-actions">
                              {activeChat.status === 'open' ? (
                                <button
                                  className="btn btn-glass btn-sm"
                                  onClick={() => chatAction('close')}
                                  disabled={chatBusy}
                                >
                                  Close chat
                                </button>
                              ) : (
                                <button
                                  className="btn btn-glass btn-sm"
                                  onClick={() => chatAction('reopen')}
                                  disabled={chatBusy}
                                >
                                  Reopen
                                </button>
                              )}
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => chatAction('delete')}
                                disabled={chatBusy}
                                title="Delete this chat and its messages"
                              >
                                Delete
                              </button>
                            </div>
                          </div>

                          <div className="lc-admin-msgs">
                            {chatMessages.map((m) =>
                              m.sender === 'system' ? (
                                <div key={m.id} className="lc-admin-system">
                                  {m.body}
                                </div>
                              ) : (
                                <div
                                  key={m.id}
                                  className={`lc-admin-msg ${
                                    m.sender === 'admin' ? 'mine' : 'theirs'
                                  }`}
                                >
                                  <small>
                                    {m.sender === 'admin' ? 'You' : activeChat.name} ·{' '}
                                    {new Date(m.created_at).toLocaleTimeString()}
                                  </small>
                                  <p>{m.body}</p>
                                </div>
                              )
                            )}
                          </div>

                          <form className="lc-admin-reply" onSubmit={replyChat}>
                            <input
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={
                                activeChat.status === 'closed'
                                  ? 'This chat is closed — reopen to reply'
                                  : 'Write your reply...'
                              }
                              disabled={activeChat.status === 'closed'}
                            />
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={chatBusy || activeChat.status === 'closed'}
                            >
                              Send
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= LESSONS ================= */}
              {tab === 'lessons' && (
                <div className="admin-panel">
                  <h2>Lessons</h2>
                  <p className="panel-sub">
                    Publish a video lesson for your members: give it a name, a thumbnail and the
                    YouTube link. Members who are signed in see it in their dashboard under
                    “Lessons” — they tap the card, the video opens, and they can ask you a question
                    under it. Your answer shows up right there for them.
                  </p>

                  {lessonsNote && <div className="form-error">{lessonsNote}</div>}

                  <form onSubmit={saveLesson} className="admin-add-form">
                    <div className="form-section">
                      <span>{editingLesson ? `Editing: ${editingLesson.title}` : 'New lesson'}</span>
                    </div>

                    <div className="guide-form-grid">
                      <label className="guide-thumb-picker">
                        {(editingLesson ? editingLesson.thumbnail : lessonForm.thumbnail) ? (
                          <img
                            src={editingLesson ? editingLesson.thumbnail : lessonForm.thumbnail}
                            alt=""
                          />
                        ) : (
                          <span>
                            <b>Thumbnail</b>
                            <em>16:9 image · click to choose</em>
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          hidden
                          onChange={(e) =>
                            pickLessonThumb(e.target.files?.[0], editingLesson ? 'edit' : 'new')
                          }
                        />
                      </label>

                      <div>
                        <div className="form-group">
                          <label>Lesson name</label>
                          <input
                            value={editingLesson ? editingLesson.title : lessonForm.title}
                            onChange={(e) =>
                              editingLesson
                                ? setEditingLesson({ ...editingLesson, title: e.target.value })
                                : setLessonForm({ ...lessonForm, title: e.target.value })
                            }
                            placeholder="Reading candlesticks — part 1"
                          />
                        </div>

                        <div className="form-group">
                          <label>YouTube link</label>
                          <input
                            value={editingLesson ? editingLesson.youtube_url : lessonForm.youtube_url}
                            onChange={(e) =>
                              editingLesson
                                ? setEditingLesson({ ...editingLesson, youtube_url: e.target.value })
                                : setLessonForm({ ...lessonForm, youtube_url: e.target.value })
                            }
                            placeholder="https://youtu.be/…"
                          />
                        </div>

                        <div className="form-group">
                          <label>Short note (optional)</label>
                          <input
                            value={editingLesson ? editingLesson.summary || '' : lessonForm.summary}
                            onChange={(e) =>
                              editingLesson
                                ? setEditingLesson({ ...editingLesson, summary: e.target.value })
                                : setLessonForm({ ...lessonForm, summary: e.target.value })
                            }
                            placeholder="What this lesson covers"
                          />
                        </div>

                        <div className="form-group">
                          <label>Who can watch it</label>
                          <div className="sig-aud">
                            {SIGNAL_AUDIENCES.map((opt) => {
                              const aud =
                                (editingLesson ? editingLesson.audience : lessonForm.audience) ||
                                'both';
                              const on = aud === 'both' || aud === opt.key;
                              return (
                                <button
                                  type="button"
                                  key={opt.key}
                                  className={`sig-aud-btn${on ? ' is-on' : ''}`}
                                  onClick={() => {
                                    const hasNew = aud === 'both' || aud === 'new';
                                    const hasExisting = aud === 'both' || aud === 'existing';
                                    const nextNew = opt.key === 'new' ? !hasNew : hasNew;
                                    const nextExisting =
                                      opt.key === 'existing' ? !hasExisting : hasExisting;
                                    if (!nextNew && !nextExisting) return;
                                    const next =
                                      nextNew && nextExisting
                                        ? 'both'
                                        : nextNew
                                          ? 'new'
                                          : 'existing';
                                    if (editingLesson)
                                      setEditingLesson({ ...editingLesson, audience: next });
                                    else setLessonForm({ ...lessonForm, audience: next });
                                  }}
                                >
                                  <span className="sig-aud-tick" aria-hidden="true">
                                    {on ? '✓' : ''}
                                  </span>
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="field-hint">
                            {audienceLabel(
                              (editingLesson ? editingLesson.audience : lessonForm.audience) ||
                                'both'
                            )}{' '}
                            will see this lesson on the Lessons page.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button className="btn btn-primary btn-sm" disabled={lessonBusy}>
                        {lessonBusy ? <span className="spinner" /> : editingLesson ? 'Save changes' : 'Publish lesson'}
                      </button>
                      {editingLesson && (
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => {
                            setEditingLesson(null);
                            setLessonForm({
                              title: '',
                              youtube_url: '',
                              summary: '',
                              thumbnail: '',
                              audience: 'both',
                            });
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Published lessons ({lessons.length})</span>
                  </div>

                  {lessons.length === 0 ? (
                    <p className="form-hint">
                      No lessons yet. Fill the form above and press “Publish lesson”.
                    </p>
                  ) : (
                    <div className="lesson-admin-list">
                      {lessons.map((l) => (
                        <div key={l.id} className="lesson-admin-row">
                          <span className="lesson-admin-thumb">
                            {l.thumbnail ? <img src={l.thumbnail} alt="" /> : <i />}
                          </span>
                          <div className="lesson-admin-copy">
                            <b>{l.title}</b>
                            <em>
                              {l.published ? 'Live for members' : 'Hidden'}
                              {' · '}
                              {audienceLabel(l.audience || 'both')}
                            </em>
                          </div>
                          <div className="row-actions">
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => setEditingLesson(l)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => toggleLessonPublished(l)}
                            >
                              {l.published ? 'Hide' : 'Show'}
                            </button>
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => removeLesson(l.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Questions from members ({lessonQuestions.length})</span>
                  </div>

                  <p className="form-hint" style={{ marginTop: -6, marginBottom: 14 }}>
                    Each video has its own thread — open a question and answer it right there.
                    Anything the member adds afterwards shows in the same thread.
                  </p>

                  {lessonQuestions.length === 0 ? (
                    <p className="form-hint">No questions yet.</p>
                  ) : (
                    <div className="lesson-q-groups">
                      {questionsByLesson().map((group) => (
                        <section key={group.key} className="lesson-q-group">
                          <header className="lesson-q-group-head">
                            <span className="lesson-q-group-thumb">
                              {group.lesson?.thumbnail ? (
                                <img src={group.lesson.thumbnail} alt="" />
                              ) : (
                                <i aria-hidden="true">▶</i>
                              )}
                            </span>
                            <div className="lesson-q-group-copy">
                              <b>{group.lesson ? group.lesson.title : 'Lesson removed'}</b>
                              <em>
                                {group.items.length} question
                                {group.items.length === 1 ? '' : 's'}
                              </em>
                            </div>
                          </header>

                          <div className="lesson-q-list">
                            {group.items.map((q) => {
                              const open = openQuestion === q.id;
                              return (
                                <div key={q.id} className={`lesson-q${open ? ' is-open' : ''}`}>
                                  <button
                                    type="button"
                                    className="lesson-q-head"
                                    onClick={() => setOpenQuestion(open ? null : q.id)}
                                  >
                                    <span className="lesson-q-avatar">
                                      {(q.member_name || 'M').slice(0, 1).toUpperCase()}
                                    </span>
                                    <span className="lesson-q-copy">
                                      <b>{q.member_name || 'Member'}</b>
                                      {!open && (
                                        <em>
                                          {q.body.slice(0, 70)}
                                          {q.body.length > 70 ? '…' : ''}
                                        </em>
                                      )}
                                    </span>
                                    <span className="lesson-q-count">
                                      {q.replies.length
                                        ? `${q.replies.length} message${q.replies.length === 1 ? '' : 's'}`
                                        : 'Answer'}
                                    </span>
                                  </button>

                                  {open && (
                                    <div className="lesson-q-body">
                                      <div className="lesson-q-thread">
                                        <div className="lesson-q-comment is-member">
                                          <span className="lesson-q-mini">
                                            {(q.member_name || 'M').slice(0, 1).toUpperCase()}
                                          </span>
                                          <div>
                                            <b>{q.member_name || 'Member'}</b>
                                            <p>{q.body}</p>
                                          </div>
                                        </div>

                                        {q.replies.map((r) => {
                                          const mine = r.author !== 'member';
                                          return (
                                            <div
                                              key={r.id}
                                              className={`lesson-q-comment ${
                                                mine ? 'is-admin' : 'is-member'
                                              }`}
                                            >
                                              <span className="lesson-q-mini">
                                                {mine
                                                  ? 'CT'
                                                  : (q.member_name || 'M')
                                                      .slice(0, 1)
                                                      .toUpperCase()}
                                              </span>
                                              <div>
                                                <b>
                                                  {mine ? r.author_name || 'CeylonTraders' : q.member_name || 'Member'}
                                                </b>
                                                <p>{r.body}</p>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      <div className="lesson-reply-form">
                                        <input
                                          value={replyDraft[q.id] || ''}
                                          onChange={(e) =>
                                            setReplyDraft({ ...replyDraft, [q.id]: e.target.value })
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              sendLessonReply(q);
                                            }
                                          }}
                                          placeholder="Write your answer…"
                                        />
                                        <button
                                          type="button"
                                          className="btn btn-primary btn-sm"
                                          onClick={() => sendLessonReply(q)}
                                        >
                                          Reply
                                        </button>
                                        <button
                                          type="button"
                                          className="btn btn-glass btn-sm"
                                          onClick={() => removeQuestion(q)}
                                        >
                                          Delete
                                        </button>
                                      </div>

                                      {q.member_email && (
                                        <p className="form-hint" style={{ marginTop: 8 }}>
                                          {q.member_email}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= EDUCATIONAL PDFs ================= */}
              {tab === 'pdfs' && (
                <div className="admin-panel">
                  <h2>Educational PDFs</h2>
                  <p className="panel-sub">
                    Upload a PDF once and choose who gets it — existing members, new members, or
                    both. It appears on the members&apos; PDF page, where they can read it right in
                    the site. Leave “Download button” on to let them save a copy; switch it off and
                    only reading is offered. You can replace the file or remove it at any time.
                  </p>

                  {pdfsNote && <div className="form-error">{pdfsNote}</div>}

                  <form onSubmit={savePdf}>
                    <div className="form-section">
                      <span>{editingPdf ? `Editing: ${editingPdf.title}` : 'Add a PDF'}</span>
                    </div>

                    <div className="pdf-form-grid">
                      <div className="pdf-drop">
                        <input
                          id="pdf-file"
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={pickPdfFile}
                          hidden
                        />
                        <label htmlFor="pdf-file" className="pdf-drop-box">
                          <span className="pdf-drop-icon" aria-hidden="true">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                              <path
                                d="M7 3h7l4 4v14H7V3Z"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinejoin="round"
                              />
                              <path d="M14 3v4h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                              <path
                                d="M9.6 12.6h4.8M9.6 15.8h3.2"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                              />
                            </svg>
                          </span>
                          <b>{pdfForm.file_name || 'Choose a PDF'}</b>
                          <em>
                            {pdfForm.file_name
                              ? `${prettySize(pdfForm.size_bytes)} · click to swap`
                              : 'Up to 2.5 MB · click to browse'}
                          </em>
                        </label>
                      </div>

                      <div className="pdf-form-fields">
                        <div className="form-group">
                          <label>PDF name</label>
                          <input
                            value={editingPdf ? editingPdf.title : pdfForm.title}
                            onChange={(e) =>
                              editingPdf
                                ? setEditingPdf({ ...editingPdf, title: e.target.value })
                                : setPdfForm({ ...pdfForm, title: e.target.value })
                            }
                            placeholder="Candlestick basics — handout"
                          />
                        </div>

                        <div className="form-group">
                          <label>Short note (optional)</label>
                          <input
                            value={editingPdf ? editingPdf.description || '' : pdfForm.description}
                            onChange={(e) =>
                              editingPdf
                                ? setEditingPdf({ ...editingPdf, description: e.target.value })
                                : setPdfForm({ ...pdfForm, description: e.target.value })
                            }
                            placeholder="What this PDF covers"
                          />
                        </div>

                        <div className="form-group">
                          <label>Who can see it</label>
                          <div className="pdf-audience">
                            {[
                              { key: 'existing', label: 'Existing members' },
                              { key: 'new', label: 'New members' },
                            ].map((opt) => {
                              const aud = editingPdf ? editingPdf.audience || 'both' : pdfForm.audience;
                              const on = aud === 'both' || aud === opt.key;
                              return (
                                <button
                                  type="button"
                                  key={opt.key}
                                  className={`pdf-aud${on ? ' is-on' : ''}`}
                                  onClick={() => {
                                    const hasExisting = aud === 'both' || aud === 'existing';
                                    const hasNew = aud === 'both' || aud === 'new';
                                    let nextExisting = opt.key === 'existing' ? !hasExisting : hasExisting;
                                    let nextNew = opt.key === 'new' ? !hasNew : hasNew;
                                    if (!nextExisting && !nextNew) return; // never leave it empty
                                    const next =
                                      nextExisting && nextNew
                                        ? 'both'
                                        : nextExisting
                                          ? 'existing'
                                          : 'new';
                                    if (editingPdf) setEditingPdf({ ...editingPdf, audience: next });
                                    else setPdfForm({ ...pdfForm, audience: next });
                                  }}
                                >
                                  <span className="pdf-aud-tick" aria-hidden="true">
                                    {on ? '✓' : ''}
                                  </span>
                                  {opt.label}
                                </button>
                              );
                            })}
                            <span className="pdf-aud-note">
                              {((editingPdf ? editingPdf.audience : pdfForm.audience) === 'both' ||
                              !(editingPdf ? editingPdf.audience : pdfForm.audience))
                                ? 'Both groups will see this PDF.'
                                : (editingPdf ? editingPdf.audience : pdfForm.audience) === 'new'
                                  ? 'Only new members will see this PDF.'
                                  : 'Only existing members will see this PDF.'}
                            </span>
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Download button</label>
                          <button
                            type="button"
                            className={`pdf-dl-switch${
                              (editingPdf ? !!editingPdf.allow_download : pdfForm.allow_download !== false)
                                ? ' is-on'
                                : ''
                            }`}
                            aria-pressed={
                              editingPdf ? !!editingPdf.allow_download : pdfForm.allow_download !== false
                            }
                            onClick={() => {
                              if (editingPdf) {
                                setEditingPdf({
                                  ...editingPdf,
                                  allow_download: !(editingPdf.allow_download !== false),
                                });
                              } else {
                                setPdfForm({
                                  ...pdfForm,
                                  allow_download: !(pdfForm.allow_download !== false),
                                });
                              }
                            }}
                          >
                            <span className="pdf-dl-track" aria-hidden="true">
                              <span className="pdf-dl-dot" />
                            </span>
                            <span className="pdf-dl-copy">
                              <b>
                                {(editingPdf ? !!editingPdf.allow_download : pdfForm.allow_download !== false)
                                  ? 'Download enabled'
                                  : 'Download disabled'}
                              </b>
                              <em>
                                {(editingPdf ? !!editingPdf.allow_download : pdfForm.allow_download !== false)
                                  ? 'Members see a Download button next to “Read”.'
                                  : 'Members can only read it — no Download button is shown.'}
                              </em>
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
                      <button className="btn btn-primary btn-sm" disabled={pdfBusy}>
                        {pdfBusy ? <span className="spinner" /> : editingPdf ? 'Save changes' : 'Publish PDF'}
                      </button>
                      {editingPdf && (
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => {
                            setEditingPdf(null);
                            setPdfForm(EMPTY_PDF);
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>PDF library ({pdfs.length})</span>
                  </div>

                  {pdfs.length === 0 ? (
                    <p className="form-hint">No PDFs yet. Choose a file above and press “Publish PDF”.</p>
                  ) : (
                    <div className="pdf-admin-list">
                      {pdfs.map((p) => (
                        <div key={p.id} className="pdf-admin-row">
                          <span className="pdf-admin-badge" aria-hidden="true">
                            PDF
                          </span>
                          <div className="pdf-admin-copy">
                            <b>{p.title}</b>
                            <em>
                              {prettySize(p.size_bytes)}
                              {' · '}
                              {p.audience === 'both'
                                ? 'Existing + new members'
                                : p.audience === 'new'
                                  ? 'New members only'
                                  : 'Existing members only'}
                              {p.allow_download === false ? ' · download off' : ' · download on'}
                              {p.published ? '' : ' · hidden'}
                            </em>
                          </div>
                          <div className="row-actions">
                            <label className="btn btn-glass btn-sm pdf-replace">
                              Replace
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                onChange={(e) => onPickReplacement(p, e)}
                                hidden
                              />
                            </label>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => {
                                setEditingPdf({
                                  id: p.id,
                                  title: p.title,
                                  description: p.description || '',
                                  audience: p.audience || 'both',
                                  allow_download: p.allow_download !== false,
                                });
                                setPdfForm(EMPTY_PDF);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => togglePdfDownload(p)}
                            >
                              {p.allow_download === false ? 'Allow download' : 'Stop download'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => togglePdfPublished(p)}
                            >
                              {p.published ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => removePdf(p)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= EVENTS ================= */}
              {tab === 'events' && (
                <div className="admin-panel">
                  <h2>Events</h2>
                  <p className="panel-sub">
                    Webinars, meet-ups and live sessions. Whatever you publish here appears on the
                    home page and inside every member&apos;s dashboard.
                  </p>

                  {eventsNote && <div className="form-error">{eventsNote}</div>}

                  <form onSubmit={saveEvent}>
                    <div className="form-section">
                      <span>{editingEvent ? `Editing: ${editingEvent.title}` : 'Add an event'}</span>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Event title</label>
                        <input
                          value={(editingEvent || eventForm).title}
                          onChange={(e) =>
                            editingEvent
                              ? setEditingEvent({ ...editingEvent, title: e.target.value })
                              : setEventForm({ ...eventForm, title: e.target.value })
                          }
                          placeholder="Live market open — London session"
                        />
                      </div>
                      <div className="form-group">
                        <label>When</label>
                        <input
                          type="datetime-local"
                          value={(editingEvent || eventForm).event_date || ''}
                          onChange={(e) =>
                            editingEvent
                              ? setEditingEvent({ ...editingEvent, event_date: e.target.value })
                              : setEventForm({ ...eventForm, event_date: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Short description</label>
                      <input
                        value={(editingEvent || eventForm).description}
                        onChange={(e) =>
                          editingEvent
                            ? setEditingEvent({ ...editingEvent, description: e.target.value })
                            : setEventForm({ ...eventForm, description: e.target.value })
                        }
                        placeholder="What members will learn or do at the event"
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Place / platform</label>
                        <input
                          value={(editingEvent || eventForm).location}
                          onChange={(e) =>
                            editingEvent
                              ? setEditingEvent({ ...editingEvent, location: e.target.value })
                              : setEventForm({ ...eventForm, location: e.target.value })
                          }
                          placeholder="Zoom / Colombo, or Online"
                        />
                      </div>
                      <div className="form-group">
                        <label>Join link (optional)</label>
                        <input
                          value={(editingEvent || eventForm).link}
                          onChange={(e) =>
                            editingEvent
                              ? setEditingEvent({ ...editingEvent, link: e.target.value })
                              : setEventForm({ ...eventForm, link: e.target.value })
                          }
                          placeholder="https://…"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Image URL (optional)</label>
                      <input
                        value={(editingEvent || eventForm).image}
                        onChange={(e) =>
                          editingEvent
                            ? setEditingEvent({ ...editingEvent, image: e.target.value })
                            : setEventForm({ ...eventForm, image: e.target.value })
                        }
                        placeholder="https://…/event.jpg"
                      />
                    </div>

                    <div className="form-group">
                      <label>Event photos — one or many</label>
                      <label className={`ev-pick${eventPhotoBusy ? ' is-busy' : ''}`}>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          hidden
                          onChange={pickEventPhotos}
                          disabled={eventPhotoBusy}
                        />
                        <span className="ev-pick-icon" aria-hidden="true">
                          {eventPhotoBusy ? (
                            <span className="spinner" />
                          ) : (
                            <svg viewBox="0 0 24 24">
                              <path
                                d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        <span className="ev-pick-copy">
                          <b>
                            {eventPhotoBusy
                              ? 'Shrinking your pictures…'
                              : 'Choose photos — pick as many as you like'}
                          </b>
                          <em>Up to 10 · JPG, PNG or WebP · they are resized automatically</em>
                        </span>
                      </label>

                      {eventPhotos.length > 0 && (
                        <>
                          <div className="ev-pick-strip">
                            {eventPhotos.map((src, i) => (
                              <span className="ev-pick-shot" key={`${i}-${src.length}`}>
                                <img src={src} alt="" />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEventPhotos((list) => list.filter((_, x) => x !== i))
                                  }
                                  aria-label="Remove this photo"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                          <p className="field-hint">
                            {eventPhotos.length} photo{eventPhotos.length === 1 ? '' : 's'} ready —
                            they go live when you press{' '}
                            {editingEvent ? '“Save changes”' : '“Publish event”'}.
                          </p>
                        </>
                      )}
                    </div>

                    {editingEvent && (editingEvent.photos || []).length > 0 && (
                      <div className="form-group">
                        <label>Photos already on this event</label>
                        <div className="ev-pick-strip">
                          {editingEvent.photos.map((ph) => (
                            <span className="ev-pick-shot is-saved" key={ph.id}>
                              <img src={ph.url} alt="" />
                              <em>{ph.likes || 0} ♥</em>
                              <button
                                type="button"
                                onClick={() => removeEventPhoto(ph)}
                                aria-label="Delete this photo"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                        <p className="field-hint">
                          The × deletes a photo for good. To add more, choose them above and press
                          “Save changes”.
                        </p>
                      </div>
                    )}

                    <div className="ev-admin-actions">
                      <button className="btn btn-primary btn-sm" disabled={eventBusy}>
                        {eventBusy ? <span className="spinner" /> : editingEvent ? 'Save changes' : 'Publish event'}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-glass btn-sm${(editingEvent || eventForm).published !== false ? ' is-on' : ''}`}
                        onClick={() =>
                          editingEvent
                            ? setEditingEvent({
                                ...editingEvent,
                                published: editingEvent.published === false,
                              })
                            : setEventForm({ ...eventForm, published: eventForm.published === false })
                        }
                      >
                        {(editingEvent || eventForm).published !== false ? 'Visible' : 'Hidden'}
                      </button>
                      {editingEvent && (
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => {
                            setEditingEvent(null);
                            setEventForm(EMPTY_EVENT);
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Upcoming events ({events.length})</span>
                  </div>

                  {events.length === 0 ? (
                    <p className="form-hint">
                      No events yet. Fill in the form above and press “Publish event”.
                    </p>
                  ) : (
                    <div className="ev-admin-list">
                      {events.map((ev) => (
                        <div key={ev.id} className="ev-admin-row">
                          <div className="ev-admin-when">
                            <b>
                              {ev.event_date
                                ? new Date(ev.event_date).toLocaleDateString(undefined, {
                                    day: '2-digit',
                                    month: 'short',
                                  })
                                : '—'}
                            </b>
                            <em>
                              {ev.event_date
                                ? new Date(ev.event_date).toLocaleTimeString(undefined, {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                  })
                                : 'TBA'}
                            </em>
                          </div>
                          <div className="ev-admin-copy">
                            <b>{ev.title}</b>
                            <em>
                              {prettyEventDate(ev.event_date)}
                              {ev.location ? ` · ${ev.location}` : ''}
                              {ev.photos?.length
                                ? ` · ${ev.photos.length} photo${ev.photos.length === 1 ? '' : 's'}`
                                : ''}
                              {ev.published ? '' : ' · hidden'}
                            </em>
                          </div>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => {
                                setEditingEvent({
                                  id: ev.id,
                                  title: ev.title,
                                  description: ev.description || '',
                                  location: ev.location || '',
                                  event_date: ev.event_date
                                    ? new Date(ev.event_date).toISOString().slice(0, 16)
                                    : '',
                                  image: ev.image || '',
                                  link: ev.link || '',
                                  published: !!ev.published,
                                  photos: ev.photos || [],
                                });
                                setEventForm(EMPTY_EVENT);
                                setEventPhotos([]);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => toggleEventPublished(ev)}
                            >
                              {ev.published ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => removeEvent(ev)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= ROUND 61: PNL BOARD ================= */}
              {tab === 'pnl' && (
                <div className="admin-panel">
                  <h2>PNL</h2>
                  <p className="panel-sub">
                    One entry per closed batch: the date, how many pips it made, and the profit it
                    made on a <b>0.01 lot</b> — then the screenshots that prove it. The home page
                    shows each entry as a card. Visitors see the numbers only; the screenshots stay
                    blurred until they sign in, so add a picture to every entry.
                  </p>

                  {pnlNote && <div className="form-error">{pnlNote}</div>}

                  <form onSubmit={savePnl}>
                    <div className="form-section">
                      <span>
                        {editingPnl
                          ? `Editing the ${editingPnl.trade_date || 'saved'} result`
                          : 'Add a result'}
                      </span>
                      {editingPnl && (
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={cancelPnlEdit}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    <div className="pnl-form-grid">
                      <div className="form-group">
                        <label htmlFor="pnl-date">Date</label>
                        <input
                          id="pnl-date"
                          type="date"
                          value={pnlForm.trade_date}
                          onChange={(e) => setPnlForm({ ...pnlForm, trade_date: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="pnl-pips">Pips</label>
                        <input
                          id="pnl-pips"
                          type="number"
                          step="0.1"
                          inputMode="decimal"
                          value={pnlForm.pips}
                          onChange={(e) => setPnlForm({ ...pnlForm, pips: e.target.value })}
                          placeholder="e.g. 128.5"
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="pnl-profit">Profit on 0.01 lot</label>
                        <input
                          id="pnl-profit"
                          type="number"
                          step="0.01"
                          inputMode="decimal"
                          value={pnlForm.profit}
                          onChange={(e) => setPnlForm({ ...pnlForm, profit: e.target.value })}
                          placeholder="e.g. 24.80"
                        />
                        <span className="field-hint">
                          The money this batch made on a 0.01 lot — this is the number on the card.
                        </span>
                      </div>

                      <div className="form-group pnl-form-note">
                        <label htmlFor="pnl-note">Note (optional)</label>
                        <input
                          id="pnl-note"
                          value={pnlForm.note}
                          onChange={(e) => setPnlForm({ ...pnlForm, note: e.target.value })}
                          placeholder="e.g. XAUUSD sell, closed in London session"
                          maxLength={140}
                        />
                      </div>
                    </div>

                    <div className="form-section">
                      <span>
                        Screenshots ({pnlKeep.length + pnlShots.length}
                        /8)
                      </span>
                    </div>

                    <div className="pnl-shot-picker">
                      <input
                        id="pnl-shots"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={pickPnlShots}
                        hidden
                      />
                      <label htmlFor="pnl-shots" className="pnl-shot-add">
                        <span aria-hidden="true">
                          {pnlShotBusy ? <span className="spinner" /> : '+'}
                        </span>
                        <b>{pnlShotBusy ? 'Reading…' : 'Add screenshots'}</b>
                        <em>JPG, PNG or WebP · up to 8 · resized on your device</em>
                      </label>

                      {editingPnl &&
                        (editingPnl.images || [])
                          .filter((img) => pnlKeep.includes(img.id))
                          .map((img) => (
                            <span className="pnl-shot-thumb is-kept" key={img.id}>
                              <img src={img.url} alt="" />
                              <button
                                type="button"
                                className="pnl-shot-del"
                                onClick={() => setPnlKeep((list) => list.filter((id) => id !== img.id))}
                                aria-label="Remove this screenshot"
                                title="Remove on save"
                              >
                                <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                  <path d="M4 4l8 8M12 4l-8 8" />
                                </svg>
                              </button>
                              <span className="pnl-shot-tag">saved</span>
                            </span>
                          ))}

                      {pnlShots.map((shot, i) => (
                        <span className="pnl-shot-thumb" key={`${i}-${shot.length}`}>
                          <img src={shot} alt="" />
                          <button
                            type="button"
                            className="pnl-shot-del"
                            onClick={() => setPnlShots((list) => list.filter((_, n) => n !== i))}
                            aria-label="Remove this screenshot"
                          >
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                              <path d="M4 4l8 8M12 4l-8 8" />
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="pnl-form-actions">
                      <button className="btn btn-primary btn-sm" disabled={pnlBusy || pnlShotBusy}>
                        {pnlBusy ? (
                          <span className="spinner" />
                        ) : editingPnl ? (
                          'Save changes'
                        ) : (
                          'Post this result'
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={editingPnl ? cancelPnlEdit : () => {
                          setPnlForm({ trade_date: today(), pips: '', profit: '', note: '' });
                          setPnlShots([]);
                          setPnlNote('');
                        }}
                      >
                        {editingPnl ? 'Cancel' : 'Clear'}
                      </button>
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 26 }}>
                    <span>Posted results ({pnlEntries.length})</span>
                  </div>

                  {pnlEntries.length === 0 ? (
                    <div className="empty-state">
                      <div className="big">▤</div>
                      No PNL entries yet — post the first result above.
                    </div>
                  ) : (
                    <div className="pnl-admin-list">
                      {pnlEntries.map((entry) => (
                        <div
                          className={`pnl-admin-row${entry.published === false ? ' is-hidden' : ''}`}
                          key={entry.id}
                        >
                          <div className="pnl-admin-shots">
                            {(entry.images || []).slice(0, 4).map((img) => (
                              <img key={img.id} src={img.url} alt="" loading="lazy" />
                            ))}
                            {(entry.images || []).length > 4 && (
                              <span>+{entry.images.length - 4}</span>
                            )}
                          </div>
                          <div className="pnl-admin-copy">
                            <b>
                              {entry.trade_date || 'No date'}
                              <span
                                className={`pnl-state${entry.published === false ? ' is-hidden' : ''}`}
                              >
                                {entry.published === false ? 'Hidden' : 'Showing'}
                              </span>
                            </b>
                            <span>
                              {Number(entry.pips) > 0 ? '+' : ''}
                              {Number(entry.pips) || 0} pips ·{' '}
                              {Number(entry.profit) > 0 ? '+' : ''}
                              {Number(entry.profit) || 0} on 0.01 lot
                            </span>
                            {entry.note && <em>{entry.note}</em>}
                          </div>
                          <div className="pnl-admin-actions">
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => startEditPnl(entry)}
                              disabled={pnlBusy}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => togglePnlPublished(entry)}
                              disabled={pnlBusy}
                              title={
                                entry.published === false
                                  ? 'Show this result on the site again'
                                  : 'Hide this result from the site'
                              }
                            >
                              {entry.published === false ? 'Show' : 'Hide'}
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => deletePnl(entry)}
                              disabled={pnlBusy}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= SIGNALS ================= */}
              {tab === 'signals' && (
                <div className="admin-panel">
                  <h2>Signals</h2>
                  <p className="panel-sub">
                    Write the trade once, choose who should hear about it, and send. The email goes
                    out a single time to the address each member registered with. Editing a saved
                    signal and pressing “Save &amp; email update” sends the change as a reply to the
                    same email, so every member keeps one clean thread in their inbox.
                  </p>

                  {signalsNote && <div className="form-error">{signalsNote}</div>}

                  {signalsSetup && (
                    <div className="sig-setup">
                      <div className="sig-setup-head">
                        <span className="sig-setup-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
                            <path d="M12 12v9M12 12 3 8m9 4 9-4" />
                          </svg>
                        </span>
                        <div className="sig-setup-copy">
                          <b className="sig-setup-title">
                            One-time setup: the signals table is not in your database yet
                          </b>
                          <p>
                            Emails still send, but nothing is saved in the list until this runs.
                            Open <b>Supabase → SQL Editor</b>, paste the lines below and press{' '}
                            <b>Run</b>. The last line refreshes Supabase&apos;s schema cache — that
                            is the step that makes the site notice the new table.
                          </p>
                          <p className="sig-setup-host">
                            The site is connected to <b>{signalsSetup.projectHost}</b> — make sure
                            that is the same project you are running the SQL in.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => {
                            const sql = signalsSetup.sql;
                            if (navigator.clipboard?.writeText) {
                              navigator.clipboard.writeText(sql).then(
                                () => flash('Setup SQL copied — paste it into the Supabase SQL Editor.'),
                                () => flash(null, 'Could not copy. Select the text and copy it manually.')
                              );
                            }
                          }}
                        >
                          Copy SQL
                        </button>
                      </div>
                      <pre className="sig-setup-sql">{signalsSetup.sql}</pre>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={loadSignals}
                      >
                        I have run it — check again
                      </button>
                    </div>
                  )}

                  <div className="sig-form-grid">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingSignal) saveSignalEdit({ resend: true });
                        else sendSignal();
                      }}
                    >
                      <div className="form-section">
                        <span>
                          {editingSignal
                            ? `Editing: ${editingSignal.currency} ${editingSignal.direction}`
                            : 'New signal'}
                        </span>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label>Currency</label>
                          <input
                            value={currentSignal.currency}
                            onChange={(e) => setSignalField('currency', e.target.value.toUpperCase())}
                            placeholder="GOLD"
                            maxLength={24}
                          />
                        </div>
                        <div className="form-group">
                          <label>Direction</label>
                          <div className="sig-dir">
                            {['BUY', 'SELL'].map((d) => (
                              <button
                                type="button"
                                key={d}
                                className={`sig-dir-btn${currentSignal.direction === d ? ' is-on' : ''} ${
                                  d === 'BUY' ? 'is-buy' : 'is-sell'
                                }`}
                                onClick={() => setSignalField('direction', d)}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Entry price</label>
                        <input
                          value={currentSignal.entry_price}
                          onChange={(e) => setSignalField('entry_price', e.target.value)}
                          placeholder="3778 - 3775"
                        />
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label>TP 1</label>
                          <input
                            value={currentSignal.take_profit_1}
                            onChange={(e) => setSignalField('take_profit_1', e.target.value)}
                            placeholder="3781"
                          />
                        </div>
                        <div className="form-group">
                          <label>TP 2</label>
                          <input
                            value={currentSignal.take_profit_2}
                            onChange={(e) => setSignalField('take_profit_2', e.target.value)}
                            placeholder="3800"
                          />
                        </div>
                        <div className="form-group">
                          <label>TP 3</label>
                          <input
                            value={currentSignal.take_profit_3}
                            onChange={(e) => setSignalField('take_profit_3', e.target.value)}
                            placeholder="HOLD"
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label>Stop loss</label>
                        <input
                          value={currentSignal.stop_loss}
                          onChange={(e) => setSignalField('stop_loss', e.target.value)}
                          placeholder="3773"
                        />
                      </div>

                      <div className="form-group">
                        <label>Send to</label>
                        <div className="sig-aud">
                          {SIGNAL_AUDIENCES.map((opt) => {
                            const aud = currentSignal.audience || 'both';
                            const on = aud === 'both' || aud === opt.key;
                            return (
                              <button
                                type="button"
                                key={opt.key}
                                className={`sig-aud-btn${on ? ' is-on' : ''}`}
                                onClick={() => {
                                  const hasNew = aud === 'both' || aud === 'new';
                                  const hasExisting = aud === 'both' || aud === 'existing';
                                  const nextNew = opt.key === 'new' ? !hasNew : hasNew;
                                  const nextExisting = opt.key === 'existing' ? !hasExisting : hasExisting;
                                  if (!nextNew && !nextExisting) return; // keep at least one
                                  const next =
                                    nextNew && nextExisting ? 'both' : nextNew ? 'new' : 'existing';
                                  setSignalField('audience', next);
                                }}
                              >
                                <span className="sig-aud-tick" aria-hidden="true">
                                  {on ? '✓' : ''}
                                </span>
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="field-hint">
                          {audienceLabel(currentSignal.audience)} — every one of them gets this email
                          once, at the address they registered with.
                        </p>
                      </div>

                      <div className="sig-actions">
                        {editingSignal ? (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={!!signalBusy}
                              type="submit"
                            >
                              {signalBusy === 'reply' ? <span className="spinner" /> : 'Save & email update'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              disabled={!!signalBusy}
                              onClick={() => saveSignalEdit({ resend: false })}
                            >
                              {signalBusy === 'save' ? <span className="spinner" /> : 'Save only'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              disabled={!!signalBusy}
                              onClick={resetSignalForm}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="btn btn-primary btn-sm" disabled={!!signalBusy}>
                              {signalBusy === 'new' ? <span className="spinner" /> : 'Send signal'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              disabled={!!signalBusy}
                              onClick={() => sendSignal({ test: true })}
                            >
                              {signalBusy === 'test' ? <span className="spinner" /> : 'Send test to me'}
                            </button>
                          </>
                        )}
                      </div>
                    </form>

                    <div className="sig-preview">
                      <div className="sig-preview-head">
                        <span>Member email preview</span>
                        <button type="button" className="btn btn-glass btn-sm" onClick={copySignalText}>
                          Copy text
                        </button>
                      </div>
                      <pre className="sig-preview-body">{signalPreview(currentSignal)}</pre>
                      <p className="sig-preview-note">
                        Subject: <b>Ceylon Traders VIP SIGNAL — {currentSignal.currency || 'GOLD'}{' '}
                        {currentSignal.direction || 'BUY'}</b>
                        <br />
                        Sent once per member, blind-copied so no address is ever visible to another
                        member.
                      </p>
                    </div>
                  </div>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Saved signals ({signals.length})</span>
                  </div>

                  {signals.length === 0 ? (
                    <p className="form-hint">
                      Nothing sent yet. Fill the form and press “Send signal” — it is saved here as
                      soon as it goes out.
                    </p>
                  ) : (
                    <div className="sig-list">
                      {signals.map((sg) => (
                        <div key={sg.id} className="sig-row">
                          <span
                            className={`sig-badge ${sg.direction === 'SELL' ? 'is-sell' : 'is-buy'}`}
                          >
                            {sg.direction}
                          </span>
                          <div className="sig-copy">
                            <b>
                              {sg.currency} {sg.direction}
                              {sg.entry_price ? ` · entry ${sg.entry_price}` : ''}
                            </b>
                            <em>
                              {audienceLabel(sg.audience)}
                              {' · '}
                              {sg.send_count > 0
                                ? `emailed ${sg.send_count}× · last ${prettyWhen(sg.last_sent_at)}`
                                : 'not emailed yet'}
                            </em>
                          </div>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => {
                                setEditingSignal({ ...sg });
                                setSignalsNote('');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              disabled={signalBusy === `again-${sg.id}`}
                              onClick={() => emailSignalAgain(sg)}
                            >
                              {signalBusy === `again-${sg.id}` ? <span className="spinner" /> : 'Email again'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => removeSignal(sg)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= AI & BOT ================= */}
              {tab === 'ai' && (
                <div className="admin-panel">
                  <h2>AI &amp; Bot</h2>
                  <p className="panel-sub">
                    The website chat bot is powered by Google Gemini. Paste your API key once and it
                    answers visitors in English or Sinhala, reads the question first, and hands the
                    visitor over to live chat whenever a human is needed.
                  </p>

                  <form onSubmit={saveAi} style={{ maxWidth: 680 }}>
                    <div className="form-group">
                      <label>
                        Gemini API key{' '}
                        {settings.has_gemini ? (
                          <span className="badge badge-green">Saved</span>
                        ) : (
                          <span className="badge">Not set</span>
                        )}
                      </label>
                      <input
                        type="password"
                        value={aiKey}
                        onChange={(e) => setAiKey(e.target.value)}
                        placeholder={
                          settings.has_gemini
                            ? '••••••••••••  (leave blank to keep the current key)'
                            : 'Paste the key from aistudio.google.com/apikey'
                        }
                        autoComplete="off"
                      />
                      <p className="field-hint">
                        Get a free key at <b>aistudio.google.com/apikey</b> → “Create API key”.
                        It is stored in your database and never shown to visitors.
                      </p>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Gemini model</label>
                        <input
                          value={settings.gemini_model}
                          onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                          placeholder="gemini-3.6-flash"
                          list="gemini-models"
                        />
                        <datalist id="gemini-models">
                          <option value="gemini-3.6-flash" />
                          <option value="gemini-3.5-flash" />
                          <option value="gemini-3.1-flash-lite" />
                          <option value="gemini-3.8-flash" />
                          <option value="gemini-3.7-flash" />
                          <option value="gemini-flash-latest" />
                        </datalist>
                        <p className="field-hint">
                          If one model is busy, the bot automatically falls back to the next working
                          one — no visitor ever sees an error.
                        </p>
                      </div>
                      <div className="form-group">
                        <label>Bot name</label>
                        <input
                          value={settings.bot_name}
                          onChange={(e) => setSettings({ ...settings, bot_name: e.target.value })}
                          placeholder="CeylonTraders Assistant"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Bot image</label>
                      <div className="bot-avatar-row">
                        {BOT_AVATARS.map((a) => (
                          <button
                            type="button"
                            key={a.label}
                            className={`bot-avatar-opt${
                              (settings.bot_avatar || '') === a.value ? ' is-on' : ''
                            }`}
                            onClick={() => setSettings({ ...settings, bot_avatar: a.value })}
                            title={a.label}
                          >
                            {a.value ? <img src={a.value} alt={a.label} /> : <span>CT</span>}
                          </button>
                        ))}
                        <label className="bot-upload" htmlFor="bot-image-file">
                          Upload image
                          <input
                            id="bot-image-file"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={uploadBotImage}
                          />
                        </label>

                        {settings.bot_avatar && settings.bot_avatar.startsWith('data:') && (
                          <button
                            type="button"
                            className="bot-avatar-opt is-on"
                            title="Your uploaded image"
                            onClick={() => {}}
                          >
                            <img src={settings.bot_avatar} alt="Uploaded bot" />
                          </button>
                        )}
                      </div>

                      <input
                        value={settings.bot_avatar}
                        onChange={(e) => setSettings({ ...settings, bot_avatar: e.target.value })}
                        placeholder="…or paste an image URL"
                        style={{ width: '100%', marginTop: 10 }}
                      />
                      <p className="field-hint">
                        Upload a square picture (your logo or a character). It is resized to 256×256
                        and stored with your settings — nothing is sent to a third party.
                      </p>
                    </div>

                    <div className="form-group">
                      <label>Welcome message</label>
                      <textarea
                        rows={2}
                        value={settings.bot_greeting}
                        onChange={(e) => setSettings({ ...settings, bot_greeting: e.target.value })}
                        placeholder="Hi! I am the CeylonTraders assistant. Ask me anything — in English or සිංහල."
                      />
                      <p className="field-hint">The first message a visitor sees when the chat opens.</p>
                    </div>

                    <div className="form-group">
                      <label>Extra instructions for the bot</label>
                      <textarea
                        rows={4}
                        value={settings.bot_instructions}
                        onChange={(e) =>
                          setSettings({ ...settings, bot_instructions: e.target.value })
                        }
                        placeholder="Example: always mention that our signals group is free, never promise profits, and offer the WhatsApp group for urgent cases."
                      />
                      <p className="field-hint">
                        Optional. These are added on top of the built-in CeylonTraders knowledge
                        (platforms, registration, ID approval, contacts).
                      </p>
                    </div>

                    <div className="form-section">
                      <span>Live chat</span>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Live chat notification email</label>
                        <input
                          type="email"
                          value={settings.livechat_email}
                          onChange={(e) =>
                            setSettings({ ...settings, livechat_email: e.target.value })
                          }
                          placeholder="ceylontraders379@gmail.com"
                        />
                        <p className="field-hint">
                          Name, email and reason of every new chat land in this inbox.
                        </p>
                      </div>
                      <div className="form-group">
                        <label>Status</label>
                        <label className="switch-row">
                          <input
                            type="checkbox"
                            checked={!!settings.livechat_online}
                            onChange={(e) =>
                              setSettings({ ...settings, livechat_online: e.target.checked })
                            }
                          />
                          {settings.livechat_online ? 'Live chat is open' : 'Live chat is offline'}
                        </label>
                      </div>
                    </div>

                    <div className="admin-actions">
                      <button className="btn btn-primary btn-sm" disabled={aiBusy}>
                        {aiBusy ? <span className="spinner" /> : 'Save AI settings'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={testLiveEmail}
                        disabled={aiBusy}
                      >
                        Send test live-chat email
                      </button>
                      {settings.has_gemini && (
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={clearAiKey}
                          disabled={aiBusy}
                        >
                          Remove key
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 30 }}>
                    <span>Model health</span>
                  </div>

                  <div style={{ maxWidth: 680 }}>
                    <p className="field-hint" style={{ marginBottom: 12 }}>
                      Google sometimes puts a model under heavy load (“high demand”). Check the
                      models with your saved key and switch to a healthy one in a single click.
                    </p>
                    <button
                      type="button"
                      className="btn btn-glass btn-sm"
                      onClick={checkModels}
                      disabled={checkingModels || !settings.has_gemini}
                    >
                      {checkingModels ? <span className="spinner" /> : 'Check models'}
                    </button>

                    {modelChecks && (
                      <div className="model-list">
                        {modelChecks.results.map((r) => (
                          <div key={r.model} className={`model-row${r.ok ? ' is-ok' : ' is-bad'}`}>
                            <span className="model-dot" />
                            <b>{r.model}</b>
                            {modelChecks.current === r.model && (
                              <em className="model-current">in use</em>
                            )}
                            <span className="model-ms">{r.ok ? `${r.ms} ms` : ''}</span>
                            {!r.ok && (
                              <span className="model-err">
                                <em className={`model-kind is-${r.kind || 'error'}`}>
                                  {r.kind === 'quota'
                                    ? 'Quota'
                                    : r.kind === 'busy'
                                    ? 'Congested'
                                    : r.kind === 'key'
                                    ? 'Key'
                                    : 'Error'}
                                </em>
                                {r.error}
                              </span>
                            )}
                            {r.ok && modelChecks.current !== r.model && (
                              <button
                                type="button"
                                className="model-use"
                                onClick={() => useModel(r.model)}
                                disabled={aiBusy}
                              >
                                Use
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="model-hint">
                      Google&rsquo;s free tier gives about <b>20 messages per model per day</b>. The bot
                      spreads questions across every model above, answers repeat questions from a local
                      cache, and skips any model that is out of quota or congested — so one busy model
                      never takes the chat down. Turn on billing in Google AI Studio if you expect heavy
                      traffic.
                    </p>
                  </div>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Test the bot</span>
                  </div>

                  <div style={{ maxWidth: 680 }}>
                    <div className="form-group">
                      <label>Ask a question</label>
                      <div className="test-bot-row">
                        <input
                          value={testQ}
                          onChange={(e) => setTestQ(e.target.value)}
                          placeholder="ලියාපදිංචි වෙන්නේ කොහොමද?"
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={testBot}
                          disabled={aiBusy}
                        >
                          Ask
                        </button>
                      </div>
                    </div>
                    {testA && <div className="bot-answer">{testA}</div>}
                  </div>
                </div>
              )}

              {/* ================= APPEARANCE ================= */}
              {/* ================= IMAGES ================= */}
              {tab === 'images' && (
                <div className="admin-panel">
                  <h2>Images</h2>
                  <p className="panel-sub">
                    The pictures used across the site. Replace any of them with your own — it
                    changes everywhere that picture appears, straight away.
                  </p>

                  <div className="img-grid">
                    {SITE_IMAGES.map((img) => {
                      const src = uiImages[img.id] || img.fallback;
                      const custom = !!uiImages[img.id];
                      return (
                        <article className="img-card" key={img.id}>
                          <span className="img-card-shot">
                            <img src={src} alt="" />
                            {custom && <em>Custom</em>}
                          </span>
                          <b>{img.label}</b>
                          <em>{img.where}</em>
                          <div className="img-card-actions">
                            <label className="btn btn-glass btn-sm">
                              {imgBusy === img.id ? 'Saving…' : custom ? 'Change' : 'Replace'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onChange={(e) => replaceImage(img.id, e.target.files?.[0])}
                              />
                            </label>
                            {custom && (
                              <button
                                type="button"
                                className="btn btn-glass btn-sm"
                                onClick={() => resetImage(img.id)}
                                disabled={imgBusy === img.id}
                              >
                                Default
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <p className="appearance-note" style={{ marginTop: 18 }}>
                    Square PNGs with a plain background look best. Pictures are resized to 512 px
                    before they are saved.
                  </p>
                </div>
              )}

              {tab === 'appearance' && (
                <div className="admin-panel">
                  <h2>Appearance</h2>
                  <p className="panel-sub">
                    The look of the home page. Changes apply to the live site as soon as you save.
                  </p>

                  <form onSubmit={saveAppearance} style={{ maxWidth: 680 }}>
                    <div className="form-section">
                      <span>Home page numbers</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 12 }}>
                      The four numbers under the hero headline. Type anything — “1200+”, “8”, “24/7”,
                      “Free”.
                    </p>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Members</label>
                        <input
                          value={stats.members}
                          maxLength={12}
                          onChange={(e) => setStats({ ...stats, members: e.target.value })}
                          placeholder="1000+"
                        />
                      </div>
                      <div className="form-group">
                        <label>Platforms</label>
                        <input
                          value={stats.platforms}
                          maxLength={12}
                          onChange={(e) => setStats({ ...stats, platforms: e.target.value })}
                          placeholder="5"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Support</label>
                        <input
                          value={stats.support}
                          maxLength={12}
                          onChange={(e) => setStats({ ...stats, support: e.target.value })}
                          placeholder="24/7"
                        />
                      </div>
                      <div className="form-group">
                        <label>To join</label>
                        <input
                          value={stats.join}
                          maxLength={12}
                          onChange={(e) => setStats({ ...stats, join: e.target.value })}
                          placeholder="Free"
                        />
                      </div>
                    </div>

                    <div className="form-section">
                      <span>Home page background logo</span>
                    </div>

                    <div className="appearance-preview">
                      <div
                        className="appearance-thumb"
                        style={{
                          backgroundImage: `url(${heroLogoUrl || '/brand/logo-watermark.webp'})`,
                        }}
                        aria-hidden="true"
                      >
                        <span
                          className="appearance-thumb-logo"
                          style={{
                            opacity: Math.min(100, Math.max(0, Number(heroOpacity))) / 100,
                            backgroundImage: `url(${heroLogoUrl || '/brand/logo-watermark.webp'})`,
                          }}
                        />
                      </div>
                      <div className="appearance-copy">
                        <b>{heroLogoUrl ? 'Your uploaded logo' : 'CeylonTraders logo'}</b>
                        <em>
                          Sits behind “Trade Smarter. Grow Together.” Lower the strength if it feels
                          too strong, raise it to make it clearer.
                        </em>
                        <div className="appearance-actions">
                          <label className="btn btn-glass btn-sm">
                            {logoBusy ? 'Reading…' : heroLogoUrl ? 'Change logo' : 'Upload your logo'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              hidden
                              onChange={onPickLogo}
                            />
                          </label>
                          {heroLogoUrl && (
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => setHeroLogoUrl('')}
                            >
                              Use default
                            </button>
                          )}
                        </div>
                        <em className="appearance-note">
                          PNG with a transparent background looks best. The picture is resized to
                          640 px and saved with the settings.
                        </em>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Logo brightness</label>
                      <div className="slider-row">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={heroOpacity}
                          onChange={(e) => setHeroOpacity(e.target.value)}
                        />
                        <span className="slider-value">{heroOpacity}%</span>
                      </div>
                      <p className="form-hint">
                        0% hides the logo completely · 8% is the soft default · 100% is full strength.
                      </p>
                    </div>

                    <div className="slider-presets">
                      {[0, 4, 8, 12, 20, 35].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`chip${String(heroOpacity) === String(v) ? ' is-on' : ''}`}
                          onClick={() => setHeroOpacity(v)}
                        >
                          {v === 0 ? 'Off' : `${v}%`}
                        </button>
                      ))}
                    </div>

                    <div className="form-section" style={{ marginTop: 34 }}>
                      <span>Site background colour</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 12 }}>
                      Pick up to four colours. They are blended into one soft wash that slowly
                      drifts behind every section — no existing animation is changed. Lower the
                      brightness when you want it fainter.
                    </p>

                    <BgColourPicker
                      colors={bgColors}
                      onToggle={toggleBgColor}
                      brightness={bgBrightness}
                      setBrightness={setBgBrightness}
                      emptyNote="No colour picked — the site stays pure white."
                    />

                    <div className="form-section" style={{ marginTop: 34 }}>
                      <span>Home page background colour</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 12 }}>
                      A separate wash for the home page only — the other pages keep the colours
                      above. Pick up to four colours and set its own brightness. Leave it empty to
                      reuse the site colours.{' '}
                      <b>Pick dark colours (near-black) and the home page switches to a full dark
                      theme</b> — white text, dark cards, dark navbar.
                    </p>

                    <BgColourPicker
                      colors={homeBgColors}
                      onToggle={toggleHomeBgColor}
                      brightness={homeBgBrightness}
                      setBrightness={setHomeBgBrightness}
                      emptyNote="No colour picked — the home page uses the site colours above."
                    />

                    <div className="form-section" style={{ marginTop: 34 }}>
                      <span>Candle chart behind sections</span>
                    </div>

                    <p className="form-hint" style={{ marginTop: -4, marginBottom: 12 }}>
                      The moving candlestick chart that drifts behind every light section. Strength
                      0 turns it off completely.
                    </p>

                    <div className="form-group">
                      <label>Candle strength</label>
                      <div className="slider-row">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={marketIntensity}
                          onChange={(e) => setMarketIntensity(e.target.value)}
                        />
                        <span className="slider-value">{marketIntensity}%</span>
                      </div>
                      <p className="form-hint">
                        0% hides the chart · 30% is the soft default · 100% is the strongest.
                      </p>
                    </div>

                    <div className="slider-presets">
                      {[0, 15, 30, 50, 75, 100].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`chip${String(marketIntensity) === String(v) ? ' is-on' : ''}`}
                          onClick={() => setMarketIntensity(v)}
                        >
                          {v === 0 ? 'Off' : `${v}%`}
                        </button>
                      ))}
                    </div>

                    <div className="form-row" style={{ marginTop: 18 }}>
                      <div className="form-group">
                        <label>Candle size</label>
                        <div className="slider-row">
                          <input
                            type="range"
                            min="40"
                            max="200"
                            step="5"
                            value={candleSize}
                            onChange={(e) => setCandleSize(e.target.value)}
                          />
                          <span className="slider-value">{candleSize}%</span>
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Movement speed</label>
                        <div className="slider-row">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="1"
                            value={candleSpeed}
                            onChange={(e) => setCandleSpeed(e.target.value)}
                          />
                          <span className="slider-value">{candleSpeed}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="slider-presets">
                      {[60, 80, 100, 130, 160].map((v) => (
                        <button
                          key={`size-${v}`}
                          type="button"
                          className={`chip${String(candleSize) === String(v) ? ' is-on' : ''}`}
                          onClick={() => setCandleSize(v)}
                        >
                          {v}% size
                        </button>
                      ))}
                    </div>

                    <div className="market-preview" aria-hidden="true">
                      <span
                        style={{
                          opacity: (Number(marketIntensity) / 100) * 0.9,
                          backgroundSize: `${Math.round(1260 * (Number(candleSize) / 100))}px ${Math.round(
                            320 * (Number(candleSize) / 100)
                          )}px`,
                        }}
                      />
                    </div>

                    <div className="form-section" style={{ marginTop: 34 }}>
                      <span>Live market tape</span>
                    </div>

                    <div className="form-group">
                      <label>Price tape speed</label>
                      <div className="slider-row">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={marketIntensity}
                          onChange={(e) => setMarketIntensity(e.target.value)}
                        />
                        <span className="slider-value">{marketIntensity}%</span>
                      </div>
                      <p className="form-hint">
                        How fast the black price strip crawls between sections. It shares this
                        control with the candle chart strength.
                      </p>
                    </div>

                    <div className="slider-presets">
                      {[0, 15, 30, 50, 75, 100].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`chip${String(marketIntensity) === String(v) ? ' is-on' : ''}`}
                          onClick={() => setMarketIntensity(v)}
                        >
                          {v === 0 ? 'Off' : `${v}%`}
                        </button>
                      ))}
                    </div>

                    <div style={{ marginTop: 22 }}>
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save appearance
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ================= GUIDES ================= */}
              {tab === 'guides' && (
                <div className="admin-panel">
                  <h2>Account creation videos</h2>
                  <p className="panel-sub">
                    These appear in the “Account creation guidance” section on the home page. Add a
                    thumbnail and a YouTube link — visitors tap the thumbnail, the YouTube button
                    opens, and the video plays on YouTube.
                  </p>

                  {guidesNote && <div className="form-error">{guidesNote}</div>}

                  <form onSubmit={addGuide} className="admin-add-form">
                    <div className="form-section">
                      <span>Add a video</span>
                    </div>

                    <div className="guide-form-grid">
                      <label className="guide-thumb-picker">
                        {guideForm.thumbnail ? (
                          <img src={guideForm.thumbnail} alt="" />
                        ) : (
                          <span>
                            <b>Thumbnail</b>
                            <em>16:9 image · click to choose</em>
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          hidden
                          onChange={(e) => pickGuideThumb(e.target.files?.[0], 'new')}
                        />
                      </label>

                      <div>
                        <div className="form-row">
                          <div className="form-group">
                            <label>Platform</label>
                            <select
                              value={guideForm.platform}
                              onChange={(e) =>
                                setGuideForm({ ...guideForm, platform: e.target.value })
                              }
                            >
                              {PLATFORMS.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="form-group">
                            <label>Title</label>
                            <input
                              value={guideForm.title}
                              onChange={(e) => setGuideForm({ ...guideForm, title: e.target.value })}
                              placeholder="e.g. How to open an Exness account"
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <label>YouTube link</label>
                          <input
                            value={guideForm.youtube_url}
                            onChange={(e) =>
                              setGuideForm({ ...guideForm, youtube_url: e.target.value })
                            }
                            placeholder="https://youtube.com/watch?v=…"
                          />
                          <em className="appearance-note">
                            No thumbnail? The YouTube poster is used automatically.
                          </em>
                        </div>
                        <div className="appearance-actions">
                          <button className="btn btn-primary btn-sm" disabled={guideBusy}>
                            {guideBusy ? <span className="spinner" /> : 'Add video'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>

                  {guides.length > 0 && (
                    <>
                      <div className="form-section" style={{ marginTop: 34 }}>
                        <span>Usage</span>
                      </div>

                      <div className="guide-stats">
                        <div className="guide-stat">
                          <em>Total opens</em>
                          <b>{guides.reduce((n, g) => n + Number(g.clicks || 0), 0)}</b>
                        </div>
                        <div className="guide-stat">
                          <em>Most watched</em>
                          <b>
                            {[...guides].sort((a, b) => (b.clicks || 0) - (a.clicks || 0))[0]
                              ?.platform || '—'}
                          </b>
                        </div>
                        <div className="guide-stat">
                          <em>Videos live</em>
                          <b>{guides.length}</b>
                        </div>
                      </div>

                      <div className="guide-bars">
                        {(() => {
                          const top = Math.max(1, ...guides.map((g) => Number(g.clicks || 0)));
                          return [...guides]
                            .sort((a, b) => (b.clicks || 0) - (a.clicks || 0))
                            .map((g) => (
                              <div className="guide-bar-row" key={g.id}>
                                <span className="guide-bar-name">{g.platform}</span>
                                <span className="guide-bar-track">
                                  <i
                                    style={{
                                      width: `${Math.round(
                                        (Number(g.clicks || 0) / top) * 100
                                      )}%`,
                                    }}
                                  />
                                </span>
                                <span className="guide-bar-value">
                                  {Number(g.clicks || 0)} open
                                  {Number(g.clicks || 0) === 1 ? '' : 's'}
                                </span>
                              </div>
                            ));
                        })()}
                      </div>
                    </>
                  )}

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Videos</span>
                  </div>

                  <div className="guide-list">
                    {guides.length === 0 && (
                      <p className="appearance-note">
                        No videos yet — add the first one above and it appears on the home page
                        immediately.
                      </p>
                    )}

                    {guides.map((g) => (
                      <div className="guide-row" key={g.id}>
                        <span className="guide-row-thumb">
                          {g.thumbnail ? <img src={g.thumbnail} alt="" /> : <i>{g.platform[0]}</i>}
                        </span>

                        <div className="guide-row-body">
                          {guideEdit?.id === g.id ? (
                            <div className="guide-row-edit">
                              <div className="form-row">
                                <div className="form-group">
                                  <label>Platform</label>
                                  <select
                                    value={guideEdit.platform}
                                    onChange={(e) =>
                                      setGuideEdit({ ...guideEdit, platform: e.target.value })
                                    }
                                  >
                                    {PLATFORMS.map((p) => (
                                      <option key={p} value={p}>
                                        {p}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="form-group">
                                  <label>Title</label>
                                  <input
                                    value={guideEdit.title || ''}
                                    onChange={(e) =>
                                      setGuideEdit({ ...guideEdit, title: e.target.value })
                                    }
                                  />
                                </div>
                              </div>
                              <div className="form-group">
                                <label>YouTube link</label>
                                <input
                                  value={guideEdit.youtube_url || ''}
                                  onChange={(e) =>
                                    setGuideEdit({ ...guideEdit, youtube_url: e.target.value })
                                  }
                                />
                              </div>
                              <div className="appearance-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={saveGuide}
                                  disabled={guideBusy}
                                >
                                  {guideBusy ? <span className="spinner" /> : 'Save'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-glass btn-sm"
                                  onClick={() => setGuideEdit(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <b>{g.title || `${g.platform} account setup`}</b>
                              <em>
                                {g.platform} · {Number(g.clicks || 0)} open
                                {Number(g.clicks || 0) === 1 ? '' : 's'}
                              </em>
                              <a
                                className="guide-row-link"
                                href={g.youtube_url}
                                target="_blank"
                                rel="noreferrer noopener"
                              >
                                {g.youtube_url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 46)}…
                              </a>
                            </>
                          )}
                        </div>

                        {guideEdit?.id !== g.id && (
                          <div className="guide-row-actions">
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => setGuideEdit({ ...g })}
                            >
                              Edit
                            </button>
                            <label className="btn btn-glass btn-sm">
                              Thumbnail
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onChange={(e) => pickRowThumb(e.target.files?.[0], g)}
                              />
                            </label>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => resetGuideClicks(g)}
                              disabled={guideBusy}
                            >
                              Reset count
                            </button>
                            <button
                              type="button"
                              className="btn btn-glass btn-sm"
                              onClick={() => deleteGuide(g)}
                              disabled={guideBusy}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= ADMINS ================= */}
              {tab === 'account' && (
                <div className="admin-panel">
                  <h2>My account</h2>
                  <p className="panel-sub">
                    You are signed in as <b>{me?.email || 'admin'}</b>
                    {me?.owner ? ' — the owner account, so you can open every section.' : '.'} Pick
                    a new password below; it replaces the one you signed in with straight away.
                  </p>

                  <MyPasswordCard
                    me={me}
                    form={myPw}
                    setForm={setMyPw}
                    busy={myPwBusy}
                    note={myPwNote}
                    onSubmit={changeMyPassword}
                  />

                  {!me?.owner && Array.isArray(me?.sections) && me.sections.length > 0 && (
                    <>
                      <div className="form-section" style={{ marginTop: 8 }}>
                        <span>Sections you can open</span>
                      </div>
                      <div className="perm-tags">
                        {me.sections.map((id) => (
                          <span key={id} className="perm-tag is-owner">
                            {ADMIN_SECTIONS.find((sec) => sec.id === id)?.label || id}
                          </span>
                        ))}
                      </div>
                      <p className="field-hint" style={{ marginTop: 12 }}>
                        Need another section or a lost password? Ask the owner — they can reset it
                        from Admin → Admins.
                      </p>
                    </>
                  )}
                </div>
              )}

              {tab === 'admins' && allowed('admins') && (
                <div className="admin-panel">
                  <h2>Admins</h2>
                  <p className="panel-sub">
                    Add a team member with their own email and password, then tick the sections
                    they may open. They sign in at <b>/admin/login</b> with that email — or with
                    the site’s own Sign In button. Give them a new password here at any time, and
                    switch an account off instead of deleting it.
                  </p>

                  {adminsNote && <div className="form-error">{adminsNote}</div>}

                  {/* ---- every admin: change my own password ---- */}
                  <MyPasswordCard
                    me={me}
                    form={myPw}
                    setForm={setMyPw}
                    busy={myPwBusy}
                    note={myPwNote}
                    onSubmit={changeMyPassword}
                  />

                  <form onSubmit={addAdmin} className="admin-add-form">
                    <div className="form-section">
                      <span>New admin</span>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Name</label>
                        <input
                          value={adminForm.name}
                          onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                          placeholder="e.g. Nimal Perera"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Email</label>
                        <input
                          type="email"
                          value={adminForm.email}
                          onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                          placeholder="name@example.com"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Password</label>
                      <input
                        type="text"
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                        placeholder="At least 6 characters"
                        minLength={6}
                        required
                      />
                      <em className="appearance-note">
                        Share this with them directly — they sign in with it at /admin/login.
                      </em>
                    </div>

                    <div className="form-group">
                      <label>Sections this admin can open</label>
                      <div className="perm-grid">
                        {ADMIN_SECTIONS.filter((sec) => sec.id !== 'admins').map((sec) => (
                          <label
                            key={sec.id}
                            className={`perm-chip${
                              adminForm.sections.includes(sec.id) ? ' is-on' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={adminForm.sections.includes(sec.id)}
                              onChange={() => toggleAdminSection(sec.id)}
                            />
                            <span>{sec.label}</span>
                            <em>{sec.group}</em>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="appearance-actions">
                      <button className="btn btn-primary btn-sm" disabled={adminBusy}>
                        {adminBusy ? <span className="spinner" /> : 'Add admin'}
                      </button>
                      {adminForm.sections.length > 0 && (
                        <span className="appearance-note" style={{ alignSelf: 'center' }}>
                          {adminForm.sections.length} section
                          {adminForm.sections.length > 1 ? 's' : ''} selected
                        </span>
                      )}
                    </div>
                  </form>

                  <div className="form-section" style={{ marginTop: 34 }}>
                    <span>Admin accounts</span>
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Access</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>
                            <b>{me?.name || 'Owner'}</b>
                          </td>
                          <td>{me?.email}</td>
                          <td>
                            <span className="perm-tag is-owner">Full access</span>
                          </td>
                          <td />
                        </tr>
                        {admins.map((a) => (
                          <tr key={a.id} className={a.is_disabled ? 'is-off' : ''}>
                            <td>
                              <b>{a.name || '—'}</b>
                              {a.is_disabled && <span className="adm-off-tag">Disabled</span>}
                            </td>
                            <td>{a.email}</td>
                            <td>
                              <div className="perm-tags">
                                {(a.sections || []).length === 0 ? (
                                  <span className="perm-tag">No sections</span>
                                ) : (
                                  a.sections.map((id) => (
                                    <span key={id} className="perm-tag">
                                      {ADMIN_SECTIONS.find((sec) => sec.id === id)?.label || id}
                                    </span>
                                  ))
                                )}
                              </div>
                            </td>
                            <td>
                              <div className="adm-row-actions">
                                <button
                                  type="button"
                                  className="btn btn-glass btn-sm"
                                  onClick={() => {
                                    setPwTarget(pwTarget === a.id ? null : a.id);
                                    setPwValue('');
                                  }}
                                  disabled={adminBusy}
                                >
                                  {pwTarget === a.id ? 'Close' : 'Password'}
                                </button>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    a.is_disabled ? 'btn-primary' : 'btn-glass'
                                  }`}
                                  onClick={() => toggleAdminDisabled(a)}
                                  disabled={adminBusy}
                                >
                                  {a.is_disabled ? 'Enable' : 'Disable'}
                                </button>
                              </div>

                              {pwTarget === a.id && (
                                <div className="adm-pw-inline">
                                  <input
                                    type="text"
                                    value={pwValue}
                                    onChange={(e) => setPwValue(e.target.value)}
                                    placeholder={`New password for ${a.name || a.email}`}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setAdminPassword(a)}
                                    disabled={adminBusy}
                                  >
                                    {adminBusy ? <span className="spinner" /> : 'Save'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                        {admins.length === 0 && (
                          <tr>
                            <td colSpan={4} style={{ color: 'var(--ink-4)' }}>
                              No extra admins yet — add the first one above.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
