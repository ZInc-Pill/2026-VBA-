import React, { useEffect, useState } from 'react';
import { client } from './client';

type Row = { label: string } & Record<string, number | string>;
type Report = {
  days: number; checkedAt: string; summary: Record<string, number> | null;
  daily: Row[]; channels: Row[]; countries: Row[]; events: Row[];
  pages: { rows: Row[]; page: number; pageCount: number };
};
const labels: Record<string, string> = {
  activeUsers: 'Active users', newUsers: 'New users', sessions: 'Sessions', screenPageViews: 'Page views',
  engagementRate: 'Engagement rate', averageSessionDuration: 'Average session', eventCount: 'Count',
};
const format = (name: string, value: number | string) => typeof value !== 'number' ? value
  : name === 'engagementRate' ? `${Math.round(value * 100)}%`
  : name === 'averageSessionDuration' ? `${Math.floor(value / 60)}m ${Math.round(value % 60)}s` : value.toLocaleString('en');
const date = (value: string) => value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');

function Table({ title, first, rows, children }: { title: string; first: string; rows: Row[]; children?: React.ReactNode }) {
  const columns = Object.keys(rows[0] || {}).filter(name => name !== 'label');
  return <details open><summary>{title}</summary>{rows.length ? <div className="cms-table"><table>
    <thead><tr><th scope="col">{first}</th>{columns.map(name => <th scope="col" key={name}>{labels[name]}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{columns.map(name => <td key={name}>{format(name, row[name])}</td>)}</tr>)}</tbody>
  </table></div> : <p className="cms-muted">No data for this period.</p>}{children}</details>;
}

export function Analytics() {
  const [days, setDays] = useState(28), [page, setPage] = useState(1);
  const [report, setReport] = useState<Report | null>(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    (async () => {
      const { data } = await client!.auth.getSession();
      if (!data.session) throw new Error('Sign in again to read Analytics.');
      const response = await fetch(`/api/admin/analytics?days=${days}&page=${page}`, {
        method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: 'no-store', signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) throw new Error(body?.error || 'Analytics is available in the local preview only.');
      setReport(body);
    })().catch(e => { if (!controller.signal.aborted) { setReport(null); setError((e as Error).message); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [days, page, attempt]);
  return <section className="cms-panel" aria-busy={loading}>
    <div className="cms-actions"><h2>Analytics</h2>
      <label>Period<select value={days} onChange={e => { setDays(Number(e.target.value)); setPage(1); }}>
        <option value={7}>Last 7 days</option><option value={28}>Last 28 days</option><option value={90}>Last 90 days</option><option value={365}>Last 365 days</option>
      </select></label>
      <button type="button" disabled={loading} onClick={() => setAttempt(n => n + 1)}>Refresh</button></div>
    {error && <p role="alert" className="cms-message">{error}</p>}
    {loading && <p role="status">Loading report…</p>}
    {report && <>
      <p className="cms-muted">verybad.agency · complete days up to yesterday · read {new Date(report.checkedAt).toLocaleString()}</p>
      {report.summary ? <div className="cms-table"><table><tbody>{Object.entries(report.summary).map(([name, value]) => <tr key={name}><th scope="row">{labels[name]}</th><td>{format(name, value)}</td></tr>)}</tbody></table></div>
        : <p>No visits recorded in this period.</p>}
      <Table title="Pages" first="Page" rows={report.pages.rows}>{report.pages.pageCount > 1 && <div className="cms-actions">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {report.pages.page} of {report.pages.pageCount}</span>
        <button type="button" disabled={loading || page >= report.pages.pageCount} onClick={() => setPage(page + 1)}>Next</button></div>}</Table>
      <Table title="Traffic channels" first="Channel" rows={report.channels}/>
      <Table title="Countries" first="Country" rows={report.countries}/>
      <Table title="Events" first="Event" rows={report.events}/>
      <Table title="By day" first="Date" rows={report.daily.map(row => ({ ...row, label: date(row.label) })).reverse()}/>
    </>}
  </section>;
}
