import { Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActionMenu } from '../../shared/ui';
import { AdoptionBadge, PROTOCOL_LABELS, can, devicePunches, groupSummary, relativeTime, useCompanyGroups, FailingOnlyNote } from './parts';
import { SyncProgressRow } from './DevicesDesktop';
import { ICON, M_CARD, M_FOCUS, MBadge, MCard, MEmpty, MFigure, MIcon, MIconTile, MOverline, MPageHeader, MPrimary, MRoundButton, MSecondary } from '../../shared/mobile';

/*
| Phone devices, owner's mobile redesign (2026-12-03, draft/mobile-design/s07): a summary (online, error,
| punches), "Needs attention" cards for failing terminals with Retry sync and View details, then every
| terminal under its company. Every action the old cards had is still offered, behind each terminal's ⋯
| menu, with the same capability gates (rule 9): Test, Sync, Import, Full re-read, date range, Restart,
| Clear punches, Wipe, Allow writes, Edit, Delete.
*/
function statusOf(d) {
    if (!d.is_active) return { tone: 'neutral', label: 'Disabled' };
    if (d.last_sync_status === 'error') return { tone: 'danger', label: 'Error' };
    if (d.health_status === 'offline') return { tone: 'danger', label: 'Offline' };
    if (d.health_status === 'online') return { tone: 'success', label: 'Online' };
    return { tone: 'neutral', label: d.last_sync_status === 'success' ? 'Synced' : 'Never synced' };
}

export default function DevicesMobile({
    rows, failingOnly = false, onShowAll, busy, resultOf, syncingId, syncProgress, syncStalled,
    canCreate, canUpdate, canDelete, canSync,
    onAdd, onEdit, onDelete, onTest, onSync, onImport, onFullResync, onRangeSync, onAdopt, onClearPunches, onWipe, onRestart,
}) {
    const navigate = useNavigate();
    const { groups, isOpen, toggle } = useCompanyGroups(rows, { allOpen: failingOnly });
    const active = rows.filter((d) => d.is_active);
    const failing = active.filter((d) => d.last_sync_status === 'error');
    const online = active.filter((d) => d.health_status === 'online').length;
    const punches = rows.reduce((n, d) => n + Number(d.attendance_logs_count ?? 0), 0);

    const actionsFor = (d) => {
        const running = busy[d.id];
        const off = !!running;
        return [
            canSync && { key: 'test', label: 'Test connection', disabled: off, loading: running === 'test-connection', onSelect: () => onTest(d) },
            canSync && can(d, 'attendance.read') && { key: 'sync', label: 'Sync now', disabled: off, loading: running === 'sync-attendance', onSelect: () => onSync(d) },
            canSync && can(d, 'user.read') && { key: 'import', label: 'Import staff', disabled: off, loading: running === 'import-employees', onSelect: () => onImport(d) },
            canSync && can(d, 'attendance.read') && { key: 'full', label: 'Full re-read', disabled: off, loading: running === 'full-resync', onSelect: () => onFullResync(d) },
            canSync && can(d, 'attendance.read') && { key: 'range', label: 'Read a date range…', disabled: off, loading: running === 'range-read', onSelect: () => onRangeSync(d) },
            canSync && canUpdate && can(d, 'device.restart') && { key: 'restart', label: 'Restart terminal…', disabled: off, loading: running === 'restart', onSelect: () => onRestart(d) },
            canSync && canUpdate && !d.is_writable && (d.unclaimed_roster_entries ?? 0) === 0 && d.is_active && { key: 'adopt', label: 'Allow writes', disabled: off, loading: running === 'adopt', onSelect: () => onAdopt(d) },
            canUpdate && { key: 'edit', label: 'Edit device', onSelect: () => onEdit(d) },
            (canSync && canUpdate && (can(d, 'attendance.clear') || can(d, 'device.wipe'))) || canDelete ? { separator: true, key: 'sep' } : null,
            canSync && canUpdate && can(d, 'attendance.clear') && { key: 'clear', label: 'Clear punches from terminal…', tone: 'danger', disabled: off, onSelect: () => onClearPunches(d) },
            canSync && canUpdate && can(d, 'device.wipe') && { key: 'wipe', label: 'Wipe terminal…', tone: 'danger', disabled: off, onSelect: () => onWipe(d) },
            canDelete && { key: 'delete', label: 'Delete device', tone: 'danger', onSelect: () => onDelete(d) },
        ].filter(Boolean);
    };

    const outcome = (d) => {
        for (const k of ['test-connection', 'sync-attendance', 'import-employees', 'full-resync', 'range-read', 'restart', 'adopt']) {
            const r = resultOf(`${d.id}:${k}`);
            if (r) return r;
        }
        return null;
    };

    return (
        <div className="space-y-5">
            <MPageHeader
                context={`${rows.length} device${rows.length === 1 ? '' : 's'}`}
                title="Devices"
                actions={canCreate && <MRoundButton icon="plus" label="Add device" primary onClick={onAdd} />}
            />

            {failingOnly && <FailingOnlyNote count={rows.length} onShowAll={onShowAll} />}

            {rows.length === 0 ? (
                <div className={M_CARD}>
                    <MEmpty title="No devices yet" hint="Add a terminal by IP address to start pulling punches." action={canCreate && <MPrimary onClick={onAdd}>Add your first device</MPrimary>} />
                </div>
            ) : (
                <>
                    <MCard className="flex gap-4 p-4">
                        <MFigure label="Online" value={online} dot="success" />
                        <MFigure label="Error" value={failing.length} dot="danger" />
                        <MFigure label="Punches" value={punches.toLocaleString()} dot="primary" />
                    </MCard>

                    {failing.length > 0 && (
                        <section className="space-y-2">
                            <MOverline>Needs attention</MOverline>
                            {failing.map((d) => (
                                <MCard key={d.id} className="space-y-3 p-4">
                                    <div className="flex items-center gap-3">
                                        <MIconTile icon="device" tone="danger" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[15px] font-semibold">{d.name}</p>
                                            <p className="truncate text-xs text-[#6B6980]">{d.ip_address}:{d.port} · {PROTOCOL_LABELS[d.protocol] || d.protocol}</p>
                                        </div>
                                        <MBadge tone="danger">{statusOf(d).label}</MBadge>
                                    </div>
                                    <p className="flex gap-2 rounded-[12px] bg-[#FFF3F1] px-3 py-2 text-[13px] text-[#C91B1D]">
                                        <MIcon d={ICON.alert} className="mt-0.5 h-4 w-4 shrink-0" />
                                        <span><strong className="font-semibold">{d.last_sync_error || 'The last sync failed.'}</strong> Last synced {relativeTime(d.last_synced_at)}.</span>
                                    </p>
                                    {syncingId === d.id && <div className="rounded-[12px] bg-[#F0EBFF] p-3"><SyncProgressRow progress={syncProgress} stalled={syncStalled} /></div>}
                                    <div className="grid grid-cols-2 gap-2">
                                        {canSync && can(d, 'attendance.read')
                                            ? <MPrimary loading={busy[d.id] === 'sync-attendance'} disabled={!!busy[d.id]} onClick={() => onSync(d)}>Retry sync</MPrimary>
                                            : <span />}
                                        <MSecondary onClick={() => navigate(`/devices/${d.id}`)}>View details</MSecondary>
                                    </div>
                                </MCard>
                            ))}
                        </section>
                    )}

                    {groups.map((g) => (
                        <section key={g.key} className="space-y-2">
                            <button type="button" onClick={() => toggle(g.key)} aria-expanded={isOpen(g.key)} className={`flex w-full items-center gap-2 rounded-lg px-1 text-left ${M_FOCUS}`}>
                                <MOverline className="!px-0">{g.name}</MOverline>
                                <span className="ml-auto text-xs text-[#6B6980]">{groupSummary(g.devices)}</span>
                                <MIcon d={ICON.chevron} className={`h-4 w-4 text-[#77758B] transition-transform motion-reduce:transition-none ${isOpen(g.key) ? 'rotate-90' : ''}`} />
                            </button>
                            {isOpen(g.key) && (
                                <div className={`${M_CARD} divide-y divide-[#F0EFF5]`}>
                                    {g.devices.map((d) => {
                                        const st = statusOf(d);
                                        const res = outcome(d);
                                        return (
                                            <Fragment key={d.id}>
                                                <div className="flex min-h-[64px] items-center gap-3 px-4 py-2.5">
                                                    <button type="button" onClick={() => navigate(`/devices/${d.id}`)} className={`flex min-w-0 flex-1 items-center gap-3 rounded-[12px] text-left ${M_FOCUS}`} aria-label={`${d.name}, ${st.label}. Open details`}>
                                                        <MIconTile icon="device" tone={st.tone === 'danger' ? 'danger' : 'primary'} />
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate text-[15px] font-semibold">{d.name}</span>
                                                            <span className="block truncate text-xs text-[#6B6980]">
                                                                Synced {relativeTime(d.last_synced_at)} · {(d.attendance_logs_count ?? 0).toLocaleString()} punches
                                                            </span>
                                                            <span className="block truncate text-xs text-[#6B6980]" title={devicePunches(d).title}>{devicePunches(d).text} on the terminal</span>
                                                        </span>
                                                    </button>
                                                    <span className="flex shrink-0 flex-col items-end gap-1">
                                                        <MBadge tone={st.tone}>{st.label}</MBadge>
                                                        <AdoptionBadge device={d} />
                                                    </span>
                                                    {actionsFor(d).length > 0 && (
                                                        <ActionMenu dots className="!min-h-[44px] !min-w-[44px] border-transparent" label={`Actions for ${d.name}`} outcome={res} items={actionsFor(d)} />
                                                    )}
                                                </div>
                                                {syncingId === d.id && !failing.includes(d) && (
                                                    <div className="px-4 pb-3"><div className="rounded-[12px] bg-[#F0EBFF] p-3"><SyncProgressRow progress={syncProgress} stalled={syncStalled} /></div></div>
                                                )}
                                            </Fragment>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    ))}
                </>
            )}
        </div>
    );
}
