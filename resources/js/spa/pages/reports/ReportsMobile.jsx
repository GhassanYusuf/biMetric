import { MultiCompanyBadge } from '../employees/employeeLabels';
import { useState } from 'react';
import { ActionMenu, DateField, SelectField } from '../../shared/ui';
import { useEscapeKey } from '../../shared/useEscapeKey';
import { ICON, M_CARD, M_FOCUS, MBadge, MCard, MCardTitle, MEmpty, MIcon, MOverline, MPageHeader, MPrimary, MRoundButton, MSecondary, MSegmented, MSoft } from '../../shared/mobile';
import { ExportRuns, hours, rangeLabel } from './parts';
import { OrgOptions } from '../../shared/orgUnits';

/*
| Phone reports, owner's mobile redesign (2026-12-03, draft/mobile-design/s09): back, "Analytics", a period
| control (This week / This month set the existing From/To filter; Custom opens the filter sheet), four KPI
| tiles and attendance by department, added up from the report rows this page already loads, the exports,
| the background report files, and every employee's row as before.
| Not drawn: comparisons with the previous period (nothing computes them).
*/
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function periodRange(kind) {
    const now = new Date();
    if (kind === 'week') {
        const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
        return { from: isoDay(start), to: isoDay(now) };
    }
    return { from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDay(now) };
}

export default function ReportsMobile({ report, org, filters, onFilter, loading, exporting, onExport, runs, downloading, deleting, onDownloadRun, onDeleteRun, allEmployeesItems }) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    useEscapeKey(() => setFiltersOpen(false), filtersOpen);
    const rows = report?.rows ?? [];
    const activeCount = [filters.from, filters.to, filters.org].filter(Boolean).length;

    function set(key, value) {
        onFilter({ ...filters, [key]: value });
    }

    const week = periodRange('week');
    const month = periodRange('month');
    const period = filters.from === week.from && filters.to === week.to ? 'week'
        : filters.from === month.from && filters.to === month.to ? 'month' : 'custom';
    const choosePeriod = (v) => (v === 'custom' ? setFiltersOpen(true) : onFilter({ ...filters, ...periodRange(v) }));

    // Totals from the rows on screen.
    const sum = (k) => rows.reduce((n, r) => n + Number(r[k] ?? 0), 0);
    const present = sum('present_days');
    const absent = sum('absent_days');
    const rate = present + absent > 0 ? Math.round((present / (present + absent)) * 100) : null;
    const byDept = Object.values(rows.reduce((acc, r) => {
        const key = r.department || 'No department';
        acc[key] ??= { name: key, present: 0, absent: 0 };
        acc[key].present += Number(r.present_days ?? 0);
        acc[key].absent += Number(r.absent_days ?? 0);
        return acc;
    }, {})).map((d) => ({ ...d, rate: d.present + d.absent > 0 ? Math.round((d.present / (d.present + d.absent)) * 100) : 0 }))
        .sort((a, b) => b.rate - a.rate).slice(0, 8);

    const exportsList = [
        { key: 'report', title: 'Attendance report', hint: 'Every employee’s days for the period' },
        { key: 'payroll', title: 'Payroll summary', hint: 'Payroll hours and day counts' },
        { key: 'statement', title: 'Monthly statement', hint: 'One statement per employee' },
    ];

    return (
        <div className="space-y-5">
            <MPageHeader back context="Analytics" title="Reports" />

            <MSegmented label="Period" value={period} onChange={choosePeriod} options={[{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }, { value: 'custom', label: 'Custom' }]} />

            <button type="button" onClick={() => setFiltersOpen(true)} className={`inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712] ${M_FOCUS}`}>
                <MIcon d={ICON.calendar} className="h-4 w-4 text-[#4F2DBA]" />
                {rangeLabel(report)}{filters.org ? ' · filtered' : ''}
            </button>

            <div className="grid grid-cols-2 gap-3" aria-busy={loading}>
                {[
                    { label: 'Avg attendance', value: rate == null ? '—' : `${rate}%` },
                    { label: 'Late arrivals', value: sum('late_days').toLocaleString() },
                    { label: 'Absences', value: absent.toLocaleString(), sub: 'Person-days' },
                    { label: 'Hours worked', value: Number(report?.totals?.payroll_hours ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 }), sub: 'For payroll' },
                ].map((k) => (
                    <MCard key={k.label} className="p-4">
                        <p className="text-xs text-[#6B6980]">{k.label}</p>
                        <p className="text-[26px] font-extrabold tabular-nums">{k.value}</p>
                        {k.sub && <p className="text-xs text-[#6B6980]">{k.sub}</p>}
                    </MCard>
                ))}
            </div>

            {byDept.length > 0 && (
                <MCard className="p-4">
                    <MCardTitle>By department</MCardTitle>
                    <ul className="mt-3 space-y-2.5">
                        {byDept.map((d) => (
                            <li key={d.name} className="grid grid-cols-[minmax(0,7rem)_1fr_2.5rem] items-center gap-3 text-[13px]">
                                <span className="truncate">{d.name}</span>
                                <span className="h-2 overflow-hidden rounded-full bg-[#EBEAF2]" role="img" aria-label={`${d.name}: ${d.rate}% attendance`}>
                                    <span className="block h-full rounded-full bg-[#673DE6]" style={{ width: `${d.rate}%` }} />
                                </span>
                                <span className="text-right font-semibold tabular-nums">{d.rate}%</span>
                            </li>
                        ))}
                    </ul>
                </MCard>
            )}

            <MCard className="p-4">
                <MCardTitle>Export</MCardTitle>
                <div className="-mx-4 mt-2 divide-y divide-[#F0EFF5]">
                    {exportsList.map((x) => (
                        <div key={x.key} className="flex min-h-[64px] items-center gap-3 px-4 py-2">
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-semibold">{x.title}</span>
                                <span className="block text-xs text-[#6B6980]">{x.hint}</span>
                            </span>
                            <MSoft className="!min-h-[40px] text-sm" disabled={!!exporting} onClick={() => onExport(x.key)}>
                                <MIcon d={ICON.download} className="h-4 w-4" />{exporting === x.key ? 'Preparing…' : 'Export'}
                            </MSoft>
                        </div>
                    ))}
                    <div className="flex min-h-[64px] items-center gap-3 px-4 py-2">
                        <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold">Employee report files</span>
                            <span className="block text-xs text-[#6B6980]">One file per employee</span>
                        </span>
                        <ActionMenu label="Employees" className="!min-h-[40px] text-sm" items={allEmployeesItems} />
                    </div>
                </div>
            </MCard>

            <ExportRuns runs={runs} downloading={downloading} deleting={deleting} onDownload={onDownloadRun} onDelete={onDeleteRun} />

            <section className="space-y-2">
                <MOverline>By employee · {(report?.totals?.employees ?? 0).toLocaleString()} active · {hours(report?.totals?.payroll_hours)}</MOverline>
                {rows.length === 0 ? (
                    <div className={M_CARD}><MEmpty title="Nothing to report" hint="No active employees match this filter." /></div>
                ) : (
                    <div className={`${M_CARD} divide-y divide-[#F0EFF5]`} aria-busy={loading}>
                        {rows.map((row) => (
                            <div key={row.employee_id} className="px-4 py-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="truncate text-[15px] font-semibold">{row.name}<MultiCompanyBadge companies={row.companies} className="ml-2" /></div>
                                        <div className="truncate text-xs text-[#6B6980]">#{row.employee_code}{row.department ? ` · ${row.department}` : ''}</div>
                                    </div>
                                    <div className="shrink-0 text-right text-[15px] font-bold tabular-nums">{hours(row.total_payroll_hours)}</div>
                                </div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    <MBadge tone="success">{row.present_days} present</MBadge>
                                    <MBadge tone="danger">{row.absent_days} absent</MBadge>
                                    <MBadge tone="warning">{row.late_days} late</MBadge>
                                    <MBadge tone="neutral">{row.excused_days} excused</MBadge>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {filtersOpen && (
                <div className="fixed inset-0 z-30 flex items-end bg-[#17152B]/40" onClick={() => setFiltersOpen(false)} role="presentation">
                    <div role="dialog" aria-modal="true" aria-label="Period and department" onClick={(ev) => ev.stopPropagation()} className="w-full rounded-t-[24px] bg-[#F7F7FB] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-extrabold">Period &amp; department</h2>
                            <MRoundButton icon="close" label="Close" onClick={() => setFiltersOpen(false)} />
                        </div>
                        <div className={`${M_CARD} space-y-3 p-4`}>
                            <div className="grid grid-cols-2 gap-3">
                                <DateField label="From" value={filters.from} onChange={(e) => set('from', e.target.value)} />
                                <DateField label="To" value={filters.to} onChange={(e) => set('to', e.target.value)} />
                            </div>
                            <SelectField label="Department" value={filters.org} onChange={(e) => set('org', e.target.value)}>
                                <option value="">All departments</option>
                                <OrgOptions org={org} />
                            </SelectField>
                        </div>
                        <div className="mt-4 grid gap-2">
                            {activeCount > 0 && <MSecondary onClick={() => onFilter({ from: '', to: '', org: '' })}>Clear filters</MSecondary>}
                            <MPrimary onClick={() => setFiltersOpen(false)}>Show report</MPrimary>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
