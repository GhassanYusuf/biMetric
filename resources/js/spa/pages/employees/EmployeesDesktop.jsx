import { ActionMenu, Avatar, Button, EmptyState, Pager, PageHeader, TableShell, Thead } from '../../shared/ui';
import AutoPushToggle from './AutoPushToggle';
import { hasNoPunches, NoPunchesBadge, NoPunchHighlightToggle } from './NoPunchHighlight';
import { FOCUS } from '../../shared/theme';
import { CardCell, DeviceUserIdCell, FingerprintCell, TerminalsCell, syncedAgo } from './enrollmentCells';
import EmployeeFilters from './EmployeeFilters';
import DepartmentTree from './DepartmentTree';
import { Link } from 'react-router-dom';
import { employeeRowActions } from './rowActions';
import { EmploymentBadges, MultiCompanyBadge, orgOf, placesOf } from './employeeLabels';
import { useRef, useState } from 'react';
import { SelectBox, SelectionBar } from './BulkSelection';

// Desktop employees: toolbar + wide data table.

// Cell padding: tighter in a narrow page column (`wide:`, a container query), where the 11 columns compete for about 1000 px (responsive-desktop, 2026-11-30).
const HEAD = 'px-3 py-3 wide:px-5';
const CELL = 'px-3 py-3 wide:px-5 wide:py-3.5';
export default function EmployeesDesktop({
    rows, search, onSearch, filters, onFilters, companies, departments, unassignedCount, treeOverlap = 0, treeCountKind, departmentsLoaded, devices, filterDevices,
    canCreate, canDelete, canEnroll, canFingerprint, canUpdate, canReadDevice,
    readingDevice, total, loading, pagination, onPage,
    autoPush, savingAutoPush, canManageSettings, onToggleAutoPush,
    onAdd, onDelete, onEdit, onPush, onMerge, onScan, onMoveTerminal, highlightNoPunches, onToggleHighlightNoPunches, onEnroll, onReadFingerprints, onPushFingerprints, onView, onReadFromDevice, onReport, exportItems,
    selectable = false, selectedIds = [], onToggleSelect, onSelectPage, onClearSelection, onBulkDelete, onBulkMove, onBulkGiveAccess, onBulkRemoveAccess,
}) {
    const searching = search.trim().length > 0;
    const filtering = Object.values(filters ?? {}).some((v) => v !== '' && v != null);
    // Not a count of the whole roster — only of what is on screen. Said that way in the
    // banner below, because "12 missing" would read as an estate-wide figure.
    const lastRead = syncedAgo(rows);
    const ticked = new Set(selectedIds);
    const allTicked = rows.length > 0 && rows.every((r) => ticked.has(r.id));
    const cols = selectable ? 12 : 11;

    /*
     | The row is the menu trigger (2026-10-05): tapping anywhere on an employee
     | drops their actions down, so there is no Actions button to aim at. One menu
     | at a time — `menuFor` is the employee id, and `menuAnchor` is that row's DOM
     | node for the panel to measure itself against. The click handler takes the
     | node from the event rather than a ref map: the element is already in hand,
     | and a map keyed by id has to be kept in step with the rows.
     */
    const [menuFor, setMenuFor] = useState(null);
    const [menuFocus, setMenuFocus] = useState('none');
    const [menuPoint, setMenuPoint] = useState(null);
    const menuAnchor = useRef(null);
    const menuRow = menuFor == null ? null : rows.find((r) => r.id === menuFor) ?? null;

    function toggleMenu(event, employee) {
        if (menuFor === employee.id) {
            setMenuFor(null);
            return;
        }
        // Where they clicked, in viewport coordinates, so the panel drops from the
        // pointer rather than from the row's far edge (2026-10-05).
        menuAnchor.current = event.currentTarget;
        setMenuPoint({ x: event.clientX, y: event.clientY });
        // Enter/Space leave the keyboard where it is, on the row (rule 7).
        setMenuFocus('none');
        setMenuFor(employee.id);
    }

    // Keyboard has no pointer, so the row's own box is the anchor instead.
    function openMenuFromKey(event, employee, focus) {
        if (menuFor === employee.id) return;
        menuAnchor.current = event.currentTarget;
        setMenuPoint(null);
        setMenuFocus(focus);
        setMenuFor(employee.id);
    }

    return (
        <div className="space-y-4 wide:space-y-5">
            <PageHeader
                title="Employees"
                subtitle={
                    (searching
                        ? `${rows.length} matching`
                        : `${(total ?? rows.length).toLocaleString()} on the roster`)
                    + ' · tap a row for its actions'
                }
            >
                {/* Administrator only by default (owner, 2026-11-22): needs employees.duplicates, which the
                    Administrator level always holds. Was open to everyone from 2026-10-06. */}
                {onScan && <Button variant="secondary" onClick={() => onScan()}>Scan for duplicates</Button>}
                {onMoveTerminal && <Button variant="secondary" onClick={onMoveTerminal}>Move terminal to company</Button>}
                {/* Exports the list as filtered: all employees, or the tree's company. */}
                <ActionMenu label="Export" className="min-h-[42px] px-4 text-sm" items={exportItems} />
                {canReadDevice && (
                    <Button variant="secondary" loading={readingDevice} onClick={onReadFromDevice}>
                        {readingDevice ? 'Reading terminal…' : 'Read from device'}
                    </Button>
                )}
                {canCreate && <Button onClick={onAdd}>+ Add employee</Button>}
            </PageHeader>

            {/*
              * Tree on the left, roster on the right (2026-10-11). The tree picks the
              * group; the bar above the table narrows within it. Sticky so a long
              * page keeps the grouping in reach; min-w-0 on the right column lets
              * the wide table scroll inside it instead of pushing the page sideways.
              */}
            <div className="grid grid-cols-[13rem_minmax(0,1fr)] items-start gap-4 wide:grid-cols-[17rem_minmax(0,1fr)] wide:gap-5">
            <div className="sticky top-4 max-h-[calc(100vh-10rem)] overflow-y-auto">
                <DepartmentTree
                    companies={companies}
                    departments={departments}
                    unassignedCount={unassignedCount}
                    overlap={treeOverlap}
                    countKind={treeCountKind}
                    loaded={departmentsLoaded}
                    value={filters?.org ?? ''}
                    onChange={(key) => onFilters({ ...(filters ?? {}), org: key })}
                />
            </div>

            <div className="min-w-0 space-y-4 wide:space-y-5">
            {/* The endpoint paginates, so this table is one page of the roster. The
                pager below says so, with the real total — a banner alone was easy to
                read as "that is everybody" once it had been dismissed. */}
            <EmployeeFilters
                search={search}
                onSearch={onSearch}
                filters={filters ?? {}}
                onChange={onFilters}
                devices={filterDevices ?? devices}
                companies={companies ?? []}
                departments={departments ?? []}
                extra={(
                    <>
                        <NoPunchHighlightToggle on={highlightNoPunches} onToggle={onToggleHighlightNoPunches} />
                        {canManageSettings && <AutoPushToggle on={autoPush} busy={savingAutoPush} onToggle={onToggleAutoPush} />}
                    </>
                )}
            />

            <SelectionBar
                count={selectedIds.length}
                pageCount={rows.length}
                onSelectPage={onSelectPage}
                onClear={onClearSelection}
                onMove={onBulkMove}
                onDelete={onBulkDelete}
                onGiveAccess={onBulkGiveAccess}
                onRemoveAccess={onBulkRemoveAccess}
            />

            <TableShell fit>
                <Thead>
                    <tr>
                        {selectable && (
                            <th className="py-3 pl-5 pr-1" style={{ width: '1%' }}>
                                <SelectBox
                                    checked={allTicked}
                                    indeterminate={selectedIds.length > 0}
                                    onChange={(on) => (on ? onSelectPage() : onClearSelection())}
                                    label="Select everyone on this page"
                                />
                            </th>
                        )}
                        {/* Position in the list as shown, so it renumbers with the
                            filters rather than pretending to be a stable id. No font
                            of its own — Thead styles every header, and a column that
                            opts out of that stops looking like part of the table. */}
                        <th className={`${HEAD} text-center`} style={{ width: '1%' }}>No.</th>
                        <th className={`${HEAD} min-w-[14rem] text-left`}>Name</th>
                        <th className={`${HEAD} text-left`}>Code</th>
                        <th className={`${HEAD} text-left`}>Device user ID</th>
                        <th className={`${HEAD} text-left`}>Company</th>
                        <th className={`${HEAD} text-left`}>Department</th>
                        {/* Job title gives way in a narrow page column (`wide:`, a container query); it is on the person's card and in the export. */}
                        <th className={`${HEAD} hidden text-left wide:table-cell`}>Job title</th>
                        <th className={`${HEAD} text-left`}>Fingerprints</th>
                        <th className={`${HEAD} text-left`}>Card number</th>
                        <th className={`${HEAD} text-left`}>Enrolled on</th>
                        <th className={`${HEAD} text-right`}>Punches</th>
                    </tr>
                </Thead>
                <tbody>
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={cols}>
                                <EmptyState
                                    title={searching || filtering ? 'No matches' : 'No employees yet'}
                                    hint={searching
                                        ? `Nothing matches "${search.trim()}".`
                                        : filtering
                                            ? 'No employee matches these filters. Clear them to see the whole roster.'
                                            : 'Import the staff list with `php artisan staff:import`, or add one by hand.'}
                                    action={!searching && !filtering && (
                                        <div className="flex flex-wrap justify-center gap-2">
                                            {canCreate && <Button onClick={onAdd}>+ Add your first employee</Button>}
                                            {/* Lets the report be seen before anyone is on the roster. */}
                                            <Link to="/employees/sample/report" className={`inline-flex min-h-[40px] items-center rounded-xl px-4 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50 ${FOCUS}`}>See a sample report</Link>
                                        </div>
                                    )}
                                />
                            </td>
                        </tr>
                    )}
                    {rows.map((e, i) => (
                        // The row IS the menu trigger: clicking or tapping anywhere on
                        // it drops this person's actions down. Enter/Space do the same,
                        // because a row that opens a menu has to answer to the keys a
                        // button would (rule 7) — they used to open the detail dialog.
                        <tr
                            key={e.id}
                            onClick={(event) => toggleMenu(event, e)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    toggleMenu(event, e);
                                } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                                    // Opens the menu with the first/last item focused,
                                    // matching the Actions button it replaces.
                                    event.preventDefault();
                                    openMenuFromKey(event, e, event.key === 'ArrowDown' ? 'first' : 'last');
                                }
                            }}
                            tabIndex={0}
                            aria-haspopup="menu"
                            aria-expanded={menuFor === e.id}
                            aria-label={`Actions for ${[e.name, e.last_name].filter(Boolean).join(' ')}`}
                            /*
                             * Zebra first, hover second, and the order matters: Tailwind
                             * emits `hover:` after `odd:`/`even:`, so the hover tint wins
                             * over whichever stripe the row happens to sit on. Without
                             * that the highlight vanishes on every other row.
                             *
                             * The stripe is a reading aid across a wide table; the hover
                             * is the "you are on this row" signal and is deliberately
                             * stronger than both stripes.
                             *
                             * `aria-selected`-style open state is carried by the tint too,
                             * so the row that owns the menu is obvious once it drops.
                             */
                            className={`cursor-pointer transition-colors duration-150 ${
                                // No punches, with the highlight on (2026-11-03): amber in place
                                // of the stripe, and a deeper amber on hover.
                                highlightNoPunches && hasNoPunches(e)
                                    ? 'bg-amber-50 hover:bg-amber-100'
                                    : 'odd:bg-white even:bg-slate-50/70 hover:bg-violet-50'
                            } ${menuFor === e.id || ticked.has(e.id) ? 'bg-violet-50' : ''} ${FOCUS}`}
                        >
                            {selectable && (
                                // The whole cell ticks, so a near miss does not open the row's menu.
                                <td className="cursor-default py-3.5 pl-5 pr-1" onClick={(ev) => { ev.stopPropagation(); onToggleSelect(e.id, !ticked.has(e.id)); }}>
                                    <SelectBox
                                        checked={ticked.has(e.id)}
                                        onChange={(on) => onToggleSelect(e.id, on)}
                                        label={`Select ${[e.name, e.last_name].filter(Boolean).join(' ')}`}
                                    />
                                </td>
                            )}
                            <td className={`${CELL} text-center tabular-nums text-slate-600`}>{i + 1}</td>
                            <td className={CELL}>
                                <div className="flex items-center gap-3">
                                    <Avatar src={e.photo_url} name={[e.name, e.last_name].filter(Boolean).join(' ')} />
                                    <span>
                                        <span className="font-medium text-slate-900">{[e.name, e.last_name].filter(Boolean).join(' ')}</span>
                                        <EmploymentBadges employee={e} className="ml-2" />
                                        <MultiCompanyBadge companies={e.companies} className="ml-2" />
                                    </span>
                                </div>
                            </td>
                            <td className={`${CELL} whitespace-nowrap font-mono text-xs text-slate-600`}>{e.employee_code}</td>
                            <td className={CELL}>
                                <DeviceUserIdCell employee={e} />
                            </td>
                            {/* Every company, main first, each beside its department (2026-12-30). */}
                            <td className={`${CELL} text-slate-600`}>
                                {placesOf(e).map((p, k) => (
                                    <div key={k} className={k > 0 ? 'mt-1' : ''}>{p.company || '—'}</div>
                                ))}
                            </td>
                            <td className={`${CELL} text-slate-600`}>
                                {placesOf(e).map((p, k) => (
                                    <div key={k} className={k > 0 ? 'mt-1' : ''}>{p.department || '—'}</div>
                                ))}
                            </td>
                            <td className={`hidden max-w-[14rem] truncate ${CELL} text-slate-600 wide:table-cell`} title={e.job_title || undefined}>{e.job_title || '—'}</td>
                            <td className={CELL}>
                                <FingerprintCell employee={e} />
                            </td>
                            <td className={CELL}>
                                <CardCell employee={e} />
                            </td>
                            <td className={CELL}>
                                <TerminalsCell employee={e} />
                            </td>
                            <td className={`${CELL} text-right font-medium tabular-nums text-slate-700`}>
                                {highlightNoPunches && hasNoPunches(e)
                                    ? <NoPunchesBadge />
                                    : (e.attendance_logs_count ?? 0).toLocaleString()}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </TableShell>

            {/*
              * One menu for the whole table, portalled to <body> and anchored to the
              * row that opened it. Keyed on the employee so reopening the same person
              * starts the keyboard back at the top of the list.
              */}
            {menuRow && (
                <ActionMenu
                    key={menuRow.id}
                    label={`Actions for ${menuRow.name}`}
                    // Anchored to the click, not the row: the panel belongs to where
                    // the pointer is. `align` only matters to the keyboard fallback.
                    align="left"
                    hideTrigger
                    anchorRef={menuAnchor}
                    anchorPoint={menuPoint}
                    open
                    initialFocus={menuFocus}
                    onOpenChange={(next) => !next && setMenuFor(null)}
                    items={employeeRowActions(menuRow, { canUpdate, canEnroll, canFingerprint, canDelete, onReport, onView, onEdit, onPush, onEnroll, onReadFingerprints, onPushFingerprints, onMerge, onScan, onDelete })}
                />
            )}

            <Pager pagination={pagination} onPage={onPage} loading={loading} noun="employees" />
            </div>
            </div>

            <p className="text-xs text-slate-500">
                Enrolled fingers and card numbers come from the terminal's own user and template tables, as of
                the last read{lastRead ? ` (${lastRead})` : ''}. Hover a hand for the exact slots; a ZKTeco user
                record holds one card field, so nobody can have more than one.
            </p>
        </div>
    );
}
