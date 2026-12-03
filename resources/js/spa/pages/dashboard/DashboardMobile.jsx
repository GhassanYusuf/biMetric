import { useNavigate } from 'react-router-dom';
import { RANGES } from '../../shared/theme';
import { ICON, M_CARD, M_FOCUS, MAvatar, MBadge, MCard, MCardTitle, MIcon, MIconTile, MList, MRow } from '../../shared/mobile';

/*
| Phone dashboard, owner's mobile redesign (2026-12-03, draft/mobile-design/s02). Every figure comes from
| /dashboard/summary, and "Needs attention" / "Device health" from /companies and /devices (`extras`, loaded
| by the page on phones only). A row whose count is 0 is hidden; the card is hidden when all are.
| Not drawn: unmatched-punch counts (no endpoint gives them).
*/
const pct = (n, of) => (of > 0 ? Math.round((n / of) * 100) : 0);

function Delta({ trend, invert = false }) {
    if (!trend || trend.pct == null) return null;
    const good = invert ? trend.direction === 'down' : trend.direction === 'up';
    return (
        <span className={`text-[11px] font-semibold ${good ? 'text-[#05773B]' : 'text-[#C91B1D]'}`}>
            {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.pct)}% vs yesterday
        </span>
    );
}

function Figure({ icon, value, label, onClick, sub }) {
    return (
        <button type="button" onClick={onClick} className={`${M_CARD} flex min-h-[112px] flex-col items-start gap-2 p-3 text-left ${M_FOCUS}`}>
            <MIconTile icon={icon} />
            <span className="mt-auto text-[22px] font-extrabold leading-none tabular-nums">
                {value}{sub != null && <span className="text-sm font-semibold text-[#6B6980]">/{sub}</span>}
            </span>
            <span className="flex w-full items-center justify-between text-xs text-[#6B6980]">{label}<MIcon d={ICON.chevron} className="h-4 w-4 text-[#77758B]" /></span>
        </button>
    );
}

export default function DashboardMobile({ data, days, extras }) {
    const navigate = useNavigate();
    const { kpis, punch_series: series = [], recent_activity: recent = [] } = data;
    const trends = kpis.trends || {};
    const active = kpis.employees.active;
    const present = kpis.today.present;
    const notIn = Math.max(0, kpis.today.absent);
    const rangeLabel = (RANGES.find((r) => r.days === days) ?? RANGES[0]).label;

    // Needs attention, from data that exists.
    const devices = extras?.devices ?? null;
    const activeDevices = (devices ?? []).filter((d) => d.is_active);
    const failing = activeDevices.filter((d) => d.last_sync_status === 'error');
    const companies = extras?.companies ?? [];
    const withoutDept = companies.reduce((n, c) => n + Number(c.direct ?? 0), 0);
    const worstDept = companies.slice().sort((a, b) => Number(b.direct ?? 0) - Number(a.direct ?? 0))[0];
    const noCompany = Number(extras?.unassigned ?? 0);
    const failingCount = devices ? failing.length : kpis.devices.errored;
    const attention = [
        failingCount > 0 && { key: 'dev', icon: 'device', tone: 'danger', title: `${failingCount} device${failingCount === 1 ? '' : 's'} failing to sync`, meta: failing[0] ? `${failing[0].name}${failing.length > 1 ? ` and ${failing.length - 1} more` : ''}` : 'Open Devices', to: failing.length === 1 ? `/devices/${failing[0].id}` : '/devices' },
        withoutDept > 0 && { key: 'dept', icon: 'building', tone: 'warning', title: `${withoutDept} without a department`, meta: worstDept && Number(worstDept.direct) > 0 ? `${worstDept.name} has the most · ${worstDept.direct}` : 'Set them in Companies', to: '/organisation' },
        noCompany > 0 && { key: 'co', icon: 'users', tone: 'primary', title: `${noCompany} ${noCompany === 1 ? 'person' : 'people'} without a company`, meta: "Set it in each employee's form", to: '/employees' },
    ].filter(Boolean);

    const max = Math.max(1, ...series.map((d) => d.punches ?? 0));
    const onlineCount = devices ? activeDevices.filter((d) => d.health_status === 'online').length : null;

    return (
        <div className="space-y-5">
            {/* Attendance overview: the one gradient on this screen. */}
            <section className="rounded-[20px] bg-[linear-gradient(100deg,#4F2DBA,#673DE6)] p-4 text-white shadow-[0_8px_20px_#673DE64D]" aria-label="Attendance overview">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold"><MIcon d={ICON.users} className="h-4 w-4" />Attendance overview</span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">Today</span>
                </div>
                <p className="mt-3 flex items-baseline gap-2">
                    <span className="text-[44px] font-extrabold leading-none tabular-nums">{present}</span>
                    <span className="text-sm text-white/85">/ {active} employees present</span>
                </p>
                <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuenow={pct(present, active)} aria-valuemin={0} aria-valuemax={100} aria-label="Present today">
                        <div className="h-full rounded-full bg-[#7CE0B0]" style={{ width: `${pct(present, active)}%` }} />
                    </div>
                    <span className="text-sm font-bold tabular-nums">{pct(present, active)}%</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-[14px] bg-white/15 p-3">
                        <p className="text-[22px] font-extrabold tabular-nums">{present}</p>
                        <p className="text-xs text-white/85">Present · {pct(present, active)}%</p>
                    </div>
                    <div className="rounded-[14px] bg-white/15 p-3">
                        <p className="text-[22px] font-extrabold tabular-nums">{notIn}</p>
                        <p className="text-xs text-white/85">Not yet checked in · {pct(notIn, active)}%</p>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-3 gap-3">
                <Figure icon="users" value={kpis.employees.total} label="Employees" onClick={() => navigate('/employees')} />
                <Figure icon="clock" value={kpis.today.punches} label="Punches" onClick={() => navigate('/attendance')} />
                <Figure icon="device" value={onlineCount ?? Math.max(0, kpis.devices.active - kpis.devices.errored)} sub={devices ? activeDevices.length : kpis.devices.active} label="Devices" onClick={() => navigate('/devices')} />
            </div>
            {(trends.present?.pct != null || trends.punches?.pct != null) && (
                <p className="-mt-2 flex flex-wrap gap-x-4 px-1"><span className="text-[11px] text-[#6B6980]">Present <Delta trend={trends.present} /></span><span className="text-[11px] text-[#6B6980]">Punches <Delta trend={trends.punches} /></span></p>
            )}

            {attention.length > 0 && (
                <MCard className="p-4">
                    <MCardTitle aside={<MBadge tone="warning">{attention.length} open</MBadge>}>Needs attention</MCardTitle>
                    <div className="-mx-4 mt-2 divide-y divide-[#F0EFF5]">
                        {attention.map((a) => (
                            <MRow key={a.key} leading={<MIconTile icon={a.icon} tone={a.tone} />} title={a.title} meta={a.meta} onClick={() => navigate(a.to)} />
                        ))}
                    </div>
                </MCard>
            )}

            <MCard className="p-4">
                <MCardTitle aside={<MBadge tone="primary">{rangeLabel}</MBadge>}>
                    <span className="flex items-center gap-2"><MIcon d={ICON.chart} className="h-5 w-5 text-[#4F2DBA]" />Punch trend</span>
                </MCardTitle>
                {series.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#6B6980]">No punches in this range.</p>
                ) : (
                    <div className="mt-4 flex h-44 items-end gap-1.5" role="img" aria-label={`Daily punches: ${series.map((d) => `${d.label} ${d.punches}`).join(', ')}`}>
                        {series.map((d, i) => {
                            const today = i === series.length - 1;
                            return (
                                <div key={d.date ?? i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                                    <span className="text-[10px] font-semibold tabular-nums text-[#6B6980]">{d.punches}</span>
                                    <div className={`w-full rounded-t-md ${today ? 'bg-[#673DE6]' : 'bg-[#D9CCFF]'}`} style={{ height: `${Math.max(4, ((d.punches ?? 0) / max) * 120)}px` }} />
                                    <span className={`truncate text-[10px] ${today ? 'font-bold text-[#4F2DBA]' : 'text-[#6B6980]'}`}>{today ? 'Today' : d.label}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </MCard>

            {devices && activeDevices.length > 0 && (
                <MCard className="p-4">
                    <MCardTitle aside={
                        <span className="flex items-center gap-2 text-xs font-semibold">
                            <span className="flex items-center gap-1 text-[#05773B]"><span className="h-2 w-2 rounded-full bg-[#16A36A]" aria-hidden="true" />{onlineCount} online</span>
                            {failing.length > 0 && <span className="flex items-center gap-1 text-[#C91B1D]"><span className="h-2 w-2 rounded-full bg-[#DC4545]" aria-hidden="true" />{failing.length} error</span>}
                        </span>
                    }>
                        <span className="flex items-center gap-2"><MIcon d={ICON.device} className="h-5 w-5 text-[#4F2DBA]" />Device health</span>
                    </MCardTitle>
                    <div className="-mx-4 mt-2 divide-y divide-[#F0EFF5]">
                        {failing.map((d) => (
                            <MRow key={d.id} leading={<MIconTile icon="device" tone="danger" />} title={d.name} meta={d.last_synced_at ? `Last synced ${new Date(d.last_synced_at).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}` : 'Never synced'} trailing={<MBadge tone="danger">Error</MBadge>} onClick={() => navigate(`/devices/${d.id}`)} />
                        ))}
                        {activeDevices.length - failing.length > 0 && (
                            <MRow leading={<MIconTile icon="check" tone="success" />} title={`${activeDevices.length - failing.length} ${failing.length ? 'other ' : ''}device${activeDevices.length - failing.length === 1 ? '' : 's'} syncing normally`} />
                        )}
                    </div>
                </MCard>
            )}

            {/* Kept from the previous phone dashboard (no feature is dropped): the newest punches. */}
            <MCard className="p-4">
                <MCardTitle>Recent activity</MCardTitle>
                {recent.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#6B6980]">No punches yet. Sync a device to pull attendance in.</p>
                ) : (
                    <div className="-mx-4 mt-2 divide-y divide-[#F0EFF5]">
                        {recent.slice(0, 5).map((r) => (
                            <MRow
                                key={r.id}
                                leading={<MAvatar id={r.id} name={r.employee_name || '?'} src={r.employee_photo_url} unknown={!r.employee_name} />}
                                title={r.employee_name || 'Unmatched punch'}
                                titleClass={r.employee_name ? '' : 'text-[#955E05]'}
                                meta={r.device_name || '—'}
                                trailing={<span className="text-[15px] font-bold tabular-nums">{r.punched_at ? new Date(r.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>}
                            />
                        ))}
                    </div>
                )}
            </MCard>
        </div>
    );
}
