import { useMemo, useState } from 'react';
import { ApiError } from '../../shared/api';
import { Badge, Button, Card, SelectField, TextField } from '../../shared/ui';
import { FOCUS } from '../../shared/theme';
import { useEscapeKey } from '../../shared/useEscapeKey';
import EmployeePicker from '../../shared/EmployeePicker';

/*
| Pieces shared by the Users screen's desktop and mobile layouts, and its three dialogs
| (2026-10-19). The server enforces every rule shown here — own level, last
| Administrator, no granting above oneself (UserController, RoleController); the
| dialogs only avoid offering what it would refuse.
*/

export const TABS = [
    { key: 'users', label: 'Users' },
    { key: 'levels', label: 'Permission levels' },
];

export function Tabs({ tab, onTab, counts }) {
    function onKeyDown(e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const i = TABS.findIndex((t) => t.key === tab);
        const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
        onTab(next.key);
        document.getElementById(`users-tab-${next.key}`)?.focus();
    }

    return (
        <div role="tablist" aria-label="Users sections" className="flex gap-1 border-b border-slate-200" onKeyDown={onKeyDown}>
            {TABS.map((t) => {
                const active = t.key === tab;
                return (
                    <button
                        key={t.key}
                        id={`users-tab-${t.key}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onTab(t.key)}
                        className={`-mb-px min-h-[44px] whitespace-nowrap border-b-2 px-4 text-sm transition-colors ${active ? 'border-violet-600 font-semibold text-violet-800' : 'border-transparent font-medium text-slate-600 hover:text-slate-900'} ${FOCUS}`}
                    >
                        {t.label}
                        {counts?.[t.key] != null && <span className="ml-1.5 text-xs text-slate-500">{counts[t.key]}</span>}
                    </button>
                );
            })}
        </div>
    );
}

export function StatusBadge({ user }) {
    return user.is_active ? <Badge tone="emerald">Active</Badge> : <Badge tone="slate">Deactivated</Badge>;
}

export function lastActive(iso) {
    if (!iso) return 'Never signed in';
    const d = new Date(iso);
    const mins = Math.round((Date.now() - d.getTime()) / 60000);
    if (mins < 2) return 'Just now';
    if (mins < 60) return `${mins} min ago`;
    if (mins < 24 * 60) return `${Math.round(mins / 60)} h ago`;
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** The menu items for one user row — identical on both layouts (rule 5). */
export function userActions(user, { can, onEdit, onPermissions, onPassword, onToggleActive, onDelete }) {
    return [
        can('users.update') && { key: 'edit', label: 'Edit', onSelect: () => onEdit(user) },
        // This person's own permissions on top of their level (2026-11-17). Not for yourself, and
        // not for an Administrator, who always has everything.
        can('users.update') && onPermissions && !user.is_self && user.role !== 'tenant-admin' && {
            key: 'permissions', label: 'Permissions', description: 'Add or remove permissions for this person only.', onSelect: () => onPermissions(user),
        },
        can('users.update') && { key: 'password', label: 'Set new password', onSelect: () => onPassword(user) },
        can('users.update') && !user.is_self && { key: 'active', label: user.is_active ? 'Deactivate' : 'Reactivate', onSelect: () => onToggleActive(user) },
        can('users.delete') && !user.is_self && { key: 'delete', label: 'Delete', tone: 'danger', onSelect: () => onDelete(user) },
    ].filter(Boolean);
}

/** Can the signed-in user hand out this level? Only if they hold all of it. */
export function canGrant(level, myPermissions) {
    const mine = new Set(myPermissions ?? []);
    return level.permissions.every((p) => mine.has(p));
}

export function permissionCount(level, groups) {
    const total = groups.reduce((n, g) => n + g.permissions.length, 0);
    return `${level.permissions.length} of ${total} permissions`;
}

/** A level as a card: name, who has it, and what it can do in plain words. */
export function LevelCard({ level, groups, canManage, onEdit, onDelete }) {
    const held = new Set(level.permissions);
    const summary = groups
        .map((g) => ({ group: g.group, n: g.permissions.filter((p) => held.has(p.name)).length, of: g.permissions.length }))
        .filter((g) => g.n > 0);

    return (
        <Card className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-slate-900">{level.label}</h3>
                    <p className="mt-0.5 text-sm text-slate-500">
                        {level.users_count === 1 ? '1 user' : `${level.users_count} users`} · {permissionCount(level, groups)}
                    </p>
                </div>
                {level.locked ? <Badge tone="violet">Everything</Badge> : level.built_in ? <Badge>Built in</Badge> : <Badge tone="blue">Custom</Badge>}
            </div>
            <ul className="mt-3 flex flex-wrap gap-1.5">
                {summary.length === 0 && <li className="text-sm text-slate-500">No permissions — can sign in and see nothing.</li>}
                {summary.map((g) => (
                    <li key={g.group} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {g.group}{g.n < g.of ? ` (${g.n}/${g.of})` : ''}
                    </li>
                ))}
            </ul>
            <div className="mt-4 flex gap-2 pt-1">
                <Button variant="secondary" onClick={() => onEdit(level)}>{level.locked || !canManage ? 'View' : 'Edit'}</Button>
                {canManage && !level.built_in && (
                    <Button variant="secondary" className="text-rose-700" onClick={() => onDelete(level)}>Delete</Button>
                )}
            </div>
        </Card>
    );
}

function Dialog({ title, submitting, onClose, children, wide = false, labelledBy = 'users-dialog-title' }) {
    useEscapeKey(onClose, !submitting);
    return (
        <div className="fixed inset-0 overflow-y-auto z-50 flex [align-items:safe_flex-end] justify-center bg-slate-900/40 p-0 sm:[align-items:safe_center] sm:p-4" onClick={submitting ? undefined : onClose} role="presentation">
            <Card className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-b-none sm:rounded-2xl`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
                <h2 id={labelledBy} className="sr-only">{title}</h2>
                {children}
            </Card>
        </div>
    );
}

function randomPassword() {
    // No look-alikes (0/O, 1/l/I), so it can be read out over the phone.
    const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint32Array(12));
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function PasswordField({ value, onChange, error, label = 'Password' }) {
    const [shown, setShown] = useState(false);
    return (
        <div>
            <TextField
                label={label}
                type={shown ? 'text' : 'password'}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                error={error}
                hint="At least 8 characters. You tell the person; nothing is e-mailed."
                autoComplete="new-password"
                required
            />
            <div className="mt-1.5 flex gap-3 text-xs">
                <button type="button" onClick={() => { onChange(randomPassword()); setShown(true); }} className={`font-medium text-violet-700 hover:underline ${FOCUS}`}>Generate one</button>
                <button type="button" onClick={() => setShown((s) => !s)} className={`font-medium text-slate-600 hover:underline ${FOCUS}`}>{shown ? 'Hide' : 'Show'}</button>
            </div>
        </div>
    );
}

/** Add a user, or edit one. */
/**
 * One line under the level: what this user's per-user switches take away (2026-11-05).
 * Empty for a user who may delete and sees every company. Identical on both layouts (rule 5).
 */
export function accessSummary(user, companies) {
    const parts = [];
    if (user.can_delete === false) parts.push('Cannot delete');
    if (user.must_change_password) parts.push('Must change password');
    if (Array.isArray(user.company_ids) && user.company_ids.length) {
        const names = user.company_ids.map((id) => companies.find((c) => c.id === id)?.name).filter(Boolean);
        parts.push(names.length && names.length <= 3 ? `Only ${names.join(', ')}` : `Only ${user.company_ids.length} companies`);
    }
    return parts.join(' · ');
}

export function UserFormModal({ user, levels, myPermissions, companies = [], me, onSubmit, onClose }) {
    const isEdit = !!user;
    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState(user?.role ?? '');
    const [employee, setEmployee] = useState(user?.employee ? [user.employee] : []);
    // Owner, 2026-11-05: per-user delete switch and the companies they see. Nobody gives
    // more than they have (UserController::cannotGrantAccess), so a limited admin starts
    // new users on their own companies and someone who may not delete cannot give it.
    const meLimited = Array.isArray(me?.company_ids) && me.company_ids.length > 0;
    const [canDelete, setCanDelete] = useState(user ? user.can_delete !== false : me?.can_delete !== false);
    // Force a password change at the next sign-in (2026-11-18). On by default for a new user: the
    // starting password is one somebody else chose.
    const [mustChange, setMustChange] = useState(user ? !!user.must_change_password : true);
    const [onlySome, setOnlySome] = useState(user ? Array.isArray(user.company_ids) && user.company_ids.length > 0 : meLimited);
    // Only companies that still exist: a deleted one has no tick box to untick, and sending it back would be
    // refused (2026-11-24). The server drops them too, and never turns "only these" into "every company".
    const live = (ids) => (ids ?? []).filter((id) => companies.some((c) => c.id === id));
    const [companyIds, setCompanyIds] = useState(live(user?.company_ids ?? (meLimited ? me.company_ids : [])));
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const ownLevel = user?.is_self;

    async function submit(e) {
        e.preventDefault();
        const found = {};
        if (!name.trim()) found.name = ['Enter their name.'];
        if (!email.trim()) found.email = ['Enter the e-mail they will sign in with.'];
        if (!isEdit && password.length < 8) found.password = ['At least 8 characters.'];
        if (!role) found.role = ['Choose a permission level.'];
        if (onlySome && companyIds.length === 0) found.company_ids = ['Tick at least one company, or choose every company.'];
        if (Object.keys(found).length) {
            setErrors(found);
            return;
        }
        setSubmitting(true);
        setErrors({});
        const payload = { name: name.trim(), email: email.trim(), employee_id: employee[0]?.id ?? null };
        if (!ownLevel) {
            payload.role = role;
            payload.can_delete = canDelete;
            payload.company_ids = onlySome ? companyIds : [];
            payload.must_change_password = mustChange;
        }
        if (!isEdit) payload.password = password;
        try {
            await onSubmit(payload);
        } catch (err) {
            if (err instanceof ApiError && err.errors) setErrors(err.errors);
        } finally {
            setSubmitting(false);
        }
    }

    const chosenLevel = levels.find((l) => l.name === role);

    return (
        <Dialog title={isEdit ? `Edit ${user.name}` : 'Add user'} submitting={submitting} onClose={onClose}>
            <form onSubmit={submit} className="max-h-[90vh] overflow-y-auto p-5" noValidate>
                <p className="mb-4 text-lg font-semibold text-slate-900" aria-hidden="true">{isEdit ? `Edit ${user.name}` : 'Add user'}</p>
                <div className="space-y-3">
                    <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} maxLength={255} autoFocus required />
                    <TextField label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} hint="What they sign in with." autoComplete="off" required />
                    {!isEdit && <PasswordField value={password} onChange={setPassword} error={errors.password?.[0]} label="Starting password" />}
                    <SelectField
                        label="Permission level"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        error={errors.role?.[0] ?? (ownLevel ? 'You cannot change your own level.' : undefined)}
                        disabled={ownLevel}
                    >
                        <option value="">Choose…</option>
                        {levels.map((l) => (
                            <option key={l.id} value={l.name} disabled={!canGrant(l, myPermissions) && l.name !== user?.role}>
                                {l.label}{!canGrant(l, myPermissions) ? ' — beyond your own rights' : ''}
                            </option>
                        ))}
                    </SelectField>
                    {chosenLevel && <p className="-mt-1 text-xs text-slate-500">{chosenLevel.locked ? 'Can do everything, including managing users.' : `${chosenLevel.permissions.length} permissions — see the Permission levels tab.`}</p>}
                    <EmployeePicker
                        label="Linked employee (optional)"
                        value={employee}
                        onChange={(next) => setEmployee(next.slice(-1))}
                        error={errors.employee_id?.[0]}
                    />
                    <p className="-mt-1 text-xs text-slate-500">Needed for the Employee level: it is whose attendance they see.</p>

                    {!ownLevel && (
                        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={mustChange}
                                onChange={(e) => setMustChange(e.target.checked)}
                                className={`mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 ${FOCUS}`}
                            />
                            <span>
                                {isEdit ? 'Must change password at next sign-in' : 'Must change password at first sign-in'}
                                <span className="block text-xs text-slate-500">
                                    They can do nothing else until they choose their own password.
                                </span>
                            </span>
                        </label>
                    )}

                    <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={canDelete}
                            onChange={(e) => setCanDelete(e.target.checked)}
                            disabled={ownLevel || me?.can_delete === false}
                            className={`mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 ${FOCUS}`}
                        />
                        <span>
                            Can delete
                            <span className="block text-xs text-slate-500">
                                {ownLevel ? 'You cannot change this for yourself.' : me?.can_delete === false ? 'You may not delete yourself, so you cannot give it.' : 'Off: they cannot delete employees, terminals or users, whatever their level allows.'}
                            </span>
                        </span>
                    </label>
                    {errors.can_delete?.[0] && <p className="-mt-1 text-xs text-rose-700">{errors.can_delete[0]}</p>}

                    <fieldset className="space-y-2 pt-1" disabled={ownLevel}>
                        <legend className="text-sm font-medium text-slate-700">Companies they see</legend>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                            <input type="radio" name="companies-scope" checked={!onlySome} onChange={() => setOnlySome(false)} disabled={meLimited}
                                className={`h-4 w-4 border-slate-300 text-violet-600 ${FOCUS}`} />
                            Every company{meLimited ? ' — beyond your own rights' : ''}
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                            <input type="radio" name="companies-scope" checked={onlySome} onChange={() => setOnlySome(true)}
                                className={`h-4 w-4 border-slate-300 text-violet-600 ${FOCUS}`} />
                            Only these
                        </label>
                        {onlySome && (
                            <div className="ml-6 grid gap-1.5 sm:grid-cols-2">
                                {companies.map((c) => (
                                    <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={companyIds.includes(c.id)}
                                            onChange={(e) => setCompanyIds((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((x) => x !== c.id)))}
                                            className={`h-4 w-4 rounded border-slate-300 text-violet-600 ${FOCUS}`}
                                        />
                                        {c.name}
                                    </label>
                                ))}
                            </div>
                        )}
                        <p className="text-xs text-slate-500">
                            {ownLevel ? 'You cannot change this for yourself.' : 'Only these: they see those companies’ employees, departments and punches, nothing else. Employees in no company and punches linked to nobody are hidden too.'}
                        </p>
                        {(() => {
                            // Also errors on one entry ("company_ids.0"), which used to go unshown.
                            const key = Object.keys(errors).find((k) => k === 'company_ids' || k.startsWith('company_ids.'));
                            return key ? <p className="text-xs text-rose-700">{errors[key][0]}</p> : null;
                        })()}
                    </fieldset>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button type="submit" loading={submitting}>{isEdit ? 'Save' : 'Add user'}</Button>
                </div>
            </form>
        </Dialog>
    );
}

/** Set a new password for someone (or oneself). */
export function PasswordModal({ user, onSubmit, onClose }) {
    const [password, setPassword] = useState('');
    // Someone else's password you set: they choose their own at the next sign-in (2026-11-18).
    const [mustChange, setMustChange] = useState(!user.is_self);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    async function submit(e) {
        e.preventDefault();
        if (password.length < 8) {
            setErrors({ password: ['At least 8 characters.'] });
            return;
        }
        setSubmitting(true);
        setErrors({});
        try {
            await onSubmit(password, user.is_self ? false : mustChange);
        } catch (err) {
            if (err instanceof ApiError && err.errors) setErrors(err.errors);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Dialog title={`New password for ${user.name}`} submitting={submitting} onClose={onClose}>
            <form onSubmit={submit} className="p-5" noValidate>
                <p className="text-lg font-semibold text-slate-900" aria-hidden="true">New password for {user.name}</p>
                <p className="mb-4 mt-1 text-sm text-slate-600">
                    {user.is_self ? 'Your other sessions will be signed out.' : `${user.name} is signed out everywhere and signs in again with this password.`}
                </p>
                <PasswordField value={password} onChange={setPassword} error={errors.password?.[0]} label="New password" />
                {!user.is_self && (
                    <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={mustChange}
                            onChange={(e) => setMustChange(e.target.checked)}
                            className={`mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 ${FOCUS}`}
                        />
                        <span>
                            Must change it at next sign-in
                            <span className="block text-xs text-slate-500">They sign in with this one, then must choose their own.</span>
                        </span>
                    </label>
                )}
                <div className="mt-5 flex justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button type="submit" loading={submitting}>Set password</Button>
                </div>
            </form>
        </Dialog>
    );
}

/**
| Create or edit a permission level: a name and a tick-grid of permissions by group.
| The Administrator is shown read-only. A permission the signed-in user does not hold
| cannot be ticked ON (the server refuses it too), but can be ticked off.
*/
export function LevelModal({ level, groups, canManage, myPermissions, onSubmit, onClose }) {
    const isEdit = !!level;
    const readOnly = !canManage || level?.locked;
    const [name, setName] = useState(level?.label ?? '');
    const [picked, setPicked] = useState(() => new Set(level?.permissions ?? []));
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const mine = useMemo(() => new Set(myPermissions ?? []), [myPermissions]);

    const original = useMemo(() => new Set(level?.permissions ?? []), [level]);
    const grantable = (p) => mine.has(p) || original.has(p);

    function toggle(p) {
        if (readOnly) return;
        setPicked((prev) => {
            const next = new Set(prev);
            if (next.has(p)) next.delete(p);
            else if (grantable(p)) next.add(p);
            return next;
        });
    }

    function toggleGroup(g) {
        if (readOnly) return;
        const names = g.permissions.map((p) => p.name).filter((p) => picked.has(p) || grantable(p));
        const allOn = names.every((p) => picked.has(p));
        setPicked((prev) => {
            const next = new Set(prev);
            names.forEach((p) => (allOn ? next.delete(p) : next.add(p)));
            return next;
        });
    }

    async function submit(e) {
        e.preventDefault();
        if (readOnly) return onClose();
        if (!level?.built_in && !name.trim()) {
            setErrors({ name: ['Give the level a name.'] });
            return undefined;
        }
        setSubmitting(true);
        setErrors({});
        const payload = { permissions: [...picked] };
        if (!level?.built_in) payload.name = name.trim();
        try {
            await onSubmit(payload);
        } catch (err) {
            if (err instanceof ApiError && err.errors) setErrors(err.errors);
        } finally {
            setSubmitting(false);
        }
        return undefined;
    }

    const title = isEdit ? level.label : 'New permission level';

    return (
        <Dialog title={title} submitting={submitting} onClose={onClose} wide>
            <form onSubmit={submit} className="flex max-h-[90vh] flex-col" noValidate>
                <div className="border-b border-slate-100 p-5">
                    <p className="text-lg font-semibold text-slate-900" aria-hidden="true">{title}</p>
                    {level?.locked && <p className="mt-1 text-sm text-slate-600">The Administrator always has every permission, so a company can never lock itself out of this screen.</p>}
                    {level?.built_in && !level.locked && <p className="mt-1 text-sm text-slate-600">A built-in level keeps its name; what it can do is yours to change.</p>}
                    {!level?.built_in && (
                        <TextField className="mt-3" label="Name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} placeholder="e.g. Payroll viewer" maxLength={60} autoFocus={!isEdit} disabled={readOnly} required />
                    )}
                    {errors.permissions?.[0] && <p className="mt-2 text-sm text-rose-700">{errors.permissions[0]}</p>}
                </div>
                <div className="grid flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                    {groups.map((g) => {
                        const on = g.permissions.filter((p) => picked.has(p.name)).length;
                        return (
                            <fieldset key={g.group} className="rounded-xl p-3 ring-1 ring-slate-200">
                                <legend className="sr-only">{g.group}</legend>
                                <div className="mb-1 flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-slate-900">{g.group}</span>
                                    {!readOnly && (
                                        <button type="button" onClick={() => toggleGroup(g)} className={`rounded px-1 text-xs font-medium text-violet-700 hover:underline ${FOCUS}`}>
                                            {on === g.permissions.length ? 'None' : 'All'}
                                        </button>
                                    )}
                                </div>
                                {g.permissions.map((p) => {
                                    const checked = picked.has(p.name);
                                    const blocked = !checked && !grantable(p.name);
                                    return (
                                        <label key={p.name} className={`flex min-h-[36px] items-center gap-2.5 rounded-lg px-1 text-sm ${readOnly || blocked ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'}`} title={blocked ? 'You do not have this permission yourself.' : p.name}>
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggle(p.name)}
                                                disabled={readOnly || blocked}
                                                className={`h-4 w-4 rounded border-slate-400 text-violet-600 ${FOCUS}`}
                                            />
                                            <span className={blocked ? 'text-slate-500' : 'text-slate-800'}>{p.label}</span>
                                        </label>
                                    );
                                })}
                            </fieldset>
                        );
                    })}
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 p-4">
                    <span className="text-sm text-slate-600">{picked.size} selected</span>
                    <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>{readOnly ? 'Close' : 'Cancel'}</Button>
                        {!readOnly && <Button type="submit" loading={submitting}>{isEdit ? 'Save level' : 'Create level'}</Button>}
                    </div>
                </div>
            </form>
        </Dialog>
    );
}

/*
| One person's permissions on top of their level (owner, 2026-11-17: "keep all permissions, I can add
| or remove any permission to everyone, make it flexible"). Each permission is ticked when this person
| has it. Ticking one their level lacks GIVES it to them; unticking one their level holds REMOVES it
| from them only. The level itself, and everyone else on it, are untouched. A permission you do not
| hold yourself cannot be given (taking away is always allowed).
| PUT /users/{id}/permissions {granted, removed}.
*/
export function UserPermissionsModal({ user, level, groups, myPermissions, onSubmit, onClose }) {
    const fromLevel = useMemo(() => new Set(level?.permissions ?? []), [level]);
    const mine = useMemo(() => new Set(myPermissions ?? []), [myPermissions]);
    const [granted, setGranted] = useState(() => new Set(user.granted_permissions ?? []));
    const [removed, setRemoved] = useState(() => new Set(user.removed_permissions ?? []));
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const originallyGranted = useMemo(() => new Set(user.granted_permissions ?? []), [user]);

    const has = (p) => (fromLevel.has(p) && !removed.has(p)) || granted.has(p);
    const canGive = (p) => mine.has(p) || originallyGranted.has(p);

    function toggle(p) {
        if (fromLevel.has(p)) {
            setRemoved((prev) => { const n = new Set(prev); n.has(p) ? n.delete(p) : n.add(p); return n; });
            setGranted((prev) => { const n = new Set(prev); n.delete(p); return n; });
        } else {
            if (!granted.has(p) && !canGive(p)) return;
            setGranted((prev) => { const n = new Set(prev); n.has(p) ? n.delete(p) : n.add(p); return n; });
        }
    }

    async function submit(e) {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            await onSubmit({ granted: [...granted], removed: [...removed].filter((p) => fromLevel.has(p)) });
        } catch (err) {
            setError(err instanceof ApiError ? (err.errors?.granted?.[0] ?? err.message) : 'Could not save the permissions.');
        } finally {
            setSubmitting(false);
        }
    }

    const extra = [...granted].filter((p) => !fromLevel.has(p)).length;
    const taken = [...removed].filter((p) => fromLevel.has(p)).length;

    return (
        <Dialog title={`Permissions for ${user.name}`} submitting={submitting} onClose={onClose} wide labelledBy="user-perms-title">
            <form onSubmit={submit} className="flex max-h-[90vh] flex-col" noValidate>
                <div className="border-b border-slate-100 p-5">
                    <p id="user-perms-title" className="text-lg font-semibold text-slate-900">Permissions for {user.name}</p>
                    <p className="mt-1 text-sm text-slate-600">
                        Level: <span className="font-medium text-slate-800">{level?.label ?? user.role_label ?? 'none'}</span>.
                        Tick or untick to change what <span className="font-medium">this person</span> may do; their level and everyone else on it stay as they are.
                    </p>
                    {error && <p className="mt-2 text-sm font-medium text-rose-700" role="alert">{error}</p>}
                </div>
                <div className="grid flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                    {groups.map((g) => (
                        <fieldset key={g.group} className="rounded-xl p-3 ring-1 ring-slate-200">
                            <legend className="mb-1 text-sm font-semibold text-slate-900">{g.group}</legend>
                            {g.permissions.map((p) => {
                                const checked = has(p.name);
                                const blocked = !checked && !fromLevel.has(p.name) && !canGive(p.name);
                                const note = fromLevel.has(p.name)
                                    ? (removed.has(p.name) ? 'removed for this person' : 'from level')
                                    : (granted.has(p.name) ? 'added for this person' : null);
                                return (
                                    <label key={p.name} className={`flex min-h-[36px] items-center gap-2.5 rounded-lg px-1 text-sm ${blocked ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'}`} title={blocked ? 'You do not have this permission yourself.' : p.name}>
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggle(p.name)}
                                            disabled={blocked || submitting}
                                            className={`h-4 w-4 rounded border-slate-400 text-violet-600 ${FOCUS}`}
                                        />
                                        <span className={`flex-1 ${blocked ? 'text-slate-500' : 'text-slate-800'}`}>{p.label}</span>
                                        {note && (
                                            <span className={`shrink-0 text-xs ${note === 'from level' ? 'text-slate-500' : note.startsWith('removed') ? 'font-medium text-rose-700' : 'font-medium text-violet-700'}`}>{note}</span>
                                        )}
                                    </label>
                                );
                            })}
                        </fieldset>
                    ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4">
                    <span className="text-sm text-slate-600">{extra} added, {taken} removed for this person</span>
                    <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" loading={submitting}>Save permissions</Button>
                    </div>
                </div>
            </form>
        </Dialog>
    );
}
