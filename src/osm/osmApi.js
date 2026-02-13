import axios from 'axios';

const OSM_BASE = 'https://www.onlinescoutmanager.co.uk';
const TOKEN_URL = `${OSM_BASE}/oauth/token`;

let cachedToken = null; // { access_token, expires_at_ms }

function env(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && cachedToken.expires_at_ms - now > 30_000) {
    return cachedToken.access_token;
  }

  const client_id = env('OSM_CLIENT_ID');
  const client_secret = env('OSM_CLIENT_SECRET');

  // OAuth2 Client Credentials flow:
  // grant_type=client_credentials
  const form = new URLSearchParams();
  form.set('grant_type', 'client_credentials');
  form.set('client_id', client_id);
  form.set('client_secret', client_secret);

  const res = await axios.post(TOKEN_URL, form.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 30_000,
  });

  const token = res.data;
  const expiresIn = Number(token.expires_in || 3600);

  cachedToken = {
    access_token: token.access_token,
    expires_at_ms: now + expiresIn * 1000,
  };

  return cachedToken.access_token;
}

export async function osmRequest({ method, url, params, data, headers }) {
  const accessToken = await getAccessToken();

  const res = await axios.request({
    method,
    url: url.startsWith('http') ? url : `${OSM_BASE}${url}`,
    params,
    data,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(headers || {}),
    },
    timeout: 30_000,
    validateStatus: () => true, // we’ll handle non-200s ourselves
  });

  // Rate-limit visibility (log these in your worker)
  const rl = {
    limit: res.headers['x-ratelimit-limit'],
    remaining: res.headers['x-ratelimit-remaining'],
    reset: res.headers['x-ratelimit-reset'],
    blocked: res.headers['x-blocked'],
    deprecated: res.headers['x-deprecated'],
  };

  if (res.status === 429) {
    const retryAfter = res.headers['retry-after'] || 'unknown';
    const err = new Error(`OSM rate-limited (429). Retry-After: ${retryAfter}`);
    err.rateLimit = { ...rl, retryAfter };
    throw err;
  }

  if (rl.blocked) {
    const err = new Error(`OSM blocked: X-Blocked=${rl.blocked}`);
    err.rateLimit = rl;
    throw err;
  }

  if (res.status < 200 || res.status >= 300) {
    const err = new Error(`OSM HTTP ${res.status}: ${JSON.stringify(res.data).slice(0, 500)}`);
    err.rateLimit = rl;
    err.responseData = res.data;
    throw err;
  }

  return { data: res.data, rateLimit: rl };
}
