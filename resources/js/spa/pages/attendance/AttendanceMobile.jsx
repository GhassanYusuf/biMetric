import { useState } from 'react';
import { ActionMenu, DateField, Pager, SelectField, Skeleton } from '../../shared/ui';
import { useEscapeKey } from '../../shared/useEscapeKey';
import { M_CARD, M_FOCUS, MAvatar, MBadge, MCard, MEmpty, MIconTile, MOverline, MPageHeader, MPrimary, MRoundButton, MSearch, MSecondary, MSoft } from '../../shared/mobile';
import UnmatchedName from './UnmatchedName';
import { MultiCompanyBadge } from '../employees/employeeLabels';
import DepartmentTree from '../employees/DepartmentTree';
import { formatPunch, groupByDay, verifyLabel } from './parts';

// Same object as the desktop's, for the same reason: one place that knows what a
// cleared filter bar is.
const NO_FILTERS = { employee_id: '', device_id: '', org: '', search: '', from: '', to: '' };

/*
| Phone attendance, owner's mobile redesign (2026-12-03, draft/mobile-design/s06): calendar and export in the
| header, a strip of the last 7 days (it sets the existing From/To filter to that day; tap again for all
| days), a summary of what the filters hold, and the punch log under day headers. Search, the company tree,
| the device and the date range are in the filter sheet (calendar button), with Personnel IDs.
| Not drawn (nothing loads them): a present-rate ring, In/Out/Late badges, punch-type chips.
*/
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function AttendanceMobile({
    rows, devices, companies, departments, unassignedCount, treeOverlap = 0, departmentsLoaded,
    filters, onFilter, search, onSearch, loading, pagination, onPage, onSelect, exportItems, onPersonnelIds,
}) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    useEscapeKey(() => setFiltersOpen(false), filtersOpen);
    const hasFilters = !!(filters.employee_id || filters.device_id || filters.org || filters.search || filters.from || filters.to);
    const activeCount = [filters.employee_id, filters.device_id, filters.org, filters.from, filters.to].filter(Boolean).length;

    function set(key, value) {
        onFilter({ ...filters, [key]: value });
    }

    const days = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - (6 - k)); return d; });
    const oneDay = filters.from && filters.from === filters.to ? filters.from : null;
    const pickDay = (d) => (oneDay === iso(d) ? onFilter({ ...filters, from: '', to: '' }) : onFilter({ ...filters, from: iso(d), to: iso(d) }));
    const scopeLabel = oneDay
        ? new Date(`${oneDay}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
        : filters.from || filters.to ? `${filters.from || '…'} to ${filters.to || '…'}` : 'All days';
    const monthLabel = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    return (
        <div className="space-y-4">
            <MPageHeader
                context={monthLabel}
                title="Attendance"
                actions={(
                    <>
                        <MRoundButton icon="calendar" label={activeCount ? `Filters, ${activeCount} on` : 'Filters and dates'} dot={activeCount > 0} onClick={() => setFiltersOpen(true)} />
                        <ActionMenu label="Export" className="!min-h-[44px] !rounded-full !border-0 bg-white px-4 text-sm shadow-[0_1px_2px_#1816270d,0_2px_8px_#18162712]" items={exportItems} />
                    </>
                )}
            />

            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Pick a day">
                {days.map((d) => {
                    const on = oneDay === iso(d);
                    return (
                        <button
                            key={iso(d)}
                            type="button"
                            aria-pressed={on}
                            onClick={() => pickDay(d)}
                            className={`flex min-h-[60px] min-w-[46px] flex-1 flex-col items-center justify-center rounded-[14px] ${on ? 'bg-[#673DE6] text-white shadow-[0_8px_20px_#673DE64D]' : 'bg-transparent text-[#17152B]'} ${M_FOCUS}`}
                        >
                            <span className={`text-[11px] ${on ? 'text-white/85' : 'text-[#6B6980]'}`}>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                            <span className="text-base font-bold tabular-nums">{d.getDate()}</span>
                        </button>
                    );
                })}
            </div>

            <MCard className="flex items-center gap-4 p-4">
                <MIconTile icon="clock" />
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#6B6980]">{scopeLabel}{hasFilters && !oneDay ? ' · filtered' : ''}</p>
                    <p className="text-[22px] font-extrabold tabular-nums">{(pagination?.total ?? rows.length).toLocaleString()} <span className="text-sm font-semibold text-[#6B6980]">punches</span></p>
                </div>
                {hasFilters && <MSoft className="!min-h-[40px] text-sm" onClick={() => onFilter(NO_FILTERS)}>Clear</MSoft>}
            </MCard>

            <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-bold">Punch log</h2>
            </div>

            {loading && rows.length === 0 && (
                <div className={`${M_CARD} divide-y divide-[#F0EFF5]`} aria-busy="true" aria-label="Loading punches">
                    {Array.from({ length: 6 }, (_, k) => (
                        <div key={k} className="flex items-center gap-3 px-4 py-3">
                            <Skeleton className="h-11 w-11 shrink-0 !rounded-full" />
                            <div className="min-w-0 flex-1"><Skeleton className="h-3.5 w-32" /><Skeleton className="mt-2 h-2.5 w-40" /></div>
                            <Skeleton className="h-3.5 w-10" />
                        </div>
                    ))}
                </div>
            )}

            {!loading && rows.length === 0 ? (
                <div className={M_CARD}>
                    <MEmpty
                        title="No punches found"
                        hint={hasFilters ? 'No punches match these filters. Try another day or widen the range.' : 'Sync a device to pull attendance in.'}
                        action={hasFilters && <MSecondary onClick={() => onFilter(NO_FILTERS)}>Clear filters</MSecondary>}
                    />
                </div>
            ) : rows.length > 0 && (
                <div className="space-y-3">
                    {groupByDay(rows).map((group) => (
                        <section key={group.day} aria-label={group.day}>
                            <MOverline className="mb-2">{group.day}</MOverline>
                            <div className={`${M_CARD} divide-y divide-[#F0EFF5] overflow-hidden`}>
                                {group.rows.map((log) => <PunchCard key={log.id} log={log} onSelect={onSelect} />)}
                            </div>
                        </section>
                    ))}
                </div>
            )}

            <Pager pagination={pagination} onPage={onPage} loading={loading} noun="punches" />

            {filtersOpen && (
                <div className="fixed inset-0 z-30 flex items-end bg-[#17152B]/40" onClick={() => setFiltersOpen(false)} role="presentation">
                    <div role="dialog" aria-modal="true" aria-label="Filters" onClick={(ev) => ev.stopPropagation()} className="max-h-[92%] w-full overflow-y-auto rounded-t-[24px] bg-[#F7F7FB] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-extrabold">Filters</h2>
                            <MRoundButton icon="close" label="Close" onClick={() => setFiltersOpen(false)} />
                        </div>
                        <div className="space-y-4">
                            <MSearch value={search} onChange={onSearch} placeholder="Name, code or PIN" label="Search punches" />
                            <DepartmentTree
                                variant="collapsible"
                                companies={companies}
                                departments={departments}
                                unassignedCount={unassignedCount}
                    overlap={treeOverlap}
                                loaded={departmentsLoaded}
                                countKind="current"
                                allLabel="Everyone"
                                value={filters.org ?? ''}
                                onChange={(key) => set('org', key)}
                            />
                            <div className={`${M_CARD} space-y-3 p-4`}>
                                <SelectField label="Device" value={filters.device_id} onChange={(e) => set('device_id', e.target.value)}>
                                    <option value="">All devices</option>
                                    {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </SelectField>
                                <div className="grid grid-cols-2 gap-3">
                                    <DateField label="From" value={filters.from} onChange={(e) => set('from', e.target.value)} />
                                    <DateField label="To" value={filters.to} onChange={(e) => set('to', e.target.value)} />
                                </div>
                            </div>
                            {onPersonnelIds && <MSoft className="w-full" onClick={() => { setFiltersOpen(false); onPersonnelIds(); }}>Personnel IDs</MSoft>}
                            {hasFilters && <MSecondary className="w-full" onClick={() => onFilter(NO_FILTERS)}>Clear filters</MSecondary>}
                            <MPrimary className="w-full" onClick={() => setFiltersOpen(false)}>Show punches</MPrimary>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/*
| One punch. Opens the employee behind it, matching the desktop row exactly —
| same target, same keyboard handling, same "Unmatched has nothing to open".
|
| A punch the sync could not attribute to an employee stays inert: a dialog with
| only a device name in it is worse than a row that does not respond.
*/
function PunchCard({ log, onSelect }) {
    // Rule 5: as the desktop — a visitor this user cannot open is shown, not opened.
    const openable = !!log.employee_id && log.employee_visible !== false;
    const unmatched = !log.employee_id;

    return (
        <div
            role={openable ? 'button' : undefined}
            tabIndex={openable ? 0 : undefined}
            aria-label={openable ? `View ${log.employee_name || 'employee'} details` : undefined}
            onClick={openable ? () => onSelect(log) : undefined}
            onKeyDown={openable ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(log);
                }
            } : undefined}
            className={`flex min-h-[64px] items-center gap-3 px-4 py-2.5 ${openable ? `cursor-pointer active:bg-[#F7F7FB] ${M_FOCUS}` : ''}`}
        >
            <MAvatar id={log.employee_id ?? log.id} name={log.employee_name || log.terminal_user_name} src={log.employee_photo_url} unknown={unmatched && !log.terminal_user_name} />
            <div className="min-w-0 flex-1">
                <div className={`truncate text-[15px] font-semibold ${unmatched ? 'text-[#955E05]' : 'text-[#17152B]'}`}>
                    {log.employee_name || <UnmatchedName log={log} />}
                </div>
                {log.guest_company_name && <MBadge tone="info" className="mt-0.5">From {log.guest_company_name}</MBadge>}
                <MultiCompanyBadge companies={log.employee_companies} className="mt-0.5" />
                <div className="truncate text-xs text-[#6B6980]">
                    {log.device_name || '—'} · {verifyLabel(log.verify_method)}
                    {log.employee_code && <> · #{log.employee_code}</>}
                    {log.device_user_id && String(log.device_user_id) !== String(log.employee_code) && (
                        <span className={log.employee_code ? 'text-[#955E05]' : ''}> · device ID {log.device_user_id}</span>
                    )}
                </div>
            </div>
            <div className="shrink-0 text-right text-[15px] font-bold tabular-nums text-[#17152B]">
                {formatPunch(log.punched_at).time}
            </div>
        </div>
    );
}
