// Anmeldedienst für Kasack. Speichert selbst nichts: Der Vorgang steckt signiert in der Antwort,
// bestätigte Adressen kommen in eine eigene Brevo-Liste. Daten von Klient:innen nimmt er nicht an.
// Umgebungsvariablen: KASACK_GEHEIMNIS (mind. 32 Zeichen), BREVO_API_KEY, BREVO_LISTE, BREVO_LISTE_NEUERUNGEN, ABSENDER
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ZEICHEN = '23456789ABCDEFGHJKMNPQRSTVWXYZ', MINUTEN = 30;
const BERUFE = ['DGKP', 'Pflegefachperson', 'Pflegefachassistenz', 'Pflegeassistenz', 'Heimhilfe'];
const kopf = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type', 'Cache-Control': 'no-store' };
const antwort = (status, x) => new Response(JSON.stringify(x), { status, headers: kopf });
const adresse = m => { const x = typeof m === 'string' ? m.trim().toLowerCase() : ''; return x.length <= 254 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z0-9-]{2,}$/.test(x) ? x : ''; };
const neuerCode = () => { let s = ''; while (s.length < 8) for (const b of randomBytes(16)) if (b < 240 && s.length < 8) s += ZEICHEN[b % 30]; return s; };
const siegel = (geheim, mail, code, bis) => createHmac('sha256', geheim).update(JSON.stringify([mail, code, bis])).digest('base64url');
const gleich = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

async function brevo(env, weg, daten) {
  const r = await fetch('https://api.brevo.com/v3' + weg, { method: 'POST', headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(daten) });
  if (!r.ok) throw Error(`Brevo ${weg} ${r.status}`); // ohne Adresse im Protokoll
}

export async function bearbeiten(req, env, jetzt = Date.now()) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf });
  if (req.method !== 'POST') return antwort(405, { fehler: 'ART' });
  if (!env.KASACK_GEHEIMNIS || env.KASACK_GEHEIMNIS.length < 32 || !env.BREVO_API_KEY || !+env.BREVO_LISTE) return antwort(500, { fehler: 'EINRICHTUNG' });
  let d; try { const t = await req.text(); if (t.length > 2000) throw 0; d = JSON.parse(t); } catch { return antwort(400, { fehler: 'INHALT' }); }
  const mail = adresse(d?.mail); if (!mail) return antwort(400, { fehler: 'ADRESSE' });
  try {
    if (new URL(req.url).pathname.endsWith('/code')) {
      const code = neuerCode(), bis = jetzt + MINUTEN * 60000, schoen = code.slice(0, 4) + '-' + code.slice(4);
      await brevo(env, '/smtp/email', { sender: { name: 'Kasack', email: env.ABSENDER }, to: [{ email: mail }], subject: `Dein Code für Kasack: ${schoen}`,
        textContent: `Hallo,\n\nmit diesem Code meldest du dich bei Kasack an:\n\n${schoen}\n\nEr gilt ${MINUTEN} Minuten. Hast du ihn nicht angefordert, lösch diese Mail einfach.\n\nKasack` });
      return antwort(200, { vorgang: bis + '.' + siegel(env.KASACK_GEHEIMNIS, mail, code, bis) });
    }
    const [b, s] = String(d.vorgang || '').split('.'), bis = +b, code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!bis || !s || !gleich(s, siegel(env.KASACK_GEHEIMNIS, mail, code, bis))) return antwort(400, { fehler: 'CODE' });
    if (jetzt > bis) return antwort(400, { fehler: 'ABGELAUFEN' });
    const listen = [+env.BREVO_LISTE]; if (d.neuerungen === true && +env.BREVO_LISTE_NEUERUNGEN) listen.push(+env.BREVO_LISTE_NEUERUNGEN);
    await brevo(env, '/contacts', { email: mail, updateEnabled: true, listIds: listen, attributes: { KASACK_SEIT: new Date(jetzt).toISOString().slice(0, 10), KASACK_BERUF: BERUFE.includes(d.beruf) ? d.beruf : '' } });
    return antwort(200, { ok: true });
  } catch (e) { console.error(e.message); return antwort(502, { fehler: 'DIENST' }); }
}
export default req => bearbeiten(req, process.env);
export const config = { path: ['/code', '/bestaetigen'], rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
