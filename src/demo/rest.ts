import { addRow, LINKS, ONE_TO_ONE, removeRows, save, tables, visibleRows, type Row } from './tables';
import { inCurrentLanguage } from './text';

// A small stand-in for the database's REST address. It understands the part of
// the query language this app uses: joins, filters, order, range and counts.

// ─── Reading "select" ────────────────────────────────────────────────────────

interface Field {
  name: string;
  alias: string;
  hint: string | null;
  inner: Field[] | null;
}

/** Splits on commas that are not inside brackets or quotes. */
function splitTop(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quoted = false;
  let current = '';
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    if (!quoted && ch === '(') depth++;
    if (!quoted && ch === ')') depth--;
    if (ch === ',' && depth === 0 && !quoted) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function parseSelect(select: string): Field[] {
  return splitTop(select.replace(/\s+/g, '')).map((part) => {
    const open = part.indexOf('(');
    const head = open === -1 ? part : part.slice(0, open);
    const inner = open === -1 ? null : parseSelect(part.slice(open + 1, part.lastIndexOf(')')));
    const [alias, target] = head.includes(':') ? head.split(':') : [null, head];
    const [name, hint = null] = target.split('!');
    return { name, alias: alias ?? name, hint, inner };
  });
}

// ─── Joins ───────────────────────────────────────────────────────────────────

/** `courses_teacher_id_fkey` names the column `teacher_id` of `courses`. */
const columnFromHint = (hint: string | null, table: string) =>
  hint?.endsWith('_fkey') ? hint.slice(table.length + 1, -'_fkey'.length) : null;

function join(table: string, row: Row, field: Field): unknown {
  const inner = field.inner ?? [];
  const links = LINKS[table] ?? {};

  // The row points at one other row.
  const hinted = columnFromHint(field.hint, table);
  const column = hinted ?? (links[field.name] ? field.name : Object.keys(links).find((c) => links[c] === field.name));
  if (column) {
    const parent = links[column];
    const found = (tables[parent] ?? []).find((r) => r.id === row[column]);
    return found ? project(parent, found, inner) : null;
  }

  // Other rows point back at this one.
  const back = LINKS[field.name] ?? {};
  const backColumn = Object.keys(back).find((c) => back[c] === table);
  if (!backColumn) return null;
  const children = visibleRows(field.name).filter((r) => r[backColumn] === row.id);
  if (ONE_TO_ONE.has(field.name)) return children[0] ? project(field.name, children[0], inner) : null;
  if (inner.length === 1 && inner[0].name === 'count') return [{ count: children.length }];
  return children.map((r) => project(field.name, r, inner));
}

function project(table: string, row: Row, fields: Field[]): Row {
  const out: Row = {};
  for (const field of fields) {
    if (field.name === '*') Object.assign(out, row);
    else if (field.inner) out[field.alias] = join(table, row, field);
    else out[field.alias] = row[field.name] ?? null;
  }
  return out;
}

// ─── Filters ─────────────────────────────────────────────────────────────────

const unquote = (v: string) => v.replace(/^"(.*)"$/, '$1');
const list = (v: string) => splitTop(v.replace(/^[({]|[)}]$/g, '')).map(unquote);
const asText = (v: unknown) => String(v ?? '');

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' || typeof b === 'number') return Number(a) - Number(b);
  const [x, y] = [asText(a), asText(b)];
  if (/^\d{4}-\d\d-\d\dT/.test(x)) return Date.parse(x) - Date.parse(y);
  return x.localeCompare(y);
}

function like(value: unknown, pattern: string, flags: string): boolean {
  const source = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*').replace(/_/g, '.');
  return new RegExp(`^${source}$`, `s${flags}`).test(asText(value));
}

function matches(row: Row, column: string, condition: string): boolean {
  if (condition.startsWith('not.')) return !matches(row, column, condition.slice(4));
  const dot = condition.indexOf('.');
  const operator = condition.slice(0, dot);
  const wanted = condition.slice(dot + 1);
  const value = inCurrentLanguage(row[column]);

  if (operator === 'is') return wanted === 'null' ? value == null : asText(value) === wanted;
  if (operator === 'neq') return value != null && asText(value) !== unquote(wanted);
  if (value == null) return false;
  switch (operator) {
    case 'eq': return asText(value) === unquote(wanted);
    case 'gt': return compare(value, wanted) > 0;
    case 'gte': return compare(value, wanted) >= 0;
    case 'lt': return compare(value, wanted) < 0;
    case 'lte': return compare(value, wanted) <= 0;
    case 'like': return like(value, wanted, '');
    case 'ilike': return like(value, wanted, 'i');
    case 'in': return list(wanted).includes(asText(value));
    case 'ov': return list(wanted).some((v) => (value as unknown[]).includes(v));
    case 'cs': return list(wanted).every((v) => (value as unknown[]).includes(v));
    default:
      console.warn(`Demo: filter "${operator}" is not covered`);
      return true;
  }
}

/** One branch of an `or=(...)` list, such as `full_name.ilike.%a%`. */
function matchesBranch(row: Row, branch: string): boolean {
  const dot = branch.indexOf('.');
  return matches(row, branch.slice(0, dot), branch.slice(dot + 1));
}

const NOT_FILTERS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);

function filterRows(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows;
  for (const [key, value] of params) {
    if (NOT_FILTERS.has(key)) continue;
    if (key === 'or') {
      const branches = splitTop(value.slice(1, -1));
      out = out.filter((r) => branches.some((b) => matchesBranch(r, b)));
    } else {
      out = out.filter((r) => matches(r, key, value));
    }
  }
  return out;
}

function sortRows(rows: Row[], order: string | null): Row[] {
  if (!order) return rows;
  const keys = order.split(',').map((part) => {
    const [column, ...rest] = part.split('.');
    return { column, sign: rest.includes('desc') ? -1 : 1 };
  });
  return [...rows].sort((a, b) => {
    for (const { column, sign } of keys) {
      const [x, y] = [inCurrentLanguage(a[column]), inCurrentLanguage(b[column])];
      if (x == null || y == null) {
        if (x !== y) return x == null ? 1 : -1;
        continue;
      }
      const result = compare(x, y);
      if (result !== 0) return result * sign;
    }
    return 0;
  });
}

// ─── Answering ───────────────────────────────────────────────────────────────

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

const failure = (status: number, code: string, message: string) =>
  json({ code, message, details: null, hint: null }, status);

function reply(table: string, rows: Row[], request: DemoRequest, status = 200): Response {
  const { params, headers, method } = request;
  const total = rows.length;
  const offset = Number(params.get('offset') ?? 0);
  const limit = Number(params.get('limit') ?? Infinity);
  const page = sortRows(rows, params.get('order')).slice(offset, offset + limit);
  const range = { 'content-range': `${page.length ? `${offset}-${offset + page.length - 1}` : '*'}/${total}` };
  if (method === 'HEAD') return new Response(null, { status, headers: range });

  const fields = parseSelect(params.get('select') ?? '*');
  const data = page.map((r) => inCurrentLanguage(project(table, r, fields)));
  if (headers.get('accept')?.includes('vnd.pgrst.object')) {
    if (data.length !== 1) {
      return json(
        { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${data.length} rows`, hint: null },
        406,
      );
    }
    return json(data[0], status, range);
  }
  return json(data, status, range);
}

export interface DemoRequest {
  method: string;
  path: string;
  params: URLSearchParams;
  headers: Headers;
  body: unknown;
}

function insert(table: string, request: DemoRequest): Response {
  const incoming = (Array.isArray(request.body) ? request.body : [request.body]) as Row[];
  const merge = request.headers.get('prefer')?.includes('resolution=merge-duplicates');
  const conflictColumns = request.params.get('on_conflict')?.split(',') ?? ['id'];
  const written: Row[] = [];

  for (const values of incoming) {
    const rows = tables[table] ?? [];
    const taken = merge && rows.find((r) => conflictColumns.every((c) => r[c] === values[c]));
    if (taken) {
      written.push(Object.assign(taken, values));
      continue;
    }
    if (table === 'submissions' && rows.some((r) => r.exam_id === values.exam_id && r.student_id === values.student_id)) {
      return failure(409, '23505', 'duplicate key value violates unique constraint');
    }
    written.push(addRow(table, values));
  }
  save();
  return answerWrite(table, written, request, 201);
}

function answerWrite(table: string, rows: Row[], request: DemoRequest, status: number): Response {
  if (!request.headers.get('prefer')?.includes('return=representation')) return new Response(null, { status: status === 201 ? 201 : 204 });
  return reply(table, rows, request, status);
}

/**
 * A chosen option arrives as plain text in one language. It is stored as the
 * option itself, so the review page still matches after a language switch.
 */
function keepBothLanguages(values: Row): Row {
  if (!values.answers) return values;
  const answers = Object.entries(values.answers as Row).map(([id, given]) => {
    const options = tables.questions.find((q) => String(q.id) === id)?.options;
    const option = Array.isArray(options) ? options.find((o) => inCurrentLanguage(o) === given) : undefined;
    return [id, option ?? given];
  });
  return { ...values, answers: Object.fromEntries(answers) };
}

export function answerRest(request: DemoRequest): Response {
  const table = request.path;
  if (table.startsWith('rpc/')) return json([]);
  if (!tables[table] && !LINKS[table]) console.warn(`Demo: no data for "${table}"`);

  if (request.method === 'POST') return insert(table, request);

  const rows = filterRows(visibleRows(table), request.params);
  if (request.method === 'PATCH') {
    const values = keepBothLanguages(request.body as Row);
    rows.forEach((r) => Object.assign(r, values));
    save();
    return answerWrite(table, rows, request, 200);
  }
  if (request.method === 'DELETE') {
    const response = answerWrite(table, rows, request, 200);
    removeRows(table, rows);
    save();
    return response;
  }
  return reply(table, rows, request);
}
