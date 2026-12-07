import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import {
  askGemini,
  buildSystemPrompt,
  fallbackAnswer,
  wantsLiveChat,
  AI_DEFAULT_MODEL,
} from '../../../lib/ai';

const DEFAULT_NAME = 'CeylonTraders Assistant';
const DEFAULT_GREETING =
  'Hi! I am the CeylonTraders assistant. Ask me anything about registering, platform IDs, approvals or our groups — in English or සිංහල.';

async function loadAiSettings() {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('site_settings')
      .select(
        'gemini_api_key, gemini_model, bot_name, bot_avatar, bot_greeting, bot_instructions, livechat_online'
      )
      .eq('id', 1)
      .single();
    return data || {};
  } catch (err) {
    console.error('[chat] settings load failed:', err.message);
    return {};
  }
}

// GET — the widget asks for the bot's identity (name, avatar, greeting)
export async function GET() {
  const s = await loadAiSettings();
  return NextResponse.json({
    bot: {
      name: s.bot_name || DEFAULT_NAME,
      avatar: s.bot_avatar || '',
      greeting: s.bot_greeting || DEFAULT_GREETING,
      model: s.gemini_model || AI_DEFAULT_MODEL,
      aiReady: !!s.gemini_api_key,
      liveOnline: s.livechat_online !== false,
    },
  });
}

// POST — one turn of conversation
export async function POST(request) {
  try {
    const { message, history } = await request.json();
    const text = String(message || '').trim();

    if (!text) {
      return NextResponse.json({ error: 'Empty message.' }, { status: 400 });
    }
    if (text.length > 1200) {
      return NextResponse.json(
        { error: 'That message is a little too long — please shorten it.' },
        { status: 400 }
      );
    }

    const settings = await loadAiSettings();

    // A direct request for a human always wins, even without a model.
    if (wantsLiveChat(text)) {
      return NextResponse.json({
        reply:
          /[\u0D80-\u0DFF]/.test(text)
            ? 'හරි — Live Chat එක දැන් විවෘත කරනවා. ඔබේ නම, email සහ ප්‍රශ්නය ටිකක් ලියන්න, අපේ කණ්ඩායම මෙතනින්ම උත්තර දෙනවා.'
            : 'Of course — I am opening Live Chat for you now. Add your name, email and the reason, and our team will reply right here.',
        requestLiveChat: true,
        source: 'intent',
      });
    }

    const apiKey = settings.gemini_api_key;

    if (!apiKey) {
      // No key saved yet — keep the widget useful with the built-in answers.
      return NextResponse.json({
        reply: fallbackAnswer(text),
        requestLiveChat: false,
        source: 'fallback',
      });
    }

    const systemPrompt = buildSystemPrompt({
      botName: settings.bot_name,
      extraInstructions: settings.bot_instructions,
      userText: text,
    });

    const safeHistory = Array.isArray(history)
      ? history
          .filter((m) => m && typeof m.content === 'string' && m.content.trim())
          .slice(-10)
      : [];

    try {
      const meta = {};
      const answer = await askGemini({
        apiKey,
        model: settings.gemini_model || AI_DEFAULT_MODEL,
        systemPrompt,
        history: safeHistory,
        message: text,
        meta,
      });

      // If the saved model name is retired, remember the model that actually
      // worked so the next request skips the dead one.
      if (meta.model && meta.model !== settings.gemini_model) {
        try {
          const supabase = getSupabaseAdmin();
          await supabase.from('site_settings').update({ gemini_model: meta.model }).eq('id', 1);
        } catch (e) {
          console.error('[chat] could not store the working model:', e.message);
        }
      }

      const wantsHuman = answer.includes('[[LIVE_CHAT]]');
      const clean = answer.replace(/\[\[LIVE_CHAT\]\]/g, '').trim();

      return NextResponse.json({
        reply: clean,
        requestLiveChat: wantsHuman,
        source: 'gemini',
        model: meta.model || settings.gemini_model || AI_DEFAULT_MODEL,
      });
    } catch (err) {
      console.error('[chat] gemini error:', err.message);
      const hint =
        err.status === 400 || err.status === 403
          ? 'The AI key was rejected. Please check the Gemini API key in Admin → AI.'
          : null;
      return NextResponse.json({
        reply: fallbackAnswer(text),
        requestLiveChat: false,
        source: 'fallback',
        notice: hint,
      });
    }
  } catch (err) {
    console.error('[chat] error:', err);
    return NextResponse.json(
      { error: 'The assistant is unavailable right now. Please try again.' },
      { status: 500 }
    );
  }
}
