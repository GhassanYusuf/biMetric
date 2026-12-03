import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../shared/auth';
import { ApiError } from '../shared/api';
import { Button, Card, Spinner, TextField } from '../shared/ui';
import { SIGNED_OUT_KEY } from '../shared/useIdleSignOut';
import { useDeviceClass } from '../shared/useDeviceClass';
import { ICON, M_FOCUS, MIcon, MPrimary } from '../shared/mobile';

// Shared across mobile/desktop — a single centered auth card is identical on
// both, so no split is warranted here (the standards only require separate
// files when the UX differs materially).
export default function Login() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    // Why the last sign-in ended, when the idle limit ended it (2026-11-11); shown once.
    const [message, setMessage] = useState(() => {
        try {
            const why = sessionStorage.getItem(SIGNED_OUT_KEY) ?? '';
            sessionStorage.removeItem(SIGNED_OUT_KEY);
            return why;
        } catch { return ''; }
    });
    const [submitting, setSubmitting] = useState(false);
    const deviceClass = useDeviceClass();

    if (user) return <Navigate to="/dashboard" replace />;

    // Seeded owner account (database/seeders/DatabaseSeeder.php). Shown only in a
    // dev build — `import.meta.env.DEV` is false for `vite build`, so Vite strips
    // this branch and the credentials never reach a production bundle.
    const seeded = import.meta.env.DEV
        ? { email: 'g.yusuf@promoseven.com', password: 'Gha$$an1983' }
        : null;

    async function onSubmit(e) {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        setMessage('');
        try {
            await login(email, password);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            if (err instanceof ApiError) {
                setErrors(err.errors || {});
                setMessage(err.message);
            } else {
                setMessage('Something went wrong. Please try again.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    // Phone sign-in, owner's mobile redesign (2026-12-03, s01). Same state, same submit, same errors and
    // redirect; only the drawing differs. The desktop card below is unchanged.
    if (deviceClass === 'mobile') {
        return (
            <MobileLogin
                email={email} setEmail={setEmail} password={password} setPassword={setPassword}
                errors={errors} message={message} submitting={submitting} onSubmit={onSubmit}
            />
        );
    }

    return (
        <div className="relative flex min-h-full items-center justify-center overflow-hidden bg-[#f6f7fb] px-4 py-12">
            <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-violet-300/40 via-sky-200/30 to-transparent blur-3xl" />
            <Card className="relative w-full max-w-sm p-7">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-lg font-bold text-white shadow-lg shadow-violet-600/30">b</div>
                    <h1 className="text-lg font-semibold text-slate-900">Welcome back</h1>
                    <p className="text-sm text-slate-500">biMetric · Payroll &amp; Attendance</p>
                </div>

                {message && (
                    <div className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</div>
                )}

                <form onSubmit={onSubmit} className="space-y-4">
                    <TextField
                        label="Email"
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        error={errors.email?.[0]}
                        required
                    />
                    <TextField
                        label="Password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        error={errors.password?.[0]}
                        required
                    />
                    <Button type="submit" className="w-full" disabled={submitting}>
                        {submitting ? <Spinner /> : 'Sign in'}
                    </Button>
                </form>

                {seeded && (
                    <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                            Development build — seeded account
                        </p>
                        <dl className="mt-1.5 space-y-0.5 text-sm text-slate-700">
                            <div className="flex gap-2">
                                <dt className="w-20 shrink-0 text-slate-500">Email</dt>
                                <dd className="font-mono break-all">{seeded.email}</dd>
                            </div>
                            <div className="flex gap-2">
                                <dt className="w-20 shrink-0 text-slate-500">Password</dt>
                                <dd className="font-mono break-all">{seeded.password}</dd>
                            </div>
                        </dl>
                        <Button
                            type="button"
                            variant="secondary"
                            className="mt-2.5 w-full"
                            onClick={() => {
                                setEmail(seeded.email);
                                setPassword(seeded.password);
                            }}
                        >
                            Fill these in
                        </Button>
                    </div>
                )}
            </Card>
        </div>
    );
}

/*
| The phone drawing of the same form: a gradient band with the logo and "Welcome back", a card that overlaps
| it with Email and Password (icons inside, show/hide on the password) and Sign in, then the secure-sign-in
| note and the help line. Not drawn: Remember me and Forgot password (the system has neither).
*/
function MobileField({ id, label, icon, error, children }) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#17152B]">{label}</label>
            <div className="relative">
                <MIcon d={ICON[icon]} className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#77758B]" />
                {children}
            </div>
            {error && (
                <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#C91B1D]">
                    <MIcon d={ICON.alert} className="h-4 w-4 shrink-0" />{error}
                </p>
            )}
        </div>
    );
}

function MobileLogin({ email, setEmail, password, setPassword, errors, message, submitting, onSubmit }) {
    const [show, setShow] = useState(false);
    const input = (bad) => `block h-12 w-full rounded-xl border bg-white pl-11 pr-3 text-[15px] text-[#17152B] placeholder:text-[#6B6980] focus:outline-none focus:ring-2 focus:ring-[#673DE6]/40 ${bad ? 'border-[#DC4545]' : 'border-[#8B8A99]'}`;
    return (
        <div className="min-h-full bg-[#F7F7FB] font-['Inter',ui-sans-serif,system-ui,sans-serif]">
            <div className="relative h-[340px] overflow-hidden bg-[linear-gradient(160deg,#4F2DBA,#673DE6)] px-6 pt-[max(1.5rem,env(safe-area-inset-top))] text-white">
                <span className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden="true" />
                <span className="pointer-events-none absolute -left-10 top-40 h-40 w-40 rounded-full bg-white/5" aria-hidden="true" />
                <div className="relative flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base font-bold text-[#673DE6]">b</span>
                    <span className="text-base font-bold">biMetric</span>
                </div>
                <h1 className="relative mt-14 text-[34px] font-extrabold leading-tight tracking-[-0.025em]">Welcome back</h1>
                <p className="relative mt-1 text-[15px] text-white/85">Sign in to manage payroll and attendance for your team.</p>
            </div>

            <div className="relative -mt-[72px] px-4 pb-8">
                <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-[24px] bg-white p-5 shadow-[0_12px_40px_#1816271f]">
                    {message && <p role="alert" className="rounded-xl bg-[#FFF3F1] px-3 py-2 text-sm text-[#C91B1D]">{message}</p>}
                    <MobileField id="m-email" label="Email" icon="mail" error={errors.email?.[0]}>
                        <input id="m-email" type="email" autoComplete="username" inputMode="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required className={input(errors.email)} />
                    </MobileField>
                    <MobileField id="m-password" label="Password" icon="shield" error={errors.password?.[0]}>
                        <input id="m-password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} required className={`${input(errors.password)} pr-12`} />
                        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className={`absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#77758B] ${M_FOCUS}`}>
                            <MIcon d={show ? 'M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.1A9.7 9.7 0 0112 5c5 0 9 5 10 7a14 14 0 01-3.2 4M6.6 6.6C4.4 8 2.9 10.2 2 12c1 2 5 7 10 7 1.6 0 3-.4 4.3-1' : 'M2 12c1-2 5-7 10-7s9 5 10 7c-1 2-5 7-10 7S3 14 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z'} />
                        </button>
                    </MobileField>
                    <MPrimary type="submit" className="!min-h-[52px] w-full" loading={submitting}>
                        Sign in <MIcon d="M5 12h14M13 6l6 6-6 6" className="h-5 w-5" />
                    </MPrimary>
                </form>
                <p className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-[#6B6980]">
                    <MIcon d={ICON.shield} className="h-4 w-4" /> Secure, encrypted sign-in
                </p>
                <p className="mt-10 text-center text-xs text-[#6B6980]">Need access? Contact your HR administrator.<br />biMetric · Payroll &amp; Attendance</p>
            </div>
        </div>
    );
}
