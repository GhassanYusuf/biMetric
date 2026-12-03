import { useRef, useState } from 'react';
import { ActionMenu } from '../../shared/ui';
import { FOCUS } from '../../shared/theme';
import { StaticMap, googleMapsUrl } from '../../shared/staticMap';

/*
| The Companies page cards, shared by the desktop and mobile layouts so they cannot drift (rule 5).
|
| New design, 2026-12-01 (owner's screenshot): a map of where the company is on top, its mark and name with
| its terminals online, a People / Departments / No dept. row, the departments as chips, and Add department.
| Companies and departments are two tables since 2026-11-03; the page builds the list with
| shared/orgUnits.js `buildOrg` (`direct` = people in the company and in no department).
*/

export function people(n) {
    return `${n.toLocaleString()} ${n === 1 ? 'person' : 'people'}`;
}

// The initials tile's colours, picked from the name so a company keeps its colour.
const MARKS = [
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-800',
    'bg-rose-100 text-rose-700',
    'bg-indigo-100 text-indigo-700',
    'bg-teal-100 text-teal-700',
];

function markOf(name) {
    const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    const initials = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2);
    let h = 0;
    for (const ch of String(name ?? '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { initials: initials.toUpperCase(), tone: MARKS[h % MARKS.length] };
}

/** The company's logo, or its initials on a coloured tile. */
export function CompanyMark({ company, size = 'h-11 w-11' }) {
    const [failed, setFailed] = useState(false);
    if (company.logo_url && !failed) {
        return <img src={company.logo_url} alt="" onError={() => setFailed(true)} className={`${size} shrink-0 rounded-xl bg-white object-contain ring-1 ring-slate-200`} />;
    }
    const { initials, tone } = markOf(company.name);
    return <span aria-hidden="true" className={`${size} inline-flex shrink-0 items-center justify-center rounded-xl text-sm font-bold ${tone}`}>{initials}</span>;
}

/** "1 terminal online" with a green dot, "2 terminals, none online", or "No terminals". */
function TerminalsLine({ company }) {
    const active = Number(company.devices_active_count ?? 0);
    const total = active + Number(company.devices_inactive_count ?? 0);
    const online = company.devices_online_count == null ? null : Number(company.devices_online_count);

    if (total === 0) return <span className="text-sm text-slate-500">No terminals</span>;
    if (online === null) return <span className="text-sm text-slate-500">{total} terminal{total === 1 ? '' : 's'}</span>;

    return (
        <span className="flex items-center gap-1.5 text-sm text-slate-600">
            <span className={`h-2 w-2 rounded-full ${online > 0 ? 'bg-emerald-500' : 'bg-slate-400'}`} aria-hidden="true" />
            {online > 0
                ? `${online} terminal${online === 1 ? '' : 's'} online`
                : `${total} terminal${total === 1 ? '' : 's'}, none online`}
        </span>
    );
}

/** The map strip: the pin, the location label, and ↗ to open it in Google Maps. */
function CompanyMap({ company, canManage, onSetLocation }) {
    const hasPoint = company.latitude != null && company.longitude != null;
    const label = company.location || (hasPoint ? 'On the map' : null);

    return (
        <div className="relative h-36 overflow-hidden rounded-xl">
            {hasPoint ? (
                <StaticMap
                    lat={Number(company.latitude)}
                    lng={Number(company.longitude)}
                    zoom={15}
                    span={{ x: 260, y: 90 }}
                    className="h-full"
                    label={`Map: ${company.name}${company.location ? `, ${company.location}` : ''}`}
                />
            ) : (
                // No point yet: a quiet drawn placeholder, never a made-up place.
                <div className="flex h-full flex-col items-center justify-center gap-2 bg-[repeating-linear-gradient(135deg,#f1f5f9_0_12px,#e2e8f0_12px_14px)]">
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-600">No location set</span>
                    {canManage && (
                        <button type="button" onClick={onSetLocation} className={`rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-700 ${FOCUS}`}>
                            Set location
                        </button>
                    )}
                </div>
            )}

            {hasPoint && label && (
                <span className="absolute bottom-2 left-2 inline-flex max-w-[70%] items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm">
                    <svg className="h-3.5 w-3.5 shrink-0 text-violet-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s7-7.6 7-12a7 7 0 10-14 0c0 4.4 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
                    <span className="truncate">{label}</span>
                </span>
            )}
            {hasPoint && (
                <a
                    href={googleMapsUrl(Number(company.latitude), Number(company.longitude))}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${company.name}'s location in Google Maps`}
                    title="Open in Google Maps"
                    className={`absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm hover:text-violet-700 ${FOCUS}`}
                >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
                </a>
            )}
        </div>
    );
}

/** One number over its label, in the card's stats row. */
function Figure({ value, label, warn = false }) {
    return (
        <div className="flex-1 px-2 py-2.5 text-center">
            <div className={`text-lg font-bold tabular-nums ${warn && value > 0 ? 'text-amber-700' : 'text-slate-900'}`}>{value.toLocaleString()}</div>
            <div className="text-xs text-slate-500">{label}</div>
        </div>
    );
}

/** A department as a chip; a manager opens its Edit / Delete menu from it. */
export function DepartmentChip({ department, canManage, onEdit, onDelete }) {
    const [open, setOpen] = useState(false);
    const anchor = useRef(null);
    const count = Number(department.employees_count ?? 0);
    const body = (
        <>
            <span className="truncate">{department.name}</span>
            <span className="rounded-full bg-white px-1.5 text-[11px] font-semibold tabular-nums text-violet-700">{count}</span>
        </>
    );
    const chip = 'inline-flex max-w-full items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-800';

    if (!canManage) return <span className={chip} title={`${department.name}: ${people(count)}`}>{body}</span>;

    return (
        <>
            <button
                ref={anchor}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`${department.name}, ${people(count)}. Actions`}
                className={`${chip} hover:bg-violet-100 ${FOCUS}`}
            >
                {body}
            </button>
            {open && (
                <ActionMenu
                    label={`Actions for ${department.name}`}
                    hideTrigger
                    anchorRef={anchor}
                    open
                    align="left"
                    onOpenChange={(next) => !next && setOpen(false)}
                    items={[
                        { key: 'edit', label: 'Edit department', onSelect: () => onEdit(department, 'department') },
                        { key: 'delete', label: 'Delete department', tone: 'danger', onSelect: () => onDelete(department, 'department') },
                    ]}
                />
            )}
        </>
    );
}

/** One company, as the 2026-12-01 design draws it. */
export function CompanyCard({ company, canManage, onAddDepartment, onEdit, onDelete, onLogo, onRemoveLogo }) {
    const ppl = Number(company.employees_count ?? 0);
    const direct = Number(company.direct ?? 0);

    return (
        <article className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_4px_16px_-8px_rgba(16,24,40,0.08)]" aria-label={company.name}>
            <CompanyMap company={company} canManage={canManage} onSetLocation={() => onEdit(company, 'company')} />

            <div className="flex items-center gap-3 px-1">
                <CompanyMark company={company} />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-slate-900">{company.name}</h2>
                    <TerminalsLine company={company} />
                </div>
                {canManage && <CompanyActions company={company} onEdit={onEdit} onDelete={onDelete} onLogo={onLogo} onRemoveLogo={onRemoveLogo} />}
            </div>

            <div className="flex divide-x divide-slate-200/70 rounded-xl bg-slate-50">
                <Figure value={ppl} label="People" />
                <Figure value={company.departments.length} label="Departments" />
                <Figure value={direct} label="No dept." warn />
            </div>

            {company.departments.length === 0 ? (
                <p className="px-1 text-sm text-slate-500">No departments yet</p>
            ) : (
                <div className="flex flex-wrap gap-1.5 px-1">
                    {company.departments.map((d) => (
                        <DepartmentChip key={d.id} department={d} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
                    ))}
                </div>
            )}

            {canManage && (
                <button
                    type="button"
                    onClick={() => onAddDepartment(company)}
                    className={`mt-auto flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-violet-50 text-sm font-semibold text-violet-700 hover:bg-violet-100 ${FOCUS}`}
                >
                    <span aria-hidden="true">+</span> Add department
                </button>
            )}
        </article>
    );
}

/** The page header's summary chips: companies, departments, people, and those in no department. */
export function OrgSummary({ companies, unassigned }) {
    const departments = companies.reduce((n, c) => n + c.departments.length, 0);
    const ppl = companies.reduce((n, c) => n + Number(c.employees_count ?? 0), 0) + Number(unassigned ?? 0);
    const noDept = companies.reduce((n, c) => n + Number(c.direct ?? 0), 0);
    const chip = 'rounded-full px-2.5 py-1 text-xs font-medium';
    return (
        <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={`${chip} bg-white text-slate-700 ring-1 ring-slate-200`}>{companies.length} compan{companies.length === 1 ? 'y' : 'ies'}</span>
            <span className={`${chip} bg-white text-slate-700 ring-1 ring-slate-200`}>{departments} department{departments === 1 ? '' : 's'}</span>
            <span className={`${chip} bg-white text-slate-700 ring-1 ring-slate-200`}>{people(ppl)}</span>
            {noDept > 0 && <span className={`${chip} bg-amber-50 text-amber-800 ring-1 ring-amber-200`}>{noDept.toLocaleString()} without a department</span>}
        </div>
    );
}

/** The company's ⋯ menu: edit name and location, logo, delete (shared by the card and the phone list). */
export function CompanyActions({ company, onEdit, onDelete, onLogo, onRemoveLogo }) {
    // A hidden file input behind "Add logo" (2026-11-11).
    const file = useRef(null);
    return (
        <>
            <input
                ref={file}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onLogo?.(company, f); }}
            />
            <ActionMenu
                dots
                className="border-transparent"
                label={`Actions for ${company.name}`}
                items={[
                    { key: 'edit', label: 'Edit name and location', onSelect: () => onEdit(company, 'company') },
                    { key: 'logo', label: company.logo_url ? 'Change logo' : 'Add logo', onSelect: () => file.current?.click() },
                    company.logo_url && { key: 'nologo', label: 'Remove logo', onSelect: () => onRemoveLogo?.(company) },
                    { separator: true, key: 'sep' },
                    { key: 'delete', label: 'Delete company', tone: 'danger', onSelect: () => onDelete(company, 'company') },
                ]}
            />
        </>
    );
}
