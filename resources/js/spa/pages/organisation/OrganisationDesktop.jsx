import { Button, Card, EmptyState, InlineAlert } from '../../shared/ui';
import { CompanyCard, OrgSummary, people } from './parts';

// Desktop: the 2026-12-01 design — summary chips, search, and a grid of company cards.
export default function OrganisationDesktop({ companies, allCompanies, search, onSearch, unassigned, canManage, onAddCompany, onAddDepartment, onEdit, onDelete, onLogo, onRemoveLogo }) {
    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">Companies</h1>
                    <OrgSummary companies={allCompanies} unassigned={unassigned} />
                </div>
                <div className="flex flex-wrap items-center gap-2" data-tour="page-actions">
                    <SearchBox value={search} onChange={onSearch} />
                    {canManage && <Button onClick={onAddCompany}>+ Add company</Button>}
                </div>
            </div>

            {unassigned > 0 && (
                <InlineAlert tone="info">{people(unassigned)} {unassigned === 1 ? 'is' : 'are'} in no company. Set it in each employee's form.</InlineAlert>
            )}

            {allCompanies.length === 0 ? (
                <Card>
                    <EmptyState
                        title="No companies yet"
                        hint="Add a company, then the departments inside it."
                        action={canManage && <Button onClick={onAddCompany}>+ Add your first company</Button>}
                    />
                </Card>
            ) : companies.length === 0 ? (
                <Card><EmptyState title="No matches" hint={`No company, location or department matches “${search.trim()}”.`} /></Card>
            ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] items-stretch gap-5">
                    {companies.map((c) => (
                        <CompanyCard key={c.id} company={c} canManage={canManage} onAddDepartment={onAddDepartment} onEdit={onEdit} onDelete={onDelete} onLogo={onLogo} onRemoveLogo={onRemoveLogo} />
                    ))}
                </div>
            )}
        </div>
    );
}

export function SearchBox({ value, onChange, className = 'w-64' }) {
    return (
        <label className={`relative block ${className}`}>
            <span className="sr-only">Search companies</span>
            <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Search companies"
                className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
        </label>
    );
}
