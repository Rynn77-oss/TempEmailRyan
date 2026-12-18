// Vercel Function: proxy ke https://api.cancers.dev/api (hanya Node API standar)
const API = 'https://api.cancers.dev/api';

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    return typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

module.exports = async (req, res) => {
  try {
    const p = new URL(req.url, 'http://localhost').searchParams.get('p') || '';
    if (!/^\/(config|session|inboxes|check-name)([/?][A-Za-z0-9._%@=&/\-]*)?$/.test(p) || p.includes('..'))
      return send(res, 400, { error: 'Path tidak valid' });
    if (!['GET', 'POST', 'DELETE'].includes(req.method))
      return send(res, 405, { error: 'Method tidak diizinkan' });

    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (req.headers['x-session-id']) headers['x-session-id'] = String(req.headers['x-session-id']);
    const init = { method: req.method, headers };
    if (req.method === 'POST') init.body = (await readBody(req)) || '{}';

    const r = await fetch(API + p, init);
    const text = await r.text();
    try { JSON.parse(text); } catch {
      return send(res, 502, { error: 'API membalas non-JSON (status ' + r.status + '): ' + text.slice(0, 120) });
    }
    send(res, r.status, text);
  } catch (e) {
    send(res, 502, { error: 'Proxy gagal: ' + (e && e.message ? e.message : e) });
  }
};

