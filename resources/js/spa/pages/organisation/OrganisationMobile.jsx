import { Button, Card, EmptyState, InlineAlert } from '../../shared/ui';
import { CompanyCard, OrgSummary, people } from './parts';
import { SearchBox } from './OrganisationDesktop';

// Mobile: the same cards and search as the desktop, stacked (rule 5).
export default function OrganisationMobile({ companies, allCompanies, search, onSearch, unassigned, canManage, onAddCompany, onAddDepartment, onEdit, onDelete, onLogo, onRemoveLogo }) {
    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">Companies</h1>
                    <OrgSummary companies={allCompanies} unassigned={unassigned} />
                </div>
                {canManage && <Button onClick={onAddCompany} className="shrink-0 px-3">+ Company</Button>}
            </div>

            <SearchBox value={search} onChange={onSearch} className="w-full" />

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
                <div className="space-y-3">
                    {companies.map((c) => (
                        <CompanyCard key={c.id} company={c} canManage={canManage} onAddDepartment={onAddDepartment} onEdit={onEdit} onDelete={onDelete} onLogo={onLogo} onRemoveLogo={onRemoveLogo} />
                    ))}
                </div>
            )}
        </div>
    );
}
