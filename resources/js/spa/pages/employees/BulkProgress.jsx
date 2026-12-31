import { ProgressBar } from '../../shared/ui';

/*
| The progress of a bulk give / remove terminal access (owner, 2026-12-31: "I need a progress bar to know when
| it is finished"). State, not an event (rule 2): it stays while the work runs, then the page shows the result
| as a toast and removes it. Fixed, so it never pushes the list down: bottom-left on a computer, at the top on a
| phone (the phone's toasts and bottom bar are at the bottom). The same card on both (rule 5).
*/
export default function BulkProgress({ job }) {
    if (!job) return null;
    const { label, status } = job;
    const total = status?.people_total ?? 0;
    const done = status?.people_done ?? 0;
    const percent = total > 0 ? Math.round((done / total) * 100) : null;
    const now = (status?.current ?? []).filter((c) => c.name).map((c) => `${c.name} on ${c.device}`).join(' · ');

    return (
        <div
            className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-50 rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-900/5 sm:inset-x-auto sm:top-auto sm:bottom-6 sm:left-6 sm:w-96"
            role="status"
            aria-live="polite"
        >
            <ProgressBar
                percent={percent}
                label={label}
                detail={total > 0 ? `${done} of ${total}` : 'Waiting for the terminal…'}
            />
            <p className="mt-2 truncate text-xs text-slate-500">
                {now ? `Writing ${now}` : total > 0 && done === 0 ? 'Queued, waiting for the terminal…' : 'Working…'}
            </p>
        </div>
    );
}
