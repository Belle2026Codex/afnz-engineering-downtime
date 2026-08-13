import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { initialEquipmentMaster } from './data/equipmentMaster.js';
import { initialEmployeeMaster } from './data/employeeMaster.js';
import { initialMachineMaster } from './data/machineMaster.js';

const listeners = new Set();
const defaults = {
  downtimeRecords: [],
  machineMaster: initialMachineMaster,
  equipmentMaster: initialEquipmentMaster,
  employeeMaster: initialEmployeeMaster,
  authorizedApprovers: [],
  productionImpacts: [],
  responsibilityCategories: [],
  shiftOptions: []
  ,dailyOperatingHours: [],
  dailyOperatingHoursHistory: [],
  deletedRecords: []
};

let snapshot = { ...defaults, users: [], currentUser: null };

const keyMap = {
  'afnz-downtime-records-v1': 'downtimeRecords',
  'afnz-machine-master-v2': 'machineMaster',
  'afnz-equipment-master-v1': 'equipmentMaster',
  'afnz-employee-master-v1': 'employeeMaster',
  'afnz-engineering-closure-approvers-v1': 'authorizedApprovers',
  'afnz-production-impact-options-v1': 'productionImpacts',
  'afnz-responsibility-categories-v1': 'responsibilityCategories',
  'afnz-shift-options-v1': 'shiftOptions'
  ,'afnz-daily-operating-hours-v1': 'dailyOperatingHours'
};

function emit() {
  listeners.forEach((listener) => listener(snapshot));
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) }
  });
  if (response.status === 401) {
    window.location.assign(`/signin-with-chatgpt?return_to=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    throw new Error('Sign-in required');
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export function readSharedArray(storageKey, fallback = []) {
  const key = keyMap[storageKey] || storageKey;
  return Array.isArray(snapshot[key]) ? snapshot[key] : fallback;
}

export async function refreshSharedData() {
  const data = await api('/api/bootstrap');
  snapshot = { ...snapshot, ...data };
  emit();
  return snapshot;
}

export async function createSharedDowntime(record) {
  const result = await api('/api/downtime', { method: 'POST', body: JSON.stringify(record) });
  snapshot = { ...snapshot, downtimeRecords: [result.record, ...snapshot.downtimeRecords] };
  emit();
  return result.record;
}

export async function saveDailyOperatingHours(payload) {
  await api('/api/operating-hours', { method: 'PUT', body: JSON.stringify(payload) });
  return refreshSharedData();
}

export async function softDeleteSharedDowntime(reference, deletionReason) {
  await api(`/api/downtime/${encodeURIComponent(reference)}/delete`, { method: 'POST', body: JSON.stringify({ deletionReason }) });
  return refreshSharedData();
}

export async function uploadSharedAttachments(reference, files) {
  for (const file of files) {
    const form = new FormData();
    form.append('file', file);
    const response = await fetch(`/api/downtime/${encodeURIComponent(reference)}/attachments`, { method: 'POST', body: form });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Attachment upload failed.');
  }
  await refreshSharedData();
}

export function updateSharedDowntime(reference, updater) {
  const existing = snapshot.downtimeRecords.find((record) => (record.downtimeReference || record.id) === reference);
  if (!existing) return Promise.resolve(null);
  const proposed = updater(existing);
  snapshot = {
    ...snapshot,
    downtimeRecords: snapshot.downtimeRecords.map((record) => (record === existing ? proposed : record))
  };
  emit();
  return api(`/api/downtime/${encodeURIComponent(reference)}`, {
    method: 'PUT',
    body: JSON.stringify({ record: proposed, expectedVersion: existing.version || 1 })
  }).then(({ record }) => {
    snapshot = {
      ...snapshot,
      downtimeRecords: snapshot.downtimeRecords.map((item) => ((item.downtimeReference || item.id) === reference ? record : item))
    };
    emit();
    return record;
  }).catch(async (error) => {
    await refreshSharedData().catch(() => {});
    throw error;
  });
}

export function saveSharedCollection(storageKey, records) {
  const key = keyMap[storageKey] || storageKey;
  snapshot = { ...snapshot, [key]: records };
  emit();
  if (key === 'downtimeRecords') return Promise.reject(new Error('Downtime records must be saved through the record API.'));
  return api(`/api/master/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify({ records }) });
}

export async function saveApplicationUser(user) {
  const result = await api('/api/users', { method: 'POST', body: JSON.stringify(user) });
  await refreshSharedData();
  return result.user;
}

export function downloadAdminExport(type) {
  window.location.assign(`/api/export?type=${encodeURIComponent(type)}`);
}

const SharedDataContext = createContext({ ...snapshot, loading: true, error: null, refresh: refreshSharedData });

export function SharedDataProvider({ children }) {
  const [state, setState] = useState(snapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const refresh = useCallback(async () => {
    try {
      await refreshSharedData();
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const listener = (next) => setState(next);
    listeners.add(listener);
    refresh();
    const timer = window.setInterval(refresh, 15000);
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      listeners.delete(listener);
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const value = useMemo(() => ({ ...state, loading, error, refresh }), [state, loading, error, refresh]);
  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-100 text-slate-700">Loading AFNZ operational data...</div>;
  if (error?.status === 403) return <div className="grid min-h-screen place-items-center bg-slate-100 p-6"><div className="max-w-lg rounded-lg border bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-semibold">Access Denied</h1><p className="mt-3 text-slate-600">Your signed-in account is not authorized for the AFNZ Downtime Management System. Contact a System Administrator.</p></div></div>;
  if (error) return <div className="grid min-h-screen place-items-center bg-slate-100 p-6"><div className="max-w-lg rounded-lg border bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-semibold">Unable to load shared data</h1><p className="mt-3 text-slate-600">{error.message}</p><button className="mt-5 rounded bg-cyan-700 px-4 py-2 font-semibold text-white" onClick={refresh}>Try again</button></div></div>;
  return <SharedDataContext.Provider value={value}>{children}</SharedDataContext.Provider>;
}

export function useSharedData() {
  return useContext(SharedDataContext);
}
