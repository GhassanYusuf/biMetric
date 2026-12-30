import { Badge } from '../../shared/ui';

/*
| How an employee's company, department and employment read on screen, shared by the
| desktop and mobile lists and the detail dialog so they cannot drift (rule 5).
*/

/**
 * Company and department (two columns since the companies table, 2026-11-03):
 * `company` is the company or null, `department_name` the department or null when
 * they sit on the company alone. Falls back to the old free-text column for someone
 * in no company.
 */
/**
 * Every company and its department, main first (2026-12-30): one entry for most people, several for someone
 * at several places. Falls back to orgOf() when the list did not come with the person.
 */
export function placesOf(e) {
    if (Array.isArray(e.companies) && e.companies.length > 1) {
        return e.companies.map((c) => ({ company: c.name, department: c.department_name ?? null, main: !!c.is_primary }));
    }
    const o = orgOf(e);
    return [{ company: o.company, department: o.department, main: true }];
}

export function orgOf(e) {
    if (e.company) {
        return { company: e.company.name, department: e.department_id != null ? (e.department_name ?? null) : null };
    }
    return { company: e.department || null, department: null };
}

export const EMPLOYMENT_LABELS = { full_time: 'Full-time', part_time: 'Part-time' };

/** "12 Oct 2026", for a resignation date stored as YYYY-MM-DD. */
export function formatDay(day) {
    if (!day) return '';
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Today at the office as YYYY-MM-DD, for comparing with a resignation date. */
function todayLocal() {
    return new Date().toLocaleDateString('en-CA');
}

/** Resigned AS OF TODAY (2026-11-17): a future resignation date is not yet a resignation. */
export function isResignedNow(employee) {
    if (typeof employee.resigned === 'boolean') return employee.resigned;
    return !!employee.resigned_at && employee.resigned_at <= todayLocal();
}

/**
 * "Resigned", "Resigns 29 Nov", "Access ended" and "Part-time" beside a name. Full-time and still
 * employed is the norm and shows nothing.
 */
export function EmploymentBadges({ employee, className = '' }) {
    const resigned = isResignedNow(employee);
    const resignsLater = !resigned && !!employee.resigned_at;
    const accessEnded = !resigned && employee.access_ended === true;
    const partTime = employee.employment_type === 'part_time';
    if (!resigned && !resignsLater && !accessEnded && !partTime) return null;
    return (
        <span className={`inline-flex flex-wrap gap-1 align-middle ${className}`}>
            {resigned && <Badge tone="rose" title={`Resigned on ${formatDay(employee.resigned_at)}`}>Resigned</Badge>}
            {resignsLater && (
                <Badge tone="amber" title={`Keeps access until ${formatDay(employee.resigned_at)}; taken off the terminals that day.`}>
                    Resigns {formatDay(employee.resigned_at)}
                </Badge>
            )}
            {accessEnded && <Badge tone="amber" title="Their valid period has ended; they are kept off the terminals.">Access ended</Badge>}
            {partTime && <Badge tone="slate">Part-time</Badge>}
        </span>
    );
}

/**
 * Works at several places (owner, 2026-12-30): "2 places", the companies on hover and to screen readers.
 * `companies` is a list of names or of {name}; nothing is drawn for one company or none.
 */
export function MultiCompanyBadge({ companies, className = '' }) {
    const names = (companies ?? []).map((c) => (typeof c === 'string' ? c : c?.name)).filter(Boolean);
    if (names.length < 2) return null;
    const list = names.join(', ');
    return (
        <Badge tone="violet" className={`align-middle ${className}`} title={`Works at ${list}`}>
            <span aria-hidden="true">{names.length} places</span>
            <span className="sr-only">Works at {names.length} places: {list}</span>
        </Badge>
    );
}
