import { useState } from 'react';
import { api, ApiError } from '../../shared/api';
import { Button, Card } from '../../shared/ui';
import { FOCUS } from '../../shared/theme';
import { useConfirm } from '../../shared/confirm';
import { useToast } from '../../shared/toast';
import { useEscapeKey } from '../../shared/useEscapeKey';

/*
| Give or remove terminal access for the ticked people (owner, 2026-12-31: "give bulk access or remove").
| POST /employees/bulk-terminals queues the work: a push per person per terminal for "give", one removal job
| per terminal for "remove" (cards and fingerprints saved to the system first, rule 19). The result toast says
| what was queued; each terminal's outcome is in Devices, and the list refreshes itself as it lands (rule 18).
*/
export default function BulkTerminalAccessModal({ mode, employees, devices, onDone, onClose }) {
    const confirm = useConfirm();
    const toast = useToast();
    const [chosen, setChosen] = useState([]);
    const [busy, setBusy] = useState(false);
    // Employee code (CPR) as the terminal user ID: on by default (owner, 2026-12-31).
    const [useCode, setUseCode] = useState(true);
    useEscapeKey(onClose, !busy);

    const give = mode === 'give';
    const people = `${employees.length} ${employees.length === 1 ? 'person' : 'people'}`;
    const terminals = devices.filter((d) => d.is_active !== false).slice().sort((a, b) => a.name.localeCompare(b.name));
    const toggle = (id) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

    async function submit() {
        if (chosen.length === 0) return;
        const names = terminals.filter((d) => chosen.includes(d.id)).map((d) => d.name).join(', ');
        if (!give) {
            const ok = await confirm({
                title: `Remove ${people} from ${names}?`,
                body: [
                    'They are deleted from those terminals and can no longer punch there.',
                    'Their card and fingerprints are saved into the system first, so they can be put back with Give access later.',
                ],
                confirmLabel: 'Remove access',
                danger: true,
            });
            if (!ok) return;
        }
        setBusy(true);
        try {
            const res = await api.post('/employees/bulk-terminals', {
                ids: employees.map((e) => e.id),
                device_ids: chosen,
                action: mode,
                ...(give ? { to_employee_code: useCode } : {}),
            });
            const d = res.data ?? {};
            const partial = Object.keys(d.skipped_terminals ?? {}).length > 0 || (d.refused ?? []).length > 0 || (d.not_given ?? []).length > 0;
            (partial ? toast.info : toast.success)(res.message);
            onDone(d, give ? `Giving access to ${names}` : `Removing access from ${names}`);
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not queue the change.');
            setBusy(false);
        }
    }

    return (
        <div
            className="fixed inset-0 overflow-y-auto z-[60] flex [align-items:safe_flex-end] justify-center bg-slate-900/40 sm:[align-items:safe_center] sm:p-4"
            onClick={() => { if (!busy) onClose(); }}
            role="presentation"
        >
            <Card
                className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-b-none sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-terminals-title"
            >
                <div className="space-y-4 p-5">
                    <div>
                        <h2 id="bulk-terminals-title" className="text-lg font-semibold tracking-[-0.01em] text-slate-900">
                            {give ? `Give ${people} terminal access` : `Remove ${people} from terminals`}
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                            {give
                                ? 'Choose the terminals. Each person is written there with their user ID, card and saved fingerprints, then read back.'
                                : 'Choose the terminals to take them off. Only those terminals change; the employee records stay.'}
                        </p>
                    </div>

                    <fieldset className="space-y-1" disabled={busy}>
                        <legend className="mb-1.5 text-sm font-medium text-slate-700">Terminals</legend>
                        <div className="flex gap-3 pb-1 text-sm">
                            <button type="button" onClick={() => setChosen(terminals.map((d) => d.id))} className={`rounded font-medium text-violet-700 hover:underline ${FOCUS}`}>All</button>
                            <button type="button" onClick={() => setChosen([])} className={`rounded font-medium text-slate-600 hover:underline ${FOCUS}`}>None</button>
                        </div>
                        <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                            {terminals.map((d) => (
                                <li key={d.id}>
                                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                                        <input type="checkbox" checked={chosen.includes(d.id)} onChange={() => toggle(d.id)} className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-200" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm text-slate-900">{d.name}</span>
                                            {d.company_name && <span className="block truncate text-xs text-slate-500">{d.company_name}</span>}
                                        </span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    </fieldset>

                    {give && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
                            <input type="checkbox" checked={useCode} onChange={(e) => setUseCode(e.target.checked)} disabled={busy} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-200" />
                            <span>
                                <span className="block font-medium text-slate-900">Use the employee code as the terminal user ID</span>
                                <span className="block text-xs text-slate-500">The CPR becomes their ID on the terminal. Someone already there under another ID is renumbered, card and fingerprints kept.</span>
                            </span>
                        </label>
                    )}

                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
                        <Button type="button" variant={give ? 'primary' : 'danger'} onClick={submit} loading={busy} disabled={chosen.length === 0}>
                            {give ? 'Give access' : 'Remove access'}{chosen.length > 0 ? ` (${chosen.length})` : ''}
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}
