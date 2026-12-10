export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';
import { sendTestEmail, sendLiveChatNotification, checkSmtp } from '../../../../lib/mailer';
import {
  askGemini,
  buildSystemPrompt,
  probeModel,
  classifyAiError,
  AI_DEFAULT_MODEL,
  AI_MODEL_CHOICES,
} from '../../../../lib/ai';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

function shape(data) {
  return {
    admin_email: data.admin_email || '',
    smtp_host: data.smtp_host || '',
    smtp_port: data.smtp_port || 587,
    smtp_user: data.smtp_user || '',
    smtp_from: data.smtp_from || '',
    // ROUND 53 — the From every email uses (empty = the SMTP user)
    sender_email: data.sender_email || '',
    sender_name: data.sender_name || 'CeylonTraders',
    mail_routes: data.mail_routes && typeof data.mail_routes === 'object' ? data.mail_routes : {},
    smtp_secure: !!data.smtp_secure,
    has_pass: !!data.smtp_pass,
    // AI + live chat
    has_gemini: !!data.gemini_api_key,
    gemini_model: data.gemini_model || AI_DEFAULT_MODEL,
    bot_name: data.bot_name || 'CeylonTraders Assistant',
    bot_avatar: data.bot_avatar || '',
    bot_greeting: data.bot_greeting || '',
    bot_instructions: data.bot_instructions || '',
    livechat_email: data.livechat_email || '',
    contact_email: data.contact_email || '',
    approval_email: data.approval_email || '',
    // ROUND 53 — quick share alerts + member email verification
    quick_share_email: data.quick_share_email || '',
    quick_share_enabled: data.quick_share_enabled !== false,
    verify_email: data.verify_email || '',
    verify_enabled: data.verify_enabled !== false,
    verify_minutes: data.verify_minutes ?? 30,
    stat_members: data.stat_members || '1000+',
    stat_platforms: data.stat_platforms || '5',
    stat_support: data.stat_support || '24/7',
    stat_join: data.stat_join || 'Free',
    livechat_online: data.livechat_online !== false,
    // Analysis
    analysis_enabled: data.analysis_enabled !== false,
    // "review new analyses first" — off by default, so members share instantly
    analysis_review:
      typeof data.analysis_review === 'boolean' ? data.analysis_review : false,
    // new feedback waits for the admin unless this is switched off
    feedback_review: typeof data.feedback_review === 'boolean' ? data.feedback_review : true,
    analysis_auto_approve: data.analysis_auto_approve === true,
    analysis_image_days: data.analysis_image_days ?? 7,
    // hero background logo — 0 = hidden, 100 = full strength
    hero_logo_opacity: data.hero_logo_opacity ?? 8,
    hero_logo_url: data.hero_logo_url || '',
    // market candle backdrop strength (Admin → Appearance)
    market_bg_intensity:
      data.market_bg_intensity === null || data.market_bg_intensity === undefined
        ? 30
        : Math.min(100, Math.max(0, Number(data.market_bg_intensity))),
    // replaceable pictures (Admin → Images)
    ui_images: data.ui_images && typeof data.ui_images === 'object' ? data.ui_images : {},
    // site background wash (Admin → Appearance)
    bg_colors: (() => {
      const list = Array.isArray(data.bg_colors)
        ? data.bg_colors
        : String(data.bg_colors || '').split(',');
      const clean = list
        .map((c) => String(c || '').trim())
        .filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))
        .slice(0, 4);
      return clean.length ? clean : ['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb'];
    })(),
    home_bg_colors: (() => {
      const list = Array.isArray(data.home_bg_colors)
        ? data.home_bg_colors
        : String(data.home_bg_colors || '').split(',');
      return list.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 4);
    })(),
    home_bg_brightness:
      data.home_bg_brightness === null || data.home_bg_brightness === undefined
        ? 45
        : Math.min(100, Math.max(0, Number(data.home_bg_brightness))),
    bg_brightness:
      data.bg_brightness === null || data.bg_brightness === undefined
        ? 45
        : Math.min(100, Math.max(0, Number(data.bg_brightness))),
    market_candle_size:
      data.market_candle_size === null || data.market_candle_size === undefined
        ? 100
        : Math.min(200, Math.max(40, Number(data.market_candle_size))),
    market_candle_speed:
      data.market_candle_speed === null || data.market_candle_speed === undefined
        ? 50
        : Math.min(100, Math.max(0, Number(data.market_candle_speed))),
  };
}

// GET — email / SMTP settings (the password is never returned)
export async function GET(request) {
  if (adminDenied(request, ['appearance', 'images', 'email', 'ai'])) return adminDenied(request, ['appearance', 'images', 'email', 'ai']);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ settings: shape(data) });
}

// POST — save settings or send a test email
export async function POST(request) {
  if (adminDenied(request, ['appearance', 'images', 'email', 'ai'])) return adminDenied(request, ['appearance', 'images', 'email', 'ai']);
  const body = await request.json();
  const supabase = getSupabaseAdmin();

  if (body.action === 'smtp-check') {
    const result = await checkSmtp(body.account_id || null);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  }

  if (body.action === 'test') {
    try {
      await sendTestEmail(body.to || undefined);
      return NextResponse.json({ success: true, message: 'Test email sent — check your inbox.' });
    } catch (err) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  if (body.action === 'test-bot') {
    try {
      const { data } = await supabase
        .from('site_settings')
        .select('gemini_api_key, gemini_model, bot_name, bot_instructions')
        .eq('id', 1)
        .single();

      if (!data?.gemini_api_key) {
        return NextResponse.json(
          { error: 'Save a Gemini API key first, then test the bot.' },
          { status: 400 }
        );
      }

      const question = String(body.message || 'How do I register on CeylonTraders?');
      const reply = await askGemini({
        apiKey: data.gemini_api_key,
        model: data.gemini_model || AI_DEFAULT_MODEL,
        systemPrompt: buildSystemPrompt({
          botName: data.bot_name,
          extraInstructions: data.bot_instructions,
          userText: question,
        }),
        history: [],
        message: question,
      });
      return NextResponse.json({ success: true, reply: reply.replace(/\[\[LIVE_CHAT\]\]/g, '').trim() });
    } catch (err) {
      const info = classifyAiError(err);
      const friendly =
        info.kind === 'quota'
          ? `The key works, but today's free Gemini quota is used up${
              info.retryMs ? ` — it resets in about ${Math.max(1, Math.round(info.retryMs / 60000))} minutes` : ''
            }. Turn on billing in Google AI Studio for unlimited use, or wait for the reset.`
          : info.kind === 'key'
          ? 'Google rejected this API key. Copy a fresh key from aistudio.google.com/apikey and save it again.'
          : info.kind === 'busy'
          ? 'All models are congested right now. The site is using its built-in answers — try the test again in a minute.'
          : err.message;
      return NextResponse.json({ error: friendly, kind: info.kind }, { status: 500 });
    }
  }

  if (body.action === 'check-models') {
    const { data } = await supabase
      .from('site_settings')
      .select('gemini_api_key, gemini_model')
      .eq('id', 1)
      .single();

    if (!data?.gemini_api_key) {
      return NextResponse.json(
        { error: 'Save a Gemini API key first.' },
        { status: 400 }
      );
    }

    const list = [data.gemini_model, ...AI_MODEL_CHOICES].filter(
      (m, i, a) => m && a.indexOf(m) === i
    );

    const results = [];
    for (const model of list) {
      // eslint-disable-next-line no-await-in-loop
      results.push(await probeModel({ apiKey: data.gemini_api_key, model }));
    }

    return NextResponse.json({ results, current: data.gemini_model || AI_DEFAULT_MODEL });
  }

  if (body.action === 'test-livechat-email') {
    try {
      const mail = await sendLiveChatNotification({
        name: 'Test Visitor',
        email: body.to || 'visitor@example.com',
        reason: 'This is a test of the live chat notification email.',
        sessionId: 'test-session',
      });
      if (!mail.sent) {
        return NextResponse.json({ error: mail.reason || 'Email was not sent.' }, { status: 500 });
      }
      return NextResponse.json({ success: true, message: `Test sent to ${mail.to}.` });
    } catch (err) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  const { admin_email, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, smtp_secure } = body;

  const updateData = {
    admin_email: admin_email || '',
    smtp_host: smtp_host || '',
    smtp_port: parseInt(smtp_port || '587', 10),
    smtp_user: smtp_user || '',
    smtp_from: smtp_from || '',
    smtp_secure: !!smtp_secure,
    updated_at: new Date().toISOString(),
  };
  // ROUND 53 — sender name + sender email for every outgoing message
  if (body.sender_email !== undefined) updateData.sender_email = String(body.sender_email || '').trim();
  if (body.mail_routes !== undefined && body.mail_routes && typeof body.mail_routes === 'object') {
    updateData.mail_routes = body.mail_routes;
  }
  if (body.sender_name !== undefined)
    updateData.sender_name = String(body.sender_name || '').trim() || 'CeylonTraders';

  // Keep the stored password when the field is left blank
  if (smtp_pass && String(smtp_pass).trim()) {
    updateData.smtp_pass = String(smtp_pass).trim();
  }

  // ---- AI + live chat settings ----
  if (body.bot_name !== undefined) updateData.bot_name = String(body.bot_name || '').trim();
  if (body.bot_avatar !== undefined) updateData.bot_avatar = String(body.bot_avatar || '').trim();
  if (body.bot_greeting !== undefined)
    updateData.bot_greeting = String(body.bot_greeting || '').trim();
  if (body.bot_instructions !== undefined)
    updateData.bot_instructions = String(body.bot_instructions || '').trim();
  if (body.gemini_model !== undefined) updateData.gemini_model = String(body.gemini_model || '').trim();
  if (body.contact_email !== undefined)
    updateData.contact_email = String(body.contact_email || '').trim();
  if (body.approval_email !== undefined)
    updateData.approval_email = String(body.approval_email || '').trim();

  // ROUND 53 — quick share inbox/switch and the verification email
  if (body.quick_share_email !== undefined)
    updateData.quick_share_email = String(body.quick_share_email || '').trim();
  if (body.quick_share_enabled !== undefined)
    updateData.quick_share_enabled = !!body.quick_share_enabled;
  if (body.verify_email !== undefined)
    updateData.verify_email = String(body.verify_email || '').trim();
  if (body.verify_enabled !== undefined) updateData.verify_enabled = !!body.verify_enabled;
  if (body.verify_minutes !== undefined)
    updateData.verify_minutes = Math.min(
      180,
      Math.max(5, parseInt(body.verify_minutes || '30', 10) || 30)
    );

  // hero stat strip numbers
  ['stat_members', 'stat_platforms', 'stat_support', 'stat_join'].forEach((key) => {
    if (body[key] !== undefined) {
      const v = String(body[key] || '').trim().slice(0, 12);
      if (v) updateData[key] = v;
    }
  });
  if (body.livechat_email !== undefined)
    updateData.livechat_email = String(body.livechat_email || '').trim();
  if (body.livechat_online !== undefined) updateData.livechat_online = !!body.livechat_online;

  // A blank key means "keep the current one"
  if (body.gemini_api_key && String(body.gemini_api_key).trim()) {
    updateData.gemini_api_key = String(body.gemini_api_key).trim();
  }
  if (body.clear_gemini) updateData.gemini_api_key = '';

  // ---- Analysis settings ----
  if (body.analysis_enabled !== undefined) updateData.analysis_enabled = !!body.analysis_enabled;
  if (body.analysis_auto_approve !== undefined)
    updateData.analysis_auto_approve = !!body.analysis_auto_approve;
  // Keep both columns in step: analysis_review is the switch the panel shows,
  // analysis_auto_approve is the older column some databases still use.
  if (body.analysis_review !== undefined) {
    updateData.analysis_review = !!body.analysis_review;
    updateData.analysis_auto_approve = !body.analysis_review;
  }
  if (body.feedback_review !== undefined) updateData.feedback_review = !!body.feedback_review;
  if (body.analysis_image_days !== undefined) {
    updateData.analysis_image_days = Math.min(
      30,
      Math.max(1, parseInt(body.analysis_image_days || '7', 10))
    );
  }

  if (body.hero_logo_opacity !== undefined) {
    updateData.hero_logo_opacity = Math.min(
      100,
      Math.max(0, parseInt(body.hero_logo_opacity ?? '8', 10) || 0)
    );
  }

  if (body.market_bg_intensity !== undefined) {
    updateData.market_bg_intensity = Math.min(
      100,
      Math.max(0, parseInt(body.market_bg_intensity ?? '30', 10) || 0)
    );
  }

  // ---- site background wash (Admin → Appearance) ----
  if (body.bg_colors !== undefined) {
    const list = Array.isArray(body.bg_colors)
      ? body.bg_colors
      : String(body.bg_colors || '').split(',');
    const clean = list
      .map((c) => String(c || '').trim())
      .filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))
      .slice(0, 4);
    updateData.bg_colors = clean.join(',');
  }
  if (body.market_candle_size !== undefined) {
    updateData.market_candle_size = Math.min(
      200,
      Math.max(40, parseInt(body.market_candle_size ?? '100', 10) || 100)
    );
  }
  if (body.market_candle_speed !== undefined) {
    updateData.market_candle_speed = Math.min(
      100,
      Math.max(0, parseInt(body.market_candle_speed ?? '50', 10) || 0)
    );
  }
  if (body.home_bg_colors !== undefined) {
    const list = Array.isArray(body.home_bg_colors)
      ? body.home_bg_colors
      : String(body.home_bg_colors || '').split(',');
    const clean = list
      .map((c) => String(c || '').trim().toLowerCase())
      .filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(c))
      .slice(0, 4);
    updateData.home_bg_colors = clean.join(',');
  }

  if (body.home_bg_brightness !== undefined) {
    updateData.home_bg_brightness = Math.min(
      100,
      Math.max(0, parseInt(body.home_bg_brightness ?? '45', 10) || 0)
    );
  }

  if (body.bg_brightness !== undefined) {
    updateData.bg_brightness = Math.min(
      100,
      Math.max(0, parseInt(body.bg_brightness ?? '45', 10) || 0)
    );
  }

  // custom background logo — a small image kept inline (empty string = default art)
  if (body.hero_logo_url !== undefined) {
    const url = String(body.hero_logo_url || '');
    if (!url) updateData.hero_logo_url = '';
    else if (/^data:image\/(png|jpeg|webp);base64,/.test(url) && url.length <= 400000)
      updateData.hero_logo_url = url;
    else
      return NextResponse.json(
        { error: 'That logo could not be used — try a smaller PNG or JPG.' },
        { status: 400 }
      );
  }

  // one picture at a time, so the settings blob never grows unbounded
  if (body.action === 'image') {
    const slot = String(body.slot || '');
    if (!/^[a-z0-9_]{2,40}$/.test(slot))
      return NextResponse.json({ error: 'Unknown image.' }, { status: 400 });
    const value = String(body.dataUrl || '');
    if (value && !/^data:image\/(png|jpeg|webp);base64,/.test(value))
      return NextResponse.json({ error: 'That file is not an image.' }, { status: 400 });
    if (value.length > 400000)
      return NextResponse.json(
        { error: 'That picture is too large — try a smaller one.' },
        { status: 400 }
      );

    const current = await supabase
      .from('site_settings')
      .select('ui_images')
      .eq('id', 1)
      .single();
    const map = (current.data && current.data.ui_images) || {};
    const next = { ...map };
    if (value) next[slot] = value;
    else delete next[slot];

    const saved = await supabase
      .from('site_settings')
      .update({ ui_images: next })
      .eq('id', 1)
      .select('*')
      .single();

    if (saved.error) {
      if (/ui_images/i.test(saved.error.message || ''))
        return NextResponse.json(
          { error: 'Run supabase/site-images.sql first to enable this.' },
          { status: 500 }
        );
      return NextResponse.json({ error: saved.error.message }, { status: 500 });
    }
    return NextResponse.json({
      success: true,
      ui_images: next,
      message: value ? 'Picture updated.' : 'Default picture restored.',
    });
  }

  let { data, error } = await supabase
    .from('site_settings')
    .update(updateData)
    .eq('id', 1)
    .select('*')
    .single();

  // A database that has not run the newest SQL has no analysis_review column —
  // drop it and save the rest instead of failing the whole form.
  if (error && /hero_logo_url/i.test(error.message || '')) {
    delete updateData.hero_logo_url;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /market_bg_intensity/i.test(error.message || '')) {
    delete updateData.market_bg_intensity;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /stat_members|stat_platforms|stat_support|stat_join/i.test(error.message || '')) {
    ['stat_members', 'stat_platforms', 'stat_support', 'stat_join'].forEach((k) => delete updateData[k]);
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  // ROUND 53 columns — an older database simply saves the rest
  for (const column of [
    'mail_routes',
    'sender_email',
    'sender_name',
    'quick_share_email',
    'quick_share_enabled',
    'verify_email',
    'verify_enabled',
    'verify_minutes',
  ]) {
    if (!error) break;
    if (new RegExp(column, 'i').test(error.message || '')) {
      delete updateData[column];
      const retry = await supabase
        .from('site_settings')
        .update(updateData)
        .eq('id', 1)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }
  }

  if (error && /approval_email/i.test(error.message || '')) {
    delete updateData.approval_email;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /market_candle_size|market_candle_speed/i.test(error.message || '')) {
    delete updateData.market_candle_size;
    delete updateData.market_candle_speed;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /home_bg_colors|home_bg_brightness/i.test(error.message || '')) {
    delete updateData.home_bg_colors;
    delete updateData.home_bg_brightness;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /bg_colors|bg_brightness/i.test(error.message || '')) {
    delete updateData.bg_colors;
    delete updateData.bg_brightness;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /hero_logo_opacity/i.test(error.message || '')) {
    delete updateData.hero_logo_opacity;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /contact_email/i.test(error.message || '')) {
    delete updateData.contact_email;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /feedback_review/i.test(error.message || '')) {
    delete updateData.feedback_review;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error && /analysis_review/i.test(error.message || '')) {
    delete updateData.analysis_review;
    const retry = await supabase
      .from('site_settings')
      .update(updateData)
      .eq('id', 1)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, settings: shape(data) });
}
