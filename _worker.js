// hafeedtv.pages.dev — the site, plus a small relay for the Hisense (VIDAA) copy of the app:
// that copy runs on https, and TVs block plain-http requests from https pages, so account checks and lists come through here.
// Videos never go through here.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*'
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/proxy') {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      const target = url.searchParams.get('u') || '';
      let t;
      try { t = new URL(target); } catch (e) { return new Response('bad url', { status: 400, headers: CORS }); }
      if (t.protocol !== 'http:' && t.protocol !== 'https:') return new Response('bad url', { status: 400, headers: CORS });
      // only IPTV account and list addresses, never video files
      const p = t.pathname.toLowerCase();
      const ok = /player_api\.php$|get\.php$|xmltv\.php$|\.m3u8?$|panel_api\.php$/.test(p) || /\/(get|playlist)/.test(p);
      if (!ok || /\.(ts|mp4|mkv|avi|m4v|mov|flv)$/.test(p)) return new Response('not allowed', { status: 403, headers: CORS });
      let r;
      try {
        r = await fetch(t.toString(), { headers: { 'User-Agent': request.headers.get('User-Agent') || 'Mozilla/5.0 (SmartTV) HafeedLwila' }, redirect: 'follow' });
      } catch (e) {
        return new Response('upstream error', { status: 502, headers: CORS });
      }
      const ct = (r.headers.get('content-type') || '').toLowerCase();
      if (ct.startsWith('video/') || ct.startsWith('audio/')) return new Response('not allowed', { status: 403, headers: CORS });
      const h = new Headers(CORS);
      h.set('Content-Type', ct || 'text/plain; charset=utf-8');
      h.set('Cache-Control', 'no-store');
      return new Response(r.body, { status: r.status, headers: h });
    }
    return env.ASSETS.fetch(request);
  }
};
