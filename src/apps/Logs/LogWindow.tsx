'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useLogs } from '@/hooks/useLogs';
import { useAppStore } from '@/hooks/useAppStore';
import {
  collection,
  getDocs,
  orderBy,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

async function fetchLogsForExport(
  filter: { action?: string; userId?: string } = {}
) {
  const clauses: any[] = [];
  if (filter.action) clauses.push(where('action', '==', filter.action));
  if (filter.userId) clauses.push(where('userId', '==', filter.userId));

  let q = query(collection(db, 'system_logs'), orderBy('timestamp', 'desc'));
  if (clauses.length) {
    // @ts-ignore
    q = query(
      collection(db, 'system_logs'),
      ...clauses,
      orderBy('timestamp', 'desc')
    );
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

function toCSV(rows: any[]) {
  if (!rows || rows.length === 0) return '';
  const headers = ['id', 'action', 'details', 'userId', 'timestamp'];
  const lines = [
    headers.join(','),
    ...rows.map((r) => {
      const created = r.timestamp?.toDate
        ? r.timestamp.toDate().toISOString()
        : '';
      const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const details =
        typeof r.details === 'object'
          ? JSON.stringify(r.details).replace(/"/g, '""')
          : r.details;
      return [
        esc(r.id),
        esc(r.action),
        esc(details),
        esc(r.userId),
        esc(created),
      ].join(',');
    }),
  ];
  return lines.join('\n');
}

function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const LogItem = ({ entry }: { entry: any }) => {
  const time = entry.timestamp?.toDate
    ? new Date(entry.timestamp.toDate()).toLocaleString('tr-TR')
    : 'N/A';
  return (
    <div className="p-2 border-b border-gray-700 flex gap-3 items-start font-mono">
      <div className="w-40 text-xs text-gray-400">{time}</div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white">{entry.action}</div>
        <pre className="text-xs text-gray-300 mt-1 max-h-20 overflow-auto whitespace-pre-wrap">
          {JSON.stringify(entry.details || {}, null, 2)}
        </pre>
      </div>
      <div className="w-28 text-xs text-gray-400 text-right truncate">
        {entry.userId}
      </div>
    </div>
  );
};

export default function LogWindow() {
  const session = useAppStore((s) => s.session);
  const isAdmin = session.role === 'admin' || session.role === 'superadmin';
  const [actionFilter, setActionFilter] = useState<string>('');
  const [userFilter, setUserFilter] = useState<string>('');
  const [limitCount, setLimitCount] = useState<number>(200);

  const { logs, loading, error } = useLogs({
    action: actionFilter || undefined,
    userId: userFilter || undefined,
    limitCount,
  });

  const listRef = useRef<HTMLDivElement | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (autoScroll && listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [logs, autoScroll]);

  const handleExport = async () => {
    try {
      const rows = await fetchLogsForExport({
        action: actionFilter || undefined,
        userId: userFilter || undefined,
      });
      const csv = toCSV(rows);
      downloadCSV(`system_logs_${new Date().toISOString()}.csv`, csv);
    } catch (e) {
      console.error('Export failed', e);
    }
  };

  if (!isAdmin) {
    return (
      <div className="p-6 text-white w-full h-full flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-4">Erişim Reddedildi</h3>
          <p className="text-sm text-gray-300">
            Bu panel yalnızca admin yetkisine sahip kullanıcılar içindir.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 text-white h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Canlı Log Paneli</h3>
        <Button onClick={handleExport} size="sm">
          CSV Dışa Aktar
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          placeholder="Action filter (örn: PIN_VERIFY)"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="bg-black/20 border-white/20"
        />
        <Input
          placeholder="UserId filter"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="bg-black/20 border-white/20"
        />
      </div>
       <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
                <Label htmlFor="autoscroll">Otomatik kaydır</Label>
                <Checkbox
                    id="autoscroll"
                    checked={autoScroll}
                    onCheckedChange={(c) => setAutoScroll(Boolean(c))}
                />
            </div>
      </div>


      <div
        className="flex-1 overflow-auto bg-black/30 rounded-md border border-white/10"
        ref={listRef}
      >
        {loading && <div className="p-4 text-gray-400">Yükleniyor...</div>}
        {error && <div className="p-4 text-red-400">Hata: {error}</div>}
        {!loading && logs.length === 0 && (
          <div className="p-4 text-gray-400">Log bulunamadı.</div>
        )}
        {logs.map((entry) => (
          <LogItem key={entry.id} entry={entry} />
        ))}
      </div>
    </div>
  );
}
