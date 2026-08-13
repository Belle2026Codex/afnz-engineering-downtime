const assets = __STATIC_ASSETS__;
const masterSeeds = __MASTER_SEEDS__;
const roles = ['Operator', 'Supervisor', 'Engineering', 'Engineering Manager', 'CEO', 'System Administrator'];
const earlyStatuses = ['Draft', 'Submitted for Supervisor Approval', 'Returned for Clarification'];
const engineeringStatuses = ['Engineering Investigation', 'AI Analysis', 'RCA In Progress', 'RCA'];

const json = (value, status = 200, extra = {}) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const now = () => new Date().toISOString();
const parse = (text, fallback) => { try { return JSON.parse(text); } catch { return fallback; } };
const fullName = (request) => {
  const encoded = request.headers.get('oai-authenticated-user-full-name') || request.headers.get('oai-authenticated-user-name');
  if (!encoded) return request.headers.get('oai-authenticated-user-email') || 'Authenticated User';
  try { return decodeURIComponent(encoded); } catch { return encoded; }
};
const identity = (request) => {
  const email = (request.headers.get('oai-authenticated-user-email') || '').toLowerCase();
  return { id: request.headers.get('oai-authenticated-user-id') || email, email, name: fullName(request) };
};

async function schema(db) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS app_users (user_id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS counters (kind TEXT NOT NULL, year INTEGER NOT NULL, value INTEGER NOT NULL, PRIMARY KEY(kind, year))`,
    `CREATE TABLE IF NOT EXISTS downtime_records (reference TEXT PRIMARY KEY, status TEXT NOT NULL, department TEXT, machine TEXT, data_json TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, created_by_id TEXT NOT NULL, created_by_email TEXT NOT NULL, created_at TEXT NOT NULL, updated_by_id TEXT NOT NULL, updated_by_email TEXT NOT NULL, updated_at TEXT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_downtime_status ON downtime_records(status)`,
    `CREATE INDEX IF NOT EXISTS idx_downtime_department ON downtime_records(department)`,
    `CREATE INDEX IF NOT EXISTS idx_downtime_updated ON downtime_records(updated_at DESC)`,
    `CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS audit_events (id INTEGER PRIMARY KEY AUTOINCREMENT, downtime_reference TEXT NOT NULL, user_id TEXT NOT NULL, user_email TEXT NOT NULL, user_name TEXT NOT NULL, user_role TEXT NOT NULL, action TEXT NOT NULL, field_changed TEXT, old_value TEXT, new_value TEXT, note TEXT, created_at TEXT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_audit_reference ON audit_events(downtime_reference, created_at)`,
    `CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, downtime_reference TEXT NOT NULL, body TEXT NOT NULL, created_by_id TEXT NOT NULL, created_by_name TEXT NOT NULL, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS attachments (id TEXT PRIMARY KEY, downtime_reference TEXT NOT NULL, file_name TEXT NOT NULL, content_type TEXT, object_key TEXT, uploaded_by_id TEXT NOT NULL, uploaded_at TEXT NOT NULL)`
    ,`CREATE TABLE IF NOT EXISTS operating_hours (operation_date TEXT NOT NULL, department TEXT NOT NULL, hours REAL NOT NULL, note TEXT, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(operation_date,department))`
    ,`CREATE TABLE IF NOT EXISTS operating_hours_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, operation_date TEXT NOT NULL, department TEXT NOT NULL, previous_hours REAL, new_hours REAL NOT NULL, changed_by TEXT NOT NULL, changed_at TEXT NOT NULL, reason TEXT)`
  ];
  for (const statement of statements) await db.prepare(statement).run();
  for (const [key, value] of Object.entries(masterSeeds)) {
    await db.prepare(`INSERT OR IGNORE INTO app_state(key,value_json,version,updated_at) VALUES(?,?,1,?)`).bind(key, JSON.stringify(value), now()).run();
  }
}

async function userFor(request, env) {
  const who = identity(request);
  if (!who.id || !who.email) {
    return { id: 'anonymous-operator', email: '', name: 'Plant Operator', role: 'Operator', active: true, anonymous: true };
  }
  let row = await env.DB.prepare(`SELECT * FROM app_users WHERE user_id=? OR email=?`).bind(who.id, who.email).first();
  const bootstrap = String(env.BOOTSTRAP_ADMIN_EMAILS || '').toLowerCase().split(',').map((item) => item.trim()).filter(Boolean);
  if (!row && bootstrap.includes(who.email)) {
    const timestamp = now();
    await env.DB.prepare(`INSERT INTO app_users(user_id,email,display_name,role,active,created_at,updated_at) VALUES(?,?,?,?,1,?,?)`).bind(who.id, who.email, who.name, 'System Administrator', timestamp, timestamp).run();
    row = await env.DB.prepare(`SELECT * FROM app_users WHERE user_id=?`).bind(who.id).first();
  }
  if (!row || !row.active) return { id: 'anonymous-operator', email: '', name: 'Plant Operator', role: 'Operator', active: true, anonymous: true };
  return { id: row.user_id, email: row.email, name: row.display_name, role: row.role, active: Boolean(row.active) };
}

async function nextReference(db, kind, dateValue) {
  const parsedDate = new Date(dateValue || Date.now());
  const year = Number.isNaN(parsedDate.getTime()) ? new Date().getUTCFullYear() : parsedDate.getUTCFullYear();
  const result = await db.prepare(`INSERT INTO counters(kind,year,value) VALUES(?,?,1) ON CONFLICT(kind,year) DO UPDATE SET value=value+1 RETURNING value`).bind(kind, year).first();
  return `AFNZ-${kind}-${year}-${String(result.value).padStart(4, '0')}`;
}

async function audit(db, reference, user, action, field = '', oldValue = '', newValue = '', note = '') {
  await db.prepare(`INSERT INTO audit_events(downtime_reference,user_id,user_email,user_name,user_role,action,field_changed,old_value,new_value,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(reference, user.id, user.email, user.name, user.role, action, field, String(oldValue ?? ''), String(newValue ?? ''), String(note || ''), now()).run();
}

async function auditFor(db, reference) {
  const { results } = await db.prepare(`SELECT id, action, field_changed, old_value, new_value, note, user_name, user_role, created_at FROM audit_events WHERE downtime_reference=? ORDER BY created_at ASC, id ASC`).bind(reference).all();
  return results.map((row) => ({ id: row.id, action: row.action, field: row.field_changed, previousValue: row.old_value, newValue: row.new_value, reason: row.note, notes: row.note, editedBy: row.user_name, userRole: row.user_role, dateTime: row.created_at }));
}

async function hydrateRecord(db, row) {
  const record = parse(row.data_json, {});
  const attachments = (await db.prepare(`SELECT id,file_name AS name,content_type AS type,uploaded_at AS uploadedAt FROM attachments WHERE downtime_reference=? ORDER BY uploaded_at`).bind(row.reference).all()).results;
  return { ...record, downtimeReference: row.reference, workflowStatus: row.status, version: row.version, createdBy: record.createdBy || row.created_by_email, createdAt: row.created_at, lastUpdatedBy: record.lastUpdatedBy || row.updated_by_email, lastUpdatedAt: row.updated_at, attachments, changeHistory: await auditFor(db, row.reference) };
}

function mayCreate(user) { return ['Operator', 'Supervisor', 'Engineering Manager', 'System Administrator'].includes(user.role); }
function mayEdit(user, row, record) {
  if (String(row.status).startsWith('Closed')) return false;
  if (user.anonymous) return earlyStatuses.includes(row.status);
  if (earlyStatuses.includes(row.status)) return user.role === 'System Administrator' || user.role === 'Supervisor' || (user.role === 'Operator' && (row.created_by_id === user.id || record.reporterName === user.name));
  if (engineeringStatuses.includes(row.status)) return ['Engineering', 'Engineering Manager', 'System Administrator'].includes(user.role);
  return false;
}

function changedFields(oldRecord, newRecord) {
  const ignored = new Set(['changeHistory', 'version', 'createdBy', 'createdAt', 'lastUpdatedBy', 'lastUpdatedAt', 'downtimeReference']);
  const keys = new Set([...Object.keys(oldRecord), ...Object.keys(newRecord)]);
  return [...keys].filter((key) => !ignored.has(key) && JSON.stringify(oldRecord[key] ?? '') !== JSON.stringify(newRecord[key] ?? ''));
}

async function apiHandler(request, env, user, url) {
  if (url.pathname === '/api/bootstrap' && request.method === 'GET') {
    const { results: rows } = await env.DB.prepare(`SELECT * FROM downtime_records ORDER BY updated_at DESC`).all();
    const records = [];
    for (const row of rows) records.push(await hydrateRecord(env.DB, row));
    const { results: stateRows } = await env.DB.prepare(`SELECT key,value_json FROM app_state`).all();
    const state = Object.fromEntries(stateRows.map((row) => [row.key, parse(row.value_json, [])]));
    const users = user.role === 'System Administrator' ? (await env.DB.prepare(`SELECT user_id AS id,email,display_name AS name,role,active FROM app_users ORDER BY display_name`).all()).results.map((item) => ({ ...item, active: Boolean(item.active) })) : [];
    const dailyOperatingHours = (await env.DB.prepare(`SELECT operation_date AS date,department,hours,note,updated_by AS updatedBy,updated_at AS updatedAt FROM operating_hours ORDER BY operation_date DESC,department`).all()).results;
    const dailyOperatingHoursHistory = ['Supervisor', 'Engineering Manager', 'System Administrator'].includes(user.role) ? (await env.DB.prepare(`SELECT operation_date AS date,department,previous_hours AS previousHours,new_hours AS newHours,changed_by AS changedBy,changed_at AS changedAt,reason FROM operating_hours_audit ORDER BY changed_at DESC`).all()).results : [];
    const deletedRecords = user.role === 'System Administrator' ? records.filter((record) => record.deletedAt) : [];
    return json({ ...state, downtimeRecords: records.filter((record) => !record.deletedAt), deletedRecords, dailyOperatingHours, dailyOperatingHoursHistory, users, currentUser: user });
  }

  if (url.pathname === '/api/operating-hours' && request.method === 'PUT') {
    if (!['Supervisor', 'Engineering Manager', 'System Administrator'].includes(user.role)) return json({ error: 'Supervisor, Engineering Manager, or System Administrator access required.' }, 403);
    const body = await request.json();
    const date = String(body.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(body.entries)) return json({ error: 'A valid date and department entries are required.' }, 400);
    for (const entry of body.entries) {
      if (!['Production','Packing','Treats','Meats'].includes(entry.department) || Number(entry.hours) < 0 || Number(entry.hours) > 24) return json({ error: 'Scheduled hours must be between 0 and 24.' }, 400);
      const previous = await env.DB.prepare(`SELECT hours FROM operating_hours WHERE operation_date=? AND department=?`).bind(date, entry.department).first();
      if (previous && Number(previous.hours) !== Number(entry.hours) && !String(body.reason || '').trim()) return json({ error: 'Reason for Change is required when editing saved hours.' }, 400);
      await env.DB.prepare(`INSERT INTO operating_hours(operation_date,department,hours,note,updated_by,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(operation_date,department) DO UPDATE SET hours=excluded.hours,note=excluded.note,updated_by=excluded.updated_by,updated_at=excluded.updated_at`).bind(date, entry.department, Number(entry.hours), String(entry.note || ''), user.name, now()).run();
      if (previous && Number(previous.hours) !== Number(entry.hours)) await env.DB.prepare(`INSERT INTO operating_hours_audit(operation_date,department,previous_hours,new_hours,changed_by,changed_at,reason) VALUES(?,?,?,?,?,?,?)`).bind(date, entry.department, Number(previous.hours), Number(entry.hours), user.name, now(), String(body.reason || '')).run();
    }
    return json({ ok: true });
  }

  if (url.pathname === '/api/downtime' && request.method === 'POST') {
    if (!mayCreate(user)) return json({ error: 'Your role cannot create downtime records.' }, 403);
    const incoming = await request.json();
    const reference = await nextReference(env.DB, 'DT', incoming.startDateTime || incoming.downtimeDate);
    const timestamp = now();
    const actor = user.anonymous
      ? { ...user, id: `employee:${String(incoming.reporterName || 'unassigned').toLowerCase()}`, name: incoming.reporterName || 'Unassigned Operator' }
      : user;
    const record = { ...incoming, downtimeReference: reference, workflowStatus: incoming.workflowStatus || 'Draft', createdBy: actor.name, createdAt: timestamp, lastUpdatedBy: actor.name, lastUpdatedAt: timestamp };
    delete record.changeHistory;
    await env.DB.prepare(`INSERT INTO downtime_records(reference,status,department,machine,data_json,version,created_by_id,created_by_email,created_at,updated_by_id,updated_by_email,updated_at) VALUES(?,?,?,?,?,1,?,?,?,?,?,?)`)
      .bind(reference, record.workflowStatus, record.department || '', record.machine || record.parentEquipment || '', JSON.stringify(record), actor.id, actor.email, timestamp, actor.id, actor.email, timestamp).run();
    await audit(env.DB, reference, actor, 'Created Downtime', '', '', record.workflowStatus, record.auditNote || '');
    return json({ record: await hydrateRecord(env.DB, await env.DB.prepare(`SELECT * FROM downtime_records WHERE reference=?`).bind(reference).first()) }, 201);
  }

  const downtimeMatch = url.pathname.match(/^\/api\/downtime\/([^/]+)$/);
  if (downtimeMatch && request.method === 'PUT') {
    const reference = decodeURIComponent(downtimeMatch[1]);
    const row = await env.DB.prepare(`SELECT * FROM downtime_records WHERE reference=?`).bind(reference).first();
    if (!row) return json({ error: 'Downtime record not found.' }, 404);
    const oldRecord = parse(row.data_json, {});
    if (!mayEdit(user, row, oldRecord)) return json({ error: 'This record is locked for your role and workflow status.' }, 403);
    const body = await request.json();
    if (body.expectedVersion && Number(body.expectedVersion) !== Number(row.version)) return json({ error: 'This record was updated by another user. Refresh and try again.' }, 409);
    const requested = { ...oldRecord, ...(body.record || {}) };
    delete requested.changeHistory;
    const oldStatus = row.status;
    let newStatus = requested.workflowStatus || oldStatus;
    if (oldStatus === 'Submitted for Supervisor Approval' && newStatus === 'Engineering Investigation' && !['Supervisor', 'System Administrator'].includes(user.role)) return json({ error: 'Only a Supervisor can approve this record.' }, 403);
    if (newStatus === 'Engineering Investigation' && !requested.investigationReference) requested.investigationReference = await nextReference(env.DB, 'INV', requested.startDateTime);
    if (newStatus === 'RCA In Progress' && String(requested.rcaRequired).toLowerCase() === 'yes' && !requested.rcaReference) requested.rcaReference = await nextReference(env.DB, 'RCA', requested.startDateTime);
    const timestamp = now();
    requested.workflowStatus = newStatus;
    requested.lastUpdatedBy = user.email;
    requested.lastUpdatedAt = timestamp;
    const changes = changedFields(oldRecord, requested);
    const result = await env.DB.prepare(`UPDATE downtime_records SET status=?,department=?,machine=?,data_json=?,version=version+1,updated_by_id=?,updated_by_email=?,updated_at=? WHERE reference=? AND version=?`)
      .bind(newStatus, requested.department || '', requested.machine || requested.parentEquipment || '', JSON.stringify(requested), user.id, user.email, timestamp, reference, row.version).run();
    if (!result.meta.changes) return json({ error: 'This record was updated by another user. Refresh and try again.' }, 409);
    for (const field of changes) await audit(env.DB, reference, user, field === 'workflowStatus' ? 'Status Changed' : 'Field Updated', field, oldRecord[field], requested[field], requested.supervisorCorrectionNote || requested.auditNote || '');
    return json({ record: await hydrateRecord(env.DB, await env.DB.prepare(`SELECT * FROM downtime_records WHERE reference=?`).bind(reference).first()) });
  }

  const attachmentMatch = url.pathname.match(/^\/api\/downtime\/([^/]+)\/attachments$/);
  if (attachmentMatch && request.method === 'POST') {
    const reference = decodeURIComponent(attachmentMatch[1]);
    const row = await env.DB.prepare(`SELECT * FROM downtime_records WHERE reference=?`).bind(reference).first();
    if (!row) return json({ error: 'Downtime record not found.' }, 404);
    if (!mayEdit(user, row, parse(row.data_json, {}))) return json({ error: 'This record is locked for your role.' }, 403);
    const data = await request.formData();
    const file = data.get('file');
    if (!file || typeof file === 'string') return json({ error: 'A file is required.' }, 400);
    if (file.size > 20 * 1024 * 1024) return json({ error: 'Files must be 20 MB or smaller.' }, 413);
    const id = crypto.randomUUID();
    const objectKey = `downtime/${reference}/${id}`;
    await env.FILES.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type || 'application/octet-stream' }, customMetadata: { originalName: file.name } });
    await env.DB.prepare(`INSERT INTO attachments(id,downtime_reference,file_name,content_type,object_key,uploaded_by_id,uploaded_at) VALUES(?,?,?,?,?,?,?)`).bind(id, reference, file.name, file.type || '', objectKey, user.id, now()).run();
    await audit(env.DB, reference, user, 'Attachment Added', 'Attachments', '', file.name, '');
    return json({ id, name: file.name }, 201);
  }

  const deletionMatch = url.pathname.match(/^\/api\/downtime\/([^/]+)\/delete$/);
  if (deletionMatch && request.method === 'POST') {
    if (user.role !== 'System Administrator') return json({ error: 'System Administrator access required.' }, 403);
    const reference = decodeURIComponent(deletionMatch[1]);
    const row = await env.DB.prepare(`SELECT * FROM downtime_records WHERE reference=?`).bind(reference).first();
    if (!row) return json({ error: 'Downtime record not found.' }, 404);
    const { deletionReason } = await request.json();
    if (!String(deletionReason || '').trim()) return json({ error: 'Deletion Reason is required.' }, 400);
    const record = parse(row.data_json, {});
    if (record.deletedAt) return json({ error: 'This record is already deleted.' }, 409);
    const deletedAt = now();
    const updated = { ...record, deletedAt, deletedBy: user.name, deletionReason: String(deletionReason).trim() };
    await env.DB.prepare(`UPDATE downtime_records SET data_json=?,version=version+1,updated_by_id=?,updated_by_email=?,updated_at=? WHERE reference=?`).bind(JSON.stringify(updated), user.id, user.email, deletedAt, reference).run();
    await audit(env.DB, reference, user, 'Record Soft Deleted', 'Deleted', 'Active', 'Deleted', deletionReason);
    return json({ ok: true });
  }

  const attachmentDownload = url.pathname.match(/^\/api\/attachments\/([^/]+)$/);
  if (attachmentDownload && request.method === 'GET') {
    const row = await env.DB.prepare(`SELECT * FROM attachments WHERE id=?`).bind(decodeURIComponent(attachmentDownload[1])).first();
    if (!row) return json({ error: 'Attachment not found.' }, 404);
    const object = await env.FILES.get(row.object_key);
    if (!object) return json({ error: 'Attachment file not found.' }, 404);
    return new Response(object.body, { headers: { 'content-type': row.content_type || 'application/octet-stream', 'content-disposition': `attachment; filename="${row.file_name.replaceAll('"', '')}"` } });
  }

  const masterMatch = url.pathname.match(/^\/api\/master\/([^/]+)$/);
  if (masterMatch && request.method === 'PUT') {
    if (user.role !== 'System Administrator') return json({ error: 'System Administrator access required.' }, 403);
    const key = decodeURIComponent(masterMatch[1]);
    const allowed = ['machineMaster', 'equipmentMaster', 'employeeMaster', 'authorizedApprovers', 'productionImpacts', 'responsibilityCategories', 'shiftOptions'];
    if (!allowed.includes(key)) return json({ error: 'Unknown master data collection.' }, 400);
    const { records } = await request.json();
    await env.DB.prepare(`INSERT INTO app_state(key,value_json,version,updated_at) VALUES(?,?,1,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,version=app_state.version+1,updated_at=excluded.updated_at`).bind(key, JSON.stringify(records || []), now()).run();
    return json({ ok: true });
  }

  if (url.pathname === '/api/users' && request.method === 'POST') {
    if (user.role !== 'System Administrator') return json({ error: 'System Administrator access required.' }, 403);
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !roles.includes(body.role)) return json({ error: 'A valid email and role are required.' }, 400);
    const id = body.id || `pending:${email}`;
    const timestamp = now();
    await env.DB.prepare(`INSERT INTO app_users(user_id,email,display_name,role,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET display_name=excluded.display_name,role=excluded.role,active=excluded.active,updated_at=excluded.updated_at`).bind(id, email, body.name || email, body.role, body.active === false ? 0 : 1, timestamp, timestamp).run();
    return json({ user: { id, email, name: body.name || email, role: body.role, active: body.active !== false } });
  }

  if (url.pathname === '/api/export' && request.method === 'GET') {
    if (user.role !== 'System Administrator') return json({ error: 'System Administrator access required.' }, 403);
    const type = url.searchParams.get('type') || 'downtime';
    let rows;
    if (type === 'change-history') rows = (await env.DB.prepare(`SELECT downtime_reference,user_name,user_role,action,field_changed,old_value,new_value,note,created_at FROM audit_events ORDER BY created_at`).all()).results;
    else {
      const all = (await env.DB.prepare(`SELECT reference,status,department,machine,data_json,created_at,updated_at FROM downtime_records ORDER BY created_at`).all()).results;
      rows = all.map((row) => ({ reference: row.reference, status: row.status, department: row.department, machine: row.machine, ...(type === 'investigations' ? { investigation: parse(row.data_json, {}).investigationReference || '' } : {}), ...(type === 'rca' ? { rca: parse(row.data_json, {}).rcaReference || '' } : {}), created_at: row.created_at, updated_at: row.updated_at })).filter((row) => type === 'downtime' || type === 'investigations' || row.rca);
    }
    const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = [columns.map(escape).join(','), ...rows.map((row) => columns.map((column) => escape(row[column])).join(','))].join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="afnz-${type}-${new Date().toISOString().slice(0, 10)}.csv"` } });
  }
  return json({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const apiRequest = url.pathname.startsWith('/api/');
    if (!env.DB) return apiRequest ? json({ error: 'Shared database binding is unavailable.' }, 503) : new Response('Shared database binding is unavailable.', { status: 503 });
    await schema(env.DB);
    if (env.PURGE_VALIDATION_RECORDS === '1') {
      const { results } = await env.DB.prepare(`SELECT reference FROM downtime_records WHERE data_json LIKE '%PUBLIC ACCESS VALIDATION RECORD%'`).all();
      for (const row of results) {
        await env.DB.prepare(`DELETE FROM attachments WHERE downtime_reference=?`).bind(row.reference).run();
        await env.DB.prepare(`DELETE FROM comments WHERE downtime_reference=?`).bind(row.reference).run();
        await env.DB.prepare(`DELETE FROM audit_events WHERE downtime_reference=?`).bind(row.reference).run();
        await env.DB.prepare(`DELETE FROM downtime_records WHERE reference=?`).bind(row.reference).run();
      }
    }
    const user = await userFor(request, env);
    if (apiRequest) return apiHandler(request, env, user, url);
    const asset = assets[url.pathname];
    if (asset) return new Response(asset.body, { headers: { 'content-type': asset.type, 'cache-control': url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' } });
    if (request.method === 'GET' && !url.pathname.includes('.')) return new Response(assets['/index.html'].body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    return new Response('Not found', { status: 404 });
  }
};
