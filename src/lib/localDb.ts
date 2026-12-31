/**
 * Local-device persistence adapter matching the Supabase client query subset
 * used across MY 2027 so the desktop widget and planner work instantaneously
 * on this PC with zero login wall, while preserving strict real-data-only rules.
 */

type Row = Record<string, unknown>;

const DB_PREFIX = 'my2027_db_';
const MEDIA_PREFIX = 'my2027_media_';

const UNIQUE_KEYS: Record<string, string[]> = {
  profiles: ['user_id'],
  user_settings: ['user_id'],
  yearbook_notes: ['user_id'],
  daily_logs: ['user_id', 'day_date'],
  monthly_plans: ['user_id', 'month_number'],
  weekly_plans: ['user_id', 'week_start_date'],
  personal_dev_ratings: ['user_id', 'month_number'],
};

function readTable(table: string): Row[] {
  try {
    const raw = localStorage.getItem(`${DB_PREFIX}${table}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Row[]) : [];
  } catch {
    return [];
  }
}

function writeTable(table: string, rows: Row[]): void {
  localStorage.setItem(`${DB_PREFIX}${table}`, JSON.stringify(rows));
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function withDefaults(table: string, row: Row): Row {
  const nowIso = new Date().toISOString();
  const copy: Row = { ...row };
  if (!copy.id && table !== 'profiles' && table !== 'user_settings' && table !== 'yearbook_notes') {
    copy.id = makeUuid();
  }
  if (!copy.created_at) copy.created_at = nowIso;
  copy.updated_at = nowIso;

  if (table === 'daily_logs') {
    if (copy.what_i_did === undefined) copy.what_i_did = '';
    if (copy.learned === undefined) copy.learned = '';
    if (copy.mood === undefined) copy.mood = '';
    if (copy.energy === undefined) copy.energy = null;
    if (copy.one_win === undefined) copy.one_win = '';
    if (copy.tomorrow_top3 === undefined) copy.tomorrow_top3 = [];
    if (copy.water_ml === undefined) copy.water_ml = 0;
    if (copy.am_skincare === undefined) {
      copy.am_skincare = { cleanse: false, moisturise: false, sunscreen: false, custom: [] };
    }
    if (copy.pm_skincare === undefined) {
      copy.pm_skincare = { cleanse: false, moisturise: false, custom: [] };
    }
    if (copy.study_minutes === undefined) copy.study_minutes = 0;
    if (copy.habits === undefined) copy.habits = [];
    if (copy.photo_paths === undefined) copy.photo_paths = [];
    if (copy.sleep_hours === undefined) copy.sleep_hours = null;
  }

  if (table === 'journal_entries') {
    if (copy.tags === undefined) copy.tags = [];
    if (copy.photo_paths === undefined) copy.photo_paths = [];
    if (copy.tomorrow_top3 === undefined) copy.tomorrow_top3 = [];
  }

  if (table === 'user_settings') {
    if (copy.widget_prefs === undefined) {
      copy.widget_prefs = {
        alwaysOnTop: true,
        launchAtStartup: true,
        x: null,
        y: null,
        width: 460,
        height: 700,
      };
    }
  }

  if (table === 'reading_books') {
    if (copy.reflection_note === undefined) copy.reflection_note = '';
  }

  return copy;
}

type FilterFn = (row: Row) => boolean;

interface QueryResult<T = Row[]> {
  data: T | null;
  error: { message: string; code?: string } | null;
  count: number | null;
}

class LocalQueryBuilder implements PromiseLike<QueryResult<any>> {
  private table: string;
  private op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: Row | Row[] | null = null;
  private onConflictCols: string[] | null = null;
  private filters: FilterFn[] = [];
  private orders: Array<{ column: string; ascending: boolean }> = [];
  private limitCount: number | null = null;
  private headOnly = false;
  private wantCount = false;
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none';

  constructor(table: string) {
    this.table = table;
  }

  select(_columns = '*', options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }): this {
    if (options?.count) this.wantCount = true;
    if (options?.head) this.headOnly = true;
    return this;
  }

  insert(values: Row | Row[]): this {
    this.op = 'insert';
    this.payload = values;
    return this;
  }

  update(values: Row): this {
    this.op = 'update';
    this.payload = values;
    return this;
  }

  upsert(values: Row | Row[], options?: { onConflict?: string }): this {
    this.op = 'upsert';
    this.payload = values;
    if (options?.onConflict) {
      this.onConflictCols = options.onConflict.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return this;
  }

  delete(): this {
    this.op = 'delete';
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: unknown[]): this {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }

  gte(column: string, value: string | number): this {
    this.filters.push((row) => {
      const v = row[column];
      return v !== null && v !== undefined && String(v) >= String(value);
    });
    return this;
  }

  lte(column: string, value: string | number): this {
    this.filters.push((row) => {
      const v = row[column];
      return v !== null && v !== undefined && String(v) <= String(value);
    });
    return this;
  }

  or(expr: string): this {
    const clauses = expr
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const dotIdx = part.indexOf('.');
        const secondDot = part.indexOf('.', dotIdx + 1);
        if (dotIdx === -1 || secondDot === -1) return null;
        const col = part.slice(0, dotIdx);
        const op = part.slice(dotIdx + 1, secondDot);
        const val = part.slice(secondDot + 1);
        return { col, op, val };
      })
      .filter((c): c is { col: string; op: string; val: string } => c !== null);

    this.filters.push((row) =>
      clauses.some((c) => {
        if (c.op === 'eq') return String(row[c.col] ?? '') === c.val;
        return false;
      })
    );
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    this.orders.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  limit(n: number): this {
    this.limitCount = n;
    return this;
  }

  single(): this {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle(): this {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private matches(row: Row): boolean {
    return this.filters.every((fn) => fn(row));
  }

  private applyOrders(rows: Row[]): Row[] {
    if (this.orders.length === 0) return rows;
    return [...rows].sort((a, b) => {
      for (const ord of this.orders) {
        const av = a[ord.column];
        const bv = b[ord.column];
        if (av === bv) continue;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
        if (cmp !== 0) return ord.ascending ? cmp : -cmp;
      }
      return 0;
    });
  }

  private execute(): QueryResult<any> {
    let rows = readTable(this.table);
    let resultRows: Row[] = [];

    if (this.op === 'select') {
      resultRows = this.applyOrders(rows.filter((r) => this.matches(r)));
      const count = this.wantCount ? resultRows.length : null;
      if (this.limitCount !== null) resultRows = resultRows.slice(0, this.limitCount);
      if (this.headOnly) {
        return { data: null, error: null, count: count ?? resultRows.length };
      }
      if (this.singleMode === 'single') {
        if (resultRows.length === 0) {
          return { data: null, error: { message: 'Row not found' }, count };
        }
        return { data: resultRows[0], error: null, count };
      }
      if (this.singleMode === 'maybeSingle') {
        return { data: resultRows[0] ?? null, error: null, count };
      }
      return { data: resultRows, error: null, count };
    }

    if (this.op === 'insert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      const inserted = items.map((item) => withDefaults(this.table, item));
      rows = [...rows, ...inserted];
      writeTable(this.table, rows);
      resultRows = inserted;
    } else if (this.op === 'update') {
      const patch = (this.payload as Row) ?? {};
      const cleanPatch: Row = {};
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) cleanPatch[k] = v;
      }
      rows = rows.map((r) => {
        if (!this.matches(r)) return r;
        const updated = { ...r, ...cleanPatch, updated_at: new Date().toISOString() };
        resultRows.push(updated);
        return updated;
      });
      writeTable(this.table, rows);
    } else if (this.op === 'upsert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      const keyCols = this.onConflictCols ?? UNIQUE_KEYS[this.table] ?? ['id'];
      for (const item of items) {
        const cleanItem: Row = {};
        for (const [k, v] of Object.entries(item)) {
          if (v !== undefined) cleanItem[k] = v;
        }
        const matchIdx = rows.findIndex((existing) =>
          keyCols.every(
            (col) =>
              cleanItem[col] !== undefined &&
              existing[col] !== undefined &&
              existing[col] === cleanItem[col]
          )
        );
        if (matchIdx >= 0) {
          const merged = {
            ...rows[matchIdx],
            ...cleanItem,
            updated_at: new Date().toISOString(),
          };
          rows[matchIdx] = merged;
          resultRows.push(merged);
        } else {
          const created = withDefaults(this.table, cleanItem);
          rows.push(created);
          resultRows.push(created);
        }
      }
      writeTable(this.table, rows);
    } else if (this.op === 'delete') {
      const remaining: Row[] = [];
      for (const r of rows) {
        if (this.matches(r)) resultRows.push(r);
        else remaining.push(r);
      }
      writeTable(this.table, remaining);
    }

    if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
      return { data: resultRows[0] ?? null, error: null, count: resultRows.length };
    }
    return { data: resultRows, error: null, count: resultRows.length };
  }

  then<TResult1 = QueryResult<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export const localDbClient = {
  from(table: string) {
    return new LocalQueryBuilder(table);
  },
  storage: {
    from(_bucket: string) {
      return {
        async upload(path: string, file: File): Promise<{ error: { message: string } | null }> {
          try {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error('Could not read file.'));
              reader.readAsDataURL(file);
            });
            localStorage.setItem(`${MEDIA_PREFIX}${path}`, dataUrl);
            return { error: null };
          } catch (err) {
            return { error: { message: err instanceof Error ? err.message : 'Upload failed' } };
          }
        },
        async createSignedUrl(
          path: string
        ): Promise<{ data: { signedUrl: string } | null; error: { message: string } | null }> {
          const val = localStorage.getItem(`${MEDIA_PREFIX}${path}`);
          if (!val) return { data: null, error: { message: 'Not found' } };
          return { data: { signedUrl: val }, error: null };
        },
      };
    },
  },
};
