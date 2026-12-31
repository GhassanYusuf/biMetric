import { Pager, ActionMenu } from '../../shared/ui';
import AutoPushToggle from './AutoPushToggle';
import { hasNoPunches, NoPunchesBadge, NoPunchHighlightToggle } from './NoPunchHighlight';
import { FOCUS } from '../../shared/theme';
import { CardCell, FingerprintCell, TerminalsCell, enrollmentsOf, rosterEnrollment } from './enrollmentCells';
import EmployeeFilters from './EmployeeFilters';
import { EmploymentBadges, MultiCompanyBadge, orgOf, placesOf } from './employeeLabels';
import DepartmentTree from './DepartmentTree';
import { Link } from 'react-router-dom';
import { employeeRowActions } from './rowActions';
import { useRef, useState } from 'react';
import { useEscapeKey } from '../../shared/useEscapeKey';
import { ICON, M_CARD, MAvatar, MBadge, MEmpty, MIcon, MPageHeader, MPrimary, MRoundButton, MSearch, MSegmented, MSoft } from '../../shared/mobile';
import { SelectBox, SelectionBar } from './BulkSelection';

/*
| Phone employees, owner's mobile redesign (2026-12-03, draft/mobile-design/s03): search pill and a filter
| sheet, the employment control, and one card of rows grouped by first letter. Every filter, switch and
| action the page had is still here: the tree, the filters, the no-punch highlight, auto-push, export,
| scan / move / read live in the filter sheet; a row still opens the person's actions menu.
| Not drawn (the list does not load it): each person's present/absent today.
|
| Before 2026-12-03: search + stacked tap-friendly cards (no wide table).
|
| Each card is three stacked bands rather than one flex row: identity, enrollment,
| actions. The single-row version overflowed at 360px once the hand diagram and
| card number joined the department badge and both buttons.
*/
export default function EmployeesMobile({
    rows, search, onSearch, filters, onFilters, companies, departments, unassignedCount, treeOverlap = 0, treeCountKind, departmentsLoaded, devices, filterDevices,
    canCreate, canDelete, canEnroll, canFingerprint, canUpdate, canReadDevice,
    readingDevice, total, loading, pagination, onPage,
    autoPush, savingAutoPush, canManageSettings, onToggleAutoPush,
    onAdd, onDelete, onEdit, onPush, onMerge, onScan, onMoveTerminal, highlightNoPunches, onToggleHighlightNoPunches, onEnroll, onReadFingerprints, onPushFingerprints, onView, onReadFromDevice, onReport, exportItems,
    selectable = false, selectedIds = [], onToggleSelect, onSelectPage, onClearSelection, onBulkDelete, onBulkMove, onBulkGiveAccess, onBulkRemoveAccess,
}) {
    const searching = search.trim().length > 0;
    const filtering = Object.values(filters ?? {}).some((v) => v !== '' && v != null);
    const ticked = new Set(selectedIds);

    /*
     | The card is the menu trigger (2026-10-05), the same decision as the desktop
     | row: tap anywhere on the person, their actions drop down, and there is no
     | separate button to hunt for with a thumb.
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
        menuAnchor.current = event.currentTarget;
        setMenuPoint({ x: event.clientX, y: event.clientY });
        setMenuFocus('none');
        setMenuFor(employee.id);
    }

    function openMenuFromKey(event, employee, focus) {
        if (menuFor === employee.id) return;
        menuAnchor.current = event.currentTarget;
        setMenuPoint(null);
        setMenuFocus(focus);
        setMenuFor(employee.id);
    }

    const [sheet, setSheet] = useState(false);
    useEscapeKey(() => setSheet(false), sheet);
    const status = filters?.status ?? '';
    const setStatus = (v) => onFilters({ ...(filters ?? {}), status: v });
    const fullName = (e) => [e.name, e.last_name].filter(Boolean).join(' ');
    const activeFilters = Object.entries(filters ?? {}).filter(([k, v]) => k !== 'status' && v !== '' && v != null).length;

    // Rows grouped by first letter, in the order the server sent them.
    const groups = [];
    rows.forEach((e, i) => {
        const letter = (fullName(e).trim()[0] ?? '#').toUpperCase();
        const last = groups[groups.length - 1];
        if (last && last.letter === letter) last.rows.push([e, i]);
        else groups.push({ letter, rows: [[e, i]] });
    });

    return (
        <div className="space-y-4">
            <MPageHeader
                context={searching ? `${rows.length} matching` : `${(total ?? rows.length).toLocaleString()} ${status === '' ? 'current staff' : status === 'all' ? 'total' : status}`}
                title="Employees"
                actions={canCreate && <MRoundButton icon="plus" label="Add employee" primary onClick={onAdd} />}
            />

            <MSearch
                value={search}
                onChange={onSearch}
                placeholder="Name, ID or department"
                label="Search employees"
                aside={<MRoundButton icon="filter" label={activeFilters ? `Filters and tools, ${activeFilters} on` : 'Filters and tools'} dot={activeFilters > 0} onClick={() => setSheet(true)} />}
            />

            {/* Employment status: the existing Status filter ('' = current staff, the default). */}
            <MSegmented
                label="Employment"
                value={['', 'active', 'inactive'].includes(status) ? status : ''}
                onChange={setStatus}
                options={[{ value: '', label: 'Current' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]}
            />

            <SelectionBar
                className="sticky top-2 z-10"
                count={selectedIds.length}
                pageCount={rows.length}
                onSelectPage={onSelectPage}
                onClear={onClearSelection}
                onMove={onBulkMove}
                onDelete={onBulkDelete}
                onGiveAccess={onBulkGiveAccess}
                onRemoveAccess={onBulkRemoveAccess}
            />

            {rows.length === 0 ? (
                <div className={M_CARD}>
                    <MEmpty
                        title={searching || filtering ? 'No matches' : 'No employees yet'}
                        hint={searching
                            ? `Nothing matches "${search.trim()}".`
                            : filtering
                                ? 'No employee matches these filters. Clear them to see the whole roster.'
                                : 'Import the staff list with `php artisan staff:import`, or add one by hand.'}
                        action={!searching && !filtering && (
                            <div className="flex flex-wrap justify-center gap-2">
                                {canCreate && <MPrimary onClick={onAdd}>Add your first employee</MPrimary>}
                                <Link to="/employees/sample/report" className="inline-flex min-h-[48px] items-center rounded-xl px-4 text-[15px] font-bold text-[#4F2DBA]">See a sample report</Link>
                            </div>
                        )}
                    />
                </div>
            ) : (
                <div className={`${M_CARD} overflow-hidden`}>
                    {groups.map((g) => (
                        <div key={`${g.letter}-${g.rows[0][1]}`}>
                            <div className="px-4 pb-1 pt-3 text-xs font-bold text-[#6B6980]" aria-hidden="true">{g.letter}</div>
                            {g.rows.map(([e]) => {
                                const inactive = !e.is_active;
                                const org = orgOf(e);
                                return (
                                    <div
                                        key={e.id}
                                        role="button"
                                        tabIndex={0}
                                        aria-haspopup="menu"
                                        aria-expanded={menuFor === e.id}
                                        aria-label={`Actions for ${fullName(e)}`}
                                        onClick={(event) => toggleMenu(event, e)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleMenu(event, e); }
                                            else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); openMenuFromKey(event, e, event.key === 'ArrowDown' ? 'first' : 'last'); }
                                        }}
                                        className={`flex min-h-[64px] cursor-pointer items-center gap-3 border-t border-[#F0EFF5] px-4 py-2.5 first:border-t-0 active:bg-[#F7F7FB] ${
                                            highlightNoPunches && hasNoPunches(e) ? 'bg-[#FEF0D4]/60' : ''
                                        } ${menuFor === e.id || ticked.has(e.id) ? 'bg-[#F0EBFF]' : ''} ${FOCUS}`}
                                    >
                                        {selectable && (
                                            <SelectBox className="h-5 w-5 shrink-0" checked={ticked.has(e.id)} onChange={(on) => onToggleSelect(e.id, on)} label={`Select ${fullName(e)}`} />
                                        )}
                                        <span className={inactive ? 'opacity-60' : ''}><MAvatar id={e.id} name={fullName(e)} src={e.photo_url} /></span>
                                        <span className={`min-w-0 flex-1 ${inactive ? 'opacity-60' : ''}`}>
                                            <span className="block truncate text-[15px] font-semibold text-[#17152B]">{fullName(e)}</span>
                                            <span className="block truncate text-xs text-[#6B6980]">
                                                {[
                                                    // Every company for someone at several places (2026-12-30), else department or company.
                                                    placesOf(e).length > 1 ? placesOf(e).map((p) => p.company).join(', ') : (org.department || org.company),
                                                    `#${e.employee_code}`,
                                                ].filter(Boolean).join(' · ')}
                                                {highlightNoPunches && hasNoPunches(e) ? '' : ` · ${(e.attendance_logs_count ?? 0).toLocaleString()} punches`}
                                            </span>
                                            {/* Enrolment and terminals, as the old card showed them, when there is any. */}
                                            {(enrollmentsOf(e).length > 0 || rosterEnrollment(e).read) && (
                                                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                                    <FingerprintCell employee={e} />
                                                    <CardCell employee={e} />
                                                    <TerminalsCell employee={e} />
                                                </span>
                                            )}
                                        </span>
                                        <span className="flex shrink-0 flex-col items-end gap-1">
                                            {highlightNoPunches && hasNoPunches(e) && <NoPunchesBadge />}
                                            {inactive && <MBadge dashed>Inactive</MBadge>}
                                            <EmploymentBadges employee={e} />
                                            <MultiCompanyBadge companies={e.companies} />
                                        </span>
                                        <MIcon d={ICON.chevron} className="h-5 w-5 shrink-0 text-[#77758B]" />
                                    </div>
                                );
                            })}
                        </div>
                    ))}

                    {menuRow && (
                        <ActionMenu
                            key={menuRow.id}
                            label={`Actions for ${menuRow.name}`}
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
                </div>
            )}

            {rows.length > 0 && (
                <p className="text-center text-[13px] text-[#6B6980]">Showing {rows.length.toLocaleString()} of {(total ?? rows.length).toLocaleString()}</p>
            )}
            <Pager pagination={pagination} onPage={onPage} loading={loading} noun="employees" />

            {/* Filters and tools: everything the old phone page showed above the list. */}
            {sheet && (
                <div className="fixed inset-0 z-30 flex items-end bg-[#17152B]/40" onClick={() => setSheet(false)} role="presentation">
                    <div role="dialog" aria-modal="true" aria-label="Filters and tools" onClick={(ev) => ev.stopPropagation()} className="max-h-[92%] w-full overflow-y-auto rounded-t-[24px] bg-[#F7F7FB] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-extrabold">Filters &amp; tools</h2>
                            <MRoundButton icon="close" label="Close" onClick={() => setSheet(false)} />
                        </div>
                        <div className="space-y-4">
                            <DepartmentTree
                                variant="collapsible"
                                companies={companies}
                                departments={departments}
                                unassignedCount={unassignedCount}
                    overlap={treeOverlap}
                                countKind={treeCountKind}
                                loaded={departmentsLoaded}
                                value={filters?.org ?? ''}
                                onChange={(key) => onFilters({ ...(filters ?? {}), org: key })}
                            />
                            <EmployeeFilters search={search} onSearch={onSearch} filters={filters ?? {}} onChange={onFilters} devices={filterDevices ?? devices} companies={companies ?? []} departments={departments ?? []} stacked />
                            <div className={`${M_CARD} space-y-3 p-4`}>
                                <NoPunchHighlightToggle on={highlightNoPunches} onToggle={onToggleHighlightNoPunches} />
                                {canManageSettings && <AutoPushToggle on={autoPush} busy={savingAutoPush} onToggle={onToggleAutoPush} />}
                            </div>
                            <div className="grid gap-2">
                                <ActionMenu label="Export" className="min-h-[48px] w-full justify-center px-4 text-sm" items={exportItems} />
                                {onScan && <MSoft onClick={() => { setSheet(false); onScan(); }}>Scan for duplicates</MSoft>}
                                {onMoveTerminal && <MSoft onClick={() => { setSheet(false); onMoveTerminal(); }}>Move terminal to company</MSoft>}
                                {canReadDevice && <MSoft onClick={onReadFromDevice} disabled={readingDevice}>{readingDevice ? 'Reading terminal…' : 'Read enrollment from device'}</MSoft>}
                            </div>
                            <MPrimary className="w-full" onClick={() => setSheet(false)}>Show {(total ?? rows.length).toLocaleString()} employees</MPrimary>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
