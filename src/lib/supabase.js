const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let accessToken = '';
let adminSession = false;

function buildHeaders(extra = {}) {
  const headers = {
    apikey: supabaseAnonKey,
    'Content-Type': 'application/json',
    ...extra,
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else if (!supabaseAnonKey.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${supabaseAnonKey}`;
  }
  return headers;
}

async function authRequest(path, payload, token = '') {
  if (!isSupabaseConfigured) {
    return { data: null, error: new Error('Supabase is not configured') };
  }

  try {
    const headers = {
      apikey: supabaseAnonKey,
      'Content-Type': 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${supabaseUrl}/auth/v1${path}`, {
      method: 'POST',
      headers,
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : null;
    return res.ok
      ? { data: parsed, error: null }
      : { data: null, error: parsed || new Error(res.statusText) };
  } catch (err) {
    return { data: null, error: err };
  }
}

class QueryBuilder {
  constructor(table) {
    this.table = table;
    this.method = 'GET';
    this.filters = [];
    this.selectCols = '*';
    this.orderParam = '';
    this.payload = null;
    this.headers = {};
    this.single = false;
  }

  select(cols = '*') {
    this.selectCols = cols;
    return this;
  }

  eq(col, val) {
    this.filters.push(`${encodeURIComponent(col)}=eq.${encodeURIComponent(val)}`);
    return this;
  }

  neq(col, val) {
    this.filters.push(`${encodeURIComponent(col)}=neq.${encodeURIComponent(val)}`);
    return this;
  }

  order(col, { ascending = true } = {}) {
    this.orderParam = `order=${encodeURIComponent(col)}.${ascending ? 'asc' : 'desc'}`;
    return this;
  }

  maybeSingle() {
    this.single = true;
    return this.execute();
  }

  insert(rows) {
    this.method = 'POST';
    this.payload = rows;
    this.headers.Prefer = 'return=representation';
    return this.execute();
  }

  upsert(rows) {
    this.method = 'POST';
    this.payload = rows;
    this.headers.Prefer = 'resolution=merge-duplicates,return=representation';
    return this.execute();
  }

  update(values) {
    this.method = 'PATCH';
    this.payload = values;
    this.headers.Prefer = 'return=representation';
    return this;
  }

  delete() {
    this.method = 'DELETE';
    return this;
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  async execute() {
    if (!isSupabaseConfigured) {
      return { data: null, error: new Error('Supabase not configured') };
    }

    const params = [];
    if (this.method === 'GET') {
      params.push(`select=${encodeURIComponent(this.selectCols)}`);
    }
    if (this.orderParam) params.push(this.orderParam);
    params.push(...this.filters);

    const qs = params.length > 0 ? `?${params.join('&')}` : '';
    const url = `${supabaseUrl}/rest/v1/${encodeURIComponent(this.table)}${qs}`;

    try {
      const res = await fetch(url, {
        method: this.method,
        headers: buildHeaders(this.headers),
        body: this.payload !== null ? JSON.stringify(this.payload) : undefined,
      });

      const text = await res.text();
      const parsed = text ? JSON.parse(text) : null;

      if (!res.ok) {
        return { data: null, error: parsed || new Error(res.statusText) };
      }

      if (this.single) {
        return {
          data: Array.isArray(parsed) ? parsed[0] || null : parsed,
          error: null,
        };
      }

      return { data: parsed, error: null };
    } catch (err) {
      return { data: null, error: err };
    }
  }
}

export const supabase = isSupabaseConfigured
  ? {
      auth: {
        get isAdminSession() {
          return adminSession;
        },
        setAdminSession(value) {
          adminSession = Boolean(value);
        },
        async signInWithPassword({ email, password }) {
          const result = await authRequest('/token?grant_type=password', {
            email,
            password,
          });
          if (result.data?.access_token) {
            accessToken = result.data.access_token;
            adminSession = false;
          }
          return result;
        },
        async signInWithOtp({ email }) {
          return authRequest('/otp', { email, create_user: true });
        },
        async verifyOtp({ email, token }) {
          const result = await authRequest('/verify', {
            email,
            token,
            type: 'email',
          });
          if (result.data?.access_token) {
            accessToken = result.data.access_token;
            adminSession = false;
          }
          return result;
        },
        async signOut() {
          const token = accessToken;
          accessToken = '';
          adminSession = false;
          if (!token) return { data: null, error: null };
          return authRequest('/logout', undefined, token);
        },
      },
      from(table) {
        return new QueryBuilder(table);
      },
      async rpc(fnName, args = {}) {
        const url = `${supabaseUrl}/rest/v1/rpc/${encodeURIComponent(fnName)}`;
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: buildHeaders(),
            body: JSON.stringify(args),
          });
          const text = await res.text();
          const parsed = text ? JSON.parse(text) : null;
          return res.ok
            ? { data: parsed, error: null }
            : { data: null, error: parsed || new Error(res.statusText) };
        } catch (err) {
          return { data: null, error: err };
        }
      },
    }
  : null;
