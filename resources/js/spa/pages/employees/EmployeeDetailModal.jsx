import { ICON, MAvatar, MBadge, MIcon, MKeyValue, MRoundButton } from '../../shared/mobile';
import { useState } from 'react';
import { api, ApiError } from '../../shared/api';
import { Badge, Button, Card, InlineAlert, SelectField, Skeleton } from '../../shared/ui';
import FingerPicker, { slotName } from './FingerPicker';
import { CardIcon, syncedAgo } from './enrollmentCells';
import { useEscapeKey } from '../../shared/useEscapeKey';
import { useConfirm } from '../../shared/confirm';
import { useToast } from '../../shared/toast';
import { useActionResult } from '../../shared/useActionResult';
import { EmploymentBadges, orgOf } from './employeeLabels';

/*
| What the terminal holds for one employee: which finger slots have a template,
| and which card is registered.
|
| READS FROM THE DATABASE, PER TERMINAL. Enrollment is stored per device in
| employee_device_maps by the roster read, so this opens instantly with no
| hardware round trip. Everything below the terminal picker describes THAT
| terminal only — two devices routinely hold different fingers for one person. Touching the
| terminal takes seconds, so it only happens when someone presses "Read from
| device" — and that read is persisted, so it refreshes the roster too.
|
| Read-only otherwise: "Enroll or replace" hands off to the capture dialog.
*/
// Very likely this firmware family's empty card field; unproven. See AccessCard::SENTINEL.
const CARD_EMPTY_MARKER = 4294967295;

export default function EmployeeDetailModal({ employee, devices, canEnroll, canFingerprint = false, canTerminalAdmin = false, onClose, onEnroll, onRefreshed }) {
    /*
     * The terminals they are ON RIGHT NOW come first, and the dialog opens on one of
     * them. Opening on whichever terminal happened to be first in the list showed
     * "never sent to a terminal" for someone who is enrolled elsewhere, which reads
     * as though they are on none.
     */
    const onIds = new Set(
        (employee.enrollments ?? []).filter((m) => m.is_live !== false).map((m) => String(m.device_id)),
    );
    const eligible = devices
        .filter((d) => d.protocol === 'binary' && d.is_active)
        .sort((a, b) => Number(onIds.has(String(b.id))) - Number(onIds.has(String(a.id))));
    const confirm = useConfirm();
    const toast = useToast();

    const [deviceId, setDeviceId] = useState(eligible[0]?.id ?? '');
    const [reading, setReading] = useState(false);
    const [deletingSlot, setDeletingSlot] = useState(null);
    const [busy, setBusy] = useState(null); // 'push' | 'remove' | 'card' | 'privilege-admin' | 'privilege-user'
    // The outcome on the button that was pressed (2026-10-18), alongside the toast.
    const { flash, resultOf } = useActionResult();
    // Only set once a device read has happened in this dialog; otherwise the
    // stored columns are the source of truth.
    const [live, setLive] = useState(null);

    const device = eligible.find((d) => String(d.id) === String(deviceId));

    // No dismissing mid-write, same rule as the backdrop.
    useEscapeKey(onClose, !busy && deletingSlot == null);

    async function readFromDevice() {
        if (!deviceId) return;
        setReading(true);
        try {
            const res = await api.get(`/employees/${employee.id}/devices/${deviceId}/enrollment`);
            setLive(res.data);
            flash('read', 'success');
            // The read was persisted server-side; pull the roster back in step.
            onRefreshed?.();
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not read from the terminal.');
            flash('read', 'error');
        } finally {
            setReading(false);
        }
    }

    /**
     * Adds the employee to the terminal, or rewrites their name/code if already
     * there. This is the precondition for any capture: the device attaches
     * templates to an existing user record.
     *
     * Safe to repeat — it reuses their uid and preserves card, privilege and
     * fingerprints.
     */
    async function pushToDevice() {
        if (!deviceId) return;
        setBusy('push');
        try {
            const res = await api.post(`/employees/${employee.id}/devices/${deviceId}/push`);
            toast.success(res.message);
            flash('push', 'success');
            onRefreshed?.();
            await readFromDevice(); // now we can state on_device for certain
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not add them to the terminal.');
            flash('push', 'error');
        } finally {
            setBusy(null);
        }
    }

    /**
     * Deletes the employee's whole record from the terminal — user, all
     * fingerprints, and card together. Their attendance history in this app is
     * untouched; only the device enrollment goes.
     */
    async function removeFromDevice() {
        if (!deviceId) return;

        const fingers = slots?.length ?? 0;
        const parts = [];
        if (fingers > 0) parts.push(`${fingers} fingerprint${fingers === 1 ? '' : 's'}`);
        if (cardNumber) parts.push(`card #${cardNumber}`);

        const ok = await confirm({
            title: `Remove ${employee.name} from ${device?.name ?? 'the terminal'}?`,
            body: [
                (parts.length
                    ? `This deletes their ${parts.join(' and ')} from the device.`
                    : 'This deletes their record from the device.')
                + ' They will have to be added and re-enrolled in person.',
                'Past attendance records in this app are not affected.',
            ],
            confirmLabel: 'Remove from terminal',
            danger: true,
        });
        if (!ok) return;

        setBusy('remove');
        try {
            const res = await api.post(`/employees/${employee.id}/devices/${deviceId}/remove`);
            // Gone from the device: drop to "nothing stored" rather than showing
            // enrollment that no longer exists.
            setLive({ on_device: false, fingerprint_slots: null, fingerprint_count: null, card_number: null, card_count: 0 });
            toast.success(res.message);
            flash('remove', 'success');
            onRefreshed?.();
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not remove them from the terminal.');
            flash('remove', 'error');
        } finally {
            setBusy(null);
        }
    }

    /**
     * Clears the card on the terminal. There is no "delete card" command — the
     * card is one field on the user record — so the record is rewritten with card
     * 0, keeping their fingerprints and privilege.
     */
    async function deleteCard() {
        if (!deviceId || busy) return;

        const ok = await confirm({
            title: `Remove card #${cardNumber} from ${employee.name}?`,
            body: [
                `This clears the card on ${device?.name ?? 'the terminal'}. Their fingerprints stay.`,
                'The card will no longer open the door or register punches for them.',
            ],
            confirmLabel: 'Remove card',
            danger: true,
        });
        if (!ok) return;

        setBusy('card');
        try {
            const res = await api.delete(`/employees/${employee.id}/devices/${deviceId}/card`);
            setLive({ ...(live ?? {}), card_number: null, card_count: 0, on_device: true, stored: false });
            toast.success(res.message);
            onRefreshed?.();
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not remove the card.');
            flash('card', 'error');
        } finally {
            setBusy(null);
        }
    }

    /**
     * Deletes one finger from the terminal. Destructive and not undoable from
     * here — the person has to stand at the device and re-enroll — so it confirms
     * first and names exactly which slot is going.
     *
     * The API only reports success after re-reading the device and seeing the
     * slot gone, so the returned slots are confirmed, not assumed.
     */
    async function deleteSlot(slot) {
        if (!deviceId || busy) return;

        const where = device ? ` from ${device.name}` : '';
        const ok = await confirm({
            title: `Delete slot ${slot} (${slotName(slot)}) for ${employee.name}${where}?`,
            body: 'This removes the fingerprint from the terminal. They will have to re-enroll that finger in person.',
            confirmLabel: 'Delete fingerprint',
            danger: true,
        });
        if (!ok) return;

        setDeletingSlot(slot);
        try {
            const res = await api.delete(`/employees/${employee.id}/devices/${deviceId}/fingerprints/${slot}`);
            setLive({ ...(live ?? {}), ...res.data, on_device: true, stored: false });
            toast.success(res.message);
            onRefreshed?.();
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not delete that fingerprint.');
            flash(`slot-${slot}`, 'error');
        } finally {
            setDeletingSlot(null);
        }
    }

    /**
     * Administrator (may open the terminal's menu) or normal user, on THIS terminal
     * only (2026-10-18). The server reads the record back and stores only a
     * confirmed value, so what is shown afterwards is what the terminal holds.
     */
    async function setPrivilege(admin) {
        if (!deviceId || busy) return;

        const ok = await confirm({
            title: admin
                ? `Make ${employee.name} an administrator on ${device?.name ?? 'the terminal'}?`
                : `Make ${employee.name} a normal user on ${device?.name ?? 'the terminal'}?`,
            body: [
                admin
                    ? 'An administrator can open the terminal menu: add and delete users, change settings and erase data at the device itself.'
                    : 'They will no longer be able to open the terminal menu. Their punches, card and fingerprints are not affected.',
                ...(privilegeProven ? [] : ['This has not yet been run on this model of terminal. The change is read back from the terminal before it is shown as done.']),
            ],
            confirmLabel: admin ? 'Make administrator' : 'Make normal user',
        });
        if (!ok) return;

        const key = admin ? 'privilege-admin' : 'privilege-user';
        setBusy(key);
        try {
            const res = await api.put(`/employees/${employee.id}/devices/${deviceId}/privilege`, { admin });
            setLive({ ...(live ?? {}), on_device: true, device_privilege: res.data.device_privilege });
            toast.success(res.message);
            flash(key, 'success');
            onRefreshed?.();
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not change their access on the terminal.');
            flash(key, 'error');
        } finally {
            setBusy(null);
        }
    }

    /*
     | Stored values are the default; a device read in this dialog overrides them.
     |
     | SCOPED TO THE SELECTED TERMINAL. This used to read the flat
     | employees.fingerprint_slots / card_number columns, which hold whatever the
     | LAST READ of ANY device wrote. With two terminals that showed one device's
     | fingers while the dialog's header, its delete buttons and its "remove from
     | terminal" action all pointed at another — so an operator could read "slots
     | 1 and 6" off IT Room and press delete against Good Wheels, which holds 6
     | and 7.
     |
     | No row for this device is NOT zero: it means we have never read that
     | terminal for this person, so it falls through to `neverRead` rather than
     | claiming they have nothing (rule 10).
     */
    // Live mappings only: a closed one is an old user ID, kept for past punches, not enrollment.
    const enrollments = Array.isArray(employee.enrollments) ? employee.enrollments.filter((e) => e.is_live !== false) : null;
    const mine = enrollments?.find((e) => String(e.device_id) === String(deviceId)) ?? null;
    const stored = enrollments
        ? {
            slots: mine?.fingerprint_slots ?? null,
            count: mine?.fingerprint_count ?? null,
            card: mine?.card_number ?? null,
            syncedAt: mine?.synced_at ?? null,
        }
        : {
            // Pre-`enrollments` fallback: the flat snapshot is all we have.
            slots: employee.fingerprint_slots,
            count: employee.fingerprint_count,
            card: employee.card_number,
            syncedAt: employee.enrollment_synced_at,
        };
    const slots = live ? live.fingerprint_slots : stored.slots;
    const count = live ? live.fingerprint_count : stored.count;
    const rawCard = live ? live.card_number : stored.card;
    /*
     * 0xFFFFFFFF is very likely what this firmware family stores in an EMPTY card
     * field, so it is not shown as a card — but as its own "probably none" state,
     * naming the value, because it is unproven (docs/enrollment-flow.md, Cards) and
     * the terminal did report something (rule 3).
     */
    const cardIsMarker = rawCard === CARD_EMPTY_MARKER;
    const cardNumber = cardIsMarker ? null : rawCard;
    const neverRead = !live && stored.syncedAt == null;
    /*
     * Privilege on this terminal: 0 normal user, above 0 may open its menu. Null =
     * never read — shown as such, never as "normal user" (rule 10). Offered only where
     * the model can change it (rule 9) and only for someone the terminal holds.
     */
    const privilege = live && 'device_privilege' in live ? live.device_privilege : (mine?.device_privilege ?? null);
    const privilegeCap = device?.capabilities?.['user.privilege'];
    const privilegeProven = privilegeCap?.confirmed === true;
    // Its own permission since 2026-11-26 (Employees → Make employees administrators on terminals).
    const canChangePrivilege = canTerminalAdmin && privilegeCap?.usable === true && live?.on_device !== false && !!mine;
    // Freshness is this terminal's read, not the roster's newest across all of them.
    const freshness = live ? 'just now' : syncedAgo([{ enrollment_synced_at: stored.syncedAt }]);

    return (
        <div
            className="fixed inset-0 z-50 flex [align-items:safe_flex-end] justify-center overflow-y-auto bg-slate-900/40 p-0 sm:[align-items:safe_center] sm:p-4"
            // Don't let a stray backdrop click dismiss the dialog mid-write.
            onClick={busy || deletingSlot != null ? undefined : onClose}
            role="presentation"
        >
            <Card
                className="min-h-full w-full max-w-lg rounded-b-none md:min-h-0 sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={`${employee.name} enrollment`}
            >
                <div className="p-5">
                    {/* Phone profile header (owner's mobile redesign, 2026-12-03, s04). Same person, drawn as the
                        design's profile card; the desktop header below is unchanged and hidden on phones. */}
                    <div className="md:hidden">
                        <div className="flex items-center justify-between">
                            <MRoundButton icon="close" label="Close" onClick={busy || deletingSlot != null ? undefined : onClose} />
                            <span className="text-[15px] font-bold text-[#17152B]">Employee</span>
                            <span className="h-11 w-11" aria-hidden="true" />
                        </div>
                        <div className="mt-4 flex flex-col items-center text-center">
                            <MAvatar id={employee.id} name={employee.name} src={employee.photo_url} size="h-20 w-20" />
                            <h2 className="mt-3 text-[22px] font-extrabold tracking-[-0.025em] text-[#17152B]">{employee.name}</h2>
                            <p className="mt-0.5 text-[13px] text-[#6B6980]">
                                {[employee.job_title, orgOf(employee).department || orgOf(employee).company, `#${employee.employee_code}`].filter(Boolean).join(' · ')}
                            </p>
                            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                                <MBadge tone={employee.is_active ? 'success' : 'neutral'}>Employment: {employee.is_active ? 'Active' : 'Inactive'}</MBadge>
                                <EmploymentBadges employee={employee} />
                            </div>
                            {(employee.mobile_phone || employee.email) && (
                                <div className="mt-4 grid w-full grid-cols-2 gap-2">
                                    {employee.mobile_phone ? <a href={`tel:${employee.mobile_phone}`} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#673DE6] bg-white text-[15px] font-bold text-[#4F2DBA]"><MIcon d={ICON.phone} />Call</a> : <span />}
                                    {employee.email ? <a href={`mailto:${employee.email}`} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#673DE6] bg-white text-[15px] font-bold text-[#4F2DBA]"><MIcon d={ICON.mail} />Email</a> : <span />}
                                </div>
                            )}
                        </div>
                        <div className="mt-4 divide-y divide-[#F0EFF5] rounded-[20px] bg-[#F7F7FB]">
                            <MKeyValue label="Employee ID" value={employee.employee_code} />
                            <MKeyValue label="Company" value={orgOf(employee).company || '—'} />
                            <MKeyValue label="Department" value={orgOf(employee).department || '—'} />
                            {employee.attendance_logs_count != null && <MKeyValue label="Punches" value={employee.attendance_logs_count.toLocaleString()} />}
                        </div>
                    </div>
                    <div className="hidden items-start justify-between gap-3 md:flex">
                        <div className="min-w-0">
                            <h2 className="truncate text-lg font-semibold tracking-[-0.01em] text-slate-900">
                                {employee.name}
                            </h2>
                            <p className="mt-0.5 text-sm text-slate-500">
                                <span className="font-mono text-xs">{employee.employee_code}</span>
                                {[orgOf(employee).company, orgOf(employee).department].filter(Boolean).map((part) => ` · ${part}`).join('')}
                                {employee.job_title ? ` · ${employee.job_title}` : ''}
                                {employee.attendance_logs_count != null
                                    ? ` · ${employee.attendance_logs_count.toLocaleString()} punches`
                                    : ''}
                            </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                            <EmploymentBadges employee={employee} />
                            {!employee.is_active && !employee.resigned_at && <Badge tone="amber">Inactive</Badge>}
                        </div>
                    </div>

                    {live?.on_device === false && (
                        <div className="mt-4">
                            <InlineAlert tone="info">
                                {employee.name} is not enrolled on {device?.name}, so that terminal holds no
                                fingerprints or card for them.
                            </InlineAlert>
                        </div>
                    )}

                    {neverRead && (
                        <div className="mt-4">
                            <InlineAlert tone="info">
                                Nothing stored for {employee.name} on {device?.name ?? 'this terminal'} yet — read it
                                to fill this in.
                            </InlineAlert>
                        </div>
                    )}

                    {/*
                      * Every terminal at once. The panels below show only the
                      * SELECTED device, and switching between them one at a time
                      * to find out where somebody is missing is exactly the
                      * question this answers in one glance.
                      *
                      * Persistent page state, not an event, so it is content and
                      * not a toast (rule 2).
                      */}
                    {enrollments && enrollments.length > 1 && (
                        <div className="mt-4 rounded-xl border border-slate-200">
                            <div className="border-b border-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Enrollment by terminal
                            </div>
                            <ul className="divide-y divide-slate-100">
                                {enrollments.map((row) => {
                                    const selected = String(row.device_id) === String(deviceId);
                                    const unknown = row.fingerprint_slots == null;

                                    return (
                                        <li
                                            key={row.device_id}
                                            className={`flex items-center justify-between gap-3 px-4 py-2 text-sm ${
                                                selected ? 'bg-violet-50/60' : ''
                                            }`}
                                        >
                                            <span className="min-w-0 truncate font-medium text-slate-800">
                                                {row.device_name ?? `Device ${row.device_id}`}
                                                {selected && (
                                                    <span className="ml-2 text-xs font-normal text-violet-700">shown below</span>
                                                )}
                                            </span>
                                            <span className="flex shrink-0 items-center gap-3 text-xs">
                                                <span className={unknown ? 'text-amber-700' : 'text-slate-600'}>
                                                    {unknown ? 'fingerprints unknown' : `${row.fingerprint_slots.length} of 10 slots`}
                                                </span>
                                                <span className={row.card_number && row.card_number !== CARD_EMPTY_MARKER ? 'text-slate-600' : 'text-slate-500'}>
                                                    {row.card_number && row.card_number !== CARD_EMPTY_MARKER ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <CardIcon className="h-3.5 w-3.5 text-slate-400" />
                                                            <span className="font-mono tabular-nums">{row.card_number}</span>
                                                        </span>
                                                    ) : (
                                                        'no card'
                                                    )}
                                                </span>
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}

                    {/* Fingerprints */}
                    <div className="mt-4 rounded-xl border border-slate-200 p-4">
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-sm font-semibold text-slate-800">Registered fingerprints</h3>
                            {reading ? (
                                <Skeleton className="h-4 w-16" />
                            ) : (
                                <span className="text-xs text-slate-500">
                                    {count == null ? (neverRead ? 'never read' : 'unknown') : `${count} of 10 slots`}
                                </span>
                            )}
                        </div>

                        <div className="mt-3">
                            <FingerPicker readOnly enrolled={reading ? undefined : slots} neverRead={neverRead} />
                        </div>

                        {!reading && slots != null && (
                            <div className="mt-3 border-t border-slate-100 pt-3">
                                {slots.length === 0 ? (
                                    <p className="text-sm text-slate-500">No fingerprints registered.</p>
                                ) : (
                                    <ul className="space-y-1">
                                        {slots.map((slot) => (
                                            <li key={slot} className="flex items-center gap-2.5 rounded-lg py-1 text-sm">
                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">
                                                    {slot}
                                                </span>
                                                <span className="font-medium text-slate-800">Slot {slot}</span>
                                                <span className="text-slate-500">{slotName(slot)}</span>
                                                {canEnroll && (
                                                    <Button
                                                        variant="ghost"
                                                        className="ml-auto min-h-[30px] px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                        loading={deletingSlot === slot}
                                                        result={resultOf(`slot-${slot}`)}
                                                        disabled={deletingSlot != null || !!busy}
                                                        onClick={() => deleteSlot(slot)}
                                                    >
                                                        {deletingSlot === slot ? 'Deleting…' : 'Delete'}
                                                    </Button>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <p className="mt-2.5 text-xs text-slate-500">
                                    Slot numbers come from the terminal. The finger name is the usual convention
                                    for that slot, not something the device reports.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Card */}
                    <div className="mt-4 rounded-xl border border-slate-200 p-4">
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-sm font-semibold text-slate-800">Registered card</h3>
                            {reading ? <Skeleton className="h-4 w-14" /> : <span className="text-xs text-slate-500">{cardNumber ? 1 : 0} of 1</span>}
                        </div>

                        <div className="mt-3">
                            {reading ? (
                                <Skeleton className="h-11 w-44" />
                            ) : cardNumber ? (
                                <>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="inline-flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5">
                                            <CardIcon className="h-5 w-5 text-slate-500" />
                                            <span className="font-mono text-base font-semibold tabular-nums text-slate-900">
                                                {cardNumber}
                                            </span>
                                        </div>
                                        {canEnroll && (
                                            <Button
                                                variant="ghost"
                                                className="min-h-[38px] px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                loading={busy === 'card'}
                                                result={resultOf('card')}
                                                disabled={!!busy || reading}
                                                onClick={deleteCard}
                                            >
                                                {busy === 'card' ? 'Removing…' : 'Remove card'}
                                            </Button>
                                        )}
                                    </div>
                                </>
                            ) : cardIsMarker ? (
                                <p className="text-sm text-slate-500">
                                    Probably no card. The terminal reports 4294967295 (0xFFFFFFFF, all bits set),
                                    which this firmware family usually stores in an empty card field.
                                </p>
                            ) : (
                                <p className="text-sm text-slate-500">No card registered.</p>
                            )}
                        </div>

                        <p className="mt-2.5 text-xs text-slate-500">
                            A ZKTeco user record holds one card field, so an employee can have at most one.
                        </p>
                    </div>

                    {/* Terminal membership — everything here writes to hardware. */}
                    {eligible.length > 0 ? (
                        <div className="mt-4 rounded-xl border border-slate-200 p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-slate-800">On the terminal</h3>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {live?.on_device === true
                                            ? `${employee.name} has a record on ${device?.name}.`
                                            : live?.on_device === false
                                                ? `${employee.name} has no record on ${device?.name}.`
                                                : neverRead
                                                    ? 'Never sent to a terminal — fingerprint and card capture will be refused until they are.'
                                                    : 'Read the device to confirm whether they have a record.'}
                                    </p>
                                </div>

                                {eligible.length > 1 && (
                                    <SelectField
                                        value={deviceId}
                                        onChange={(e) => setDeviceId(e.target.value)}
                                        aria-label="Terminal"
                                        className="w-auto py-1.5 text-xs"
                                    >
                                        {eligible.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {onIds.has(String(d.id)) ? `${d.name} — enrolled` : d.name}
                                            </option>
                                        ))}
                                    </SelectField>
                                )}
                            </div>

                            {canEnroll && (
                                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                    <Button
                                        variant={live?.on_device === true ? 'secondary' : 'primary'}
                                        disabled={!!busy || reading}
                                        loading={busy === 'push'}
                                        result={resultOf('push')}
                                        onClick={pushToDevice}
                                        title="Writes their name and code to the terminal, keeping card, privilege and fingerprints"
                                    >
                                        {busy === 'push'
                                            ? 'Writing…'
                                            : live?.on_device === true ? 'Update on terminal' : 'Add to terminal'}
                                    </Button>

                                    <Button
                                        variant="danger"
                                        disabled={!!busy || reading || live?.on_device === false}
                                        loading={busy === 'remove'}
                                        result={resultOf('remove')}
                                        onClick={removeFromDevice}
                                        title="Deletes their record, fingerprints and card from the terminal"
                                    >
                                        {busy === 'remove' ? 'Removing…' : 'Remove from terminal'}
                                    </Button>
                                </div>
                            )}

                            {canChangePrivilege && (
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                    <div className="min-w-0 text-sm">
                                        <span className="font-medium text-slate-800">Terminal access: </span>
                                        <span className="text-slate-600">
                                            {privilege == null ? 'not read yet' : privilege > 0 ? 'Administrator' : 'Normal user'}
                                        </span>
                                        {!privilegeProven && (
                                            <span className="ml-1.5 text-xs text-amber-700">(unproven on this model)</span>
                                        )}
                                    </div>
                                    <div className="flex gap-2">
                                        {/* The way to the OTHER level, never a no-op button — except when
                                            it has never been read, where both are offered. */}
                                        {privilege !== 0 && (
                                            <Button
                                                variant="secondary"
                                                className="min-h-[34px] px-3 text-xs"
                                                disabled={!!busy || reading}
                                                loading={busy === 'privilege-user'}
                                                result={resultOf('privilege-user')}
                                                onClick={() => setPrivilege(false)}
                                            >
                                                Make normal user
                                            </Button>
                                        )}
                                        {!(privilege > 0) && (
                                            <Button
                                                variant="secondary"
                                                className="min-h-[34px] px-3 text-xs"
                                                disabled={!!busy || reading}
                                                loading={busy === 'privilege-admin'}
                                                result={resultOf('privilege-admin')}
                                                onClick={() => setPrivilege(true)}
                                            >
                                                Make administrator
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                <span className="text-xs text-slate-500">
                                    {neverRead
                                        ? 'Never read from a terminal'
                                        : `Stored values${freshness ? `, read ${freshness}` : ''}`}
                                </span>
                                <Button
                                    variant="ghost"
                                    className="min-h-[32px] px-2.5 text-xs"
                                    disabled={!!busy}
                                    loading={reading}
                                    result={resultOf('read')}
                                    onClick={readFromDevice}
                                >
                                    {reading ? 'Reading terminal…' : 'Read from device'}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <p className="mt-4 text-xs text-slate-500">
                            No active Binary/TCP-IP terminal, so device actions are unavailable.
                        </p>
                    )}

                    <div className="mt-5 flex justify-end gap-2">
                        {/* Taking a finger (2026-11-17): employees.fingerprint is enough. */}
                        {(canEnroll || canFingerprint) && eligible.length > 0 && (
                            <Button variant="soft" onClick={() => onEnroll(employee)}>
                                Enroll or replace
                            </Button>
                        )}
                        <Button variant="secondary" onClick={onClose}>Close</Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}
