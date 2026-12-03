/**
 * AFX Island Developments: website booking and email, using Alberto's own Google account.
 *
 * What it does
 *   - GET  ?action=slots   returns the free visit times, read from Google Calendar
 *   - POST action=book     books a visit: adds an event to the calendar (and invites the customer if they gave an email),
 *                          emails Alberto the request, and emails the customer a short confirmation
 *   - POST action=message  emails Alberto an estimate request (no visit time)
 *
 * Nothing else is stored: no spreadsheet, no database. See README.md in this folder for the 5-minute setup.
 */

// ===== EDIT THESE (the working hours are placeholders: confirm them with Alberto) =====
const CONFIG = {
  OWNER_EMAIL: 'afxdevelopments@gmail.com',     // where requests are sent
  CALENDAR_ID: 'primary',                        // 'primary' = the calendar of the account that owns this script
  TIMEZONE: 'America/Toronto',
  VISIT_MINUTES: 60,                             // length of an estimate visit
  DAYS_AHEAD: 14,                                // how far ahead people can book
  MIN_NOTICE_HOURS: 24,                          // earliest bookable time from now
  // Days and hours visits can be booked. Keys are weekdays (0 = Sunday ... 6 = Saturday), values are [first start hour, last end hour] in 24 h time.
  HOURS: { 1: [9, 17], 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17] },
  EMAIL_CUSTOMER_CONFIRMATION: true,             // send the customer a short "we got it" email when they gave an address
  INVITE_CUSTOMER_TO_EVENT: true,                // Google also sends them a calendar invite
  MAX_REQUESTS_PER_EMAIL_PER_HOUR: 4,            // simple protection against spam
};
// ======================================================================================

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'slots') return json_({ ok: true, tz: CONFIG.TIMEZONE, minutes: CONFIG.VISIT_MINUTES, slots: freeSlots_() });
  return json_({ ok: true, service: 'AFX Island Developments booking' });
}

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true });                      // honeypot field: real visitors leave it empty
    const c = clean_(d);
    if (!c.name || !c.desc) return json_({ ok: false, error: 'missing' });
    if (!c.phone && !c.email) return json_({ ok: false, error: 'contact' });
    if (tooMany_(c)) return json_({ ok: false, error: 'rate' });

    let booked = null;
    if (d.action === 'book' && d.slot) {
      const lock = LockService.getScriptLock(); lock.waitLock(15000);
      try {
        const start = new Date(d.slot);
        if (!isFreeSlot_(start)) return json_({ ok: false, error: 'taken' });
        booked = createEvent_(c, start);
      } finally { lock.releaseLock(); }
    }
    emailOwner_(c, booked);
    if (CONFIG.EMAIL_CUSTOMER_CONFIRMATION && c.email) emailCustomer_(c, booked);
    return json_({ ok: true, booked: !!booked, when: booked ? label_(booked.start) : '' });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

// ---------- slots ----------
function freeSlots_() {
  const cal = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID) || CalendarApp.getDefaultCalendar();
  const now = new Date(), earliest = new Date(now.getTime() + CONFIG.MIN_NOTICE_HOURS * 3600000), out = [];
  for (let i = 0; i <= CONFIG.DAYS_AHEAD; i++) {
    const day = new Date(now.getTime() + i * 86400000);
    const dow = Number(Utilities.formatDate(day, CONFIG.TIMEZONE, 'u')) % 7;          // 1..7 -> 0 = Sunday
    const h = CONFIG.HOURS[dow]; if (!h) continue;
    const ymd = Utilities.formatDate(day, CONFIG.TIMEZONE, 'yyyy-MM-dd');
    for (let m = h[0] * 60; m + CONFIG.VISIT_MINUTES <= h[1] * 60; m += CONFIG.VISIT_MINUTES) {
      const start = zoned_(ymd, Math.floor(m / 60), m % 60);
      if (start < earliest) continue;
      if (busy_(cal, start)) continue;
      out.push({ start: start.toISOString(), label: label_(start) });
    }
  }
  return out;
}
function zoned_(ymd, hh, mm) {                      // a date in the business time zone -> a real Date
  const guess = new Date(ymd + 'T' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':00Z');
  const asZone = Utilities.formatDate(guess, CONFIG.TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss'Z'");
  return new Date(guess.getTime() - (new Date(asZone).getTime() - guess.getTime()));
}
function busy_(cal, start) {
  const end = new Date(start.getTime() + CONFIG.VISIT_MINUTES * 60000);
  return cal.getEvents(start, end).some((ev) => ev.getTransparency() !== CalendarApp.EventTransparency.TRANSPARENT);
}
function isFreeSlot_(start) {
  if (isNaN(start) || start < new Date(Date.now() + CONFIG.MIN_NOTICE_HOURS * 3600000)) return false;
  return freeSlots_().some((s) => new Date(s.start).getTime() === start.getTime());
}
function label_(d) { return Utilities.formatDate(d, CONFIG.TIMEZONE, "EEE, MMM d 'at' h:mm a"); }

// ---------- booking and email ----------
function createEvent_(c, start) {
  const cal = CalendarApp.getCalendarById(CONFIG.CALENDAR_ID) || CalendarApp.getDefaultCalendar();
  const end = new Date(start.getTime() + CONFIG.VISIT_MINUTES * 60000);
  const opts = { description: details_(c), location: c.area || '' };
  if (CONFIG.INVITE_CUSTOMER_TO_EVENT && c.email) { opts.guests = c.email; opts.sendInvites = true; }
  let ev;
  try { ev = cal.createEvent('Estimate visit: ' + c.name, start, end, opts); }
  catch (e) { delete opts.guests; delete opts.sendInvites; ev = cal.createEvent('Estimate visit: ' + c.name, start, end, opts); }
  return { start: start, end: end, id: ev.getId() };
}
function details_(c) {
  const L = ['Name: ' + c.name];
  if (c.phone) L.push('Phone: ' + c.phone);
  if (c.email) L.push('Email: ' + c.email);
  if (c.area) L.push('Location: ' + c.area);
  if (c.trades) L.push('Project: ' + c.trades);
  if (c.when) L.push('Timing: ' + c.when);
  if (c.budget) L.push('Budget: ' + c.budget);
  if (c.heard) L.push('Heard about us: ' + c.heard);
  L.push('', 'Details:', c.desc);
  return L.join('\n');
}
function emailOwner_(c, booked) {
  const subject = (booked ? 'Visit booked: ' : 'Estimate request: ') + c.name + (c.trades ? ' (' + c.trades + ')' : '');
  const head = booked ? 'A visit was booked from the website: ' + label_(booked.start) + '\n\n' : 'A new estimate request came in from the website.\n\n';
  const opts = { to: CONFIG.OWNER_EMAIL, subject: subject, body: head + details_(c), name: 'AFX website' };
  if (c.email) opts.replyTo = c.email;
  MailApp.sendEmail(opts);
}
function emailCustomer_(c, booked) {
  const body = 'Hi ' + c.name + ',\n\nThanks for contacting AFX Island Developments. We got your request and will reply by ' + (c.phone && c.email ? 'phone or email' : c.phone ? 'phone' : 'email') + ' soon.\n' +
    (booked ? '\nYour free estimate visit: ' + label_(booked.start) + '. A calendar invite is on its way too. If the time stops working, just reply to this email or call 416 435 9967.\n' : '') +
    '\nAFX Island Developments\n416 435 9967\n' + CONFIG.OWNER_EMAIL + '\n';
  MailApp.sendEmail({ to: c.email, subject: booked ? 'Your visit with AFX Island Developments' : 'We got your estimate request', body: body, replyTo: CONFIG.OWNER_EMAIL, name: 'AFX Island Developments' });
}

// ---------- helpers ----------
function clean_(d) {
  const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
  const email = s(d.email, 120);
  return {
    name: s(d.name, 80), phone: s(d.phone, 40), email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : '', area: s(d.area, 80),
    trades: Array.isArray(d.trades) ? d.trades.map((t) => s(t, 40)).slice(0, 10).join(', ') : s(d.trades, 200),
    when: s(d.when, 60), budget: s(d.budget, 60), heard: s(d.heard, 60), desc: s(d.desc, 1500),
  };
}
function tooMany_(c) {
  const key = 'req:' + (c.email || c.phone).toLowerCase(), cache = CacheService.getScriptCache(), n = Number(cache.get(key) || 0);
  if (n >= CONFIG.MAX_REQUESTS_PER_EMAIL_PER_HOUR) return true;
  cache.put(key, String(n + 1), 3600); return false;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- run these once from the editor ----------
function setup() {                                  // asks Google for permission to use Calendar and Gmail; also prints the free slots
  Logger.log(JSON.stringify(freeSlots_().slice(0, 5), null, 1));
  MailApp.getRemainingDailyQuota();
}
