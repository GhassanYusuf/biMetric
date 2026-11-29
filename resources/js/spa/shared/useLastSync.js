import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { useAuth } from './auth';
import { useMqtt } from './useMqtt';
import { formatDate } from './dates';

/*
| Powers the top bar's "Last sync" pill: the most recent successful device sync
| across the workspace, plus whether anything is currently in an error state.
|
| Derived from /devices rather than a bespoke endpoint — the data is already
| there and this keeps one source of truth for sync state. A user without
| devices.view simply gets `null` and the pill hides itself; that is a
| permission outcome, not an error.
*/
export function useLastSync() {
    const { user, can } = useAuth();
    const allowed = can('devices.view');
    const [state, setState] = useState(null);

    const refresh = useCallback(async () => {
        if (!allowed) {
            setState(null);
            return;
        }
        try {
            const { data } = await api.background('/devices');
            // Switched-off terminals are neither synced nor failing (2026-11-29): the system reads none of
            // them, and Sync now skips them too.
            const devices = (data ?? []).filter((d) => d.is_active !== false);

            if (devices.length === 0) {
                setState({ empty: true, at: null, errored: 0, total: 0, failingIds: [] });
                return;
            }

            const timestamps = devices
                .map((d) => d.last_synced_at)
                .filter(Boolean)
                .map((iso) => new Date(iso).getTime());

            setState({
                empty: false,
                at: timestamps.length ? new Date(Math.max(...timestamps)) : null,
                errored: devices.filter((d) => d.last_sync_status === 'error').length,
                // Which ones, so a click can go straight to them (2026-11-15).
                failingIds: devices.filter((d) => d.last_sync_status === 'error').map((d) => d.id),
                total: devices.length,
            });
        } catch {
            setState(null); // never let the chrome break over a failed poll
        }
    }, [allowed]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    // A punch means a device just talked to us — refresh the freshness readout.
    const topics = user?.tenant ? [`tenant/${user.tenant.id}/module/attendance/+`] : [];
    useMqtt(topics, () => refresh());

    return { ...(state ?? {}), available: state !== null, refresh };
}

/**
 * Where "N devices failing" leads (owner, 2026-11-15: "it should take me directly to the failing
 * device"): one failing terminal → its own page; several → Devices showing only those, their
 * companies open; none → Devices.
 */
export function failingTarget(sync) {
    const ids = sync?.failingIds ?? [];
    if (ids.length === 1) return `/devices/${ids[0]}`;
    if (ids.length > 1) return '/devices?failing=1';
    return '/devices';
}

/** "2m ago" / "3h ago" / a date. Kept short enough for a chrome pill. */
export function shortAgo(date) {
    if (!date) return 'never';
    const mins = Math.round((Date.now() - date.getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.round(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return formatDate(date);
}
