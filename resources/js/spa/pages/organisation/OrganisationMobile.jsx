import { useState } from 'react';
import { InlineAlert } from '../../shared/ui';
import { CompanyActions, CompanyCard, CompanyMark, DepartmentChip, people } from './parts';
import { ICON, M_CARD, M_FOCUS, MBadge, MEmpty, MIcon, MOverline, MPageHeader, MPrimary, MRoundButton, MSearch, MSegmented, MSoft } from '../../shared/mobile';

/*
| Phone companies, owner's mobile redesign (2026-12-03, draft/mobile-design/s10; owner chose the design's
| list over the map cards on phones). A summary of who still needs a department, To fix / Complete / All,
| search, and one card of companies sorted by most people without a department. A row opens to its
| placement bar, department chips (edit / delete from each chip) and Add department; the ⋯ menu keeps edit
| name and location, logo and delete. Companies with nobody in them sit under "Not set up yet".
| The map button switches to the map cards (the desktop's view, stacked); the same button switches back.
*/
export default function OrganisationMobile({ companies, allCompanies, search, onSearch, unassigned, canManage, onAddCompany, onAddDepartment, onEdit, onDelete, onLogo, onRemoveLogo }) {
    const [filter, setFilter] = useState('fix');
    const [open, setOpen] = useState(null);
    const [mapView, setMapView] = useState(false);

    const all = allCompanies ?? companies;
    const departments = all.reduce((n, c) => n + c.departments.length, 0);
    const total = all.reduce((n, c) => n + Number(c.employees_count ?? 0), 0);
    const toPlace = all.reduce((n, c) => n + Number(c.direct ?? 0), 0);
    const placed = Math.max(0, total - toPlace);
    const pct = total > 0 ? Math.round((placed / total) * 100) : 0;

    const peopled = companies.filter((c) => Number(c.employees_count ?? 0) > 0);
    const empty = companies.filter((c) => Number(c.employees_count ?? 0) === 0);
    const toFix = peopled.filter((c) => Number(c.direct ?? 0) > 0);
    const complete = peopled.filter((c) => Number(c.direct ?? 0) === 0);
    const shown = (filter === 'fix' ? toFix : filter === 'done' ? complete : peopled)
        .slice().sort((a, b) => Number(b.direct ?? 0) - Number(a.direct ?? 0) || a.name.localeCompare(b.name));

    const row = (c, { noPeople = false } = {}) => {
        const ppl = Number(c.employees_count ?? 0);
        const direct = Number(c.direct ?? 0);
        const isOpen = open === c.id;
        const cpct = ppl > 0 ? Math.round(((ppl - direct) / ppl) * 100) : 0;
        const terminals = Number(c.devices_active_count ?? 0) + Number(c.devices_inactive_count ?? 0);
        const online = Number(c.devices_online_count ?? 0);
        return (
            <div key={c.id}>
                <div className="flex min-h-[64px] items-center gap-3 px-4 py-2.5">
                    <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen} className={`flex min-w-0 flex-1 items-center gap-3 rounded-[12px] text-left ${M_FOCUS}`}>
                        <CompanyMark company={c} />
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-semibold text-[#17152B]">{c.name}</span>
                            <span className="block truncate text-xs text-[#6B6980]">
                                {noPeople
                                    ? (terminals > 0 ? `${online} terminal${online === 1 ? '' : 's'} online` : 'No terminals')
                                    : `${people(ppl)} · ${c.departments.length} department${c.departments.length === 1 ? '' : 's'}`}
                            </span>
                        </span>
                        {noPeople
                            ? <MBadge tone="neutral">No people</MBadge>
                            : direct > 0 ? <MBadge tone="warning">{direct} unassigned</MBadge> : <MBadge tone="success">Complete</MBadge>}
                        <MIcon d={ICON.chevron} className={`h-5 w-5 shrink-0 text-[#77758B] transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`} />
                    </button>
                </div>
                {isOpen && (
                    <div className="space-y-3 px-4 pb-4">
                        {!noPeople && (
                            <div>
                                <div className="flex justify-between text-xs text-[#6B6980]"><span>{ppl - direct} of {ppl} placed</span><span className="font-semibold tabular-nums">{cpct}%</span></div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#FEF0D4]" role="img" aria-label={`${cpct}% placed in a department`}>
                                    <div className="h-full rounded-full bg-[#673DE6]" style={{ width: `${cpct}%` }} />
                                </div>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <p className="min-w-0 flex-1 truncate text-xs text-[#6B6980]">{c.location || 'No location set'}</p>
                            {canManage && <CompanyActions company={c} onEdit={onEdit} onDelete={onDelete} onLogo={onLogo} onRemoveLogo={onRemoveLogo} />}
                        </div>
                        {c.departments.length === 0
                            ? <p className="text-sm text-[#6B6980]">No departments yet</p>
                            : <div className="flex flex-wrap gap-1.5">{c.departments.map((d) => <DepartmentChip key={d.id} department={d} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />)}</div>}
                        {canManage && <MSoft className="w-full" onClick={() => onAddDepartment(c)}><MIcon d={ICON.plus} className="h-4 w-4" /> Add department</MSoft>}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-5">
            <MPageHeader
                back
                context={`${all.length} compan${all.length === 1 ? 'y' : 'ies'} · ${departments} department${departments === 1 ? '' : 's'}`}
                title="Companies"
                actions={canManage && <MRoundButton icon="plus" label="Add company" primary onClick={onAddCompany} />}
            />

            {total > 0 && (
                <div className={`${M_CARD} flex items-center gap-3 p-4`}>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF0D4] text-[#955E05]"><MIcon d={ICON.building} /></span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-bold">
                            {toPlace > 0 ? <><span className="text-[#955E05]">{toPlace.toLocaleString()} {toPlace === 1 ? 'person needs' : 'people need'}</span> a department</> : 'Everyone is in a department'}
                        </p>
                        <p className="text-xs text-[#6B6980]">{placed.toLocaleString()} of {total.toLocaleString()} placed</p>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#FEF0D4]" role="img" aria-label={`${pct}% placed`}>
                            <div className="h-full rounded-full bg-[#673DE6]" style={{ width: `${pct}%` }} />
                        </div>
                    </div>
                    <span className="text-lg font-extrabold tabular-nums">{pct}%</span>
                </div>
            )}

            {unassigned > 0 && (
                <InlineAlert tone="info">{people(unassigned)} {unassigned === 1 ? 'is' : 'are'} in no company. Set it in each employee's form.</InlineAlert>
            )}

            {!mapView && (
                <MSegmented
                    label="Show"
                    value={filter}
                    onChange={setFilter}
                    options={[
                        { value: 'fix', label: `To fix ${toFix.length}` },
                        { value: 'done', label: `Complete ${complete.length}` },
                        { value: 'all', label: `All ${peopled.length}` },
                    ]}
                />
            )}

            <MSearch
                value={search}
                onChange={onSearch}
                placeholder="Search companies"
                label="Search companies"
                aside={<MRoundButton icon={mapView ? 'filter' : 'map'} label={mapView ? 'Show the list' : 'Show the map view'} onClick={() => setMapView((v) => !v)} />}
            />

            {all.length === 0 ? (
                <div className={M_CARD}>
                    <MEmpty title="No companies yet" hint="Add a company, then the departments inside it." action={canManage && <MPrimary onClick={onAddCompany}>Add your first company</MPrimary>} />
                </div>
            ) : companies.length === 0 ? (
                <div className={M_CARD}><MEmpty title="No matches" hint={`No company, location or department matches “${search.trim()}”.`} /></div>
            ) : mapView ? (
                <div className="space-y-3">
                    {companies.map((c) => (
                        <CompanyCard key={c.id} company={c} canManage={canManage} onAddDepartment={onAddDepartment} onEdit={onEdit} onDelete={onDelete} onLogo={onLogo} onRemoveLogo={onRemoveLogo} />
                    ))}
                </div>
            ) : (
                <>
                    {shown.length === 0 ? (
                        <div className={M_CARD}><MEmpty title={filter === 'fix' ? 'Nothing to fix' : 'None yet'} hint={filter === 'fix' ? 'Everyone in these companies is in a department.' : 'No company is complete yet.'} /></div>
                    ) : (
                        <div className={`${M_CARD} divide-y divide-[#F0EFF5]`}>{shown.map((c) => row(c))}</div>
                    )}

                    {empty.length > 0 && (
                        <section className="space-y-2">
                            <MOverline>Not set up yet · no people</MOverline>
                            <div className={`${M_CARD} divide-y divide-[#F0EFF5]`}>{empty.map((c) => row(c, { noPeople: true }))}</div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
