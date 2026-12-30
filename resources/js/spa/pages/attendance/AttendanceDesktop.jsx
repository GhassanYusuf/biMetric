import { FOCUS } from '../../shared/theme';
import { ActionMenu, Avatar, Badge, Button, Card, DateField, EmptyState, PageHeader, Pager, SelectField, Spinner, TableShell, TextField, Thead } from '../../shared/ui';
import UnmatchedName from './UnmatchedName';
import { MultiCompanyBadge } from '../employees/employeeLabels';
import DepartmentTree from '../employees/DepartmentTree';
import { formatPunch, verifyLabel } from './parts';

// Every filter this page owns, cleared. Named so "Clear filters" cannot forget one
// — an employee_id left behind would leave the table showing one person under a
// header claiming no filters are set.
const NO_FILTERS = { employee_id: '', device_id: '', org: '', search: '', from: '', to: '' };

// Cell padding: tighter in a narrow page column (`wide:`, a container query) (responsive-desktop, 2026-11-30).
const HEAD = 'px-3 py-3 wide:px-5';
const CELL = 'px-3 py-3 wide:px-5';

// Desktop attendance: filter bar + wide punch table + pager.
export default function AttendanceDesktop({
    rows, devices, companies, departments, unassignedCount, treeOverlap = 0, departmentsLoaded,
    filters, onFilter, search, onSearch, loading, pagination, onPage, onSelect, exportItems, onPersonnelIds,
}) {
    function set(key, value) {
        onFilter({ ...filters, [key]: value });
    }

    const hasFilters = !!(filters.employee_id || filters.device_id || filters.org || filters.search || filters.from || filters.to);
    const total = pagination?.total;

    return (
        <div className="space-y-5">
            <PageHeader
                title="Attendance"
                subtitle={
                    total !== undefined && total !== null
                        ? `${total.toLocaleString()} punch${total === 1 ? '' : 'es'}${hasFilters ? ' matching your filters' : ' recorded'}`
                        : 'Every punch recorded by your devices'
                }
            >
                {/* Refetches keep the table in place; this only says work is happening. */}
                {loading && <Spinner className="h-5 w-5 text-violet-600" />}
                {/* These punches (everything matching the filters, not the visible page), or
                    every employee as a PDF or an Excel workbook. */}
                <ActionMenu label="Export" className="min-h-[42px] px-4 text-sm" items={exportItems} />
                {/* Rule 5: on both layouts. Hidden without employees.update. */}
                {onPersonnelIds && <Button variant="secondary" className="min-h-[42px] px-4 text-sm" onClick={onPersonnelIds}>Personnel IDs</Button>}
            </PageHeader>

            {/* The same Company › Department tree as the Employees page (2026-10-11),
                on the left; the bar above the table narrows within it. */}
            <div className="grid grid-cols-[13rem_minmax(0,1fr)] items-start gap-4 wide:grid-cols-[17rem_minmax(0,1fr)] wide:gap-5">
            <div className="sticky top-4 max-h-[calc(100vh-10rem)] overflow-y-auto">
                <DepartmentTree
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
            </div>

            <div className="min-w-0 space-y-4 wide:space-y-5">
            <Card className="space-y-4 p-4">
                {/* Dates get a fixed 10rem so dd/mm/yyyy never clips (1366 px laptops, 2026-11-30). */}
                <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_10rem_10rem_auto]">
                    <TextField
                        label="Search"
                        placeholder="Name, code or PIN…"
                        value={search}
                        onChange={(e) => onSearch(e.target.value)}
                    />
                    <SelectField label="Device" value={filters.device_id} onChange={(e) => set('device_id', e.target.value)}>
                        <option value="">All devices</option>
                        {devices.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                    </SelectField>
                    <DateField label="From" value={filters.from} onChange={(e) => set('from', e.target.value)} />
                    <DateField label="To" value={filters.to} onChange={(e) => set('to', e.target.value)} />
                    {hasFilters && (
                        <Button variant="ghost" onClick={() => onFilter(NO_FILTERS)}>
                            Clear filters
                        </Button>
                    )}
                </div>
            </Card>

            <TableShell fit>
                <Thead>
                    <tr>
                        <th className={`${HEAD} min-w-[14rem] text-left`}>Employee</th>
                        <th className={`${HEAD} text-left`}>Code</th>
                        <th className={`${HEAD} text-left`}>Device user ID</th>
                        <th className={`${HEAD} text-left`}>Device</th>
                        <th className={`${HEAD} text-left`}>Method</th>
                        <th className={`${HEAD} text-left`}>Date</th>
                        <th className={`${HEAD} text-right`}>Time</th>
                    </tr>
                </Thead>
                <tbody className="divide-y divide-slate-100">
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={7}>
                                <EmptyState
                                    title="No punches found"
                                    hint={hasFilters ? 'No punches match these filters. Try widening the date range.' : 'Sync a device to pull attendance in.'}
                                    action={hasFilters && (
                                        <Button variant="secondary" onClick={() => onFilter(NO_FILTERS)}>
                                            Clear filters
                                        </Button>
                                    )}
                                />
                            </td>
                        </tr>
                    )}
                    {rows.map((log) => {
                        const { date, time } = formatPunch(log.punched_at);
                        // A punch the sync could not attribute to anybody has no
                        // employee to show, so that row is not a link.
                        // A visitor from a company this user cannot open is shown, not opened (2026-12-01).
                        const openable = !!log.employee_id && log.employee_visible !== false;

                        return (
                            <tr
                                key={log.id}
                                onClick={openable ? () => onSelect(log) : undefined}
                                onKeyDown={openable ? (event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                        event.preventDefault();
                                        onSelect(log);
                                    }
                                } : undefined}
                                tabIndex={openable ? 0 : undefined}
                                role={openable ? 'button' : undefined}
                                aria-label={openable ? `View ${log.employee_name || 'employee'} details` : undefined}
                                className={`transition-colors duration-150 ${
                                    openable ? `cursor-pointer hover:bg-violet-50/40 ${FOCUS}` : 'hover:bg-slate-50/70'
                                }`}
                            >
                                <td className={`${CELL} font-medium text-slate-900`}>
                                    {/* The person's photo, or initials (owner, 2026-11-05). */}
                                    <div className="flex items-center gap-3">
                                        <Avatar src={log.employee_photo_url} name={log.employee_name || log.terminal_user_name} />
                                        <span className="min-w-0">
                                            {log.employee_name || <UnmatchedName log={log} />}
                                            {/* Punched on another company's terminal (owner, 2026-12-01). */}
                                            <MultiCompanyBadge companies={log.employee_companies} className="ml-2" />
                                            {log.guest_company_name && (
                                                <Badge tone="blue" className="ml-2 align-middle" title={`${log.employee_name} belongs to ${log.guest_company_name}; this punch was on ${log.device_name}.`}>
                                                    From {log.guest_company_name}
                                                </Badge>
                                            )}
                                        </span>
                                    </div>
                                </td>
                                <td className={`${CELL} whitespace-nowrap font-mono text-xs text-slate-600`}>{log.employee_code || '—'}</td>
                                {/* The number the terminal recorded — amber when it is not their
                                    Personnel ID (e.g. a terminal that could not move them). */}
                                <td
                                    className={`${CELL} whitespace-nowrap font-mono text-xs ${log.employee_code && String(log.device_user_id) !== String(log.employee_code) ? 'text-amber-700' : 'text-slate-600'}`}
                                    title={log.employee_code && String(log.device_user_id) !== String(log.employee_code) ? `Recorded by ${log.device_name || 'the terminal'} under ${log.device_user_id}, not their Personnel ID ${log.employee_code}` : undefined}
                                >
                                    {log.device_user_id || '—'}
                                </td>
                                <td className={`${CELL} whitespace-nowrap text-slate-600`}>{log.device_name || '—'}</td>
                                <td className={`${CELL} whitespace-nowrap text-slate-600`}>{verifyLabel(log.verify_method)}</td>
                                <td className={`${CELL} whitespace-nowrap text-slate-600`}>{date}</td>
                                <td className={`${CELL} whitespace-nowrap text-right font-semibold tabular-nums text-slate-700`}>{time}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </TableShell>

            <Pager pagination={pagination} onPage={onPage} loading={loading} noun="punches" />
            </div>
            </div>
        </div>
    );
}
