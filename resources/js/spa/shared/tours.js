/*
| The guided tours' steps (2026-11-29). Plain words, one idea per step.
|
| target      a CSS selector for what the step points at; missing or not on screen = a centred card
| permission  the step is shown only to someone who has it (a page they cannot open is not explained)
|
| Targets are `data-tour` marks on the chrome and the shared components: nav items (nav:/path), the top
| bar (help, search, alerts), every page header's buttons (page-actions), and a few named cards.
*/
const nav = (path) => `[data-tour="nav:${path}"]`;
const ACTIONS = '[data-tour="page-actions"]';
const FIRST_ROW = 'main table tbody tr';

export const TOURS = {
    menu: {
        title: 'Welcome',
        steps: [
            {
                title: 'Welcome to the attendance system',
                body: [
                    'This short tour shows where everything is. It takes about a minute.',
                    'You can leave it at any time with Skip, and replay it later from the ? button at the top.',
                ],
            },
            { target: nav('/dashboard'), title: 'Dashboard', body: "Today at a glance: who is in, the latest punches, and whether every terminal is online." },
            { target: nav('/employees'), permission: 'employees.view', title: 'Employees', body: 'Everyone on the system: add people, edit their details, and put them on terminals with their card and fingerprints.' },
            { target: nav('/attendance'), permission: 'attendance.view', title: 'Attendance', body: 'Every punch from every terminal, by day and by person. Filter, then export to PDF or Excel.' },
            { target: nav('/holidays'), permission: 'holidays.view', title: 'Holidays', body: 'Public holidays and working hours: the shift, the weekend and the grace minutes — the same for everyone, or different per company.' },
            { target: nav('/reports'), permission: 'reports.view', title: 'Reports', body: 'Payroll summary, Monthly Statement and the Attendance report, ready to download.' },
            { target: nav('/devices'), permission: 'devices.view', title: 'Devices', body: 'The fingerprint terminals: whether each one is online, read its punches now, and its settings.' },
            { target: nav('/users'), permission: 'users.view', title: 'Users', body: 'Who can sign in to this system, and what each person is allowed to do.' },
            { target: '[data-tour="search"]', title: 'Search anything', body: 'Find a person, a terminal or a page from anywhere. Shortcut: Ctrl + K.' },
            { target: '[data-tour="alerts"]', title: 'Alerts', body: 'A terminal that stops answering, a failed read, and other things worth knowing about.' },
            {
                target: '[data-tour="help"]',
                title: 'Help is always here',
                body: [
                    'Each main page has its own short guide. It opens by itself the first time you visit the page.',
                    'Press ? at any time to see this tour or the guide for the page you are on again.',
                ],
            },
        ],
    },

    employees: {
        title: 'Employees',
        steps: [
            { title: 'The employee list', body: 'Everyone on the system, with their company, department, Personnel ID and the terminals they are on.' },
            {
                target: ACTIONS,
                permission: 'employees.create',
                title: 'Add an employee',
                body: [
                    'Personnel ID (their CPR), name and company are required.',
                    'On the Access levels tab, choose the terminals they should be on. Saving puts them there with their card and fingerprints.',
                ],
            },
            {
                target: FIRST_ROW,
                title: 'Click a person for everything else',
                body: 'Edit, Push (write them to their terminals again), Enroll a fingerprint or card, see their attendance Report, and more.',
            },
            {
                permission: 'employees.fingerprint',
                title: 'Taking a fingerprint',
                body: 'Click the person → Enroll → choose the terminal and the finger. The terminal beeps; they place the finger three times. The copy is kept in the system, so it can be put back on any terminal.',
            },
            {
                title: 'Filters and selection',
                body: 'Search by name or Personnel ID, filter by company or department, or show people with no punches. Tick several people to move or delete them together.',
            },
        ],
    },

    attendance: {
        title: 'Attendance',
        steps: [
            { title: 'Every punch', body: 'All punches from all terminals, newest first, each with the person, the terminal and how they punched (finger, card).' },
            { title: 'Narrow it down', body: 'Choose dates, a company, a department, a terminal or one person. The list updates by itself as new punches arrive.' },
            { target: ACTIONS, title: 'Export', body: 'Download what you see as PDF or Excel. Each person is judged by their own company’s working hours and holidays.' },
            { title: 'Missing punches?', body: 'Punches arrive when a terminal is read — every hour by itself. To read one now, go to Devices, open the terminal’s menu and choose Sync punches.' },
        ],
    },

    devices: {
        title: 'Devices',
        steps: [
            { title: 'Your terminals', body: 'Each fingerprint terminal and door panel, with whether it is online and when it was last read.' },
            { target: FIRST_ROW, title: 'Open a terminal', body: 'Its menu reads punches now (Sync punches), and Restart terminal if it misbehaves. Click its name for the details: identity, the people on it, its door.' },
            { target: ACTIONS, permission: 'devices.create', title: 'Add a terminal', body: 'Its address (IP) and port. If a terminal’s address changes, edit it here — never delete and re-add it, or its punch history is lost.' },
            { title: 'Offline?', body: 'If a terminal shows offline, check it has power and its network cable is in. The system keeps trying and reads everything once it answers again — nothing stored on the terminal is lost.' },
        ],
    },

    holidays: {
        title: 'Holidays and working hours',
        steps: [
            { target: '[data-tour="rules-default"]', title: 'Default working hours', body: 'The shift, the weekend and the grace minutes behind Late, Left early and Left late. Every company without its own rules uses these.' },
            { target: '[data-tour="rules-companies"]', title: 'Per company', body: 'Give a company its own shift — an overnight one like 17:00–02:00, or Open 24 hours for a hotel. Use default puts it back.' },
            { target: ACTIONS, permission: 'holidays.manage', title: 'Add a holiday', body: 'For all companies, or only the ones you tick. People are not counted absent on their holidays.' },
        ],
    },

    reports: {
        title: 'Reports',
        steps: [
            { title: 'Payroll summary', body: 'Each person’s worked days, hours, lates and absences for the period, on screen.' },
            { target: ACTIONS, title: 'Download', body: 'Payroll PDF, the Monthly Statement (PDF or Excel, one page per person) and the Attendance report with charts.' },
            { title: 'Choose the period and the people', body: 'Pick the dates and a company or department before downloading. Each person is judged by their own company’s hours and holidays.' },
        ],
    },

    users: {
        title: 'Users',
        steps: [
            { title: 'Who can sign in', body: 'Everyone with a login, their permission level, and when they were last active.' },
            { target: ACTIONS, permission: 'users.create', title: 'Add a user', body: 'Their e-mail, a starting password (they are asked to change it at first sign-in) and a permission level.' },
            {
                title: 'Exactly what each person may do',
                body: 'A level is a starting point: open a user to add or remove any single permission, and to limit them to some companies only — they then see nothing else.',
            },
        ],
    },
};

/** The guide that belongs to a page, by its address. */
export function guideForPath(pathname) {
    const page = '/' + (pathname.split('/')[1] ?? '');
    return {
        '/employees': pathname === '/employees' ? 'employees' : null,
        '/attendance': 'attendance',
        '/devices': pathname === '/devices' ? 'devices' : null,
        '/holidays': 'holidays',
        '/reports': 'reports',
        '/users': 'users',
    }[page] ?? null;
}
