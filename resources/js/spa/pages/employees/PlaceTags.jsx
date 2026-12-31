import { useMemo } from 'react';
import Combobox from '../../shared/Combobox';
import { FOCUS } from '../../shared/theme';

/*
| Company and department tags for the employee filter (owner, 2026-12-31: "who works in 7hotel, City One and
| Coral Bay, or only 7hotel and City One"). Each tag is a company or a department; the operator chooses how
| they combine (with one tag: Any, or Only this company):
|   all    works at every one of them (the default)
|   any    works at at least one of them
|   exact  works at these companies and no other (a department counts as its company)
| The server does the matching (EmployeeRosterQuery::applyPlaces), so the export lists the same people.
*/
const byName = (a, b) => a.label.localeCompare(b.label);

export default function PlaceTags({ companies, departments, value, match, onChange, fromTree = null, className = '' }) {
    const names = useMemo(() => {
        const company = new Map(companies.map((c) => [c.id, c.name]));
        const map = new Map();
        companies.forEach((c) => map.set(`c:${c.id}`, c.name));
        departments.forEach((d) => map.set(`d:${d.id}`, `${company.get(d.company_id) ?? '—'} › ${d.name}`));
        return map;
    }, [companies, departments]);

    const options = useMemo(() => [...names.entries()]
        .filter(([key]) => !value.includes(key) && key !== fromTree)
        .map(([key, label]) => ({ value: key, label }))
        .sort(byName), [names, value, fromTree]);
    // The tree's choice counts as a tag once any tag is added (2026-12-31); alone it is the tree's usual filter.
    const showTree = fromTree && value.length > 0;
    const count = value.length + (showTree ? 1 : 0);

    const add = (key) => { if (key && !value.includes(key)) onChange([...value, key], match); };
    const remove = (key) => onChange(value.filter((k) => k !== key), match);

    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`}>
            <span className="text-sm font-medium text-slate-700">Works at</span>
            {showTree && (
                <span
                    className="inline-flex items-center rounded-full bg-white px-3 py-1 text-sm text-violet-900 ring-1 ring-violet-300"
                    title="Chosen in Company › Department on the left. Choose All employees there to remove it."
                >
                    {names.get(fromTree) ?? fromTree}
                    <span className="ml-1.5 text-xs text-slate-500">(from the list)</span>
                </span>
            )}
            {value.map((key) => (
                <span key={key} className="inline-flex items-center gap-1 rounded-full bg-violet-50 py-1 pl-3 pr-1 text-sm text-violet-900 ring-1 ring-violet-200">
                    {names.get(key) ?? key}
                    <button
                        type="button"
                        onClick={() => remove(key)}
                        aria-label={`Remove ${names.get(key) ?? key}`}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-violet-700 hover:bg-violet-100 ${FOCUS}`}
                    >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                </span>
            ))}
            <div className="w-64 max-w-full">
                <Combobox
                    id="employee-place-tags"
                    options={options}
                    value={null}
                    onChange={add}
                    placeholder={value.length ? 'Add another company or department…' : 'Add a company or department…'}
                    emptyText="No company or department matches."
                />
            </div>
            {/*
              * With ONE tag (owner, 2026-12-31: "The7Hotel › Hotel, only this company or any"): "Any" = there, and
              * maybe elsewhere too; "Only this company" = there and at no other company. All and any are the same
              * question for one tag, so they share the "Any" button.
              */}
            {count > 0 && (
                <div role="radiogroup" aria-label="How the tags combine" className="inline-flex rounded-xl bg-slate-100 p-0.5 text-sm">
                    {(count === 1
                        ? [['all', 'Any'], ['exact', 'Only this company']]
                        : [['all', 'All of these'], ['any', 'Any of these'], ['exact', 'Only these companies']]
                    ).map(([key, label]) => {
                        const on = count === 1 && key === 'all' ? match !== 'exact' : match === key;
                        return (
                        <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => onChange(value, key)}
                            className={`rounded-lg px-3 py-1.5 ${on ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'} ${FOCUS}`}
                        >
                            {label}
                        </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
