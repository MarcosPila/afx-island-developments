/* Estimate form. By default nothing is sent to a server: the buttons open the visitor's own
   text-message or email app with the message already written.
   If js/config.js has an api address, a "Send request" button also sends the request to AFX's Google account
   (email) and lets the visitor pick a free visit time (calendar). */
(() => {
  'use strict';
  const PHONE = '+14164359967', EMAIL = 'afxdevelopments@gmail.com';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#qf');
  const val = (id) => $('#' + id).value.trim();

  function message() {
    const picked = $$('input[name="trade"]:checked', form).map((c) => c.dataset.label);
    const L = ['Hi AFX Island Developments, I’d like a free estimate.', ''];
    if (val('name')) L.push('Name: ' + val('name'));
    if (val('phone')) L.push('Phone: ' + val('phone'));
    if (val('email')) L.push('Email: ' + val('email'));
    if (val('area')) L.push('Location: ' + val('area'));
    if (picked.length) L.push('Project: ' + picked.join(', '));
    if (val('when')) L.push('Timing: ' + val('when'));
    if (val('budget')) L.push('Budget: ' + val('budget'));
    if (val('heard')) L.push('Heard about us: ' + val('heard'));
    L.push('', 'Details:', val('desc'), '', 'I can send photos if that helps.');
    return {
      text: L.join('\n'),
      subject: 'Estimate request' + (picked.length ? ' – ' + picked.join(', ') : '') + (val('name') ? ' – ' + val('name') : ''),
    };
  }

  const preview = $('#preview');
  const render = () => { preview.textContent = message().text; };

  function fail(id, msg) {
    $('#' + id).setAttribute('aria-invalid', 'true');
    $('#er-' + id).textContent = msg;
  }
  function validate() {
    ['desc', 'name', 'email'].forEach((id) => { $('#' + id).removeAttribute('aria-invalid'); $('#er-' + id).textContent = ''; });
    const bad = [];
    if (!val('desc')) { fail('desc', 'Please add a short description so we know what the job is.'); bad.push('desc'); }
    if (!val('name')) { fail('name', 'Please tell us your name.'); bad.push('name'); }
    if (val('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val('email'))) { fail('email', 'That email doesn’t look right.'); bad.push('email'); }
    if (bad.length) { $('#' + bad[0]).focus(); return false; }
    return true;
  }

  form.addEventListener('input', (e) => {
    if (e.target.id && $('#er-' + e.target.id)) { e.target.removeAttribute('aria-invalid'); $('#er-' + e.target.id).textContent = ''; }
    render();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $$('[data-send="sms"], [data-send="mail"]').forEach((btn) => btn.addEventListener('click', () => {
    if (!validate()) return;
    const m = message();
    window.location.href = btn.dataset.send === 'sms'
      ? `sms:${PHONE}?&body=${encodeURIComponent(m.text)}`
      : `mailto:${EMAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.text)}`;
  }));

  // ---- optional: send the request and book a visit through AFX's Google account
  const API = (window.AFX && window.AFX.api) || '';
  const done = $('#done');
  const say = (text, bad) => { done.textContent = text; done.classList.toggle('bad', !!bad); done.hidden = false; done.focus(); };
  async function loadSlots() {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'action=slots', { signal: ctl.signal });
      const d = await r.json(); const sel = $('#slot');
      sel.length = 1; if (!d.ok || !d.slots || !d.slots.length) { $('#visit').hidden = true; return; }
      d.slots.forEach((s) => { const o = document.createElement('option'); o.value = s.start; o.textContent = s.label; sel.appendChild(o); });
      $('#visit').hidden = false;
    } catch (e) { $('#visit').hidden = true; } finally { clearTimeout(t); }
  }
  async function sendApi(btn) {
    if (!validate()) return;
    if (!val('phone') && !val('email')) { fail('email', 'Please add a phone number or an email so we can reply.'); $('#phone').focus(); return; }
    const slot = $('#slot').value;
    btn.disabled = true; btn.textContent = 'Sending…'; done.hidden = true;
    const trades = $$('input[name="trade"]:checked', form).map((c) => c.dataset.label);
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({
        action: slot ? 'book' : 'message', slot, name: val('name'), phone: val('phone'), email: val('email'), area: val('area'), trades,
        when: val('when'), budget: val('budget'), heard: val('heard'), desc: val('desc'), website: val('website') }) });
      const d = await r.json();
      if (d.ok) {
        const who = val('name').split(' ')[0];
        say(d.booked ? `Thanks, ${who}. You’re booked for ${d.when}. ${val('email') ? 'A calendar invite is on its way to your email.' : 'We’ll confirm by phone.'}` : `Thanks, ${who}. Your request is with us and we’ll reply soon.`);
        btn.textContent = 'Sent';
        return;
      }
      if (d.error === 'taken') { say('That time was just taken. Please pick another one.', true); loadSlots(); }
      else if (d.error === 'rate') say('We already have a few requests from you. We’ll be in touch soon, or call 416 435 9967.', true);
      else say('Sorry, that didn’t go through. Please use the text or email buttons, or call 416 435 9967.', true);
    } catch (e) { say('Sorry, that didn’t go through. Please use the text or email buttons, or call 416 435 9967.', true); }
    btn.disabled = false; btn.textContent = 'Send request';
  }
  if (API) {
    $('[data-send="api"]').hidden = false;
    $('[data-send="sms"]').classList.add('ghost');
    const lede = $('.page-head .lede'); if (lede) lede.textContent = 'Fill this in and send it to us here, or text or email it from your own phone. You can also pick a time for a free visit.';
    const note = $('.note'); if (note) note.textContent = 'Prefer to text or email instead? Use the buttons above. Have photos of the space? Attach them in the text or email.';
    $('[data-send="api"]').addEventListener('click', (e) => sendApi(e.currentTarget));
    loadSlots();
  }

  // links from the services and work pages arrive as quote.html?trade=interior,flooring
  const want = (new URLSearchParams(location.search).get('trade') || '').split(',');
  $$('input[name="trade"]', form).forEach((c) => { if (want.includes(c.value)) c.checked = true; });
  render();
})();
