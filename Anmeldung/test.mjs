// node --test Anmeldung/test.mjs : ohne Netz, Brevo ist nachgestellt
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { bearbeiten } from './netlify/functions/konto.mjs';
const env = { KASACK_GEHEIMNIS: 'x'.repeat(40), BREVO_API_KEY: 'k', BREVO_LISTE: '7', BREVO_LISTE_NEUERUNGEN: '8', ABSENDER: 'a@example.com' };
let post = []; globalThis.fetch = async (u, o) => { post.push([u, JSON.parse(o.body)]); return new Response('{}', { status: 201 }); };
const ruf = (weg, d, t) => bearbeiten(new Request('https://x.test' + weg, { method: 'POST', body: typeof d === 'string' ? d : JSON.stringify(d) }), env, t);
const code = () => post[0][1].textContent.match(/^([0-9A-Z]{4})-([0-9A-Z]{4})$/m).slice(1).join('');
test('Code anfordern und bestätigen', async () => {
  post = []; const r = await ruf('/code', { mail: ' Jana@Example.com ' }, 1000), { vorgang } = await r.json();
  assert.equal(r.status, 200); assert.ok(!JSON.stringify(vorgang).includes(code()), 'Code steht nicht in der Antwort');
  const b = await ruf('/bestaetigen', { mail: 'jana@example.com', code: code().toLowerCase(), vorgang, beruf: 'DGKP', neuerungen: false, klientin: 'Erna' }, 2000);
  assert.equal(b.status, 200); assert.deepEqual(post[1][1], { email: 'jana@example.com', updateEnabled: true, listIds: [7], attributes: { KASACK_SEIT: '1970-01-01', KASACK_BERUF: 'DGKP' } });
  await ruf('/bestaetigen', { mail: 'jana@example.com', code: code(), vorgang, neuerungen: true }, 2000); assert.deepEqual(post[2][1].listIds, [7, 8]);
});
test('Falsches wird abgelehnt', async () => {
  post = []; const { vorgang } = await (await ruf('/code', { mail: 'a@example.com' }, 1000)).json(), c = code(), f = async (d, t = 2000) => (await (await ruf('/bestaetigen', d, t)).json()).fehler;
  assert.equal(await f({ mail: 'a@example.com', code: 'AAAAAAAA', vorgang }), 'CODE'); assert.equal(await f({ mail: 'b@example.com', code: c, vorgang }), 'CODE');
  assert.equal(await f({ mail: 'a@example.com', code: c, vorgang: '9' + vorgang }), 'CODE'); assert.equal(await f({ mail: 'a@example.com', code: c, vorgang }, 1000 + 31 * 60000), 'ABGELAUFEN');
  assert.equal(await f({ mail: 'a@example.com', code: c }), 'CODE'); assert.equal(await f({ mail: 'kaputt' }), 'ADRESSE'); assert.equal(post.length, 1, 'nichts in der Liste');
  assert.equal((await ruf('/code', 'kein json')).status, 400); assert.equal((await ruf('/code', { mail: 'a@example.com,b@example.com' })).status, 400);
});
test('Fehler beim Versand und fehlende Einrichtung', async () => {
  const alt = globalThis.fetch; globalThis.fetch = async () => new Response('', { status: 500 }); assert.equal((await ruf('/code', { mail: 'a@example.com' })).status, 502); globalThis.fetch = alt;
  assert.equal((await bearbeiten(new Request('https://x.test/code', { method: 'POST', body: '{}' }), {})).status, 500);
});
