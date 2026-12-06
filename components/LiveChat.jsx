'use client';
import { useState, useRef, useEffect } from 'react';
import { SOCIALS } from './SocialIcons';

const BOT_REPLIES = [
  { keys: ['hi', 'hello', 'ආයුබෝවන්', 'ayubowan'], reply: 'ආයුබෝවන්! 🙏 CeylonTraders වලට පිළිගනිමු. මම ඔයාට කොහොමද උදව් කරන්නෙ? Register වෙන්න, Platform එකක් ගැන දැනගන්න, නැත්නම් අපේ Group එකට Join වෙන්න ඕනද කියන්න.' },
  { keys: ['register', 'join', 'sign up', 'signup'], reply: 'Register වෙන්න Home Page එකේ උඩින් තියෙන "Register" Button එක ඔබන්න. New Member ද Existing Member ද කියලා තෝරන්න පුළුවන්. 🚀' },
  { keys: ['exness'], reply: 'Exness ගැන දැනගන්න ඕනද? Home Page එකේ Platforms Section එක බලන්න. Affiliate Link එකෙන් Join වුණොත් අපේ VIP Group එකට එන්න පුළුවන්! 📈' },
  { keys: ['neex'], reply: 'Neex Platform එක අපේ ප්‍රධාන Platforms වලින් එකක්. Home Page එකේ Platforms Section එකෙන් Join වෙන්න පුළුවන්. 💹' },
  { keys: ['mexc'], reply: 'Mexc ගැන විස්තර Home Page එකේ Platforms Section එකේ තියෙනවා. Crypto Trading වලට හොඳ Platform එකක්! 🪙' },
  { keys: ['weex'], reply: 'Weex Platform එක ගැන Home Page එකේ Platforms Section එක බලන්න. අලුත් අයට ගොඩක් හොඳයි. ✨' },
  { keys: ['price', 'fee', 'ගාස්තු', 'මිල'], reply: 'අපේ Group එකට Join වෙන්න කිසිම ගාස්තුවක් නැහැ! Register වුණාම ඔයාට අපේ Private Group එකට එන්න පුළුවන්. 🎉' },
  { keys: ['contact', 'phone', 'number', 'whatsapp'], reply: `අපිව සම්බන්ධ වෙන්න:\n📱 WhatsApp: +94 72 266 0999 / +94 76 736 9158\n✈️ Telegram: @CeylonTraders18\n📧 Email: ceylontraders379@gmail.com` },
  { keys: ['profit', 'signal', 'ලාභය'], reply: 'අපේ Members ලා හැමදාම Profit කරනවා! අපේ Quality Signals සහ Support නිසා. Feedback Section එකේ එයාලගේ අත්දැකීම් බලන්න පුළුවන්. 💰' },
];

function botAnswer(text) {
  const lower = text.toLowerCase();
  for (const item of BOT_REPLIES) {
    if (item.keys.some((k) => lower.includes(k))) return item.reply;
  }
  return 'ස්තුතියි ඔබේ පණිවිඩයට! 🙏 තවත් විස්තර දැනගන්න අපිව WhatsApp එකෙන් සම්බන්ධ වෙන්න: +94 72 266 0999 — නැත්නම් Telegram: @CeylonTraders18. අපි ඉක්මනින්ම පිළිතුරු දෙන්නම්!';
}

export default function LiveChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'ආයුබෝවන්! 🙏 CeylonTraders Live Chat එකට පිළිගනිමු. මම ඔයාට කොහොමද උදව් කරන්නෙ?' },
  ]);
  const [input, setInput] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  function send(text) {
    const msg = (text || input).trim();
    if (!msg) return;
    setMessages((m) => [...m, { from: 'user', text: msg }]);
    setInput('');
    setTimeout(() => {
      setMessages((m) => [...m, { from: 'bot', text: botAnswer(msg) }]);
    }, 700);
  }

  return (
    <>
      {open && (
        <div className="chat-panel">
          <div className="chat-header">
            <div className="avatar">CT</div>
            <div>
              <b>CeylonTraders Support</b>
              <span>● Online - දැන්ම පිළිතුරු දෙන්නම්</span>
            </div>
          </div>
          <div className="chat-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.from}`}>
                {m.text.split('\n').map((line, j) => (
                  <div key={j}>{line}</div>
                ))}
              </div>
            ))}
          </div>
          <div className="chat-quick">
            <button onClick={() => send('Register වෙන්න ඕන')}>Register වෙන්න</button>
            <button onClick={() => send('Exness ගැන කියන්න')}>Exness</button>
            <button onClick={() => send('Contact කරන්න ඕන')}>Contact</button>
            <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer" style={{ padding: '8px 13px', borderRadius: 999, background: 'rgba(16,185,129,.15)', border: '1px solid rgba(16,185,129,.4)', color: '#6ee7b7', fontSize: '0.8rem', fontWeight: 700 }}>
              WhatsApp 💬
            </a>
          </div>
          <form
            className="chat-input-row"
            onSubmit={(e) => { e.preventDefault(); send(); }}
          >
            <input
              placeholder="Message එකක් ටයිප් කරන්න..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit">➤</button>
          </form>
        </div>
      )}
      <button className="chat-fab" onClick={() => setOpen(!open)} aria-label="Live Chat">
        {open ? '✕' : '💬'}
      </button>
    </>
  );
}
