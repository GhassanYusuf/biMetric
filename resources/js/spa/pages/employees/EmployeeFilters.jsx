import { SelectField, TextField } from '../../shared/ui';
import PlaceTags from './PlaceTags';
import { FOCUS } from '../../shared/theme';

/*
| The employee filter bar, shared by the desktop and mobile presentations.
|
| Shared rather than duplicated because rule 5 requires the two to behave
| identically — a filter that exists on one and not the other is the drift the rule
| is there to stop. Only the LAYOUT differs, and that is the `stacked` prop.
*/
export default function EmployeeFilters({
    search, onSearch,
    filters, onChange,
    devices = [],
    companies = [],
    departments = [],
    counts = null,
    stacked = false,
    extra = null,
}) {
    /*
     | Desktop widths (responsive-desktop, 2026-11-30): on the owner's 1366 px laptop the selects were squeezed
     | by the flex row until "Current staff" ran under the arrow. Each select now keeps its width (shrink-0),
     | narrower in a narrow page column (`wide:`, a container query), and the search takes what is left.
     */
    // Whole class names, never built from pieces: Tailwind only generates classes it finds written out.
    const w = (classes) => (stacked ? '' : classes);
    const keep = stacked ? '' : 'shrink-0';
    // A filter that is on should be visible as on, and clearable in one action.
    const active = Object.entries(filters).filter(([k, v]) => k !== 'placesMatch' && v !== '' && v != null && !(Array.isArray(v) && v.length === 0));

    function set(key, value) {
        onChange({ ...filters, [key]: value });
    }

    return (
        <div className="space-y-3">
            <div className={stacked ? 'space-y-3' : 'flex flex-wrap items-end gap-3'}>
                <TextField
                    placeholder="Search by name, code, department, job title or email…"
                    aria-label="Search employees"
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                    wrapperClassName={stacked ? '' : 'min-w-[12rem] flex-1 basis-56'}
                />

                {/* Department is not here: the Company › Department tree beside
                    the roster picks it (DepartmentTree.jsx, 2026-10-11). It is still
                    `filters.org` (a company or department key), so "Clear filters"
                    clears it too. */}
                {devices.length > 0 && (
                    <SelectField
                        label="Terminal"
                        aria-label="Filter by terminal"
                        value={filters.device ?? ''}
                        onChange={(e) => set('device', e.target.value)}
                        className={w('w-40 wide:w-48')}
                        wrapperClassName={keep}
                    >
                        <option value="">Any</option>
                        {/* Distinct from a device id: "nowhere" is a real state — they
                            cannot clock in at all — and is not expressible as a device. */}
                        <option value="none">On no terminal</option>
                        {devices.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                    </SelectField>
                )}

                {/* Who is administrator, and where (owner, 2026-11-10). With a terminal chosen
                    it means "on that terminal"; otherwise on any. The badge in the Terminals
                    column marks each terminal where they are administrator. */}
                {devices.length > 0 && (
                    <SelectField
                        label="Terminal role"
                        aria-label="Filter by terminal role"
                        value={filters.role ?? ''}
                        onChange={(e) => set('role', e.target.value)}
                        disabled={filters.device === 'none'}
                        className={w('w-36 wide:w-44')}
                        wrapperClassName={keep}
                    >
                        <option value="">Any</option>
                        <option value="admin">Administrator</option>
                        <option value="user">Normal user</option>
                    </SelectField>
                )}

                {/* Punches (owner, 2026-11-16): nobody's punch from any terminal, or at least
                    one. The same count as the Punches column. */}
                <SelectField
                    label="Punches"
                    aria-label="Filter by punches"
                    value={filters.punches ?? ''}
                    onChange={(e) => set('punches', e.target.value)}
                    className={w('w-36 wide:w-40')}
                    wrapperClassName={keep}
                >
                    <option value="">Any</option>
                    <option value="none">No punches</option>
                    <option value="some">Has punches</option>
                </SelectField>

                {/* Terminal user ID against Personnel ID (owner, 2026-11-16). On the chosen
                    terminal when one is chosen, otherwise on every terminal they are on. */}
                {devices.length > 0 && (
                    <SelectField
                        label="Terminal ID"
                        aria-label="Filter by terminal user ID against Personnel ID"
                        value={filters.idmatch ?? ''}
                        onChange={(e) => set('idmatch', e.target.value)}
                        disabled={filters.device === 'none'}
                        className={w('w-44 wide:w-52')}
                        wrapperClassName={keep}
                    >
                        <option value="">Any</option>
                        <option value="same">Same as Personnel ID</option>
                        <option value="different">Different from Personnel ID</option>
                    </SelectField>
                )}

                {/* Resigned people are hidden until asked for (2026-10-12): they are off
                    the terminals and no longer part of the roster anyone works from. */}
                <SelectField
                    label="Status"
                    aria-label="Filter by status"
                    value={filters.status ?? ''}
                    onChange={(e) => set('status', e.target.value)}
                    className={w('w-36 wide:w-44')}
                    wrapperClassName={keep}
                >
                    <option value="">Current staff</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="resigned">Resigned</option>
                    <option value="all">Everyone</option>
                </SelectField>

                {/* Company / department tags (owner, 2026-12-31). */}
                {companies.length > 0 && (
                    <PlaceTags
                        companies={companies}
                        departments={departments}
                        value={filters.places ?? []}
                        fromTree={/^[cd]:\d+$/.test(filters.org ?? '') ? filters.org : null}
                        match={filters.placesMatch ?? 'all'}
                        onChange={(places, placesMatch) => onChange({ ...filters, places, placesMatch })}
                        className={stacked ? '' : 'basis-full'}
                    />
                )}

                {/* Page-level switches (highlight, auto-push) sit at the end of the same row on a computer. */}
                {extra && <div className="ml-auto flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 self-center">{extra}</div>}
            </div>

            {active.length > 0 && (
                <button
                    type="button"
                    onClick={() => onChange({})}
                    className={`rounded-lg px-1 py-0.5 text-xs font-medium text-violet-700 underline underline-offset-2 ${FOCUS}`}
                >
                    Clear {active.length} filter{active.length === 1 ? '' : 's'}
                </button>
            )}
        </div>
    );
}
