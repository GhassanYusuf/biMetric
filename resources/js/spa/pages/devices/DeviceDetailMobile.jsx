import { useState } from 'react';
import DoorSection from './DoorSection';
import { Badge, Button, Card, EmptyState, PageHeader, SectionCard } from '../../shared/ui';
import { M_CARD, MBadge, MCard, MCardTitle, MEmpty, MIconTile, MKeyValue, MOverline, MPageHeader, MPrimary, MSecondary, MSegmented } from '../../shared/mobile';
import { PROTOCOL_LABELS, SyncBadge, describeRunMode, relativeTime } from './parts';
import {
    CAPABILITY_LEVELS, CapabilityBadge, CommandStatusBadge, CountChips, DeviceError, Fact,
    HealthBadge, RunStatusBadge, commandLabel, formatDuration, shortTime,
} from './statusParts';
import { SyncInFlightCard } from './DeviceDetailDesktop';

/*
| Phone device detail, owner's mobile redesign (2026-12-03, draft/mobile-design/s08): back button, status card
| with the error and Retry sync, an Information list, then the operations and the tabs as before (sync runs,
| queue = the activity log, identity, capabilities). Remove device stays on the Devices list, as before.
|
| Mobile device detail: tabs instead of columns.
|
| The desktop page shows history and state side by side. On a phone that becomes one
| very long scroll, so the same content is split into tabs and the operations sit
| pinned at the top — the reason somebody opens this page on a phone is almost always
| to stand next to the terminal and fire something at it.
*/

const TABS = [
    { key: 'runs', label: 'Syncs' },
    { key: 'queue', label: 'Queue' },
    { key: 'info', label: 'Device' },
    { key: 'caps', label: 'Can do' },
];

export default function DeviceDetailMobile({
    device, runs, commands, history, dispatching, watching = {}, resultOf = () => null,
    syncRunning, syncProgress, syncStalled,
    canSync, canUpdate, onRefresh, onDispatch, onFullResync, onRangeSync, onRebuild, onClearPunches, onRetryCommand, onCancelCommand, onBack,
    door = null, doorLoading = false, onReadDoor,
}) {
    const [tab, setTab] = useState('runs');
    const caps = device.capabilities ?? {};
    const busy = !!dispatching;

    const failed = device.last_sync_status === 'error';
    const offline = device.health_status === 'offline';
    const statusTone = !device.is_active ? 'neutral' : failed || offline ? 'danger' : device.health_status === 'online' ? 'success' : 'neutral';
    const statusLabel = !device.is_active ? 'Disabled' : failed ? 'Error' : offline ? 'Offline' : device.health_status === 'online' ? 'Online' : 'Unknown';

    return (
        <div className="space-y-5">
            <MPageHeader back="/devices" context="Devices" title={device.name} size="detail" />

            {/* Status: what the terminal last said, and the one action that usually fixes it. */}
            <MCard className="space-y-3 p-4">
                <div className="flex items-center gap-3">
                    <MIconTile icon="device" tone={statusTone === 'danger' ? 'danger' : statusTone === 'success' ? 'success' : 'primary'} />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <MBadge tone={statusTone}>{statusLabel}</MBadge>
                            {!failed && <SyncBadge status={device.last_sync_status} />}
                        </div>
                        <p className="mt-1 text-xs text-[#6B6980]">Last seen {relativeTime(device.last_seen_at)} · synced {relativeTime(device.last_synced_at)}</p>
                    </div>
                </div>
                {device.last_sync_error && (
                    <div className="rounded-[12px] bg-[#FFF3F1] px-3 py-2 text-[13px] text-[#C91B1D]">
                        <p className="font-semibold">{device.last_sync_error}</p>
                        <p className="mt-0.5">Check the terminal's network cable or Wi-Fi and its power, then retry the sync.</p>
                    </div>
                )}
                {canSync && (
                    <MPrimary
                        className="w-full"
                        loading={dispatching === 'sync_attendance' || !!watching.sync_attendance}
                        disabled={busy}
                        onClick={() => onDispatch('sync_attendance')}
                    >
                        {failed ? 'Retry sync' : 'Sync punches'}
                    </MPrimary>
                )}
            </MCard>

            {/* Same banner and the same words as the desktop screen — rule 5. */}
            {syncRunning && <SyncInFlightCard progress={syncProgress} stalled={syncStalled} />}

            <section className="space-y-2">
                <MOverline>Information</MOverline>
                <div className={`${M_CARD} divide-y divide-[#F0EFF5]`}>
                    <MKeyValue label="IP address" value={`${device.ip_address}:${device.port}`} />
                    <MKeyValue label="Protocol" value={PROTOCOL_LABELS[device.protocol] || device.protocol} />
                    <MKeyValue label="Punches in the system" value={(device.attendance_imported_total ?? 0).toLocaleString()} />
                    <MKeyValue label="Model" value={device.model} />
                    <MKeyValue label="Serial number" value={device.serial_number} />
                    <MKeyValue label="Firmware" value={device.firmware_version} />
                </div>
            </section>

            {canSync && (
                <MCard className="p-4">
                    <MCardTitle>Operations</MCardTitle>
                    <p className="mb-3 text-xs text-[#6B6980]">Queued — safe to close this screen.</p>
                    <div className="grid grid-cols-2 gap-2">
                        <Button variant="soft" loading={dispatching === 'sync_attendance' || !!watching.sync_attendance} result={resultOf('sync_attendance')} disabled={busy} onClick={() => onDispatch('sync_attendance')}>
                            Sync punches
                        </Button>
                        <Button variant="secondary" loading={dispatching === 'health_check' || !!watching.health_check} result={resultOf('health_check')} disabled={busy} onClick={() => onDispatch('health_check')}>
                            Health check
                        </Button>
                        <Button variant="secondary" loading={dispatching === 'read_info' || !!watching.read_info} result={resultOf('read_info')} disabled={busy} onClick={() => onDispatch('read_info')}>
                            Read info
                        </Button>
                        <Button variant="secondary" loading={dispatching === 'reconcile_users' || !!watching.reconcile_users} result={resultOf('reconcile_users')} disabled={busy} onClick={() => onDispatch('reconcile_users')}>
                            Reconcile
                        </Button>
                        <Button variant="secondary" className="col-span-2" disabled={busy} onClick={onFullResync}>
                            Full re-read of attendance
                        </Button>
                        {/* Same action and same words as the desktop pane — rule 5. */}
                        <Button variant="secondary" className="col-span-2" disabled={busy} onClick={onRangeSync}>
                            Read a date range…
                        </Button>
                        {/* Destructive, so devices.update, and only where the model can (rule 9).
                            Same words as the devices list — parts.jsx clearPunchesConfirm. */}
                        {canUpdate && device.capabilities?.['attendance.clear']?.usable && (
                            <Button variant="secondary" className="col-span-2 text-rose-600" loading={dispatching === 'clear_attendance' || !!watching.clear_attendance} result={resultOf('clear_attendance')} disabled={busy} onClick={onClearPunches}>
                                Clear punches from terminal…
                            </Button>
                        )}
                        {/* Preview first; nothing is written until it is confirmed there. */}
                        {canUpdate && (
                            <Button variant="secondary" className="col-span-2" disabled={busy} onClick={onRebuild}>
                                Rebuild from system…
                            </Button>
                        )}
                    </div>
                </MCard>
            )}

            {/* Tabs. Scrollable row so the labels never wrap or shrink below 44px. */}
            <MSegmented label="Device sections" value={tab} onChange={setTab} options={TABS.map((t) => ({ value: t.key, label: t.label }))} />

            {tab === 'runs' && (
                runs.length === 0 ? (
                    <div className={M_CARD}><MEmpty title="No sync runs yet" hint="Sync punches and the run appears here." /></div>
                ) : (
                    <div className="space-y-3">
                        {runs.map((run) => (
                            <MCard key={run.id} className="p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <RunStatusBadge status={run.status} />
                                    <span className="text-xs text-slate-500">{shortTime(run.started_at)}</span>
                                </div>
                                <div className="mt-2">
                                    <CountChips counts={run.counts} />
                                </div>
                                <div className="mt-2 text-xs text-slate-500">
                                    {describeRunMode(run)} · {formatDuration(run.duration_ms)}
                                </div>
                                <DeviceError error={run.error} className="mt-1.5 text-xs text-rose-600" />
                            </MCard>
                        ))}
                    </div>
                )
            )}

            {tab === 'queue' && (
                commands.length === 0 ? (
                    <div className={M_CARD}><MEmpty title="Nothing queued" hint="Commands you fire show up here." /></div>
                ) : (
                    <div className="space-y-3">
                        {commands.map((c) => (
                            <MCard key={c.id} className="p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="font-medium text-slate-900">{commandLabel(c.command)}</div>
                                        <div className="mt-0.5 text-xs text-slate-500">
                                            attempt {c.attempts} of {c.max_attempts} · {shortTime(c.finished_at ?? c.created_at)}
                                        </div>
                                    </div>
                                    <CommandStatusBadge status={c.status} />
                                </div>
                                {c.message && <p className="mt-2 text-xs text-slate-600">{c.message}</p>}
                                <DeviceError error={c.error} className="mt-1 text-xs text-rose-600" />
                                {canSync && (c.can_retry || !c.is_finished) && (
                                    <div className="mt-3 flex gap-2">
                                        {c.can_retry && (
                                            <Button variant="soft" className="min-h-[36px] flex-1 text-xs" onClick={() => onRetryCommand(c)}>Retry</Button>
                                        )}
                                        {!c.is_finished && (
                                            <Button variant="secondary" className="min-h-[36px] flex-1 text-xs" onClick={() => onCancelCommand(c)}>Cancel</Button>
                                        )}
                                    </div>
                                )}
                            </MCard>
                        ))}
                    </div>
                )
            )}

            {tab === 'info' && (
                <div className="space-y-4">
                    <DoorSection device={device} door={door} loading={doorLoading} onRead={onReadDoor} />
                    <SectionCard
                        title="Identity"
                        subtitle={device.info_read_at ? `Read ${relativeTime(device.info_read_at)}` : 'Run "Read info" to fill this in'}
                    >
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                            <Fact label="Model">{device.model}</Fact>
                            <Fact label="Firmware">{device.firmware_version}</Fact>
                            <Fact label="Serial" mono>{device.serial_number}</Fact>
                            <Fact label="Platform">{device.platform}</Fact>
                            <Fact label="Timezone">
                                {/* A setting here, not a reading: the F18 reports no timezone (2026-11-18). */}
                                {device.timezone_effective
                                    ? `${device.timezone_effective} · ${device.timezone_is_own ? 'set for this terminal' : 'office time'}`
                                    : null}
                            </Fact>
                            <Fact label="Sync position">{shortTime(device.attendance_watermark)}</Fact>
                        </dl>
                    </SectionCard>

                    <SectionCard title="Health history" subtitle="Transitions only." bodyClass="p-0">
                        {history.length === 0 ? (
                            <p className="px-4 py-5 text-sm text-slate-500">No status changes recorded yet.</p>
                        ) : (
                            <ol className="divide-y divide-slate-100">
                                {history.map((h) => (
                                    <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                                        <span className="font-semibold capitalize text-slate-800">
                                            {h.previous_status ? `${h.previous_status} → ` : ''}{h.status}
                                        </span>
                                        <span className="shrink-0 text-slate-500">{shortTime(h.observed_at)}</span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </SectionCard>
                </div>
            )}

            {tab === 'caps' && (
                <SectionCard
                    title="What this firmware can do"
                    subtitle={device.capabilities_probed_at ? `Probed ${relativeTime(device.capabilities_probed_at)}` : 'Protocol baseline — not yet probed'}
                    bodyClass="p-0"
                >
                    <ul className="divide-y divide-slate-100">
                        {Object.entries(caps).map(([key, cap]) => (
                            <li key={key} className="px-4 py-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate font-mono text-[12px] text-slate-600">{key}</span>
                                    <CapabilityBadge level={cap.level} />
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500">{CAPABILITY_LEVELS[cap.level]?.hint}</p>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            )}

            <MSecondary className="w-full" onClick={onRefresh}>Refresh</MSecondary>
        </div>
    );
}
