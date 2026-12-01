import { useState } from 'react';
import { ApiError } from '../../shared/api';
import { Button, Card, TextField } from '../../shared/ui';
import Combobox from '../../shared/Combobox';
import { StaticMap, parseLatLng } from '../../shared/staticMap';
import { FOCUS } from '../../shared/theme';
import { useEscapeKey } from '../../shared/useEscapeKey';

/*
| Add or edit a company or a department. Two tables since 2026-11-03: a company is a
| `companies` row; a department names its company (required), and can be moved to
| another one by changing it — which moves its people with it, on the server. A
| company is never turned into a department here, nor the other way round: they are
| different tables.
|
| node       the row being edited, or null to add
| kind       'company' | 'department'
| companyId  the company a new department goes under
*/
export default function DepartmentFormModal({ node, kind, companyId: initialCompanyId = null, companies, onSubmit, onClose }) {
    const isEdit = !!node;
    const [name, setName] = useState(node?.name ?? '');
    const [companyId, setCompanyId] = useState(node?.company_id != null ? Number(node.company_id) : initialCompanyId);
    // Where the company is (2026-12-01): a label and a map point, both optional.
    const [location, setLocation] = useState(node?.location ?? '');
    const [point, setPoint] = useState(node?.latitude != null && node?.longitude != null ? { lat: Number(node.latitude), lng: Number(node.longitude) } : null);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEscapeKey(onClose, !submitting);

    const noun = kind === 'company' ? 'company' : 'department';

    async function submit(e) {
        e.preventDefault();
        const found = {};
        if (!name.trim()) found.name = [`Enter the ${noun}'s name.`];
        if (kind === 'department' && companyId == null) found.company_id = ['Choose the company it belongs to.'];
        if (Object.keys(found).length) {
            setErrors(found);
            return;
        }
        setSubmitting(true);
        setErrors({});
        try {
            await onSubmit(kind === 'company'
                ? { name: name.trim(), location: location.trim() || null, latitude: point?.lat ?? null, longitude: point?.lng ?? null }
                : { name: name.trim(), company_id: companyId });
        } catch (err) {
            // 422 → on the fields; anything else was already toasted by the page.
            if (err instanceof ApiError && err.errors) setErrors(err.errors);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="fixed inset-0 overflow-y-auto z-50 flex [align-items:safe_flex-end] justify-center bg-slate-900/40 p-0 sm:[align-items:safe_center] sm:p-4" onClick={submitting ? undefined : onClose} role="presentation">
            <Card className={`w-full ${kind === 'company' ? 'max-w-lg' : 'max-w-md'} rounded-b-none sm:rounded-2xl`} onClick={(e) => e.stopPropagation()}>
                <form onSubmit={submit} className="p-5" noValidate>
                    <h2 className="mb-4 text-lg font-semibold text-slate-900">
                        {isEdit ? `Edit ${node.name}` : `Add ${noun}`}
                    </h2>
                    <div className="space-y-3">
                        <TextField
                            label="Name"
                            placeholder={kind === 'company' ? 'e.g. PROMOSEVEN' : 'e.g. Marketing'}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            error={errors.name?.[0]}
                            maxLength={255}
                            autoFocus
                            required
                        />
                        {kind === 'company' && (
                            <>
                                <TextField
                                    label="Location"
                                    placeholder="e.g. Seef, Manama"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    error={errors.location?.[0]}
                                    maxLength={120}
                                />
                                <LocationPicker point={point} onChange={setPoint} error={errors.latitude?.[0] || errors.longitude?.[0]} />
                            </>
                        )}
                        {kind === 'department' && (
                            <div>
                                <label htmlFor="department-company" className="mb-1.5 block text-sm font-medium text-slate-700">Company</label>
                                <Combobox
                                    id="department-company"
                                    options={companies.map((c) => ({ value: c.id, label: c.name }))}
                                    value={companyId}
                                    onChange={(v) => v != null && setCompanyId(v)}
                                    placeholder="Search…"
                                    emptyText="No company matches."
                                    error={errors.company_id?.[0]}
                                />
                            </div>
                        )}
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" loading={submitting}>
                            {isEdit ? 'Save' : `Add ${noun}`}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
}

/*
| The company's map point (2026-12-01). Click the map to put the pin there (each click also zooms in, up to
| street level), use − / + to zoom, or paste a Google Maps link or "lat, lng". Without a point the map
| starts over Bahrain.
*/
const BAHRAIN = { lat: 26.07, lng: 50.55 };

function LocationPicker({ point, onChange, error }) {
    const [zoom, setZoom] = useState(point ? 16 : 10);
    const [centre, setCentre] = useState(point ?? BAHRAIN);
    const [pasted, setPasted] = useState('');
    const [pasteError, setPasteError] = useState(null);

    function pick(p) {
        onChange(p);
        setCentre(p);
        setZoom((z) => Math.min(17, z + 2));
    }

    function usePasted() {
        const p = parseLatLng(pasted);
        if (!p) {
            setPasteError('No map point found. Paste a Google Maps link or "26.2285, 50.5860".');
            return;
        }
        setPasteError(null);
        setPasted('');
        onChange(p);
        setCentre(p);
        setZoom(16);
    }

    const zoomButton = `inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-base font-semibold text-slate-700 shadow-sm hover:bg-slate-50 ${FOCUS}`;

    return (
        <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Map point</span>
            <div className="relative overflow-hidden rounded-xl ring-1 ring-slate-200">
                <StaticMap
                    lat={centre.lat}
                    lng={centre.lng}
                    zoom={zoom}
                    pin={!!point && Math.abs(point.lat - centre.lat) < 1e-9 && Math.abs(point.lng - centre.lng) < 1e-9}
                    span={{ x: 280, y: 130 }}
                    onPick={pick}
                    className="h-56"
                    label="Map: click to put the company's pin here"
                />
                <div className="absolute bottom-2 right-2 flex flex-col gap-1">
                    <button type="button" className={zoomButton} onClick={() => setZoom((z) => Math.min(18, z + 1))} aria-label="Zoom in">+</button>
                    <button type="button" className={zoomButton} onClick={() => setZoom((z) => Math.max(3, z - 1))} aria-label="Zoom out">−</button>
                </div>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
                {point
                    ? <>Pin at {point.lat.toFixed(5)}, {point.lng.toFixed(5)}. Click the map to move it. <button type="button" onClick={() => onChange(null)} className={`font-medium text-rose-700 underline underline-offset-2 ${FOCUS}`}>Remove the pin</button></>
                    : 'Click the map where the company is.'}
            </p>
            {error && <span role="alert" className="mt-1 block text-xs font-medium text-rose-600">{error}</span>}
            <div className="mt-2 flex items-start gap-2">
                <TextField
                    aria-label="Paste a Google Maps link or coordinates"
                    placeholder="Or paste a Google Maps link / lat, lng"
                    value={pasted}
                    onChange={(e) => { setPasted(e.target.value); setPasteError(null); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); usePasted(); } }}
                    error={pasteError}
                    wrapperClassName="flex-1"
                />
                <Button type="button" variant="secondary" onClick={usePasted} disabled={!pasted.trim()}>Use</Button>
            </div>
        </div>
    );
}
