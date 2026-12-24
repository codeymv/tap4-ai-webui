import type { D1DatabaseClient } from '../../db/d1';

type Row = Record<string, unknown>;

type SubmitRow = {
  created_at: string;
  email: string | null;
  id: number;
  is_feature: number;
  name: string | null;
  status: number;
  url: string | null;
  user_id: number | null;
};

type UserRow = {
  avatar_url: string | null;
  created_at: string;
  display_name: string | null;
  email: string | null;
  id: number;
  last_sign_in_at: string;
  subject_hash: string;
};

type RequestRow = {
  binding_hash: string;
  destination: string;
  expires: number;
  flow: 'oauth' | 'one-tap';
  state_hash: string;
};

type SessionRow = {
  created_at: string;
  expires: number;
  token_hash: string;
  user_id: number;
};

/**
 * Small in-memory D1 adapter for auth unit tests. It implements only the SQL statements
 * used by lib/auth/db.ts so tests can run on Node 20 without native SQLite bindings.
 */
export default function createAuthTestDatabase() {
  const users = new Map<number, UserRow>();
  const requests = new Map<string, RequestRow>();
  const sessions = new Map<string, SessionRow>();
  const rates = new Map<string, { expires: number; hits: number }>();
  const submissions: SubmitRow[] = [];
  const queries: Array<{ query: string; values: unknown[] }> = [];
  let nextUserId = 1;
  let nextSubmissionId = 1;

  class Statement {
    values: unknown[] = [];

    constructor(readonly query: string) {}

    bind(...values: unknown[]) {
      this.values = values;
      return this;
    }

    execute(): Row[] {
      queries.push({ query: this.query, values: this.values });
      const q = this.query;
      const v = this.values;

      if (q.startsWith('DELETE FROM auth_login_rate')) {
        const now = Number(v[0]);
        Array.from(rates.entries()).forEach(([bucket, row]) => {
          if (row.expires <= now) rates.delete(bucket);
        });
        return [];
      }
      if (q.startsWith('INSERT INTO auth_login_rate')) {
        const bucket = String(v[0]);
        const expires = Number(v[1]);
        rates.set(bucket, { expires, hits: Math.min((rates.get(bucket)?.hits || 0) + 1, 31) });
        return [];
      }
      if (q.startsWith('SELECT hits FROM auth_login_rate')) {
        const bucket = String(v[0]);
        const row = rates.get(bucket);
        return row && row.expires > Number(v[1]) ? [{ hits: row.hits }] : [];
      }
      if (q.startsWith('DELETE FROM auth_oauth_requests WHERE expires')) {
        const now = Number(v[0]);
        Array.from(requests.entries()).forEach(([hash, row]) => {
          if (row.expires <= now) requests.delete(hash);
        });
        return [];
      }
      if (q.startsWith('INSERT INTO auth_oauth_requests')) {
        requests.set(String(v[0]), {
          binding_hash: String(v[1]),
          destination: String(v[3]),
          expires: Number(v[4]),
          flow: v[2] as 'oauth' | 'one-tap',
          state_hash: String(v[0]),
        });
        return [];
      }
      if (/^DELETE FROM auth_oauth_requests\s+WHERE state_hash/.test(q)) {
        const hash = String(v[0]);
        const row = requests.get(hash);
        if (row && row.binding_hash === v[1] && row.flow === v[2] && row.expires > Number(v[3])) {
          requests.delete(hash);
          return [{ destination: row.destination, flow: row.flow }];
        }
        return [];
      }
      if (q.startsWith('SELECT id FROM auth_users WHERE subject_hash')) {
        const user = Array.from(users.values()).find((row) => row.subject_hash === v[0]);
        return user ? [{ id: user.id }] : [];
      }
      if (q.startsWith('UPDATE auth_users SET')) {
        const user = users.get(Number(v[4]));
        if (!user) return [];
        user.email = v[0] as string | null;
        user.display_name = v[1] as string | null;
        user.avatar_url = v[2] as string | null;
        user.last_sign_in_at = String(v[3]);
        return [];
      }
      if (q.startsWith('INSERT OR IGNORE INTO auth_users')) {
        const subjectHash = String(v[0]);
        if (!Array.from(users.values()).some((row) => row.subject_hash === subjectHash)) {
          const id = nextUserId;
          nextUserId += 1;
          users.set(id, {
            avatar_url: v[3] as string | null,
            created_at: String(v[4]),
            display_name: v[2] as string | null,
            email: v[1] as string | null,
            id,
            last_sign_in_at: String(v[5]),
            subject_hash: subjectHash,
          });
        }
        return [];
      }
      if (q.startsWith('INSERT INTO auth_sessions')) {
        sessions.set(String(v[0]), {
          created_at: String(v[3]),
          expires: Number(v[2]),
          token_hash: String(v[0]),
          user_id: Number(v[1]),
        });
        return [];
      }
      if (q === 'DELETE FROM auth_sessions WHERE expires <= ?') {
        const now = Number(v[0]);
        Array.from(sessions.entries()).forEach(([hash, row]) => {
          if (row.expires <= now) sessions.delete(hash);
        });
        return [];
      }
      if (q === 'DELETE FROM auth_sessions WHERE token_hash = ?') {
        sessions.delete(String(v[0]));
        return [];
      }
      if (q.startsWith('SELECT u.id, u.subject_hash')) {
        const session = sessions.get(String(v[0]));
        if (!session || session.expires <= Number(v[1])) return [];
        const user = users.get(session.user_id);
        if (!user) return [];
        return [
          {
            avatar_url: user.avatar_url,
            display_name: user.display_name,
            email: user.email,
            id: user.id,
            subject_hash: user.subject_hash,
          },
        ];
      }
      if (q.startsWith('SELECT id, name, url, email, status, is_feature, created_at FROM submit')) {
        return submissions
          .filter((row) => row.user_id === v[0])
          .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
          .slice(0, Number(v[1]));
      }
      if (q.startsWith('INSERT INTO submit')) {
        submissions.push({
          created_at: new Date().toISOString(),
          email: v[0] as string | null,
          id: nextSubmissionId,
          is_feature: 0,
          name: v[1] as string | null,
          status: 0,
          url: v[2] as string | null,
          user_id: (v[3] as number | null) ?? null,
        });
        nextSubmissionId += 1;
        return [];
      }
      throw new Error(`Unsupported test query: ${q}`);
    }

    async all<T>() {
      return { results: this.execute() as T[] };
    }

    async first<T>() {
      return (this.execute()[0] as T | undefined) || null;
    }

    async run() {
      this.execute();
      return { meta: { changes: 1 }, success: true };
    }
  }

  const database = {
    prepare: (query: string) => new Statement(query),
    batch: async (statements: Statement[]) => {
      const results = statements.map((statement) => {
        statement.execute();
        return { meta: { changes: 1 }, results: [], success: true };
      });
      return results;
    },
  } as unknown as D1DatabaseClient;

  return { database, queries, rates, requests, sessions, submissions, users };
}
