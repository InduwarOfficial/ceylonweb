'use client';
import { useState, useRef, useEffect } from 'react';
import { SOCIALS } from './SocialIcons';

const BOT_REPLIES = [
  {
    keys: ['hi', 'hello', 'hey', 'good morning', 'good evening'],
    reply:
      'Welcome to CeylonTraders. I can help you register, learn about Exness, Neex, Mexc or Weex, or join our private group. What would you like to know?',
  },
  {
    keys: ['register', 'join', 'sign up', 'signup', 'account'],
    reply:
      'Tap the "Register" button at the top of the homepage. You can choose New Member or Existing Member. It is completely free.',
  },
  {
    keys: ['exness'],
    reply:
      'Exness is one of our main platforms — tight spreads and fast withdrawals. You can join from the Platforms section on the homepage.',
  },
  {
    keys: ['neex'],
    reply:
      'Neex is one of our core Forex and CFD platforms. Open an account through the Platforms section, then register your Neex ID with us.',
  },
  {
    keys: ['mexc'],
    reply:
      'Mexc is our crypto exchange of choice, with over a thousand listed coins. Details are in the Platforms section on the homepage.',
  },
  {
    keys: ['weex'],
    reply:
      'Weex is a simple and secure platform that is great for beginners. You can find it in the Platforms section on the homepage.',
  },
  {
    keys: ['price', 'fee', 'cost', 'paid', 'payment'],
    reply:
      'Joining CeylonTraders is completely free. Register on the site and you will be able to access our private group at no cost.',
  },
  {
    keys: ['contact', 'phone', 'number', 'whatsapp', 'telegram', 'email'],
    reply:
      'You can reach us at:\nWhatsApp: +94 72 266 0999 / +94 76 736 9158\nTelegram: @CeylonTraders18\nEmail: ceylontraders379@gmail.com',
  },
  {
    keys: ['approved', 'approve', 'waiting', 'pending', 'id not'],
    reply:
      'If you see "Id Not Approved By Admin" when signing in, your platform ID has not been verified yet. Our admin has been notified by email and will approve it shortly. For urgent help, message us on WhatsApp.',
  },
  {
    keys: ['profit', 'signal', 'results', 'win'],
    reply:
      'Our members share their results in the Feedback section. Quality signals and one-to-one support are what keep our community consistent.',
  },
];

function botAnswer(text) {
  const lower = text.toLowerCase();
  for (const item of BOT_REPLIES) {
    if (item.keys.some((k) => lower.includes(k))) return item.reply;
  }
  return 'Thanks for your message. For anything specific, reach us on WhatsApp at +94 72 266 0999 or on Telegram at @CeylonTraders18 and our team will reply shortly.';
}

export default function LiveChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Welcome to CeylonTraders. How can I help you today?' },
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
        <div className="chat-panel" role="dialog" aria-label="Live chat">
          <div className="chat-header">
            <div className="avatar">CT</div>
            <div>
              <b>CeylonTraders Support</b>
              <span>Online — typically replies quickly</span>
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
            <button onClick={() => send('How do I register?')}>How to register</button>
            <button onClick={() => send('Tell me about Exness')}>Exness</button>
            <button onClick={() => send('My ID is not approved')}>ID approval</button>
            <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>

          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              placeholder="Type a message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Message"
            />
            <button type="submit" aria-label="Send">
              ➤
            </button>
          </form>
        </div>
      )}

      <button className="chat-fab" onClick={() => setOpen(!open)} aria-label="Live chat">
        {open ? '✕' : '💬'}
      </button>
    </>
  );
}
