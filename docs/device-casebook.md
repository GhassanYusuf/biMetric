# Device casebook

**Last updated: 2026-12-31**

The history of every problem met between this software and the terminals — what was
seen, what was done about it, what the cause turned out to be, how it was fixed and
how the fix was proven. Required by **CLAUDE.md rule 20** (owner, 2026-10-11): *"log it
all, what have you done, what was the problem and how you got it fixed — a memo for
yourself, so next time we try to find a problem or fix it you have a history to read."*

**Read this before investigating any device problem.** Search it for the device name,
the model, the IP, the command number, the error text. Most problems here have a
cousin already in this file, and the dead ends are recorded so they are not walked
twice.

How it differs from the other records:

| File | Answers |
|---|---|
| `docs/PROJECT-STATE.md` | Where are we now? What is open, who owes what? |
| `docs/device-capabilities.md` | What can each model do — the settled facts? |
| **this file** | **What went wrong before, how was it found, what fixed it?** |

---

## How to write an entry

- **Open it when the investigation starts**, not when it ends. Add to it as you go.
  An investigation abandoned halfway is still an entry (`Status: OPEN`) — the next
  person starts where it stopped.
- **One entry per problem.** A problem that turns out to be two gets two entries,
  cross-referenced.
- **Newest first.** IDs are sequential and never reused: `DC-NNN`.
- **Absolute dates and UTC times.** Never "today" or "last week".
- **Name the hardware exactly:** name, model, IP — e.g. `IT ROOM (F18, 192.168.7.62)`.
- **Direction:** `software → device` (a write, a command), `device → software` (a
  read, a decode, a stored value), or both.
- **"What was done" includes every action taken on real hardware or on production
  data** — reads, writes, manual database corrections, re-attributions — with what
  was saved first and how to undo it. Hand corrections are the first thing the next
  person needs to know about and the last thing anyone remembers.
- **Write down what did not work** (rule 16): the wrong first diagnosis, the setting
  that changed nothing. One line saves a day.
- **Evidence** is something a reader can open: a trace file, a command id, a log line,
  a test name, a commit.
- **Status** is one of `FIXED`, `WORKAROUND`, `MONITORING`, `OPEN`. A fix is `FIXED`
  only when it was verified against the terminal, or the entry says why it could not be.
- **Keywords** make it findable: error text verbatim, reply codes, command names.

Template:

```
### DC-NNN — one-line title

- **Date:** YYYY-MM-DD (to YYYY-MM-DD)
- **Devices:** NAME (MODEL, IP), …
- **Direction:** software → device | device → software | both
- **Symptom:** what the operator saw, in their words where possible
- **What was done:** the investigation and every action, in order, dead ends included
- **Root cause:**
- **Fix:** files, classes, tests
- **Verified:** how it was proven, on what hardware
- **Evidence:** traces, command ids, log lines, tests
- **Status:** FIXED | WORKAROUND | MONITORING | OPEN — and who owes what if open
- **Keywords:**
```

---

## Index

| ID | Date | Devices | Title | Status |
|---|---|---|---|---|
| DC-058 | 2026-12-31 | City One Hotel (F18, internet) | Bulk give access: 8 of 13 pushes failed 'attempted too many times' without starting; one command per person queued them behind the device lock. Now one command per terminal works through the list | FIXED |
| DC-057 | 2026-12-28 | City One Hotel; all terminals at risk | 'Unknown device command propagate_employee': the staging container's queue worker, on old code, was taking jobs from the production database | FIXED |
| DC-056 | 2026-12-28 | City One Hotel (F18, internet) | Moving a user ID to the CPR shows 'Request failed (524)', yet the move succeeds: the save outlives Cloudflare's 100 s; now queued | FIXED |
| DC-055 | 2026-12-15 | IT ROOM (F18, 192.168.7.62) | Test User's card punch matched to nobody: the terminal held him as 981122445, the system as 100 | FIXED |
| DC-054 | 2026-12-01 | Gems WorkShop (F18, 95.84.64.159:4371, internet) | 4 employees with no punches since 2026-11-15: nothing missing, the terminal holds none; its scheduled reads are undecodable between restarts | OPEN |
| DC-053 | 2026-11-29 | Gems WorkShop (F18, 95.84.64.159:4371, internet) | 13 deletes acknowledged but not done (read back still there) — the drops-writes state again, 6 h after a restart; cleared by a restart | FIXED |
| DC-052 | 2026-11-26 | Gems WorkShop (F18, 95.84.64.159:4371, internet) | Push refused with 4994 "Error updating database" (restart cleared it); then a same-person push blocked by an unclaimed roster entry | FIXED |
| DC-051 | 2026-11-23 | Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60) | Both C3 panels off the network (no ARP reply) the morning the C3 restart shipped; neither restart was ever sent | OPEN |
| DC-050 | 2026-11-19 | Entrance (TF1700, 192.168.7.60) | Stopped answering every C3 command after the door probe's RTLOG reads on 2026-11-18 | FIXED |
| DC-049 | 2026-11-17 | City One Hotel (F18/ID, 46.184.207.245) | First read gets only 7 punches; the hotel says there are many — the terminal itself holds only 7 | OPEN |
| DC-048 | 2026-11-16 | Gems WorkShop (F18, 95.84.64.159:4371, internet) | A terminal-ID change deleted Harichandra's only fingerprint: the save-before-delete stored nothing, and 753 fingers there had no system copy | OPEN |
| DC-047 | 2026-11-15 | gems workshop (F18, 95.84.64.159:4371, internet) | Full reads get all 16,276 punches but decode as few as 409: a slow window asked for twice makes the F18 serve the rest shifted | FIXED |
| DC-046 | 2026-11-15 | gems workshop (F18, 95.84.64.159:4371, internet) | Import staff fails: a user name in a firmware code page ("DIRISAM<0xA0>PRADEEP") stops the whole roster read | OPEN |
| DC-045 | 2026-11-11 | Catering (UA300/ID, 192.168.7.120) | Administrator / normal user from the system on the UA300 (user.privilege unknown, never run) | FIXED |
| DC-044 | 2026-11-10 | Gems Main Office (F18, 192.168.7.64) | Write the 12 GEMS staff's 24,420 punches back onto the cleared terminal, under each person's current ID | FIXED |
| DC-043 | 2026-11-10 | Gems Main Office (F18, 192.168.7.64) | Clear all punches from GEMS (first clear ever on hardware); a temporary allowance for the 497 already-archived "2029" punches | FIXED |
| DC-042 | 2026-11-10 | Gems Main Office (F18, 192.168.7.64) | 497 punches dated March 2029: the clock ran exactly 5 years ahead, 5–26 March 2024 | FIXED |
| DC-041 | 2026-11-09 | Gems Main Office (F18, 192.168.7.64) | First full read of a new terminal reads nothing for 5 min; the killed job leaves the terminal locked and the run "running" | FIXED |
| DC-040 | 2026-11-03 | IT ROOM, On The Road, Entrance, Glass Door; City Center Hotel | Four LAN terminals 11 min 20 s slow at 05:00 (set by something on the LAN?); City Center Hotel never answers | OPEN |
| DC-039 | 2026-11-03 | Entrance, Glass Door | Troy cannot be moved to his CPR: "Pin 685 is not on this panel", a link to a user removed outside the system | FIXED |
| DC-038 | 2026-11-03 | Entrance, Glass Door | Suji cannot be moved to his CPR on the door panels: "Pin 711247579 is already used", a duplicate left by a merge | FIXED |
| DC-037 | 2026-11-02 | JJs | A new terminal: Import staff brought no fingerprints, and the first fingerprint read would not decode | FIXED |
| DC-036 | 2026-10-29 | Camelot | No Camelot punch imported since 2026-10-22: every read undecodable or crashing, and a crash leaves the screen "importing" forever | WORKAROUND |
| DC-035 | 2026-10-27 | IT ROOM | IT ROOM's door does not lock: open to anyone | FIXED |
| DC-034 | 2026-10-25 to 2026-10-26 | Camelot | Every new user pushed to Camelot is refused: reply 4995, "Error inserting database", always at uid 17 | FIXED |
| DC-033 | 2026-10-26 | IT ROOM | Scan card for Test User on IT ROOM returns no card number ("9811" or 0xFFFFFFFF) | FIXED |
| DC-032 | 2026-10-25 to 2026-10-26 | Catering | Catering missing from an employee's Access levels; it is a UA300, a model with no write proven | FIXED |
| DC-031 | 2026-10-25 | Catering | Catering's workers show 0 punches on Employees while the terminal and the system both hold 2,112 | FIXED |
| DC-030 | 2026-10-22 | Camelot | A person linked to a terminal but no longer on it could not be pushed, moved or removed — every path said "not found" | OPEN |
| DC-029 | 2026-10-22 | Camelot | A delete-by-code half-ran on Camelot: fingers gone, records kept, and the record now drops new fingers | FIXED |
| DC-028 | 2026-10-22 | Camelot | Camelot wiped outside the system; its June–October 2026 attendance exists only as undecodable raw bytes | FIXED |
| DC-027 | 2026-10-21 | IT-Office | A terminal with no fingerprints at all could never be given one: an empty template table read as "unknown" | OPEN |
| DC-026 | 2026-10-21 | Good Wheels | A CPR typed onto the wrong employee, corrected, could never be given to the right one on that terminal | FIXED |
| DC-025 | 2026-10-21 | IT ROOM, Entrance, On The Road | Employee deleted by Personnel ID over the API is still on three terminals and can still punch | FIXED |
| DC-024 | 2026-10-18 to 2026-10-20 | Good Wheels, On The Road, Camelot, IT ROOM | The 5-minute health check never ran: it threw before queueing, then skipped every terminal | FIXED |
| DC-023 | 2026-10-18 | all six | Punches were never read automatically: nothing ran the scheduler | MONITORING |
| DC-022 | 2026-10-12 to 2026-10-20 | all six | Keypad passwords: never pushed, never read — and erased by every standalone write | FIXED |
| DC-021 | 2026-10-12 | Entrance, Glass Door, IT ROOM | Every Save took 20–40 s; two operators could talk to one terminal at once | FIXED |
| DC-020 | 2026-10-11 to 2026-10-22 | Camelot | 1,497 Camelot punches stored with dates from 2026-12-07 to 2030-01-30 — misaligned reads, not a clock | FIXED |
| DC-019 | 2026-10-11 | IT ROOM, On The Road, Glass Door, Entrance | Clocks ~10¾ min slow although time zones were set | MONITORING |
| DC-018 | 2026-10-11 | Glass Door, Entrance, IT ROOM | "Abdul" (21) is Abdul Haq; a panel edit cut his finger off his record | FIXED |
| DC-017 | 2026-10-11 | all | "Wipe a terminal and push the stored data" — Rebuild from system | MONITORING |
| DC-016 | 2026-10-11 | Glass Door, Entrance, IT ROOM | Yusuf: card shows 960403094, finger shows 695 | FIXED |
| DC-015 | 2026-10-11 | On The Road, Good Wheels | Every ZKTeco model inherited the F18's methods | FIXED |
| DC-014 | 2026-10-11 | IT ROOM, On The Road, Good Wheels | Save leaves the old user ID on some terminals (Ali, 654 vs 960802797; "ali-it" duplicates) | FIXED |
| DC-013 | 2026-10-11 | all | Saving Ali Mohamed Jaafar "got an error" — permission-cache 500 | FIXED |
| DC-012 | 2026-10-11 | IT ROOM | Akram removed and re-added: 0 fingerprints, no card, new user ID | FIXED |
| DC-011 | 2026-10-11 | Entrance, Glass Door | Renumber moved the panels, then our bookkeeping crashed | FIXED |
| DC-010 | 2026-10-11 | Entrance, Glass Door | "Moving a user needs two different PINs" | FIXED |
| DC-009 | 2026-10-11 | Entrance, Glass Door | "041112750 was written but is not on the panel" | FIXED |
| DC-008 | 2026-10-11 | On The Road, IT ROOM, all | "Tariq could not be removed" — 500 on an unadopted terminal | FIXED |
| DC-007 | 2026-10-11 | all | Attendance "Method" column showed bare numbers | FIXED |
| DC-006 | 2026-09-23 to 2026-09-24 | IT ROOM | The F18 refuses to change a user ID | WORKAROUND |
| DC-005 | 2026-09-23 | IT ROOM | Push refused the slot's own owner | FIXED |
| DC-004 | 2026-09-21 to 2026-09-23 | all | Every attendance sync failing on SQL Server | FIXED |
| DC-003 | 2026-09-14 | Glass Door | The inBIO460 "pings but never answers" | FIXED |
| DC-002 | 2026-09-13 to 2026-09-14 | Camelot | Camelot refuses to connect; bulk reads die part-way | WORKAROUND |
| DC-001 | 2026-09-13 | On The Road | "Incomplete transfer" on every attendance read | FIXED |

---

## Entries

### DC-058 — Bulk give access: 8 of 13 City One pushes lost "attempted too many times"

- **Date:** 2026-12-31
- **Devices:** City One Hotel (#32, F18, over the internet)
- **Direction:** software → device
- **Symptom:** the owner gave 13 people access to City One in bulk at 08:35 UTC. 5 were written; 8
  (device_commands 188670–188677) failed at 08:41:41 with "The job processing this command was lost" /
  `MaxAttemptsExceededException`, never started.
- **What was done:** reads only. The 5 that ran took ~70 s each, one after another (the per-terminal lock).
  The 8 waited behind them; `WithoutOverlapping` releases every 15 s and each release is a queue attempt
  (`$tries = 25`, two workers), so a job that cannot start within ~6 minutes is lost. Earlier the same day
  4-person bulk runs had fitted inside that window.
- **Root cause:** the first bulk give (ca89fec) dispatched one `PROPAGATE_EMPLOYEE` per person per terminal.
  Single pushes never queue more than a couple per terminal, so the limit was never met before.
- **Fix:** `bulkTerminals` dispatches ONE `PROPAGATE_EMPLOYEE` per terminal with `employee_ids` (at most 20,
  inside the 30-minute job timeout); `DeviceCommandHandler` works through the list, one person's failure never
  stopping the rest, and reports "N of M written" with the failed names. Test
  `test_one_bulk_give_command_writes_everyone_on_its_list`.
- **Verified:** on hardware, 2026-12-31. The owner re-ran the 8 as one bulk give: command 188722, one job,
  08:57:34–09:07:03 UTC, "8 of 8 written to City One Hotel"; all 8 mapped on City One under their CPR.
- **Evidence:** device_commands 188665–188677 (created 08:35:05; 188665–188669 succeeded 08:36–08:41, the rest
  failed 08:41:41); 188722 (the re-run).
- **Status:** FIXED
- **Keywords:** bulk give access, bulk-terminals, propagate_employee, employee_ids, MaxAttemptsExceededException, attempted too many times, job was lost, WithoutOverlapping, releaseAfter, City One

### DC-057 — The staging container was running production's queue: "Unknown device command 'propagate_employee'"

- **Date:** 2026-12-28
- **Devices:** City One Hotel (#32) for the visible failure; any terminal could have been affected
- **Direction:** software → device
- **Symptom:** after the queued push went live (DC-056), the owner's push of Adel failed with "Command
  propagate_employee failed: Unknown device command 'propagate_employee'" (command 179401, 13:28:31 UTC).
  ABDUL's push nine minutes earlier (179378, 13:19:55) had succeeded.
- **What was done:** reads only.
  - This server's code was right: the handler had the new command since 13:00:09 UTC.
  - Its only worker (`zkt-queue`, pid 71277) had started at 13:08 UTC, after the owner's queue:restart.
  - No other worker ran on this server.
  - `sys.dm_exec_sessions` on the production database showed three clients:
    - **192.168.1.57 `ZktStaging` (php8.4)**, two sessions, active every second;
    - this server;
    - the database machine itself.
  - The staging container (CT104, recreated 2026-12-27) had a copy of the app with production's `.env`. Its
    queue worker, on older code, was taking jobs from production's `jobs` table. Whichever worker polled first
    ran the job. Staging is on the same LAN, so it could reach the real terminals.
  - The scheduled syncs were not doubled (one per terminal per run on 2026-12-27/28), so staging's scheduler
    was not running; only its worker. The per-terminal lock is in the shared database cache, so two workers
    never wrote to one terminal at once.
- **Root cause:** a staging copy pointed at production's database. The exact case warned about in
  PROJECT-STATE ("Staging must never touch production") on 2026-12-27.
- **Fix:** the owner shut the staging container down at about 13:32 UTC. At 13:32:59 the production database
  showed only this server and the database machine.
  - **Before staging runs again (owner):**
    - give it its own database;
    - no real terminals;
    - no queue worker or scheduler until both are true.
- **Verified:** staging's sessions gone. Adel's push to be re-run by the owner on this server's worker.
- **Evidence:** device_commands 179378 (succeeded), 179401 (failed); sys.dm_exec_sessions 13:29 and
  13:32 UTC; the cache key `illuminate:queue:restart` (13:08 UTC).
- **Status:** FIXED
- **Keywords:** staging, ZktStaging, CT104, 192.168.1.57, production database, queue worker, jobs table, Unknown device command, propagate_employee, two workers

### DC-056 — City One Hotel: "Request failed (524)" when moving a user ID to the CPR, though it worked

- **Date:** 2026-12-28
- **Devices:** City One Hotel (#32, F18, over the internet)
- **Direction:** software → device
- **Symptom:** owner: updating users to their CPR, the first try on each gives "Request failed (524)".
- **What was done:** reads only (audit_logs, employee_device_maps, laravel.log, device log).
  - Example, ABDELRAHMAN (#3226): the Personnel ID was changed 119-32 → 050326023 at 12:50:00 UTC.
    - 12:50:43: the City One link moved from user 119 to 050326023.
    - 12:51:36–47: 5 fingers (slots 2, 4, 5, 6, 7) were written back and read back.
    - The F18 cannot renumber in place, so the move re-adds the person with card and fingers
      (`moveByReadding`, rule 21). Over this link that took about **107 s**.
  - The owner's retries at 12:52 and 12:53 found everything already in place (`slots_written: []`) and
    changed nothing.
  - Neither log has an error for these saves.
- **Root cause:** `POST /employees/{id}/propagate` writes to the terminal **inside the web request** (time limit
  180 s). Cloudflare cuts the browser's connection after **100 s** and shows 524, while PHP carries on and
  finishes. It is the same class as the 2026-09-14 Camelot 524 (PROJECT-STATE), which was fixed by queueing
  the sync. The ID move is the slowest push: delete, add, card, five fingers, each read back, to a terminal
  across the internet.
- **Fix:** (2026-12-28, owner: "build the background queue fix now") the screen's push is queued.
  - `POST /employees/{id}/propagate` with `queue: true` creates one `propagate_employee` command per terminal
    (max 1 attempt) and answers `202` with a batch.
  - `GET /employees/{id}/propagate/{batch}` returns `done: false` while any command is open, then the same
    written / skipped / failed and sentence as before.
  - `Employees.jsx` asks every 2 s. After 6 s it says it is still working. After 15 minutes it stops asking,
    and says the push carries on.
  - The per-terminal lock now also lines a push up behind a sync on the same terminal.
  - `RestartBeforeOperation` applies to the push like any operation: about 12 s more when the terminal was
    not restarted in the last 30 minutes.
  - Tests: `EmployeePropagationTest` (queued result, still-running, unknown batch).
  - The old wording, kept for history: "Run the propagation as a queued device command and show its result
    when it finishes (rule 11: nothing that writes to a device runs in a web request)."  **Workaround until then:** do these moves from the
  office network at `http://192.168.0.39`, which does not pass through Cloudflare. Or ignore the 524 and check
  the person: a retry is harmless and changes nothing.
- **Verified:** the move for #3226 is complete: link at 050326023, 5 fingers. ABDELRAHMAN EYAZ MAHMOU (#3322)
  showed the same at 12:54–12:56 UTC (~105 s, 2 fingers). The queued path is tested, not yet seen on City One
  **(owner)**: the next CPR change should show "Writing … to the terminals" and then the result, with no 524.
- **Evidence:** audit_logs for employees #3226 and #3322, 2026-12-28 12:50–12:56 UTC; employee_device_maps.
- **Status:** FIXED
- **Keywords:** City One Hotel, 524, Cloudflare, timeout, propagate, CPR, Personnel ID, move user ID, moveByReadding

### DC-055 — IT ROOM: Test User's card punch matched to nobody

- **Date:** 2026-12-15
- **Devices:** IT ROOM (#15, F18, 192.168.7.62)
- **Direction:** device → software
- **Symptom:** the owner scanned a card as Test User on IT ROOM. The 11:41 UTC sync imported the punch (11:40:18
  UTC, verify 4 = card) as "1 not matched to an employee".
- **What was done:** reads first (attendance_logs, employee_device_maps, device_roster_entries), then one
  system-only correction run by the owner (`/tmp/test-user-fix.php --apply`).
  - The terminal's own roster (read 02:31 UTC that day) holds "Test User" as user **981122445**, with a card
    and finger 0 (entry #1457, `unclaimed`). It has **no user 100**.
  - The system had employee #1987 "Test User", Personnel ID **100**, with an open link to IT ROOM at user 100
    (map #5016). That link was stale: the record had been created or renumbered on the terminal itself.
  - The roster read did not claim #1457, as designed (owner, 2026-11-26): an unclaimed entry is matched only
    when the ID **and** the name agree, and here only the name did.
  - The owner confirmed the right ID is 981122445. The correction, in one transaction:
    1. closed map #5016;
    2. `DeviceAdoptionService::claim(#1457 → #1987)`, which created map #5027 at 981122445 (card recorded) and
       re-linked the punches;
    3. set the Personnel ID to 981122445.
    **Nothing was written to the terminal.**
- **Root cause:** a person created or renumbered on the terminal by hand, which the system cannot see until a
  roster read, and the ID rule then rightly declined to guess.
- **Fix:** data only. **Undo:** `storage/app/test-user-fix-2026-12-15.json` holds the before-state (code 100,
  map #5016 open, entry #1457 unclaimed, the 5 punch ids).
- **Verified:** 2026-12-15. Code 981122445; map #5027 open with the card; 5 card punches credited (4 from
  2026-10-26 and the 11:40 one); 0 punches left unmatched under 981122445.
- **Evidence:** device_commands 140546 (sync); employee_device_maps #5016, #5027; device_roster_entries #1457.
- **Status:** FIXED
- **Keywords:** IT ROOM, Test User, 981122445, unmatched punch, card, roster, unclaimed, Personnel ID mismatch, claim

### DC-054 — Gems WorkShop: four employees with no punches, and reads that only work after a restart

- **Date:** 2026-12-01
- **Devices:** Gems WorkShop (#26, F18, 95.84.64.159:4371, over the internet)
- **Direction:** device → software
- **Symptom:** owner: MONCY BABY (760491178), VINAY RAMILLI (10726306), MOHAMMAD RAIHAN MIAH ISMAIL MONDAL
  (721507433) and MOHAMMED SANOOJ SAINULABDEEN (851382436) "were punching fine on the device" but have no
  punches in the system. The owner read their fingerprints from the terminal the same morning.
- **What was done:** reads only (employees, employee_device_maps, attendance_logs, attendance_raw_logs,
  device_commands).
  - All four have been on Gems WorkShop under their Personnel ID since 2026-11-15/16. Before that they were
    there under old user IDs 2058, 1555, 533 and 536, closed "Removed from device". Each has 1 to 4 fingers
    stored in the system.
  - **The system holds every punch the terminal holds:** 16,797 on both, after the post-restart read at
    07:41 UTC. Every Gems WorkShop punch is credited to someone (0 unlinked on any day since 11-10).
  - The terminal holds no punch for any of the four between 2026-11-15 and 2026-12-01. Today's punches
    (07:05–07:06 UTC, one person after another) are the only ones under the new IDs. Under the old IDs: Vinay's
    9 punches from 2026-03-10 to 05-03 (uid 1555, already credited to him) and nothing for the other three.
    The archive (`attendance_raw_logs`) has no other row for any of the eight IDs on Gems WorkShop.
  - Owner confirmed the old IDs (MONCY 2058, RAIHAN 533, SANOOJ 536); re-checked on **every** terminal,
    imported and archived: **2058 and 533 have no punch anywhere**. 536 has 325 punches on Glass Door (C3
    door panel) from 2022-04-04 to 2022-12-14, linked to nobody. That is a door user from four years before
    he joined GEMS, so it was left alone: same number, different system. ID 533 was also Gobardhan's on JJs
    (closed 2026-11-09), with no punches under it.
  - **Confirmed from the terminal's own USB export** (owner, 2026-12-01, `1_DEC_2026_attlog.dat`, kept in
    `draft/`, not committed): 16,797 lines from 2026-01-26 to 2026-12-01 10:06 local, every one already in the
    system (0 missing). For the eight IDs it holds only Vinay's 9 punches under 1555 and today's 4 test
    punches. There is nothing for 2058, 533, 536 or 851382436.
  - **Nothing to recover or re-credit.** If they punched there, the terminal did not store a punch. An F18
    stores no record when it does not recognise the finger, so they were probably refused at the terminal or
    punched somewhere else. **(owner)** to ask them.
  - **Found on the way:** since 2026-11-19, almost every scheduled read of Gems WorkShop came back undecodable,
    4 of 4 on most days (each archives about 16,700 records). There were 11 good reads in 12 days. Punches
    only reached the system after a restart (11-22, 11-26, 11-29, 12-01), and each post-restart read caught
    up because the terminal keeps everything. This is DC-036's Camelot pattern on a second F18.
- **Root cause:** for the four, none on our side. For the reads: the same unit state as DC-052/DC-053, which
  a restart clears for a few hours.
- **Fix:** owner chose on 2026-12-01 to "restart on all devices before any operation". Built as
  `RestartBeforeOperation`: on by default for every terminal, it acts where `device.restart` is CONFIRMED
  (the F18s) and at most once in 30 minutes (`docs/error-handling.md`). It applies to Gems WorkShop and to
  Camelot (DC-036). Firmware or replacement for the unit is still open **(owner)**.
- **Verified:** counts equal on 2026-12-01 07:45 UTC (terminal 16,797 = system 16,797). The automatic restart is
  not yet verified: the next scheduled reads after the migration should read with no undecodable records.
- **Evidence:** device_commands 98907, 99422 (undecodable), 99537 (restart), 99538 (imported 76), 99662;
  attendance_logs / attendance_raw_logs for device 26.
- **Status:** OPEN
- **Keywords:** Gems WorkShop, no punches, undecodable, could not be decoded, archived, restart, reads only after restart, 760491178, 10726306, 721507433, 851382436

### DC-053 — Gems WorkShop acknowledges deletes it does not do

- **Date:** 2026-11-29
- **Devices:** Gems WorkShop (#26, F18, 95.84.64.159:4371, over the internet)
- **Direction:** software → device
- **Symptom:** owner deleted GEMS employees from the system with their terminal records; Gems WorkShop kept them.
- **What was done:** reads only (device_commands 94434, 94445; laravel.log; employees; biometric templates).
  - 13:49–13:51 UTC, two `remove_users` batches (8 + 5 people): **0 of 13 removed**. For each the terminal acknowledged
    the delete and the read-back still found the record (`VerificationException`, "accepted the delete … still there").
    Rule 10 worked: nothing was reported as done.
  - All 13 employees are **still in the system**, made inactive (the employee is deleted only once the terminal has
    really dropped them). 10 of the 13 have their fingerprints saved in the system.
  - Gems WorkShop was restarted at 07:38 UTC the same day (command 93668) and answered health checks throughout.
  - 13:54 UTC owner restarted Gems WorkShop (command 94446, answering again after ~12 s) and deleted the 13 again.
  - 13:55–13:56 UTC command 94457: **8 of 8 removed**, each read back gone; those 8 employees then deleted.
  - 13:57 UTC command 94458 (the other 5): first attempt timed out (`TimeoutException`, CMD 1000, retryable) — the row
    retried by itself and at 13:58 **removed 5 of 5**, read back gone. All 13 employees now deleted (13 audit
    `employee.deleted` since 13:52), none refused.
- **Root cause:** not proven; the same F18 write-dropping state as DC-034 (Camelot) and DC-052, returning within ~6 h of
  a restart on this unit (07:38 restart → dropping by 13:49). A restart clears it every time so far.
- **Fix:** operational — restart Gems WorkShop, then repeat the writes. No code change: rule 10's read-back caught every
  dropped delete and nothing was reported as done. If it keeps returning this often, the unit needs firmware attention
  or replacement **(owner)**.
- **Verified:** on the terminal, 2026-11-29 13:58 UTC — all 13 removals read back absent.
- **Evidence:** device_commands 94434, 94445 (refusals), 94446 (restart), 94457, 94458 (removed lists in raw_response);
  laravel.log 2026-11-29 13:50–13:58.
- **Status:** FIXED
- **Keywords:** Gems WorkShop, delete, remove_users, VerificationException, accepted but still there, drops writes, 4994

### DC-052 — Gems WorkShop refuses a user update with 4994

- **Date:** 2026-11-26
- **Devices:** Gems WorkShop (#26, F18, 95.84.64.159:4371, over the internet)
- **Direction:** software → device
- **Symptom:** owner: pushing RAGESH THATHAMPULLY RAMAKRISHNAN (870156500) said it failed on Gems WorkShop, where
  he already is.
- **What was done:** reads only (laravel.log, audit log, employee_device_maps, device_commands).
  - 13:56:37 UTC: `Device rejected the user write (4994 Error updating database)`, uid 728, user 870156500.
    The same push wrote him to City One Hotel (#32) with card and fingers 3, 6, 7, read back in sync.
  - Why Gems WorkShop was written at all: he is there (uid 728, card 7459039) with **no fingerprints**
    (`fingerprint_slots []`, roster read 02:30 UTC), while the system holds 3 — so the push tried to update his
    record with them. The refusal changed nothing there: he still punches by card as before.
  - Gems WorkShop answered every health check all day (10–22 ms). Earlier 4994s in the log are all Camelot's
    (2026-11-10, 11-11) — this is the first on this unit.
  - 14:10 UTC owner restarted Gems WorkShop (command 85525, back in ~10 s); Ragesh pushed again → **fingers 3, 6, 7
    written and read back** (14:12:41). The 4994 state was cleared by the restart, as on Camelot.
  - **Second problem, same afternoon:** Ali Mohamed Jaafar (960802797) to Gems WorkShop failed twice, before and after
    a second restart (14:15), with nothing in the log — the propagator showed the reason on screen only (now logged,
    `13c6088`). Logged at 14:18:42: `DeviceIdentityConflictException` — "that slot already holds ALI MOHAMED JAAFAR,
    who is not claimed by this employee". His open link (employee 1419, since 2026-11-15 14:14:58) and the roster
    entry (created by the roster read at 14:17:00, `unclaimed`) disagreed; the slot check trusts the entry.
    **9 entries** in that state, all Ragesh or Ali, none claimed for anyone else.
- **Root cause:** (1) 4994: the F18 refuse-writes state (DC-034); a remote restart clears it. (2) The roster read
  created entries `unclaimed` without looking at an open link for the same number.
- **Fix:** (1) restart. (2) `DeviceAdoptionService::readRoster()` claims an unclaimed entry for the linked employee
  when the terminal's user ID is the employee's Personnel ID AND the name it holds matches — never on a name alone, never for a stranger in the slot (tests
  `DeviceIdentityGuardTest`, both cases). One-off repair `/tmp/claim-linked.php` (database only, name-matched; 9).
- **Verified:** Ragesh on Gems WorkShop, fingers 3, 6, 7 read back 14:12:41 UTC. Repair applied by the owner (9 claimed;
  0 mismatches left). Ali pushed again: **fingers 6, 7 read back on Gems WorkShop 14:53:12 UTC**, no failure.
- **Evidence:** laravel.log 2026-11-26 13:56:37 (device_id 26, reply 4994); employee_device_maps for employee 1416.
- **Status:** FIXED
- **Keywords:** Gems WorkShop, 4994, Error updating database, push, user write refused, fingerprints, Ragesh

### DC-051 — Both C3 panels off the network; the first restarts never reached them

- **Date:** 2026-11-23
- **Devices:** Glass Door (#13, inBIO460, 192.168.7.61:4370, LAN); Entrance (#14, TF1700, 192.168.7.60:4370, LAN).
  Controls on the same LAN: IT ROOM (192.168.7.62), .63, .64 — all answering.
- **Direction:** software → device
- **Symptom:** owner, 2026-11-23: Glass Door "has some issue"; then "I restarted Entrance, check it now". The
  restart commands (library 2.26.0/2.26.1, CONTROL_DEVICE op 3) both failed at once with "could not reach the device".
- **What was done:** reads only (device_commands, ping, TCP connect, ARP table). Nothing sent to either panel.
  - Glass Door: last success 02:31 UTC (sync_enrollment); failing from 06:08 UTC. The owner's restart at 08:48 UTC
    (command 75538) failed in 3 s with `No route to host (113)` — the TCP connect never happened, so the restart
    was **never sent**.
  - Entrance: last success 07:01 UTC (sync_attendance, 23,218 read); scheduled jobs failing at 09:08 UTC with the
    same error; the owner's restart at 09:14 UTC (command 75619) failed the same way — **never sent**.
  - 09:15 UTC: neither answers ping; the server's ARP entry for both is `FAILED` (nothing on the LAN answers for the
    address), while .62/.63/.64 are `REACHABLE`. That is a panel without power or link, not a protocol refusal and
    not the DC-050 state (then the TF1700 still answered ping and accepted TCP).
  - 09:17 UTC, owner: both panels have power. A ping sweep of the whole /21 found 132 hosts and neither panel's MAC
    (Glass Door `00:17:61:10:96:FD`, Entrance `00:17:61:12:34:9B`, from earlier info reads) — not re-addressed,
    simply not on the LAN.
  - ~09:44 UTC, owner: "one switch was shut down, not the fingerprint devices". **Entrance answered again from 09:49
    UTC** (sync_attendance 75698: 23,226 read) and every scheduled job since has succeeded (to 2026-11-24 07:00 UTC).
    Nothing was lost: it kept recording while cut off — 8 punches stamped 07:00–09:50 UTC came in with that read,
    49 for the day (40 on the Monday before).
  - Glass Door: still unreachable on 2026-11-24 08:26 UTC — every job failing, ping down. Not on the switch that was
    restored, or a second fault.
- **Root cause:** Entrance — a network switch was shut down (owner, 2026-11-23). Glass Door — not yet known; same
  pattern (powered, absent from the LAN). Our software did not cause either: no command reached either panel that
  morning before the failures began.
- **Fix:** Entrance — switch powered back on (owner). Glass Door — owed: link light at the panel and the switch port
  it uses. The C3 restart stays IMPLEMENTED and untested on both models until it actually runs.
- **Verified:** Entrance answering since 2026-11-23 09:49 UTC, all jobs succeeding through 2026-11-24 07:00 UTC.
  Glass Door not yet.
- **Evidence:** device_commands 75538 (Glass Door restart), 75619 (Entrance restart), 75567/75568, 75569/75570
  (scheduled jobs, 09:00 UTC); `ip neigh` FAILED for .60 and .61 at 09:15 UTC.
- **Status:** OPEN
- **Keywords:** Glass Door, Entrance, inBIO460, TF1700, No route to host, 113, ARP, offline, restart, CONTROL_DEVICE

### DC-050 — Entrance stopped answering after the door probe

- **Date:** 2026-11-19
- **Devices:** Entrance (#14, TF1700, 192.168.7.60:4370, LAN)
- **Direction:** software → device
- **Symptom:** owner, 2026-11-19: "No C3 reply to command 0x06 from 192.168.7.60 within 8 s".
- **What was done:** reads only; nothing written to the panel.
  - Last success: 2026-11-18 09:00 UTC (12:00 local) — sync_attendance (23,077 read) and sync_time. Every command
    since times out: reads at 15:05 UTC that day, then all of 2026-11-19 (05:00, 09:00, 10:00, 11:23, 12:00 UTC).
  - That is exactly when `tools/zkprobe/c3-rtlog.php` (read-only, RTLOG 0x0B) ran against it: the first run
    (~08:58 UTC) was cut off by the shell mid-session on Entrance — after it had answered RTLOG with events — so
    its DISCONNECT and the lock release never ran; the following runs (09:04 UTC on) timed out on RTLOG. Glass Door
    (inBIO460), probed the same way, kept answering.
  - 2026-11-19 ~12:35 UTC: the panel answers ping and **accepts TCP on 4370**, but no C3 command; this server still
    holds a half-closed connection to it (`FIN-WAIT-2`). Most likely the TF1700 still holds the abandoned session
    and ignores new ones (it is strict about sessions; rule-15 notes in `Tf1700`).
  - Library 2.25.1: the TF1700's `door.events` set to UNKNOWN, so the Door section is not offered on Entrance and
    cannot repeat this. Owner to power-cycle the panel.
- **Root cause:** probable — an abandoned C3 session from a probe run killed mid-way (my error: piping a probe to
  `head` cut it off before its `finally`); the TF1700 does not recover by itself.
- **Fix:** power-cycle (owner); 2.25.1 hides the door read on the TF1700. Lesson for probes: never pipe a probe
  that holds a device session into `head`; write its output to a file.
- **Verified:** owner power-cycled the panel 2026-11-19; a read-only info read right after answered in 0.5 s
  (TF1700, Ver 6.64.0013 Oct 16 2018, ESK5242000009) and the half-closed connection was gone — the abandoned
  session was the cause. Library 2.25.1 installed (door read hidden on the TF1700). The first attendance read
  after it, to bring in the punches since 2026-11-18 12:00 local, is the owner's (Read attendance).
- **Evidence:** device_commands for device 14 from 2026-11-18 09:00 UTC; traces `tools/zkprobe/traces-2026-11-18/c3-rtlog-0{1..6}.json`.
- **Status:** FIXED
- **Keywords:** Entrance, TF1700, No C3 reply, command 0x06, timeout, RTLOG, session, FIN-WAIT-2, probe, door

### DC-049 — City One Hotel: the first read gets only 7 punches

- **Date:** 2026-11-17
- **Devices:** City One Hotel (#24, F18/ID, 46.184.207.245:4370, internet; serial CQQC221460518, firmware
  Ver 6.60 Oct 12 2021, ZMM210_TFT, MAC 00:17:61:12:3b:84)
- **Direction:** device → software
- **Symptom:** owner, 2026-11-17: "I have just added City One Hotel device, I read it, it has only 7 punches;
  I called the hotel, they said there should be a lot."
- **What was done:** reads only (database, audit log, one read-only info read of the terminal).
  - History: the hotel was entered on 2026-11-03/12 under three internet addresses (#20, #24, #25); none ever
    answered. 2026-11-17 12:34 UTC #24 was pointed at 46.184.207.245, which answered; #20 and #25 were
    deleted at 12:44. Import staff read 149 users (command 57735). **This is the first time any City One
    terminal was read; no earlier data exists here.**
  - Every read (runs 1134–1137, commands 57737–57761, before and after a restart) got **7 records, all
    decoded**, dated 2026-11-17 09:44–12:45 UTC (12:44–15:45 local).
  - The terminal's own record counter (`attendanceRecordCount`) says **7**; its clock is right. So nothing is
    lost in the transfer: **the terminal holds only today's punches since about noon.**
  - Our system never sent a clear or wipe to any City One entry (no `clear_attendance` / `wipe_device`).
  - **Operation log read, read-only** (`tools/zkprobe/oplog-read.php`, traces `traces-2026-11-17/oplog-read-*.json`;
    research: pyzk const.py FCT_OPLOG = 4, openzk protocol reference). Layout found from the bytes and checked
    against known events: 16-byte records, byte 2 = operation code, bytes 4–7 = packed time (as punches),
    bytes 8–15 = parameters (the user ID acted on in the first). Control IT ROOM: 1,729 records, all in order,
    first = code 13 "clear data" (its set-up, 2023-06-25).
  - City One: **1,675 events, 2023-07-20 → 2026-11-17, and no clear of any kind** — no code 13 (clear data),
    23 (delete entry/exit records), 35, 38, 41, 43 (USB download and delete) or 56. Today (local time):
    10:24 menu; **10:25:38 code 78 and 10:25:52 code 79 — network gateway and DNS changed** (the hotel's fix
    that let us connect); 10:57 restart; 10:58 user 12's permission (71) and details (36) edited; 15:55:11
    code 150 + 15:55:41 start-up = **our** restart (command 57760). Codes from the vendor's operation list.
  - **Control: a clear sent over the network is NOT in the operation log.** Gems (#22, F18) was cleared by
    this system on 2026-11-10 11:39 UTC (command 35928, 64,272 punches, DC-043); its log's last entry is a
    menu visit on 2026-11-09 16:52, nothing after. (Gems' table also fits a 32-byte reading, which hid half
    its events; read with `--stride=16`.)
  - **The hotel's ZKTime export** (owner, 2026-11-17 ~17:00 local; `draft/`, not committed — real names):
    "Transactions Report" 22-10-2026 → 17-11-2026, **2,428 punches, 68 people**, minute precision, all "Normal".
    All 7 punches the terminal held are in it (same user IDs and minutes), so it is this terminal. It also has
    **35 punches from 2026-11-17 00:05 → 10:58** that the terminal no longer held, and **none between 10:58
    and 12:44**. After the owner's ZKTime pull (~17:00) the terminal held **9** (7 + 2 new): that pull did not
    delete. (City One was deleted as #24 at 16:35 local and re-added as **#29** at 16:54; deleting #24 removed
    its 7 punches here; #29 read them again.)
- **Root cause:** the terminal's punch log was emptied over the network **between 10:58 and 12:44 local on
  2026-11-17** — after the hotel's network change (10:25) and the restart (10:57), before we first connected
  (12:34 UTC = 15:34 local). Not at the terminal (no menu/USB clear in the operation log since 2023); a network
  clear leaves no trace there (shown on Gems). The punches were not lost: the hotel's **ZKTime** has them
  (it downloaded them before the clear). A later ZKTime pull did not clear, so this was a one-off or a
  scheduled clear in ZKTime, not "delete after every download". Earlier note kept for context:  Most likely the terminal's punch log was emptied at the hotel around midday
  on 2026-11-17, before we connected: by someone at the terminal (Data Mgt → Delete attendance), during the
  network set-up, or by other software that downloads and clears (e.g. ZKTime/BioTime "clear after
  download"). Or the staff the hotel means punch on a different terminal.
- **Fix:** none on our side. **(owner, hotel)**: which PC program reads this terminal; if it deletes after
  download, its database has the old punches (they can be exported and imported here), and it should stop
  deleting, or this system will keep missing whatever it takes first.
- **Recovery, 2026-11-19 — production data, owner ran it** (`/tmp/cityone-import.php --apply`, dry run checked
  first). Sources, both from the hotel's ZKTime, in `draft/` (not committed, real names): the Transactions
  Report 22-10 → 17-11 (every punch) and a Monthly Statement 01-09 → 19-11 (`att.xlsx`, first in / last out per
  day; on the overlap every statement time is a real punch and it leaves out 23 of 2,380 = 1%). Merged: the
  Transactions Report for its own span, the statement before and after it; same user + minute counted once.
  (1) Linked the 149 employees from the 2026-11-17 Import staff (codes N / N-24) to City One #29 under terminal
  number N (lost when #24 was deleted and the terminal re-added as #29), valid from 2026-09-01. (2) Attributed
  #29's 7 existing punches. (3) Inserted **6,898 punches** (Sep 2,546, Oct 2,795, Nov 1,557), verify method
  **210 "Imported (method not recorded)"**, office time → UTC. Result: 6,905 punches 2026-09-01 → 2026-11-19, all
  attributed, 77 people. Undo: `storage/app/cityone-import-2026-11-19.json` lists the 149 link ids, the 7
  attributed punch ids and the 6,898 inserted punch ids (delete those punches and links; set the 7 back to no
  employee). Still to do: every punch for 01-09 → 21-10 needs the Transactions Report for that span; the
  terminal itself offline since 2026-11-17 21:25 local.
- **Unreachable since 2026-11-17 21:25–21:30 local** (owner, 2026-11-19: "I can't reach it"). Health checks answered
  in 14 ms every 5 min until 21:25, then none. Read-only test 2026-11-19 15:23 local: the hotel's address
  46.184.207.245 answers ping (5 ms); the terminal is silent on UDP 4370 (4 CONNECTs, no reply, no refusal) and
  TCP 4370. Nothing was sent from here between our restart at 15:55 that day and the stop. So the router is up and
  nothing behind it answers: terminal off or hung, its address changed (DHCP) so the UDP 4370 forward misses it,
  the forward changed, or a program at the hotel holding the connection. Questions sent to the hotel via the owner.
  - 2026-11-19 ~15:50 local the hotel power-cycled the terminal (owner). Still silent on UDP 4370 at 15:56 and on six
    tries to 15:58 (the router answers ping, 5 ms). Two restart commands sent from the app at 15:13 and 15:22 could not
    reach it. A power-cycle not helping points at the path: the terminal's IP (DHCP?) or the router's UDP 4370
    forward. Hotel to read Menu → Comm. → Ethernet → IP and compare it with the forward.
  - **2026-11-22 → 24, the terminal moved to a new device row.** The owner added it again as **#32 "COH"**
    (2026-11-22 09:46 UTC, 46.184.211.95:4370); its first roster read created 149 employees coded `N-32` (company 30),
    87 of them still present on 2026-11-24, each linked under its terminal number (all 87 checked: code = number).
    #32 reads normally — 634 punches from 2026-11-17. The original 149 City One employees (2026-11-17, company 27)
    were deleted after 2026-11-22.
  - **2026-11-24 07:49 UTC: #29 "City One Hotel" was deleted** (owner's account, audit 155011). Deleting a device
    deletes its punches and links, so the 6,898 punches imported from `draft/att.xlsx` on 2026-11-19 and the 149
    links went with it; no copy was kept in the database.
  - **2026-11-24, manual database correction (owner ran it):** `/tmp/coh-import.php --apply` re-inserted the export
    (`/tmp/cityone-punches.json`, kept from 2026-11-19) under #32, each punch attached to the employee #32 links to
    that number today: **6,331 punches for 70 people** (Sep 2,314, Oct 2,637, Nov 1,380), verify method 210,
    office time → UTC; 155 skipped as already on #32 (same number and minute). **Not added:** 419 punches of 7
    numbers #32 links to nobody — 11 (119), 49 (49), 124 (1), 131 (51), 309 (13), 404 (73), 501 (113). Checked
    after: #32 holds 6,965 punches, none unattributed, none of the imported ones duplicating a punch within a minute.
    **Undo:** delete the attendance_logs ids listed in `storage/app/coh-import-2026-11-24.json`.
  - Lesson: removing a device row destroys its attendance. Moving a terminal to a new row needs its punches and
    links carried across first.
- **Verified:** n/a for the link fault; the restored attendance was counted on #32 as above.
- **Evidence:** sync runs 1134–1137; commands 57735–57761; audit log for devices #20, #24, #25
  (2026-11-03 → 2026-11-17); read-only info read 2026-11-17 13:01 UTC (`/tmp/cityone-info.php`);
  operation-log traces `tools/zkprobe/traces-2026-11-17/oplog-read-*.json` (IT ROOM, City One, Gems).
- **Status:** OPEN
- **Keywords:** City One Hotel, only 7 punches, few punches, missing punches, cleared, attendance log empty,
  record count, 46.184.207.245, CQQC221460518, ZKTime, clear after download, operation log, oplog, FCT_OPLOG, code 78, code 150

### DC-048 — Gems WorkShop: a terminal-ID change deleted the only copy of a fingerprint

- **Date:** 2026-11-16
- **Devices:** Gems WorkShop (#26, F18, 95.84.64.159:4371, over the internet)
- **Direction:** software → device
- **Symptom:** owner, 2026-11-16: "981232604 … his punch is yesterday but he has not fingerprint or card,
  how did he punch". HARICHANDRA CHANDRA KUMAR (#2580, GEMS).
- **What was done:** reads only (database, logs, two read-only reads of the terminal).
  - His punches up to 2026-11-15 07:23 local were by **fingerprint** under terminal user **2352**. None since.
  - 2026-11-15 14:37:29 UTC Ali Mohammed (user 13) edited him: Personnel ID 2352 → 981232604. The terminal
    misbehaved meanwhile (14:37–14:40: deletes of 2352 and 2089 "accepted but still there", a finger write
    for 990710688 "accepted but not kept"); he restarted it at 14:40:11 (command 50364). At 14:41:45 the link
    2352 was closed and its roster entry marked "Deleted from the device" (`DeviceUserSyncService::removeEmployee`).
  - Terminal now (read 2026-11-16): user 981232604 (uid 732, HARICHANDRA), **no fingerprint, no card**; 2352 gone.
    The roster had recorded 2352 with a finger in slot 6. **No copy of it exists**: `biometric_templates` has no
    row for #2580, nor does any snapshot table or file. It cannot be recovered; he must enroll again.
  - `saveCredentialsBeforeRemoval()` captures `readTemplates()` into the vault before the delete. A template
    table that did not decode yields `[]` (rule 10: unknown), and the capture stores nothing **without
    failing**, so the delete went ahead. Rule 19 says save or refuse; this saved nothing and did not refuse.
  - Wider: on 2026-11-16 the terminal held **801 templates for 670 users**; the vault held **48**, so **753
    fingers of 635 people existed only on the terminal**. The import's enrollment read (command 49611,
    2026-11-15 09:08 UTC, before library 2.24.0) said the fingerprint table "could not be decoded"; the
    nightly read (command 52101, 2026-11-16 02:30 UTC) reported success but stored **no** template (the
    audit log shows captures only from Ali's one-person actions). Why the 02:30 capture stored nothing is
    not yet known.
  - 2026-11-16, second report: **ASLAM KHAN** (#2542), 2296 → 860788580 by Ali Mohammed at 05:55:23 UTC,
    removal 05:57:03 — one minute after Ali's restart of the terminal (command 52608, 05:55:49). He punched
    by fingerprint at 06:49 local under 2296, before the change. Terminal now: 860788580 (uid 741), no
    finger, no card; roster had slot 6 for 2296; no copy.
  - Read-only sweep (`/tmp/gw-damage.php`): **37** terminal IDs changed on Gems WorkShop between
    2026-11-15 13:24 and 2026-11-16 06:14 UTC (all by Ali Mohammed). **33 fine** (fingers saved, then put
    back under the new ID), **1** had none (NIZAR AYARI), **3 lost**: HARICHANDRA (2352, slot 6, 15 Nov
    14:41), **JINU SOBHA NAIR** (2089 → 921253150, slots 6+7, 15 Nov 14:45 — her old ID's delete had failed
    read-back at 14:39) and ASLAM KHAN (2296, slot 6, 16 Nov 05:57). All three ran while the terminal was
    unstable: around the restarts at 14:40 and 05:55, with writes dropped. So the move works when the
    terminal reads properly; the hole is the empty read being taken as "no fingers".
- **Root cause:** (1) the save-before-removal treats "no template decoded" as "no fingers" and deletes;
  (2) the roster read's vault capture can likewise store nothing without saying so, so Gems WorkShop never
  got its safety copy. Probably made likelier by DC-047 (template reads shifted before 2.24.0).
- **Fix:** 2026-11-16, `DeviceUserSyncService::assertEveryFingerSaved()`, called from
  `saveCredentialsBeforeRemoval()` (every removal of an employee: ID change, delete, resign, bulk delete):
  after the capture, every finger expected on this terminal must have a stored copy, or the removal is
  refused with the fingers named. Expected = what the terminal reports now; when it reports none, what
  earlier reads recorded (link `fingerprint_slots`, roster entry). A user table that cannot say which
  fingers refuses too. First version also used the earlier records when the terminal did report fingers;
  a read-only dry run showed that would have falsely blocked Ali Mohamed Jaafar on IT ROOM (stale roster
  "finger 5", now enrolled on 6 and 7), so earlier records are used only for an empty report. Tests: five
  in `FingerprintPushTest` (empty template read with a listed finger; both empty but the last read saw one;
  finger list unknown; no fingers anywhere still removed; a finger saved earlier lets it go ahead); 884
  pass. Immediate data step: `/tmp/gw-capture.php` (owner to run) takes Gems WorkShop's full copy.
  Still open: why the 02:30 roster read's capture stored nothing for Gems WorkShop.
  2026-11-16 ~13:00–13:20 local: the owner's bulk delete of GEMS staff queued 579 single removals; 343
  succeeded at ~10 s each (each re-read the whole terminal), then from 13:07 local Gems WorkShop stopped
  answering and every removal failed after 8 s ("could not be saved to the system first … timed out") —
  refused, nothing deleted, those people kept inactive. Added the batch removal (`REMOVE_USERS`, one read
  per terminal; `BulkRemovalTest`); `/tmp/gw-batch-removals.php` moves the unfinished ones onto it.
- **Recovery, 2026-11-18:** ASLAM KHAN re-enrolled at Gems WorkShop on 2026-11-17 (~17:20 local, at the
  terminal; first fingerprint punch as 860788580 at 17:24) and punches normally since; his finger 6 copied into
  the system 2026-11-18 09:50 by the owner (Read fingerprints to system). HARICHANDRA and JINU SOBHA NAIR not
  yet checked. Gems WorkShop vault copies: 211 (from 48); the full capture (`/tmp/gw-capture.php`) still owed.
- **Verified:** read-only dry run of the guard's decision on ten terminals (IT ROOM, Glass Door, Entrance,
  Gems WorkShop, On The Road, Catering, Good Wheels, Camelot, JJs, Gems; 1,058 linked people): no false
  refusal; on Gems WorkShop the save-first fills the 635 missing copies before any delete
  (`/tmp/guard-dryrun.php`). Not yet exercised by a real removal on hardware.
- **Evidence:** commands 49611, 50364, 52101; `laravel.log` 2026-11-15 14:37:19–14:40:47; audit log
  `employee.updated` #2580 14:37:29; roster entry 2336; read-only reads 2026-11-16 (`/tmp/gw-who.php`,
  `/tmp/gw-vault-gap.php`).
- **Status:** OPEN
- **Keywords:** Gems WorkShop, HARICHANDRA, 981232604, 2352, fingerprint lost, no fingerprint, ID change,
  user ID move, removeEmployee, saveCredentialsBeforeRemoval, FingerprintVault, vault, rule 19, 753

### DC-047 — gems workshop: full reads get every punch but decode only part of them

- **Date:** 2026-11-15
- **Devices:** gems workshop (#26, F18, 95.84.64.159:4371, over the internet); controls IT ROOM (#15, F18,
  192.168.7.62), On The Road (#11, F22/ID, 192.168.7.63), Catering (#17, UA300/ID, 192.168.7.120)
- **Direction:** device → software
- **Symptom:** owner, 2026-11-15: "for gems workshop the f18 it has on device 16,276 why it is not reading
  it all on the system". The system held 7,783 of its punches, newest 2026-05-09.
- **What was done:** reads only (database, logs, read-only probes). The owner confirmed the target is the
  F18 (#26, port 4371), not the C3 panel (#27, port 4370); #27 was never read. What answers on 4371
  speaks the standalone UDP protocol and holds 16,276 40-byte punch records, the count on the F18's screen.
  - Sync runs 984 / 993 / 994 (commands 49488, 49669, 49912) each read every record and called 8,492 /
    11,359 / 10,951 undecodable. The undecodable rows in `attendance_raw_logs` are real punches read at a
    shifted offset; the shape of the shift differs between runs.
  - `attendance-transport.php` (traces `attendance-transport-01/02`): same code, minutes apart, 16,276 /
    16,276 twice, then 819 / 16,276 on a slow read. Control IT ROOM clean every time. TCP timed out at
    connect (the router seems to forward UDP 4371 only) — not evidence.
  - **First diagnosis, wrong:** stray datagrams spliced into the data, because `readRawPayload()` strips
    headers unread. `datagram-headers.php` (traces `-01…-04`) showed every PREPARE_DATA, DATA and ACK_OK of
    a window carries the request's reply id and DATA datagrams are numbered 0…15 in the session-id field —
    on the F18 (gems workshop 320 windows, IT ROOM 30), F22 (22) and UA300 (6). A reader using that
    (library source, `numbered-window-check-01`) did **worse**: 7 of 7 gems reads shifted, 409 decoded at
    worst. (Those four traces' `alignment` fields are wrong — the check ignored the table's 4-byte length
    prefix; fixed from `-05`.)
  - **The finding** (`datagram-headers-05/06`): a shifted read has clean, correctly numbered datagrams
    and a constant shift (20 bytes in one read, 16 in another) beginning at the first window whose
    READ_BUFFER went unanswered within the 8 s timeout and was **requested again**; every later window
    shifted the same. The device serves the session from the wrong place once a window is requested twice.
    The first reader made it worse because it reliably discarded the late (correct) answer.
  - **Waiting for the late answer instead of asking again** (`--wait-late`, traces `-07`, `-08`): 16 of 16
    reads whole; 4 slow windows, each answered 5–47 ms after the timeout. Re-requesting: 3 of 3 shifted.
  - Library 2.24.0 from source through the app's driver (`numbered-window-check-02`): gems workshop 5 of
    5 reads 16,276 / 16,276 (newest 2026-11-15 14:13 local); IT ROOM 11,928 / 11,928 twice; On The Road
    8,655 / 8,655; Catering 2,208 / 2,208.
- **Root cause:** on this F18 (internet link) a READ_BUFFER window is sometimes answered just after the
  8 s request timeout; the library (2.1.0) then requested the same window again, and a repeated request
  makes the device serve that window and the rest of the staged session 16–20 bytes off. Probably DC-036
  (Camelot, "restart before reading") is the same; not yet re-tested there.
- **Fix:** library 2.24.0 (`BulkReader::awaitLateReply()`: on UDP a timed-out window request waits up to
  20 s for its own answer, matched by reply id, before being requested again;
  `BulkReader::readNumberedWindow()`: a window is built only from the request's datagrams, placed by
  number; contract `TracksRequestIds`, implemented by `UdpTransport`; TCP unchanged). Tests
  `NumberedWindowTest` (186 library tests pass). Shared transport code: re-confirmed on IT ROOM (F18),
  the F22 and the UA300 before release (rule 15, 21).
- **Verified:** installed 2026-11-15 (`composer.lock` `4d4f6c4`, `queue:restart`). The owner's full read
  from the app, command 50078 / sync run 997 (12:35 UTC): read 16,276, **0 undecodable**, 8,494 imported,
  7,782 already known, 8 unmatched; newest punch 2026-11-15 11:13 UTC.
  - **Production data, owner ran it:** run 994 (a shifted read before the fix) had stored one phantom
    punch — `attendance_logs` #1409956, user 2352 (employee #2580), 2026-04-22 03:54:24 UTC, **status 49**
    (ASCII "1"; all 16,276 genuine records here are 255), 34 s before that person's real punch #1408874.
    Saved to `storage/app/dc-047-phantom-punch-2026-11-15.json`, then deleted
    (`/tmp/dc047-remove-phantom.php`). Undo: insert the saved row back with IDENTITY_INSERT. Gems
    WorkShop now holds 16,276 punches, the terminal's count.
  - Side effect found on the way: a 5,000-punch attendance-log PDF of these punches ran out of memory;
    fixed in `bc3cd3c` (blocks of 60 rows, 1024M).
- **Evidence:** sync runs 984, 993, 994; commands 49488, 49669, 49912; traces
  `tools/zkprobe/traces-2026-11-15/attendance-transport-01…02`, `datagram-headers-01…08`,
  `numbered-window-check-01…02`.
- **Status:** FIXED
- **Keywords:** gems workshop, undecodable, could not be decoded, misaligned, shifted, 40-byte, UDP,
  READ_BUFFER, windowed read, slow window, timeout, re-request, late answer, reply id, sequence number,
  partial, 16,276, 409

### DC-046 — gems workshop: Import staff fails on a user name that is not valid text

- **Date:** 2026-11-15
- **Devices:** gems workshop (#26, F18, 95.84.64.159:4371, over the internet; added 2026-11-15 08:11 UTC)
- **Direction:** device → software
- **Symptom:** owner, 2026-11-15 ~08:25 UTC: "I am trying to import staff on gems workshop, check the
  status". Import staff (commands 49487, 49500) failed "because of an internal error"; 49501 then
  timed out three times (internet link).
- **What was done:** reads of the logs and database only.
  - `laravel.log` 08:18:44 and 08:20:48: `QueryException IMSSP … translating string for input param 2 to
    UCS-2` inserting `device_roster_entries` for user **2355**, name `DIRISAM<byte>PRADEEP`: one byte that
    is not UTF-8 (a no-break space 0xA0 in Windows-1252, read as text by the codec). SQL Server refuses
    it, and the roster read — the import's first step (DC-037) — fails whole. Same family as DC-036
    (Camelot's non-UTF-8 bytes in an error message).
  - The same session's attendance read (command 49488) read 16,274 records, imported 7,782, and archived
    **8,492 as undecodable** (52 %): misaligned reads over the internet, the DC-036 pattern. Not
    investigated yet. Health check: online, clock 128 s off.
- **Root cause:** names on this firmware are stored in a code page, not UTF-8; nothing converted them
  before the database.
- **Fix:** `App\Support\Utf8::name()` (valid UTF-8 unchanged; otherwise read as Windows-1252, spacing
  collapsed) applied in `ZktecoDriver::readUsers()`, the one place terminal users enter the app, so
  roster, import and links all get storable names. Valid names (every F18 read so far) are returned
  untouched: no change on working terminals (rule 15). Test `Utf8NameTest`; 852 passed;
  `queue:restart`. Owed: the same conversion in the library's `UserCodec` (rule 8).
- **Verified:** pending — the owner presses Import staff again.
- **Evidence:** commands 49487, 49488, 49500, 49501; `laravel.log` 2026-11-15 08:18:44, 08:20:48.
- **Status:** OPEN
- **Keywords:** gems workshop, Import staff, internal error, IMSSP, UCS-2, translating string, roster,
  device_roster_entries, Windows-1252, 0xA0, non-breaking space, DIRISAM PRADEEP, undecodable

### DC-045 — Administrator / normal user from the system on the UA300 (Catering)

- **Date:** 2026-11-11
- **Devices:** Catering (#17, UA300/ID, 192.168.7.120, firmware Ver 6.60 May 14 2018, ZMM200_TFT)
- **Direction:** software → device
- **Symptom:** owner, 2026-11-10: remove Akhil's (921257970) administrator role on Catering — the
  system refused: `user.privilege` is UNKNOWN on the UA300 (never run; the F18's level is not
  inherited, rule 15). Owner, 2026-11-11: "build the feature for UA300 to give admin and normal user
  same as F18".
- **What was done:** the method rule 21 asks for — prove on the model, then promote the level.
  - `tools/zkprobe/user-privilege-write.php` (the 2026-10-20 F22 test: a temporary test user
    "zkt-test" with password 1357 only, made 14 then 0, each read back, name and password kept, every
    other user's privilege compared before and after, test user deleted) extended: for a model still
    UNKNOWN it calls the library's `UserService::setPrivilege()` directly — the F18/F22 method —
    on the test user only, so normal callers stay refused until the evidence exists.
  - Owner ran it on Catering twice, 2026-11-11: both clean — test user (id 1) 14 then 0, each read
    back with name and password kept; roster 18 users / 2 admins before and after, unchanged.
- **Root cause:** not a fault: an action never proven on this model.
- **Fix:** library **2.23.0** (`UA300::capabilities()`: `user.privilege` UNKNOWN → CONFIRMED, with the
  evidence in the code; `TerminalModelTest`; 179 library tests against the working copy), pushed by
  the owner, installed (`composer update`, `queue:restart`). App: `DeviceModelMethodologyTest` pin
  for the UA300 updated (13th action `u` → `c`); `docs/device-models.md`, `docs/device-capabilities.md`.
  The F18 and F22 pins unchanged and passing (rule 21).
- **Verified:** on Catering by the two test runs; after the install the app reads `user.privilege`
  = confirmed for Catering (UA300/ID) and still confirmed for Camelot, IT ROOM (F18), On The Road
  (F22); 842 tests passed. The Make administrator / normal user action is now offered on Catering.
- **Evidence:** `tools/zkprobe/traces-2026-11-11/user-privilege-write-01.json`, `-02.json`; library
  `c604da8` / `v2.23.0`.
- **Status:** FIXED
- **Keywords:** UA300, Catering, privilege, administrator, normal user, user.privilege, unknown,
  Akhil, zkt-test, user-privilege-write

### DC-044 — Write the GEMS staff's punches back onto Gems Main Office, under each person's current ID

- **Date:** 2026-11-10
- **Devices:** Gems Main Office (#22, F18, 192.168.7.64)
- **Direction:** software → device (writes attendance records; no user, card or fingerprint)
- **Symptom:** owner, after the clear (DC-043): "put the 24,409 back" — the staff's punches, not the
  39,852 former-staff ones — and, asked which ID: "under each person's current ID".
- **What was done:** a dead end first, then two prepared steps, run by the owner.
  - Dead end: IT-Office (the test F18 that held 42,415 copied Camelot punches on 2026-10-22) had
    the same address, 192.168.7.64. Checked whether GEMS's unlinked punches were that copy: 0 of
    them match a Camelot punch (user id and time). They are GEMS's own former staff.
  - Step 1 (`/tmp/gems-step1-prepare.php`, system only): each linked GEMS punch recorded under an
    older ID gets the person's current terminal ID in `device_user_id`, the recorded one kept in
    `original_device_user_id` (as `attendance:personnel-ids`), so the next read recognises the
    written-back punches as already stored and re-linking still reads the original. Dry run:
    24,420 punches for 12 people, 14,742 relabelled (Megha, Arun, Swathi, S. Ahmed, Ali Ahmed,
    Mahmoud, Nour); Maryam and Sheena (not on the terminal) go back as recorded (59, 7). Refuses on
    any key clash; changed rows saved first to `storage/app/dc-044-relabel-2026-11-10.json`.
  - Step 2 (`tools/zkprobe/attlog-copy.php 22 storage/app/dc-044-gems-writeback.json`): the punch
    write proven on 2026-10-22 (CMD_SET_DATA 3001, ATT_LOG), extended to choose the terminal by NAME
    (GEMS has IT-Office's old address) and to write under the system's terminal lock. Resumable,
    never double-writes. ~50 minutes at the 2026-10-22 rate.
- **Root cause:** not a fault: the owner wants the staff's punches on the terminal again.
- **Fix:** step 1 run by the owner: 14,742 relabelled (originals kept), list of 24,420; checked after:
  0 linked punches off their person's current ID, a re-link dry run changed nothing. Step 2 run by
  the owner ~12:03 UTC, ~20 punches/s, every batch ACK_OK; **stopped at 22,000+ by one
  TimeoutException** (no refusal). Not resumed blind (the progress file is saved every 100, so it
  can lag): `--verify` read the terminal — 22,487 records, all of them list punches, 22,487 of the
  list present, 1,933 missing: exactly the first 22,487 written, none twice, no staff punch since
  the clear. Progress set to 22,487 and resumed: 1,933 written, all ACK_OK. Lesson: on a timeout
  the copy tool can stop between progress saves — verify before resuming, never trust the file.
- **Verified:** read-only, 2026-11-10 ~12:35 UTC: the terminal holds **24,420** records (12 users,
  9 fingerprints unchanged); every one of them is already stored under the same key (user id,
  time, verify) — **the next read imports 0 new**, all 12 people's.
- **Evidence:** `tools/zkprobe/traces-2026-11-10/attlog-copy-01.json` (verify), `-02.json`,
  `gems-writeback-check-22-01.json`, `gems-writeback-done-22-01.json`;
  `storage/logs/dc-044-writeback.log`, `-2.log`; `storage/app/dc-044-relabel-2026-11-10.json`.
- **Status:** FIXED
- **Keywords:** Gems Main Office, write punches back, ATT_LOG, CMD_SET_DATA, attlog-copy, current ID,
  original_device_user_id, IT-Office, 192.168.7.64

### DC-043 — Clear every punch from Gems Main Office, keeping them in the system (first clear on real hardware)

- **Date:** 2026-11-10
- **Devices:** Gems Main Office (#22, F18, 192.168.7.64)
- **Direction:** software → device (destructive: the terminal's attendance log)
- **Symptom:** owner, 2026-11-10: "delete the 39,852 [unlinked] punches from the GEMS terminal and
  keep them in the system just in case". The protocol has one command, clear ALL punches
  (CMD_CLEAR_ATTLOG); it cannot remove some. The owner accepted clearing all 64,270, every one
  stored in the system first (rule 19), with a benefit: GEMS is at 64,270 of its 100,000 capacity
  and each read takes ~8 minutes.
- **What was done:** saved first, a temporary guard change, then the clear (owner's go-ahead).
  - State saved first: all of GEMS's punches are in `attendance_logs` (64,269 on 2026-11-10 08:40
    UTC; read 714 + later reads), the 497 "March 2029" records in `attendance_raw_logs` (run 714)
    and imported re-dated (DC-042). The clear itself re-reads everything and refuses unless every
    record is stored (`AttendanceClearService`).
  - The guard refuses any future-dated record, so GEMS could never be cleared while it holds the
    497. **Temporary allowance** (owner: "go ahead, but after you finish with GEMS return the check
    to the old way"): a future-dated record counts as saved only if an EARLIER read archived that
    exact record (user, time, verify method). Tests: the two `test_temporary_dc043_*` in
    `AttendanceClearTest` (clears when archived before; still refuses when not). `queue:restart`.
  - `attendance.clear` on the F18 is `implemented`, never run on hardware: this is its first run,
    with the owner's go-ahead and the data saved (rule 16).
- **Root cause:** not a fault: the owner's decision to empty the terminal's log; the guard's refusal of
  future-dated records is the one obstacle.
- **Fix:** the owner pressed Clear punches, 2026-11-10 11:39 UTC (command 35928). The clear read
  64,272 = the terminal's count; 63,772 already stored, 3 new stored, 497 future-dated accepted
  as archived before; cleared 64,272 at 11:48:21; the driver read back 0 in the same session;
  watermark reset. **Then the allowance was removed** as the owner asked: `git revert` of
  `2621116`; `AttendanceClearService` and `AttendanceClearTest` are identical to before it (0
  lines differ); 841 tests passed; `queue:restart`. The guard refuses future-dated records again.
- **Verified:** on the terminal, read-only (`tools/zkprobe/free-sizes.php gems-after-clear 22`,
  11:49 UTC): **records 0**, users 12, fingers 9 (unchanged: Ali Mohamed Jaafar 2, Ragesh 3,
  Arun, Megha, Romy, Swathi 1 each). System: 64,272 GEMS punches stored. **First clear ever run on
  hardware: `attendance.clear` proven on an F18** (it stays `implemented` in the library until the
  owner asks for the level to be raised — a library release, rule 8).
- **Evidence:** command 35928; `tools/zkprobe/traces-2026-11-10/gems-after-clear-22-01.json`;
  commits `2621116` (temporary) and its revert.
- **Status:** FIXED
- **Keywords:** Gems Main Office, clear punches, CMD_CLEAR_ATTLOG, clear_attendance, first clear,
  future_timestamp, temporary, 2029, capacity, 100,000

### DC-042 — Gems Main Office: 497 punches dated March 2029 are really 5–26 March 2024 (clock 5 years ahead)

- **Date:** 2026-11-10
- **Devices:** Gems Main Office (#22, F18, 192.168.7.64)
- **Direction:** device → software
- **Symptom:** the first full read (DC-041, sync run 714) archived 497 records dated
  2029-03-05 12:11 → 2029-03-26 11:15 UTC as `future_timestamp` instead of importing them.
  Owner, 2026-11-10: "are these linked to any of our employees?"
- **What was done:** reads only, then one data import (below, when run).
  - The 497 are under 12 terminal IDs: 17 (Arun Kumar's old ID) 47, 55 (Swathi's old ID) 36,
    30 (Romy) 36, 4 (Megha's old ID) 35, 59 (Maryam) 33 = **187 ours**; 49, 3, 58, 68, 69, 40, 60
    (former staff, linked to nobody) = 310.
  - The archive does not keep the terminal's order (archived in a separate pass), so dated by
    who was working: the 12 IDs' real punches overlap on exactly one day, **2024-03-05** (ID
    60's last, ID 69's first). GEMS's stored punches stop at **2024-03-05 11:33 UTC** and resume
    at **2024-03-26 11:29 UTC**; the "2029" block runs 03-05 12:11 → 03-26 11:15. Same days,
    same times, **exactly 5 years ahead**: someone set the year to 2029 around midday on
    5 March 2024 and corrected it on 26 March. 6–25 March 2024 has no other GEMS punch.
  - Dry run of attribution (PunchAttribution, the windows in force at the corrected times):
    Arun 47, Swathi 36, Romy 36, Megha 35, Maryam 33, nobody 310.
- **Root cause:** a wrong year set on the terminal in March 2024 (before this system); the
  system correctly refused to import punches more than a day in the future (rule 10).
- **Fix:** (owner: "fix it") `/tmp/gems-redate-2029.php`, run by the owner: inserts the 497
  into `attendance_logs` moved back exactly 5 years, each attributed by PunchAttribution;
  refuses unless exactly 497 and none already stored; raw originals untouched; inserted ids
  saved to `storage/app/dc-042-redated-2026-11-10.json` (undo: delete those ids). Nothing sent
  to the terminal. The terminal still holds them dated 2029, so later reads archive them again
  as future (no duplicates).
- **Verified:** run by the owner 2026-11-10: 497 imported, dated 2024-03-05 → 2024-03-26
  (nobody 310, Arun 47, Romy 36, Swathi 36, Megha 35, Maryam 33), matching the dry run; read
  back afterwards — 6–25 March 2024 now has punches on GEMS, nothing stored is dated in the
  future. Ids in `storage/app/dc-042-redated-2026-11-10.json`.
- **Evidence:** sync run 714; `attendance_raw_logs` run 714 `future_timestamp`; GEMS punches
  2024-02-28 → 2024-04-01 by day.
- **Status:** FIXED
- **Keywords:** Gems Main Office, 2029, future_timestamp, dated in the future, wrong year,
  clock ahead, five years, March 2024, re-date, archived not imported

### DC-041 — Gems Main Office: the first full read reads nothing in 5 minutes; the killed job leaves the terminal locked and its run "running"

- **Date:** 2026-11-09
- **Devices:** Gems Main Office (#22, model recorded as F18, 192.168.7.64:4370, LAN); before it,
  #21 "IT-Test" on the same address (no longer in the system)
- **Direction:** device → software
- **Symptom:** Owner, 2026-11-09 ~14:05 UTC: "I am doing a full read on the Gems device main
  office, check if it is stuck".
- **What was done:** reads of the database and logs only; nothing sent to the terminal, nothing
  changed (so far).
  - #21 "IT-Test" at 192.168.7.64 timed out every 5 minutes from at least 13:00 to 13:40 UTC
    (`laravel.log`, command 1000 = connect). It is not in `devices` any more; #22 "Gems Main
    Office" was added on the same address at 13:50:46. **Not a two-records clash:** #21 sent
    nothing after 13:40 (first suspicion, ruled out).
  - #22: connect timed out at 13:50:59; seen at 13:52:54 (it answered). Command 33788,
    `sync_attendance` `{"full":true}`, started 13:53:05. **Sync run 709 never reported any
    progress** (0 read, no total: the terminal never answered with its record count). At
    13:58:05 the queue's 300 s job timeout killed the job (`TimeoutExceededException`):
    command "failed / job lost".
  - **The kill skipped the clean-up DC-036 added** (close the run on any Throwable, release the
    session lock): run 709 stays `running`; `cache_locks` `device-session:22` held until
    14:23:05 UTC (30 min TTL from 13:53:05) and the overlap lock until 14:15:16. Health check
    33796 (14:03) therefore answered "busy with another operation"; 33811 (14:05) waiting.
  - 192.168.7.64 answers ping (0.2 ms).
  - **2026-11-09 ~14:10 UTC, production data (owner ran it, `/tmp/dc041-release.php`):** sync
    run 709 set to `failed` (finished_at 13:58:05, message "stopped by the 5-minute job limit
    and never closed; closed by hand … DC-041") and the dead job's `device-session:22` lock
    deleted (1 row), after checking no job was queued. Saved first:
    `storage/app/dc-041-before-2026-11-09.json`. To undo, write those rows back. Nothing was
    sent to the terminal. Next: the owner starts the full read again from Devices.
  - **Second full read, 14:09 UTC (owner, command 33812; a duplicate 33813 queued behind it):**
    the same picture on screen. Watched on the wire (headers and sizes only, nothing saved):
    the terminal **was** sending — 1,032-byte datagrams every ~0.15 s in windowed chunks, a
    measured **4.6 KB/s**. Killed again at 14:14:02 (`TimeoutExceededException`), lock held to
    14:39, run 710 `running`. The progress bar never moves because this read reports no total.
  - **Read-only probe, 14:16 UTC** (`tools/zkprobe/free-sizes.php gems-size 22 15`, control IT
    ROOM): Gems Main Office **64,253 records** (cap 100,000), 20 users, 5 fingers; IT ROOM
    11,787 records. 64,253 × 40 bytes at 4.6 KB/s ≈ **10 minutes**; IT ROOM's ≈ 2 minutes.
    Traces `tools/zkprobe/traces-2026-11-09/gems-size-22-01.json`, `gems-size-15-01.json`.
  - Dead ends: two records on one address (#21 IT-Test) — ruled out; "the terminal does not
    answer" — it answers and sends, only slowly; a one-time console read outside the queue was
    written and then withdrawn at the owner's word ("do only 1 and 2"), never run.
- **Root cause:** the job limit, not the terminal. `ProcessDeviceCommand::$timeout` was 300 s;
  this terminal's table takes ~10 minutes, and every read of it was killed. A killed job never
  ran its own `finally`, so it left the terminal locked (30 min) and its run `running`.
- **Fix:** (owner, 2026-11-09, "do only 1 and 2") `ProcessDeviceCommand::$timeout` 300 → 1500
  and `WithoutOverlapping` expiry 600 → 1800 (under the worker's `--timeout=1800` and the
  terminal lock's 1800 s); `ProcessDeviceCommand::failed()` releases the terminal lock
  (`DeviceDriverManager::releaseIfHeldHere()`, only a lock its own process holds), the overlap
  lock, and closes the command's sync run. Shared code, no model branch; the F18 path (IT ROOM)
  is not changed — only the ceiling and the clean-up after a kill. Tests
  `KilledDeviceJobCleanupTest`; `docs/error-handling.md`. Needs `queue:restart` to reach the
  worker.
- **Verified:** on Gems Main Office, 2026-11-09. `queue:restart` 14:24 UTC; the killed job's
  pre-fix lock expired 14:39; owner pressed Full read once at 14:40:17 (command 33869, sync run
  714). The terminal sent at ~8.5 KB/s this time; **read 64,258 in 7 min 54 s** (474 s — past
  the old 300 s limit, within the new one), **63,761 imported**, 0 duplicates, 497 archived
  as dated in the future (all **March 2029**, 2029-03-05 → 03-26: the terminal's clock was set
  ahead for a few weeks at some point; raw rows kept in `attendance_raw_logs`, run 714, can be
  re-dated). Punches 2020-06-13 → 2026-11-09 14:38 UTC. All 63,761 are unmatched (96 user ids;
  the terminal's 20 users not imported yet). Lock released at the end; no lock left.
- **Evidence:** command 33788, 33796, 33811; sync run 709; `laravel.log` 2026-11-09 13:00–13:50;
  `cache_locks` read 14:05:51 UTC.
- **Status:** FIXED
- **Keywords:** Gems Main Office, 192.168.7.64, IT-Test, full read, stuck, job processing this
  command was lost, TimeoutExceededException, has timed out, busy with another operation,
  device-session, cache_locks, stuck running, sync run 709

### DC-040 — Four LAN terminals 11 min 20 s slow at 05:00 (set by something on the LAN?); City Center Hotel never answers

- **Date:** 2026-11-03
- **Devices:** IT ROOM (F18, 192.168.7.62), On The Road (F22/ID, 192.168.7.63), Entrance
  (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61); City Center Hotel (F18,
  192.168.21.254)
- **Direction:** both
- **Symptom:** Owner, 2026-11-03 ~16:00 UTC: "all the devices time is set right?"
- **What was done:** reads only.
  - Read every active terminal's clock 2026-11-03 ~16:00 UTC: all within 8 s of Bahrain time
    (Entrance, Glass Door 0 s; IT ROOM, JJs, On The Road, Catering +1 s; Camelot, Good
    Wheels +8 s). City Center Hotel did not answer.
  - The 05:00 Bahrain clock job (02:00 UTC, `device-morning-routine`) found On The Road
    −11:26, Glass Door −11:19, Entrance −11:20 and set them; IT ROOM was −11 min too and
    "accepted the clock but reads back 04:49", so it stayed wrong until the 10:00 job. Every
    other correction since 2026-10-29 was under a minute; Camelot, Good Wheels and JJs
    (internet) were not affected.
  - The same offset on four LAN terminals of three models is not drift: something set them.
    Candidates, not checked: another program on the LAN syncing terminal clocks to a PC whose
    clock is 11 min slow (an old ZKAccess, or ZKBioTime: a `zkbiotime` database exists on the
    SQL Server 192.168.7.8).
  - City Center Hotel: added 2026-11-03 07:06 UTC at 192.168.21.254, a different subnet from
    every other terminal; 110 health checks failed, never seen. A routing/VPN question first.
- **Root cause:** not established.
- **Fix:** none yet. The two daily clock jobs corrected the four by 10:00 Bahrain.
- **Verified:** —
- **Evidence:** `sync_time` commands 2026-11-03 02:00 UTC; `storage/logs/device-2026-11-03.log`
  line 1 (IT ROOM read-back); the clock read above.
- **Status:** OPEN — owner: is any other software on the LAN that sets terminal clocks? and how
  is 192.168.21.x reached? Watch the 05:00 job of 2026-11-04 for the same offset.
- **Keywords:** clock, time, sync_time, 11 minutes, slow, accepted the clock but reads back,
  ZKAccess, ZKBioTime, City Center Hotel, 192.168.21.254, did not answer

### DC-039 — Troy cannot be moved to his CPR: "Pin 685 is not on this panel", a link to a user removed outside the system

- **Date:** 2026-11-03
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** software → device
- **Symptom:** Owner, 2026-11-03: "TROY LAWRENCE was not written to any terminal. FAILED on
  Entrance — Pin 685 is not on this panel.; Glass Door — Pin 685 is not on this panel."
- **What was done:** reads first; then the owner's go-ahead ("yes add him back and build the
  automatic handling"), and the fix below used on Troy as its first run.
  - Troy (#1713, company UM) was given his CPR 870894382 as Personnel ID on
    2026-11-03 12:30 UTC (ID card read by Ali Mohammed). The push then asked each panel to
    move user 685 to 870894382 (C3 `Panel::moveUser`), and each refused: no user 685.
  - Read both panels (users, under the queue lock): neither holds 685, 870894382, a "troy" or
    his card. Their roster entries for 685 were last seen 2026-09-27, while every other entry
    was refreshed today. The system still held LIVE links Entrance/Glass Door = 685.
  - Whole panels compared with the system's live links: Entrance 232 users / 80 links, Glass
    Door 231 / 80; linked but absent: **1 on each, Troy**. Nobody else.
  - Troy: 0 fingerprints stored, 0 active cards (his record has a card number), 9 punches,
    last 2026-08-27; nothing under 685 on the panels since 2026-09-27.
- **Root cause:** Troy was deleted from both panels outside the system (ZKAccess or the panel)
  between 2026-08-27 and 2026-09-27; nothing closed his links. A move needs the old user, so it
  can only fail; the right action is an add.
- **Fix:** `DeviceUserSyncService::renumberEmployee()`: when the in-place move fails and
  `goneFromTerminal()` finds two reads agree the old ID is not there (the terminal's user list
  now, and its roster entry not seen at the last roster read), the stale link closes ("Not on
  X any more (removed outside this system); added back as N") and the new ID is reserved; the
  push then ADDS the person, card and fingers restored from the system (rule 19). One read alone
  closes nothing (rule 10). Only models that move users in place (the C3 panels) take this
  path; the F18 re-adds anyway, so its path is untouched. Tests:
  `EmployeePropagationTest::test_a_person_gone_from_the_terminal_is_added_back_under_the_new_id`,
  `test_a_person_the_last_roster_read_still_saw_is_not_assumed_gone`.
  **Writes on the owner's go-ahead, 2026-11-03, under each panel's queue lock:** the normal
  push of Troy (`toEmployeeCode`) to Entrance, then Glass Door: "was no longer on … as user ID
  685 (removed outside this system), so is added back as 870894382 … Card #2854364 written."
  The panels hold no photo or birthday (C3 user fields: Pin, Name, CardNo, Password, Privilege,
  validity); his photo stays in the system.
- **Verified:** read back from both panels: user 870894382 "TROY LAWRENCE", card present, no
  fingers (a card user; none stored); links Entrance = Glass Door = 870894382.
- **Evidence:** the push result quoted above; panel reads 2026-11-03.
- **Status:** FIXED
- **Keywords:** is not on this panel, Pin 685, moveUser, renumber, stale link, removed outside
  the system, C3, TF1700, inBIO460, Troy, 870894382

### DC-038 — Suji cannot be moved to his CPR on the door panels: "Pin 711247579 is already used", a duplicate left by a merge

- **Date:** 2026-11-03
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** software → device
- **Symptom:** Owner, 2026-11-03: "I am trying to write to the entrance and glass door this
  employee 711247579 but it's failing saying already this cpr 711247579 in use". Log:
  `C3 panel operation failed … "Pin 711247579 is already used in 'user' on this panel."`
- **What was done:** read-only diagnosis first, then (owner: "yes fix suji") the fix below.
  - Suji had two records: #1644 "Suji", code 5 (user 5 on both panels and
    IT ROOM) and #1702 "suji", code 671. 2026-11-03 14:20 UTC Ali Mohammed read Suji's ID
    card into #1702 (name SUJI RAMANKUTTY, last NAIR, code 711247579), which moved #1702 on
    both panels from 671 to 711247579 (in place, C3). 14:21 he merged #1702 INTO #1644: the
    merge kept #1644's name and code (5), carried the photo and last name, and closed #1702's
    711247579 links ("superseded by the merge") but did not touch the panels. 14:28 the owner
    set #1644's name and code to SUJI RAMANKUTTY / 711247579; the push then asked each panel
    to move user 5 to 711247579, and each refused: user 711247579 (the old #1702) was still
    on it. The system's own pre-write check passed (711247579 had only ever been Suji's), so
    the panel was the first to see the clash, and its refusal carried no "Free this number"
    action.
  - IT ROOM: both of Suji's links closed 14:22 and 14:25 UTC, "Removed from device";
    the owner confirms that was intended (he was there for a test only).
  - **Writes, owner's go-ahead ("yes fix suji"), 2026-11-03, each under the device's queue
    lock:** per panel, Entrance then Glass Door, (1) `releaseUnlinkedNumber(device,
    '711247579', #1644, samePerson: true)`: the leftover record read off and kept in
    `storage/app/private/removed-records/` first, its fingers adopted (0) and punches credited
    (0), then deleted; (2) `EmployeeDevicePropagator::push(#1644, toEmployeeCode: true)`:
    user 5 moved in place to 711247579, card and fingers restored. Each answered "written as
    711247579". To undo: the snapshots in removed-records hold the deleted records.
- **Root cause:** a merge closes the folded record's terminal links but leaves its user on
  the terminals; here that user held the CPR the kept record was then given.
- **Fix:** the two writes above, for Suji. For next time (owner: "build the button"): library
  2.22.0 gives the C3 refusal a structured reason (`context()['reason'] = 'pin_in_use'`, with
  `pin`), `DeviceRefusalAdvice::numberInUse()` reads it, and `EmployeeDevicePropagator` turns it
  into the same `release_number` action the system's own check offers, so the red row shows
  "Same person" / "Remove it" (`TerminalFixes.jsx`). Never when another employee is linked to
  that number there. Test `tests/Feature/Devices/PanelNumberInUseTest.php`. The button appears
  once 2.22.0 is installed; until then the panel's refusal carries no reason and nothing
  changes. Gap still open: a merge leaves the folded record's users on the terminals.
- **Verified:** read back from both panels, 2026-11-03: user 711247579 "SUJI RAMANKUTTY" once
  on each, card present, fingers [3, 6]; no user 5; system links Entrance = Glass Door =
  711247579.
- **Evidence:** `storage/logs/laravel.log` 2026-11-03 14:28:38, 14:59:27; audit log of
  employees #1644 and #1702.
- **Status:** FIXED
- **Keywords:** already used in 'user' on this panel, Pin is already used, already in use,
  merge, duplicate, renumber, C3, TF1700, inBIO460, Suji, 711247579

### DC-037 — A new terminal: Import staff brought no fingerprints, and the first fingerprint read would not decode

- **Date:** 2026-11-02
- **Devices:** JJs (F18/ID, 87.237.196.6, ZMM210_TFT, Ver 6.60 Apr 26 2016, serial AIOR211760709)
- **Direction:** device → software
- **Symptom:** Owner, 2026-11-02, after adding JJs: "JJs has not had its roster read yet, so
  there is nothing to import"; then, after importing: "the import is done but it did not
  bring the staff fingerprints, why?"
- **What was done:** reads only; nothing written to JJs.
  - The first message is by design: Import staff works from a roster read, and the website
    has **no button to read a roster** (only `POST /api/devices/{id}/roster/read`, the
    `device:roster` command and the nightly 02:30 UTC job). Ran `php artisan device:roster 19`
    (read-only), 14:03 UTC: 157 users, ids 1–747, all digits, names decoded, 3 cards; 76 have
    punched on JJs, 62 in the last 60 days. The owner then pressed Import staff: 157
    employees created and linked.
  - Import staff does not read fingerprints, by design; the fingerprint copy is
    `sync_enrollment` (nightly, or per person: Employees → Read fingerprints to system).
    Queued `sync_enrollment` (command 19373, read-only): "157 mapped to employees, but this
    firmware's fingerprint table could not be decoded so counts are left unknown" (the
    decoder failing safe, rule 10).
  - `read_info` (19374): F18/ID, Ver 6.60 Apr 26 2016, ZMM210_TFT, the same model and firmware
    as Camelot, over the internet from the same /24. So not an unknown firmware.
  - `sync_enrollment` again (19375), minutes later, same session conditions: decoded, "157
    mapped to employees". 255 fingers for 149 people stored in the system; 8 have none.
  - **Production data, owner's request ("transfer the employees from the terminal JJs to the
    company JJ's"), 2026-11-02 ~14:20 UTC:** the 157 employees linked to JJs (all created by
    that import, none with a company, none on another terminal) set to company 22 "JJ'S", no
    department, through the model (audited; the free-text `department` became "JJ'S"). Saved
    first: `storage/app/jjs-move-to-company-22-before-2026-11-02.json`; to undo, set
    `company_id`/`department_id`/`department` back from it. Nothing on the terminal changed.
- **Root cause:** the fingerprint table came back misaligned once over the internet link,
  the transfer problem Camelot shows (DC-020, DC-036), and decoded on the next read. Not
  established why that read and not the next; Camelot's version comes back after hours and
  clears on restart, so JJs may develop the same pattern.
- **Fix:** none needed for the data: the second read stored everything. The two gaps, closed
  the same day (owner: "make the small change"): Devices → Import staff now reads the roster
  itself first (read-only) and queues the fingerprint/card copy (`SYNC_ENROLLMENT`) straight
  after it, so a new terminal needs nothing else (`DeviceCommandHandler::importStaff()`;
  tests `test_import_staff_on_a_new_terminal_reads_the_roster_and_queues_the_fingerprint_copy`,
  `test_import_staff_with_nobody_new_queues_no_fingerprint_copy`). Why the earlier terminals
  never hit it: their rosters were read by hand from the command line during setup
  (27 Sep, 11 Oct, 25 Oct); JJs was the first an operator added and imported alone.
  **2026-11-09 — the fix had missed the button.** Gems Main Office (#22, F18, 192.168.7.64)
  answered the same "has not had its roster read yet" (owner: "I told you to fix this
  before"). The fix lived in the QUEUED command (`IMPORT_EMPLOYEES` → `importStaff()`), but
  the Devices screen's button posts to `POST /devices/{id}/import-employees`, which still
  called `importFromDevice()` directly, with no roster read. Now that endpoint queues
  `IMPORT_EMPLOYEES` and the page waits for it and shows its result (as Clear punches does);
  a second press while one is under way returns the same command. Test
  `ImportStaffButtonTest`. Lesson: a fix to an action must be checked from the button the
  operator presses, not only from the code path the fix was written in.
- **Verified:** on JJs, 2026-11-02 ~14:10 UTC: 255 templates stored for 149 people.
- **Evidence:** commands 19373, 19374, 19375; `device:roster 19` output.
- **Status:** FIXED — watch the nightly reads of JJs over the next days; if they come back
  undecodable the way Camelot's do, it is DC-036's pattern on a second terminal.
- **Keywords:** has not had its roster read yet, nothing to import, Import staff, fingerprint
  table could not be decoded, counts are left unknown, sync_enrollment, new terminal, JJs,
  87.237.196.6

### DC-036 — No Camelot punch imported since 2026-10-22: every read undecodable or crashing, and a crash leaves the screen "importing" forever

- **Date:** 2026-10-29
- **Devices:** Camelot (F18/ID, 87.237.196.60)
- **Direction:** device → software
- **Symptom:** Owner, 2026-10-29 ~15:20 UTC: "I am trying full read from the camelot
  device, it took long time, why still importing loading".
- **What was done:** reads only on hardware; one hand correction of sync-run rows (below).
  - Command 13547 (`sync_attendance`, `{"full":true}`, 15:17:14 UTC) failed in 0.16 s.
    `storage/logs/device-2026-10-29.log`: the import's MERGE into `attendance_logs` was
    refused by SQL Server (`IMSSP … translating string … to UCS-2`) because the decoded
    rows carried `device_user_id` values such as `L`, `Fl!`, `ERMISSION`, `ption`, `]`
    with dates 1999-12-31 → 2000-03-15 and 2021-07-03: text from some other buffer read
    as punches (cf. DC-020). They passed the decoder's misalignment guard (2.14.0),
    which evidently only catches some shapes. Nothing was stored (the MERGE failed whole).
  - Then `ProcessDeviceCommand` → `DeviceCommand::markFailed()` could not save the
    exception, because its message holds those non-UTF-8 bytes
    (`JsonEncodingException: Malformed UTF-8` on the `error` cast; `laravel.log` line
    49294). The command was recorded as "job lost", and **sync run 471 was never closed:
    it stays `running` / `importing`, which is the endless spinner the owner saw.**
  - Every Camelot sync since 2026-10-23 is the same: runs 373, 380, 417, 424, 438, 466,
    471 stuck `running` (commands "job lost"); runs 387–459 `partial` with nearly every
    record undecodable (e.g. run 459, 2026-10-29 02:00: read 184, imported 0, 154
    undecodable and archived, 30 outside the range). **Last imported Camelot punch:
    2026-10-22 14:20:23 UTC.** Older stuck `running` runs on Camelot go back to run 217
    (2026-09-27).
  - The punches themselves are not lost: Camelot holds them (184 records at 02:00 UTC,
    growing since its wipe in DC-028), and the undecodable reads are archived raw in
    `attendance_raw_logs` (rule 11). **Camelot must not be wiped or cleared until they
    are recovered.**
  - **2026-10-29 ~15:35 UTC, production data (owner: "yes"):** the 15 Camelot sync runs
    stuck `running` (217, 222, 240, 272, 277, 289, 295, 335, 373, 380, 417, 424, 438, 466,
    471; each with its command already `failed`) set to `failed`, `finished_at` = their
    last update, progress cleared, message "This read crashed and was never closed; closed
    by hand on 2026-10-29 (casebook DC-036)". Rows saved first:
    `storage/app/dc-036-stuck-runs-before-2026-10-29.json` (14) and `…-b.json` (471). To
    undo, write those rows back. No punch, device or command row was touched.
  - Evidence for the decoder guard: every `device_user_id` stored from a ZKTeco standalone
    terminal (`attendance_logs`, `employee_device_maps`, `device_roster_entries`) is digits
    only; the only non-digit values are blanks from the C3 panels (Glass Door, Entrance),
    which have their own decoder.
  - **F18 re-confirmation (rule 15), read-only,** `tools/zkprobe/attendance-guard-check.php`
    (the scheduled sync's own read, installed decoder, then the new rule applied to what it
    decoded): IT ROOM (F18, 192.168.7.62) 11,624 records, 11,624 decoded, **0 rejected**; On
    The Road (F22) 8,535 / 0; Catering (UA300) 2,133 / 0. Good Wheels (F18/ID, internet
    link) failed twice (windowed transfer stalled; then connection timeout): unchecked,
    not evidence. Trace `traces-2026-10-29/attendance-guard-check-01.json`, `-02.json`.
  - **Owner's diagnosis, proven 2026-10-29 (owner ran both from the app):** "Camelot needs
    to be restarted before any read". Command 13573, full read 15:44 UTC: 199 read, **199
    undecodable** (2.21.0 archived them; no crash). Command 13585, restart 15:53 UTC, back
    after ~8 s. Command 13586, full read 15:54 UTC: 199 read, **0 undecodable, 171
    imported, 28 already known** (sync runs 472, 474). Same terminal, same records, ten
    minutes apart: the restart is the only difference. Camelot now has punches every day
    2026-10-22 → 2026-10-29 (newest 15:12 UTC), all attributed, no non-digit user id.
  - Fits the history: the DC-034 restart (2026-10-26 ~11:45) was followed by no read until
    2026-10-27 02:00, by which time reads were misaligned again (run 431: 115 of 138
    undecodable). So Camelot goes bad again within hours of a restart; how many is unknown.
  - **Recurrence, 2026-11-18** (owner: "the Camelot last attendance records is from 11/11/2026, why?"). Nothing
    imported since 2026-11-11 14:35 UTC. Every read since 2026-11-12 02:00 UTC (runs 825 → 1217) read all
    records (501 → 643, growing) and called nearly all undecodable; the bytes are not shifted punches (as
    DC-047) but another buffer (repeating 0x2C50xxxx words, like addresses). November's only good reads
    followed restarts: restart 11-10 08:56 UTC → good 11:53 and 11-11 02:00; restart 11-11 13:48 → good
    15:04; then nothing good. No restart since 11-11. Library 2.24.0 (DC-047) does not help: a different
    fault. Owner asked to restart then read; offered a per-terminal "restart before reading" setting.
- **Root cause:** a state inside Camelot (F18/ID, Ver 6.60 Apr 26 2016, over the internet)
  that makes its bulk reads come back misaligned, cleared by a restart and returning
  within hours. Why it builds up is not known. Two software faults made it worse: (1) the decoder's
  misalignment guard admits non-digit, control-byte user ids; (2) a failure whose message
  is not UTF-8 cannot be recorded, so its sync run is never closed. The device-side cause
  (why Camelot's reads come back misaligned again since 2026-10-23; the DC-034 restart was
  2026-10-26, so it predates that) is open — DC-002 / DC-020 / DC-028 are its cousins.
- **Fix:** the two software faults: library 2.21.0, `AttendanceCodec::decode40Byte()` refuses a
  non-digit user id (`AttendanceDecodeGuardTest`); `AttendanceSyncService::sync()` closes the
  run on any `Throwable`; `DeviceCommand::markFailed()` / `markSucceeded()` and the run's
  `error` go through `App\Support\Utf8::scrub()` (`SyncFailureClosesRunTest`). The
  device-side misalignment is not fixed.
- **Verified:** the software faults by tests; the guard on IT ROOM, the F22 and the UA300
  (above); on Camelot itself, a misaligned read after the release archived 199 records
  without crashing (command 13573). The workaround on Camelot: restart then read (13585,
  13586).
- **Evidence:** commands 13547, 13039; sync runs 217–471; `storage/logs/device-2026-10-29.log`
  line 10; `storage/logs/laravel.log` line 49294; traces above.
- **Status:** WORKAROUND — restart Camelot, then read. Open, owner to decide: should the
  system restart Camelot automatically before its scheduled reads (a per-device setting,
  not per model, rule 15), and how soon after a restart its reads go bad (the 02:00 and
  07:00 UTC reads of 2026-10-30 will show it without a restart).
- **Keywords:** Malformed UTF-8 characters, JsonEncodingException, IMSSP, UCS-2, job
  processing this command was lost, importing, stuck running, undecodable, misaligned,
  ERMISSION, full read, sync_attendance

### DC-035 — IT ROOM's door does not lock: open to anyone

- **Date:** 2026-10-27
- **Devices:** IT ROOM (F18/ID, 192.168.7.62, Ver 6.60 Apr 26 2016, ZMM210_TFT)
- **Direction:** device → software (the door hardware; what the software did is checked)
- **Symptom:** Owner: "our IT room does not lock, it is always open, anyone can enter".
- **What was done:** read-only so far.
  - Casebook searched for door, lock and relay: nothing before.
  - The app has never written a door or lock setting: `access.relay` and the other
    `access.*` capabilities are UNKNOWN/not implemented on every model.
  - Everything sent to IT ROOM since 2026-10-26 00:00 UTC: clock sets (02:00, 07:00 daily),
    punch reads, roster reads, and ONE restart from the new Devices → Restart terminal button,
    command 8985, 2026-10-26 12:58 UTC (15:58 local), back after 8 s. The restart is the only
    new action, so the first question is whether the door stopped locking before or after it.
  - Owner: it started after that restart; the lock does not click on a valid punch.
  - Read-only probe `tools/zkprobe/door-options.php` (CMD_OPTIONS_RRQ 11 per name, queue lock
    held), IT ROOM with Camelot and Good Wheels as controls, trace
    `traces-2026-10-27/door-options-01.json`. **All three identical:** `~LockFunOn=15`,
    `LockOn=10`, `DoorSensorTimeout=30`, `MasterState=0`, `SRBOn=0`, `WiegandFmt=Wiegand26`.
    The restart did not change a lock or door setting. Names this firmware does not have
    (LockDelay, DoorSensorMode, NormalOpenTZ, …) answer **4999 "Read error"** on all three:
    that is how ZMM210 firmware says "no such option" (a ReplyCode finding).
  - First theory (ruled out below): the lock is not powered (a fail-safe magnetic lock is free without power,
    and a valid punch then has nothing to release, so no click). Owner to check the lock's LED
    and power supply. A second restart is the other cheap test, after the power check.
- **Root cause:** physical — on the lock side (relay, wiring or the lock), not the terminal: the F18 kept
  registering every exit-button press throughout (operation log below), its settings matched the working
  F18s, and two restarts changed nothing.
- **Fix:** physical repair at the door, reported fixed by the owner on 2026-11-18 (what exactly was done:
  owner to add — electrician / installer).
- **Verified:** owner at the door, 2026-11-18: the lock works again. The operation log (read-only,
  `tools/zkprobe/oplog-read.php 15 --stride=16`, trace `traces-2026-11-18/oplog-read-01.json`) shows the
  terminal registered exit-button presses (code 3, type 53) all through the fault — ~1,070 since set-up,
  the last 2026-11-16 15:44 — and alarms (type 55) after each start-up; never a door-sensor event (type 54):
  IT ROOM has no door sensor wired. No press logged on 2026-11-17/18 yet, so the log does not itself show
  the repair.
- **Evidence:** device_commands for device 15 since 2026-10-26.
  - Owner, at the door: the lock's LED is on and its power supply looks fine; the F18 outside
    flashes green slowly (normal standby); there is an exit button inside. **Test: with the
    door closed and no finger, the handle opens it** (before, a finger was needed).
  - Second restart from the Devices button, owner, 2026-10-27 13:40 UTC (command 10505): the door still opens without a
    finger. So neither the terminal's settings nor its state after a reboot is the cause; the
    timing (after the 2026-10-26 restart) is most likely a coincidence.
  - Remaining, physical, for an electrician or the installer: whether the exit button or a
    valid finger makes the lock click at all; a manual hold-open switch on the lock; the
    NO/NC/COM wiring at the F18 (power off first).
  - `tools/zkprobe/door-state.php` (CMD_DOORSTATE_RRQ 75, from pyzk, read-only): IT ROOM,
    Camelot and Good Wheels all answer `01` (`traces-2026-10-27/door-state-01.json`). Polled
    IT ROOM once a second for 40 s while the owner pressed the exit button, opened the door and
    pressed the lock: `01` throughout (`door-state-poll-01.json`). So 75 does NOT reflect the
    door or the relay on this firmware; dead end, no conclusion drawn from it.
  - Owner: **the exit button makes no click either.** Nothing makes the lock click.
  - Realtime listen (REG_EVENT 0xFFFF, 45 s, `f18-card-event-01.json` in today's folder) while
    the owner pressed the exit button: no push at all. Not conclusive without a control (a
    valid finger, which always pushes, in the same run); not yet run.
  - Owner moved on to other work; the fix is physical (the F18's NO/NC/COM and exit-button
    terminals, or the lock).
- **Status:** FIXED — physical repair (owner, 2026-11-18). Earlier status for context: software ruled out (settings identical to the working F18s; a second
  restart, command 10505 at 13:40 UTC, changed nothing; no lock click from finger or exit
  button). An electrician or the installer to check the F18's lock and exit-button wiring and
  the lock itself. Until then the IT ROOM door does not lock.
- **Keywords:** door, lock, relay, unlock, access, door stays open, IT ROOM, restart, magnetic lock

### DC-034 — Every new user pushed to Camelot is refused: reply 4995, "Error inserting database", always at uid 17

- **Date:** 2026-10-25 to 2026-10-26
- **Devices:** Camelot (F18/ID, 87.237.196.60, Ver 6.60 Apr 26 2016, ZMM210_TFT)
- **Direction:** software → device
- **Symptom:** Owner: "every time I push to Camelot I get: Test User was not written to any
  terminal. FAILED on Camelot — Device rejected the user write (UNKNOWN(4995))."
- **What was done:** read-only so far.
  - laravel.log: eight refusals, 2026-10-25 11:33 to 2026-10-26 11:24 UTC, all `uid 17`:
    RAGESH 870156500 four times, Test User 981122445 four times. Not one person's problem.
  - The vendor dictionary (`draft/extracted/Languages/language_en-US.xml`, ZKAccess 3.5.5)
    names it: **-4995 = "Error inserting database"** (-4994, seen on Camelot 2026-09-24, is
    "Error updating database"). The library reports it as `UNKNOWN(4995)`.
  - User table read (queue lock held): 14 users at uids 1, 2, 4-11, 13-16 (Gretchen, Firoj,
    Winnie and Monir re-added since DC-029/DC-030). So the next uid is 17. Neither
    870156500 nor 981122445 is on it.
  - `GET_FREE_SIZES` (`tools/zkprobe/free-sizes.php`, trace
    `traces-2026-10-26/camelot-user-insert-12-01.json`): users 14, fingers 22, records
    119, user capacity 5,000. No hidden record, not full.
  - Template table: 22 templates, every one at a uid that holds a user. No orphans.
  - DC-029 (2026-10-22): Camelot refused writes it ACKed until a power cycle on site,
    after which writes worked. Same unit, same kind of refusal. The owner says the same
    happened before and an on-site restart fixed pushing then too.
  - **First remote RESTART on any terminal here**, owner's go-ahead, 2026-10-26 11:33 UTC
    (`tools/zkprobe/restart.php`, queue lock held, trace `traces-2026-10-26/restart-01.json`):
    `RESTART` (1004) → `ACK_OK`; not answering from +2 s; answering again at **+25 s**.
    Before and after identical: firmware, serial, 14 users (max uid 16), 22 fingers, 119
    records, capacities. **Unfamiliar:** the clock was 7 s fast before and 2 s slow after,
    so it lost ~9 s across the reboot (it appears to stop while restarting). Harmless; the
    daily clock job corrects it.
  - After the restart the owner pushed Test User and RAGESH from the browser, then edited
    and saved both: no error. Read back (queue lock held): 16 users; Test User at **uid
    17**, card 2857525, finger 0; RAGESH at uid 18, card 7459039 (his Camelot card),
    fingers 3, 6; both equal to the system's copies, links in_sync. No 4995 since.
- **Root cause:** a stuck state inside Camelot that refuses every user INSERT ("Error
  inserting database") while its data is consistent (counts, capacity and templates all
  normal). Not the uid: the refused uid 17 took Test User once restarted. What puts the
  unit in that state is not known; it has now happened at least three times (2026-09-24
  as 4994, 2026-10-22 DC-029, 2026-10-25 here), always on this unit, which is reached
  over the internet.
- **Fix:** none to the software. A REMOTE restart clears it, as the on-site power cycle
  did in DC-029, so nobody has to go to Camelot: `tools/zkprobe/restart.php 12` (owner's
  go-ahead each time, rule 16). Lesson: when Camelot refuses writes with 4994/4995 and its
  reads look normal, restart it remotely, then retry.
- **Verified:** on Camelot, 2026-10-26 ~11:45 UTC, both users read back as above.
- **Evidence:** laravel.log WARNINGs "Device rejected the user write (UNKNOWN(4995))"
  (context uid 17); traces-2026-10-26/camelot-user-insert-12-01.json.
- **Status:** FIXED — remote restart, then both pushes worked and read back. Follow-ups done
  the same day at the owner's request: library 2.20.0 names these replies in ZKTeco's words
  ("4995 Error inserting database") and confirms `device.restart` on the F18; the app has
  Devices → Restart terminal (`DeviceRestartService`, done only when the terminal has gone
  away and answers again), and a 4994/4995 refusal now says to restart and retry.
  Then the owner restarted IT ROOM from the new button, 12:58 UTC: back after about 8 s
  (command 8985), "working fine".
- **Keywords:** Camelot, 4995, Error inserting database, UNKNOWN(4995), user write rejected, push failed, uid 17, restart, power cycle

### DC-033 — Scan card for Test User on IT ROOM returns no card number ("9811" or 0xFFFFFFFF)

- **Date:** 2026-10-26
- **Devices:** IT ROOM (F18/ID, 192.168.7.62, Ver 6.60 Apr 26 2016, ZMM210_TFT)
- **Direction:** device → software
- **Symptom:** Owner: scanning a card for the test user on IT ROOM "is not reading the card".
- **What was done:** read-only so far.
  - enrollment_sessions 51 (09:45 UTC) and 52 (09:46): both failed safely, nothing
    saved, Test User (#1827, 981122445) keeps card 2857525. 51 returned `0x31313839`,
    ASCII "9811", the first four characters of his own user ID; 52 returned `0xFFFFFFFF`.
  - The same problem as `card.enroll` in `docs/device-capabilities.md` (2026-09-23): the
    capture takes the first realtime push of 4+ bytes as the card. Those are verify
    pushes: the terminal reporting WHO it identified (his PIN text, so 51 was very likely
    his own registered card) or ffffffff for "unidentified" (52, likely an unregistered
    card). Neither carries the card number. The safety net (`isNotACard()`) refused both.
  - Owner: typing the number works; Scan card does not. They cleared Test User's card on
    IT ROOM at 09:46:14 UTC on purpose to reproduce (access_cards "Cleared from the
    terminal"). So scan 51 (09:45) saw his card REGISTERED ("9811" = his PIN text in the
    push); 52 and later saw it unregistered.
  - Read-only probe `tools/zkprobe/f18-card-event.php`, first run, 2026-10-26 ~09:53 UTC,
    holding IT ROOM's queue lock, owner tapping card 2857525 three times
    (`traces-2026-10-26/f18-card-event-01.json`, reconstructed from the console: the run
    could not write it because a branch switch had recreated the folder root-owned).
    Subscribed `REG_EVENT EF_ALL` = 0xFFFF, which includes every bit an SDK source gives
    for OnHIDNum (1<<10, 1<<11, 4096). Three pushes, all `cmd 500`, event `0x0080`
    (EF_VERIFY), payload `ffffffff01` ("unidentified"). **No push carried the card number.**
  - Library `EnrollmentService::captureCard()` (read): REG_EVENT EF_ALL, START_ENROLL with
    slot 11 (a guess, "card is commonly 11") + START_VERIFY, then the FIRST push of 4+ bytes
    is taken as the card and written with `writeUser()`, no read-back. On the F18 that first
    push is always EF_VERIFY, so the method cannot work there. The app's safety net catches
    it and restores the previous card.
  - Research (rule 17): adrobinoga/zk-protocol lists OnHIDNum as "Todo"; the SDK manual's
    real-time section could not be read. Not settled whether any F18 setting enables it.
  - Write test with the owner's go-ahead, `tools/zkprobe/f18-card-enroll-mode.php` (Test
    User only, queue lock held; captureCard()'s sequence minus its writeUser(); record read
    before, after and after 5 s), owner tapping 2857525, traces
    `traces-2026-10-26/f18-card-enroll-mode-01..03.json`:
    - 01, 02 (with START_VERIFY, as captureCard() sends it): START_ENROLL slot 11 ACK_OK.
      Screen: **"Verify: Badge, Badge number 2857525, Failed to verify, User ID:"**. One push,
      EF_VERIFY `ffffffff01`. Record unchanged, no card. (01 was interrupted by the owner's
      phone; 02 is the clean run.)
    - 03 (`--no-verify`, one variable changed): START_ENROLL slot 11 ACK_OK, but **no enrol
      screen at all**; the tap gave the same push; record unchanged.
  - So the terminal READS the card (it displays the number) but neither pushes the number
    nor stores it in any mode we can start remotely. The first push in 01/02 at 29.3 s both
    times looked like a timeout; 03's at 61 s says it was the tap.
- **Root cause:** on this F18 firmware (Ver 6.60 Apr 26 2016, ZMM210_TFT) no realtime push
  carries a tapped card's number (EF_ALL), and START_ENROLL slot 11 starts no card enrolment
  (ACKed, nothing on screen, nothing stored). `captureCard()` assumed both. Card scanning
  from the system is not possible on it; typing the number is (card.write CONFIRMED).
- **Fix:** owner's choice, 2026-10-26: hide Scan card on the F18 rather than build an
  "enrol at the terminal, the system reads it back" flow. Library 2.19.0 sets `card.enroll`
  NOT_IMPLEMENTED in the F18 set (`CapabilitySet::defaults()`; F18 only, as the finding is
  the F18's; F22, UA300, unknown models and C3 panels already had it off). The enrol dialog
  hides Scan and says "Type the number printed on the card."; the server refuses a scan
  (`DeviceEnrollmentController`, `EnrollmentOrchestratorService`). Test:
  `TerminalModelTest::test_the_f18_does_not_offer_card_scanning`.
- **Verified:** after installing 2.19.0, IT ROOM, Camelot and Good Wheels report
  `card.enroll` not usable (see the commit).
- **Evidence:** enrollment_sessions 51, 52; access_cards for employee 1827; traces-2026-10-26/f18-card-event-01.json, f18-card-enroll-mode-01..03.json.
- **Status:** FIXED — Scan card hidden on the F18. Test User has no card on IT ROOM (cleared by
  the owner at 09:46 to reproduce); typing 2857525 restores it.
- **Keywords:** scan card, card enroll, not reading the card, 0xFFFFFFFF, 4294967295, 9811, 0x31313839, realtime event, EF_VERIFY, OnHIDNum, IT ROOM, F18

### DC-032 — Catering missing from an employee's Access levels; it is a UA300, a model with no write proven

- **Date:** 2026-10-25 to 2026-10-26
- **Devices:** Catering (UA300/ID, 192.168.7.120, Ver 6.60 May 14 2018, ZMM200_TFT)
- **Direction:** software → device
- **Symptom:** Owner: editing an employee, the Access levels tab lists no Catering under
  terminals.
- **What was done:** read-only investigation, then identification; no write to the terminal.
  - The list is `writableTargets()` in `DeviceTargets.jsx`: active terminals whose
    `user.write` is supported. Catering's row had no model, so it ran on `GenericTerminal`
    (every write UNKNOWN), and was hidden by design (rule 9, rule 21.2).
  - 2026-10-25 read-only `device.info`: UA300/ID, serial CEG9194260020, MAC
    00:17:61:11:bd:84. Clock 95 s slow; no clock set had ever run on it.
  - 2026-10-25 13:19 UTC the owner set the row's model to "F18" in the browser (audit_logs
    18570). Catering then appeared in Access levels with every F18 write. **Correction
    (2026-10-26 08:3x UTC): writes DID run in that window.** A first check looked only at
    queued `device_commands` and missed them; the employee form writes in the request.
    audit_logs show the owner merging the imported Catering employees into their CPR
    records, 2026-10-25 13:14 to 14:13 and 2026-10-26 06:55 to 07:08 UTC. Each move ran the
    F18 method on the UA300: re-add under the CPR ID, fingers written (`slots_written`),
    old ID deleted, each read back in the app. Then 07:26 to 07:32 the owner resigned
    Arich, Jahid, Jairus, Sunitha and Riza; the first four were removed from Catering
    (maps closed "Removed from device"). The nightly clock job ran: 02:00 UTC ACKed, but the
    read-back showed the old time and the command failed (8302); 07:00 already right (8623).
    So the UA300 applies the clock later than the read-back, unlike the F18 (dead end: the
    F18's method is NOT the UA300's).
  - 2026-10-26, owner's go-ahead for steps 1-3: research (nothing UA300- or
    ZMM200-specific in pyzk, pyzatt, php-zkteco); the row set to `UA300/ID` with
    firmware, serial and platform at 07:45 UTC (was "F18"); library 2.17.0 adds
    `Model\UA300` (reads confirmed, no write); the app pins it in
    `DeviceModelMethodologyTest`.
  - 2026-10-26 08:19 UTC, the write test with the owner's go-ahead
    (`tools/zkprobe/ua300-write.php`, trace `traces-2026-10-26/ua300-write-01.json`,
    reconstructed from the console because the run could not write it; the folder is
    now created for www-data). The queue's per-device lock was held for the run. Roster
    saved first to `storage/app/private/removed-records/catering-roster-before-ua300-write-20261026-081950.json.gz`.
    Test User (#1827) as 981122445: add ✓, rename ✓, card ✓, fingerprint slot 0 written
    and read back byte-identical (1,444 bytes) ✓, delete ✓ (user and finger gone), every
    other user, card and finger unchanged ✓ (digest e501a7ca… before and after). Clock:
    refused by the library's own guard (UNKNOWN); not re-run, because the clock was already
    right and making it wrong would mis-stamp punches. Use `--clock-only` once it drifts
    30 s or more.
  - The "before" read held **16** users, not the 21 of 02:30 UTC: the owner's moves and
    removals above, not the test.
  - **Riza Teodosio (870876872). First read WRONG, corrected 08:58 UTC:** moved at 07:02
    with finger 6 written and read back; resigned at 07:30; her removal at 07:31 logged a
    timeout on CONNECT (laravel.log WARNING, command 1000) and her link stayed open. I
    then reported her "on Catering with no finger and no card". That came from her open
    LINK in the app, not the terminal: the 08:19 roster had no 870876872. The owner's
    retry at 08:58 got a 502, "User 870876872 is not on the device"; a fresh read
    confirmed she is not there (nor as 4). So the 07:31 delete reached the terminal, and
    only the step after it failed. Nothing was lost; her finger and card are in the
    system. Dead end worth keeping: an open map is not evidence of a record on the
    terminal (rule 10).
  - Fingers on the terminal vs the system for the 16: every stored finger present except
    Riza's. Cards: 10 match; Ragesh holds a different card per terminal (expected); Riza
    none. Only one punch under a new ID since the moves (Shahad, by card), so no finger
    written by the system has yet been seen to match at the terminal.
  - The 502: `removeEmployee()` sent a delete for a user the terminal no longer held, and
    `UserService::delete()` threw. **Fixed:** when the save-first read and a second read
    agree the record is absent, it sends no delete, closes the link ("Not on the device
    when removed") and says so. Test:
    `FingerprintPushTest::test_removing_someone_already_off_the_terminal_closes_the_link`.
    750 tests pass.
- **Root cause:** a new model with no file of its own. The app correctly offers no write
  until one has run on that model; the first attempt to work around it (labelling it F18)
  would have offered unproven writes.
- **Fix:** library 2.17.0 (`Model\UA300`, reads) and 2.18.0 (from the write test:
  `user.write` C; `user.delete`, `card.write`, `template.upload` I; the rest U). The
  assistant's commit/tag/push of 2.18.0 was refused by its permission classifier; the
  owner ran it, and it was installed the same day. **2.18.1** (owner committed and tagged it;
  installed the same day) corrects 2.18.0's Riza reasoning and sets `user.delete` C; pin
  `c c c u c i u c i u i u u u`. Pin `standalone:UA300` updated in
  `DeviceModelMethodologyTest`; `docs/device-models.md` UA300 table. The owner reports the
  two days of real use under the F18 label (moves, merges, resignations) "all working
  fine", which the audit and the terminal read agree with except for Riza.
- **Verified:** reads only: Catering resolves to `UA300` in production; `user.write` is
  unsupported, so Access levels correctly omits it; the clock is right (drift 1 s at 07:44 UTC).
- **Evidence:** audit_logs 18570 (model → F18); device_commands 8302, 8623, 3918, 5391,
  6864, 8340; library v2.17.0.
- **Status:** FIXED — Catering is in Access levels on its own UA300 profile (2.18.1), and the owner's
  save of Riza at 09:09 UTC closed her link ("Not on the device when removed"), her finger kept.
  Follow-ups, not this problem: card and fingerprint writes to C once a system-written finger
  matches at the terminal; the clock write with `--clock-only` after 30 s of drift.
- **Keywords:** Catering, UA300, ZMM200, access levels, terminal missing, writableTargets, user.write, generic terminal, model F18 mislabel, clock applied late

### DC-031 — Catering's workers show 0 punches on Employees while the terminal and the system both hold 2,112

- **Date:** 2026-10-25
- **Devices:** Catering (model not recorded on the device row, 192.168.7.120)
- **Direction:** device → software
- **Symptom:** Owner: the Catering workers imported from the terminal "have 0 punches near
  their name" on Employees, while Devices shows Catering with 2,112 device and 2,112 system
  punches.
- **What was done:** read-only so far.
  - 2,111 of Catering's 2,112 `attendance_logs` rows have `employee_id` NULL. Only one is
    attributed: Shahad (user 119), punched 08:00 and imported 09:22 on 2026-10-25.
  - Timeline: the device row was created and its punches read on 2026-10-22 07:51, BEFORE
    any link existed. The 21 `employee_device_maps` rows (users imported from the
    terminal, all open-ended: `valid_from`/`valid_to` NULL) were created 2026-10-25 08:54.
    A punch is attributed at import time, so everything read before 08:54 stayed
    unattributed.
  - Nothing re-links history after a user import. `attendance:reattribute` exists for
    exactly this, but no code calls it; it is only suggested in console output
    (`StaffImport`, `EmployeesMerge`, `ResetDeviceIdentity`).
  - `attendance:reattribute 17 --dry-run`: **673 newly attributed, 0 cleared, 1,438 still
    unmatched.** By person: Essam 602 → 174, youssef 732 → 155, Sunitha 19 → 124 (some
    dated 2000-02, the terminal clock was wrong then), Akhil 701 → 118, Shahad 119 → 57,
    Jimmely 15 → 19, Joanne 472 → 19, Ragesh 261 → 3, Mintesnot 215 → 2, Jahid 109 → 1,
    Arich 111 → 1. The 10 others have no punches on the terminal.
  - The 1,438 unmatched are under 22 user IDs nobody is linked to, people no longer on the
    terminal: 702 (481, until 2025-10-08), 59 (128), 205 (124), 123 (119), 25 (117),
    719 (101), 112 (93), 3 (85), 28 (65), 61 (46) and smaller. They stay unattributed until
    the owner says who they were (rule 10).
  - Owner said yes. 12:44 UTC: saved every Catering punch's attribution to
    `storage/app/private/removed-records/catering-attribution-before-reattribute-20261025-124431.json.gz`
    (undo = set `employee_id` back from it), then `attendance:reattribute 17`: 673 newly
    attributed, 0 cleared, 1,438 unmatched, exactly as the dry run said.
  - Dead end found while writing the test: when a PIN had a closed earlier window and is
    then claimed open-ended, BOTH windows cover the earlier punches, and all three
    attribution paths (bulk sync, `attendance:reattribute`, realtime `inForceAt`) took
    whichever row the database returned first. The new test failed by giving a leaver's
    2024 punch to the new holder.
- **Root cause:** a punch's employee is decided once, at import, from the links in force
  then. Catering's punches were read before its users were imported and linked, and the
  import did not re-link stored punches. Secondary: no tie-break between overlapping
  windows.
- **Fix:** `App\Services\Attendance\PunchAttribution` holds the one definition (windows,
  precedence, relink). `DeviceAdoptionService::claim()` re-links that PIN's stored punches,
  so "Import from device" and a single claim both bring the history, and both messages say
  how many punches became the person's. `attendance:reattribute` and the bulk sync
  (`AttendanceSyncService`) now use the same class. Precedence: a closed window wins over
  an open-ended one, then the later start; `EmployeeDeviceMap::scopeByPrecedence()` gives
  the realtime query the same order. The re-link also moves `updated_at`, so open
  Attendance screens refresh (rule 18). Tests (`DeviceIdentityGuardTest`, 3): a claim
  links only that PIN on that device, a leaver's punches stay theirs, and the import links
  and reports. 748 pass. Docs: `attendance-sync-flow.md`.
- **Verified:** on production data, Catering's workers now carry their punches (Essam 174,
  youssef 155, Sunitha 124, Akhil 118, Shahad 58, ...). A dry run of the new precedence over
  every terminal changed nothing (0 attributed, 0 cleared on all seven). The shared sync
  path was re-confirmed on the F18 (rule 15): an IT ROOM sync, command 7504, imported 15
  new punches, all attributed, with unmatched unchanged at 3,400.
- **Evidence:** attendance_logs and employee_device_maps for device 17; the backup above;
  device_commands 7504.
- **Status:** FIXED. The 1,438 punches under 22 user IDs no longer on the terminal stay
  unattributed until the owner says who those people were. Catering's model is not
  recorded on its device row, so it runs with the cautious generic capabilities (rule 21);
  identify it (`device.info`, read-only).
- **Keywords:** 0 punches, unattributed, employee_id null, punches before users, user import, reattribute, Catering, history not linked

### DC-030 — A person linked to a terminal but no longer on it could not be pushed, moved or removed — every path said "not found"

- **Date:** 2026-10-22
- **Devices:** Camelot (F18/ID, 87.237.196.60)
- **Direction:** software → device
- **Symptom:** Owner: pushing Gretchen Grace Gan Kaptan (Device User ID 6) "says failed,
  Gretchen is not found on Camelot".
- **What was done:** read-only, then a code change.
  - Her Camelot link is user 6, `reconciliation_status` missing_on_device (nightly roster
    read): Camelot's 2026-10-21 wipe removed her and the link stayed live. 13 such links on
    Camelot (DC-029). Her Personnel ID is 841021481, so every push tried the F18 move
    (`moveByReadding`), which needs the record and threw "was not found"; a removal
    would fail the same way (DELETE of a user who is not there) — no screen path out.
- **Root cause:** `moveByReadding()` treated "not on the terminal" as an error, though there
  is nothing to save or delete and the system holds the person's copies.
- **Fix:** `DeviceUserSyncService::moveByReadding()` — when the record is not on the terminal
  AND the link is already missing_on_device (two reads agree), close the old link and add
  the person under the new ID with `pushEmployee()` (stored card and fingers written back,
  read back). One read only → refused with a clearer message. Tests:
  `EmployeePropagationTest` (2). `docs/device-models.md` F18 row.
- **Verified:** — (the owner's push of Gretchen on Camelot, next)
- **Evidence:** employee_device_maps for employee 1778, device 12.
- **Status:** OPEN — until Gretchen's push succeeds and reads back on Camelot.
- **Keywords:** not found on Camelot, read the terminal's users first, missing_on_device, stale link, wiped terminal, moveByReadding, re-add, push failed

### DC-029 — A delete-by-code half-ran on Camelot: fingers gone, records kept, and the record now drops new fingers

- **Date:** 2026-10-22
- **Devices:** Camelot (F18/ID, 87.237.196.60)
- **Direction:** software → device
- **Symptom:** Owner: "by mistake I deleted 2 users just now in Camelot, through Postman
  — can you get them back".
- **What was done:** read-only investigation, two database/terminal recoveries.
  - `DELETE …/by-code/{code}` at 10:47 (Charmae Darbin Quijano, #1771, user 930326288)
    and 10:49 UTC (Monir Khandakar, #1767, user 230): each deactivated and queued
    `remove_user` (commands 2946, 2947). `removeEmployee()` saved their credentials,
    sent DELETE_USER, and the read-back found the record STILL there —
    `VerificationException` "accepted the delete … but the record is still there".
    Writing that failure to `storage/logs/device-2026-10-22.log` then threw
    "Permission denied": the file had been created by a diagnostic script run as root
    that morning, so the www-data worker could not append — the commands ended "job
    lost" instead of failed cleanly. The employee delete never ran (it needs a
    confirmed removal).
  - Read-only: both still on Camelot, links intact, punches intact (1,382 / 2,653),
    stored copies intact (1 / 4 slots) — but **no fingers on the terminal** for these two
    (the other 9 users keep theirs).
  - Reactivated both (`is_active` true, through the model, audited 10:55:47 UTC).
  - Fixed: every root-owned file under storage/ and bootstrap/cache chown'ed to www-data.
  - Tried: `FingerprintPusher::push` of their stored copies onto Camelot — ACKed, read
    back with none kept ("accepted fingerprint slot(s) … but did not keep any"). Nothing
    overwritten (add-only).
  - Owner: "re-add Charmae and Monir from the system". 11:5x UTC, per person: read →
    `removeEmployee()` → check gone → `pushEmployee()`. Both REMOVES refused again the
    same way (ACKed, record still there on read-back) — stopped for each before any
    re-add; nothing changed on the terminal.
  - Read-only, raw user table: 11 records, NO duplicate user ids (Charmae uid 3, Monir
    uid 11); every other uid holds templates, uids 3 and 11 none. Dead end: the
    "two records with one number" explanation is ruled out.
  - Stopped remote attempts on a live terminal (rule 16). The firmware's own message
    suggests a power cycle.
  - Owner power-cycled Camelot on site (back at 14:13 UTC, same address, clock right,
    11 users). Retry at ~14:15 UTC: both REMOVES now worked and read back gone. The
    re-add then refused — "has no identity on Camelot": the script called
    `pushEmployee()` without `claim()` after the removal closed the link (a script
    mistake, not the terminal). Both were off Camelot for ~2 minutes; then `claim()` +
    `pushEmployee()`: **Charmae 930326288 finger 6, Monir 230 fingers 3, 5, 6, 7 —
    written from the system copies and read back.**
  - Found while there: 13 employees still LINKED to Camelot are not on the terminal
    (its 2026-10-21 wipe) — including Winnie Khandakar (link 900177098, the DC-026-style
    mix-up; she is not on Camelot at all) and Firoj, both punching there until
    2026-10-21. Owner to decide re-adding them / closing the other links.
- **Root cause:** Camelot executed DELETE_USER only partly — templates removed, user
  record kept — and the remaining record will not take templates. Firmware state on this
  unit after a partial delete over the internet link; cause inside the terminal not
  known. Separately: diagnostics run as root left a root-owned log file that the worker
  could not write.
- **Fix:** none to the software. A power cycle of Camelot cleared the stuck state; the
  two were then removed and re-added from the system with their stored fingers. Lesson:
  on this unit, a delete ACKed but not done is a terminal state a restart clears —
  restart before retrying writes.
- **Verified:** Camelot read back 14:16 UTC: Charmae [6], Monir [3, 5, 6, 7], 11 users.
- **Evidence:** commands 2946, 2947; laravel.log 10:47:06, 10:49:48 UTC; audit 10:55:47.
- **Status:** FIXED — both active, on Camelot with their fingers.
- **Keywords:** delete by code, accepted the delete but the record is still there, VerificationException, job lost, Permission denied, device log, root-owned, fingers dropped, did not keep any of them, Camelot

### DC-028 — Camelot wiped outside the system; its June–October 2026 attendance exists only as undecodable raw bytes

- **Date:** 2026-10-22
- **Devices:** Camelot (F18/ID, 87.237.196.60)
- **Direction:** device → software
- **Symptom:** Owner, 2026-10-22: Camelot "was having a problem for 2 days and we wiped
  the device yesterday", and asked to put its punches back to see what exists and what
  not. The owner's partner wiped it from outside this system; no backup was taken.
- **What was done:** read-only, no hardware touched, no data changed.
  - The terminal held 42,423 punches at 2026-10-21 14:20 UTC and 0 at 16:34 UTC (health
    check counts); users went 24 → 11. This system's own wipe (command 1894, 16:12) and
    clear (1884, 16:04) never ran — "busy", "job lost". Nothing was sent by them.
  - The system's newest REAL Camelot punch before the wipe is **2026-06-04 07:44 UTC**.
    Nothing is stored for 2026-06-05 → 2026-10-20 apart from 87 in June and the 1,497
    misaligned future-dated rows of DC-020. For ~4½ months every read came back mostly
    misaligned (DC-020), so the attendance lived only on the terminal, which is now
    empty.
  - What survives: the raw 40-byte records of every undecodable read, archived before
    parsing (rule 11) — sync runs 255 (2026-10-18, 30,720 rows), 263 (10-19, 14,108),
    283 (10-20, 39,520 of 42,388 read), 310 (10-21 07:00, 29,305). DC-020 showed the
    misalignment shifts records by whole fragments rather than destroying them.
  - Not archived: records that DID decode but fell outside a range read's dates
    (e.g. 2,868 in run 283) — left alone by design, so not stored anywhere.
  - **Rebuild, read-only, offline** (scratch script; nothing written): each run's raw
    rows (hex of 40 bytes) joined in id order into one stream, then scanned for valid
    40-byte records (digit user id, timestamp 2015 → 2026-10-21, 8 zero padding bytes),
    re-syncing a byte at a time where none starts. The first sample showed the record
    starting 4 bytes into the row; across the reads, records start at offsets 28, 20,
    32, 4 and 16 — a few fixed shifts, not random damage.
    - Run 283 alone: 39,518 of 39,520 rows rebuilt (44 bytes skipped); **33,684 match
      stored punches exactly** on user and time — the rebuild reproduces real records.
    - Runs 255 + 263 + 283 + 310: 100,129 rebuilt, **39,362 distinct**, 34,592 already
      stored, **4,770 not in the system**, of which **2,591 dated June–October 2026**
      (June 558, July 543, August 522, September 587, October 444); 44 user ids, 31 of
      them ever mapped to an employee on Camelot. Newest rebuilt: 2026-10-21 01:45
      office time.
    - Not recoverable from the archive: punches after 2026-10-21 01:45 office time until
      the wipe, and ~3,000 of the 42,423 records the terminal held (records a range read
      decoded but skipped as outside its dates are not stored anywhere).
  - **Dry run** (offline, nothing written): the 4,770 would import as 3,969 attributed
    by the mapping in force at each punch, 801 unattributed. 20 Sep – 21 Oct 2026, the
    month the owner says HR never received: 12 employees with 31–59 punches each, plus
    users **9** (58) and **14** (53) mapped to nobody — likely current staff never
    linked (owner to name them). Many people appear under a short id and their CPR:
    moved during October, both credited by time.
  - Owner, 2026-10-22: Camelot itself stays a fresh start — nothing recovered goes back
    on it. Wants the recovered data on the TEST terminal IT-Office to look at in the old
    software, and a "copy onto a replacement terminal" feature.
  - **Punch WRITE found and proven** on IT-Office (now device #18, F18, ZMM210_TFT,
    Ver 6.60 Apr 26 2016 — the same firmware as Camelot): `CMD_SET_DATA` (3001),
    `ATT_LOG` text payload, from `taha-rafi/php-zkteco` `bf7805c` (research, rule 17);
    two runs, separate sessions, one test punch each for user 999999001 on 2001-01-01
    09:00 / 09:01 — `ACK_OK`, read back exactly (`attlog-write-01/02.json`). Those two
    test punches remain on IT-Office.
  - **Copied onto IT-Office** (owner: "go with A"), `tools/zkprobe/attlog-copy.php`
    (WRITES, IT-Office only, resumable so nothing is written twice): Camelot as it was
    before the wipe — the system's Camelot punches with a digit user id, before
    2026-10-21 16:30 UTC and from 2015 on (DC-020 junk and the 18 post-wipe punches
    left out), plus the rebuilt ones not stored: **42,415 punches** (37,645 + 4,770),
    2021-08-17 → 2026-10-20 UTC, 46 user ids — within 8 of the 42,423 Camelot itself
    reported before the wipe. 2026-10-22 08:09 → 08:38 UTC, ~41 ms a punch, every reply
    ACK_OK. **Read back: 42,418 records (42,415 + the 3 earlier), all decoded, 0 of the
    42,415 missing** (`attlog-copy-01..04.json`).
  - IT-Office is linked to nobody, so a read cannot credit these to anyone; a FULL
    re-read of IT-Office would import them as unattributed punches — do not.
  - 2026-10-22 08:45 UTC a "Sync punches" on IT-Office (command 2794, not by this
    session) imported all 42,418 into the system as IT-Office punches, unattributed.
  - Owner asked for an admin user on IT-Office to pull the punches by USB. A push of
    Ghassan was refused (roster entry 1434 for 830108246 unclaimed — the guard working);
    830108246 holds none of the copied punches, so entry 1434 was claimed for Ghassan
    (map 3001). The privilege write then found NO user on the terminal: between 08:55 and
    09:00 UTC IT-Office's clock was set from outside this system (drift 123,874,360 s →
    665 s) and the terminal was emptied — **0 users, 0 punches** at 09:05. Nothing was
    sent by this system. Likely the old software connecting with a download-and-clear,
    or the terminal menu — owner to say.
  - Hand correction: map 3001 `valid_from` NULL → 2026-10-22 09:05:30 UTC, so the
    claim's unbounded start cannot credit Ghassan with IT-Office punches already stored
    (1 is under 830108246: IT-Office's own old punch, left unattributed). Undo: set it
    back to NULL.
  - Owner asked for an admin user to pull the punches by USB; their Test User (1805,
    code 999) push had been refused while roster entry 1434 was unclaimed. Pushed after
    the claim: IT-Office user **1**, privilege 14, keypad password set — read back.
  - **Re-copied** the same 42,415 (2026-10-22 09:10 → 09:37 UTC, every reply ACK_OK; first
    run's progress kept as `.progress-run1`). Read back: **42,416 records, all decoded,
    0 of the 42,415 missing** (one punch made at the terminal during the copy) —
    `attlog-copy-05/06.json`.
  - Owner pulled the log from IT-Office by USB and produced a report of 20 Sep – 21 Oct
    2026 by user id: 669 punches, 23 ids — equal, to the second, to the same period of
    the copied set. Named from Camelot's links for that period (14 people; ids 9 and 14
    by Camelot's own names "TUHIN" / "Suzeth", unconfirmed; 900177098's 4 punches are
    Winnie Khandakar's — DC-026-style mix-up, Monir's CPR on her record 10-08 → 10-21).
    Delivered as `draft/Camelot_Attendance_20Sep-21Oct_2026_named.pdf` (git-ignored).
    Owner, 2026-10-22: "we solved the attendance problem", IT-Office disconnected.
  - Not done (owner's call, not required to close): importing the 4,770 into the
    system; confirming ids 9 and 14; removing the 42,418 IT-Office punches and the
    IT-Office device from the system.
- **Root cause:** DC-020's misaligned reads over the internet link left the attendance
  only on the terminal; the terminal was then wiped without a backup.
- **Fix:** none to the software; the data was recovered — raw archive rebuilt (4,770
  punches the system lacked), Camelot's pre-wipe log reassembled (42,415 of the 42,423
  the terminal held), written onto IT-Office with the newly proven punch write
  (`CMD_SET_DATA` 3001), pulled by USB, and named for HR. Prevention still owed: an alert
  when a terminal's reads are mostly undecodable, and refusing a clear while they are.
- **Verified:** IT-Office read back 0 missing of 42,415 (twice); the owner's USB report equals the copied set for 20 Sep – 21 Oct (669 punches, same times).
- **Evidence:** devices.terminal_punch_count audit trail for device 12; sync runs 255,
  263, 283, 310; attendance_raw_logs for device 12.
- **Status:** FIXED — the period HR needed is recovered and delivered. Keep Camelot's
  raw archive rows and sync runs: they are the evidence and the only other copy.
- **Keywords:** Camelot wiped, data loss, no backup, raw archive, undecodable, misaligned, recovery, rebuild punches, attlog, DC-020

### DC-027 — A terminal with no fingerprints at all could never be given one: an empty template table read as "unknown"

- **Date:** 2026-10-21
- **Devices:** IT-Office (F18, 192.168.7.64); controls Good Wheels (F18/ID, 46.184.163.106), Camelot (F18, 87.237.196.60), On The Road (F22, 192.168.7.63)
- **Direction:** both — a read decided a write would not happen
- **Symptom:** Owner pushed Ghassan to IT-Office right after the terminal was wiped:
  "it gives success but his fingerprint did not work".
- **What was done:** read-only investigation, then a library fix.
  - Read-only: IT-Office held Ghassan (user 830108246, card 7566580, password) and no
    templates; the system holds two of his fingers (slots 3, 6). No
    `employee.fingerprints_pushed` in the audit log. His fingers read back `null`
    (unknown), so `FingerprintPusher` skipped him ("its fingers would not decode").
  - Cause in the library: `UserService::all(true)` made every user `null` when the
    template table decoded to no records — empty and unreadable looked the same.
  - Probe `tools/zkprobe/empty-template-table.php` (READ-ONLY, new): IT-Office's
    template read returned **0 bytes**; control Good Wheels 28,610 bytes, prefix
    `be6f0000` (28,606), 33 templates. `BulkReader` returns `''` only for the device's
    own "nothing to send"; a failed transfer throws.
  - **First fix incomplete.** Library 2.16.1 fixed the READ (`UserService::all()`):
    IT-Office then reported Ghassan's fingers as `[]`. The owner pushed again at 14:32
    UTC: card fine, still no finger, no `fingerprints_pushed` audit. Read-only, each
    `FingerprintPusher::pushOne()` condition passed (active, writable, template.upload,
    linked, 2 copies). The WRITE refused: `TemplateService::addTemplates()` asks
    `TemplateCodec::isEmptyTable()`, which knew only the 4-byte zero header, so the
    0-byte table read as "would not decode" → `UnsupportedCommandException`. Dead end
    worth recording: 2.16.1 added a second empty-table check inside `UserService`
    instead of fixing `isEmptyTable()` — two definitions for one question.
  - The refusal reached the operator as "IT-Office cannot take a fingerprint from this
    app" — `FingerprintPusher::restoreOnto()` worded every `UnsupportedCommandException`
    that way, true or not.
  - Second read-only probe run (`empty-template-table-02.json`, 34 min after the
    first): IT-Office 0 bytes again, `isEmptyTable` true; Good Wheels, Camelot, On The
    Road non-empty, false.
- **Root cause:** library ≤ 2.16.0 treated an empty template table as "unknown". Every
  wiped or brand-new terminal was therefore unable to receive a first finger from the
  system, on every model using `UserService::all()`.
- **Fix:** library **2.16.1** (read) and **2.16.2** (write): `TemplateCodec::isEmptyTable()`
  accepts `''` as well as a zero header and is the one definition, used by
  `UserService::all()`, `TemplateService::addTemplates()` and the ID-move paths; bytes
  that decode to nothing stay unknown. App: `restoreOnto()` says "cannot take a
  fingerprint" only when the model lacks template.upload, otherwise the real reason.
  Tests: `UserFingerSlotsTest` (4), `TemplateAddTest` (first finger on an empty
  terminal), `TemplateCodecTest` (the definition), `FingerprintPushTest` (real reason).
- **Verified:** read-only through the fixed library: IT-Office → Ghassan `[]` (was
  `null`); Good Wheels 19/19, Camelot 24/24, On The Road 8/8 users' finger slots
  identical to the system's previous read (rule 15 re-confirmation; IT ROOM, the usual
  F18 reference, was offline — Camelot is the F18 control). Not yet: Ghassan's fingers
  actually written to IT-Office — the owner's next push after 2.16.2.
- **Evidence:** `tools/zkprobe/traces-2026-10-21/empty-template-table-01.json`, `-02.json`.
- **Status:** OPEN — fixed in code (2.16.2); FIXED once a push writes Ghassan's fingers
  to IT-Office and they read back.
- **Keywords:** fingerprint not pushed, empty template table, 0 bytes, fingerSlots null, unknown fingers, FingerprintPusher skipped, its fingers would not decode, wiped terminal, new terminal, UserService::all, slotsByUserId

### DC-026 — A CPR typed onto the wrong employee, corrected, could never be given to the right one on that terminal

- **Date:** 2026-10-21
- **Devices:** Good Wheels (F18/ID, 46.184.163.106)
- **Direction:** software → device
- **Symptom:** Owner: Syed Wajid Abbas has his CPR 770280340 as Personnel ID but shows as
  user 8 on Good Wheels. The Push dialog offered "User ID 8 → 770280340 by re-adding
  them"; the push failed: "User ID 770280340 is already in use on Good Wheels, or was in
  the past. User IDs are never reissued".
- **What was done:** read-only investigation, then a code change.
  - 11:17 UTC read of Good Wheels: 19 users; Syed = user 8 (uid 35), no card, 1 finger
    (slot 0); 770280340 not on the terminal.
  - History (audit_logs, employee_device_maps): 2026-10-11 07:23 Syed's CPR, last name
    and job were typed onto **Muhammad Asif AKRAM** (employee 1748). 2026-10-18 09:38 a
    push moved Asif on Good Wheels 16 → 770280340 (F18 re-add). 6 of Asif's punches were
    recorded under 770280340 (2026-10-18 14:06 → 2026-10-21 04:59), credited to him.
    2026-10-21 08:31 corrected: Asif back to 850256461, moved there on Good Wheels.
    08:34 Syed created with 770280340.
  - Correction of an earlier claim made in this session: the F18 re-add
    (`moveByReadding`) HAS run end to end on Good Wheels — Asif, 2026-10-18 and
    2026-10-21, both successful.
  - The refusal came from `DeviceIdentityResolver::assertPinFreeFor()`: any PIN another
    employee EVER held on a terminal was refused. Audited every lookup by
    `device_user_id`: terminal-record ownership uses live mappings only; punches resolve
    by time (`EmployeeDeviceMap::inForceAt`, `AttendanceSyncService::employeeAt`,
    `attendance:reattribute`). So a new holder's mapping starting now cannot reach the
    old holder's punches — the blanket rule was stricter than the data model needs.
  - Separate finding: 315 punches under user 8 on Good Wheels (2024-07-28 →
    2025-04-21) are unattributed — Syed's mapping to 8 ran only 2026-10-21 08:34 →
    11:35. No punches under 8 since April 2025, and nothing in the system records who
    user 8 was before 2026-10-21 (a terminal's attendance log carries the number only).
    **Owner, 2026-10-21: "User 8 was someone else back then."** So they are NOT Syed's
    and are left unattributed. The terminal record had been reused for Syed (renamed or
    re-enrolled at the keypad). If the former worker is ever identified, give them a
    closed mapping on Good Wheels pin 8 ending before 2026-10-21 08:34, then run
    `attendance:reattribute 5 --dry-run` first.
- **Root cause:** the never-reissue rule predates time-boxed attribution and refused even
  a number whose previous holder's history is fully closed.
- **Fix:** `DeviceIdentityResolver::pinReusableFor()`, used by `assertPinFreeFor()` and
  `claim()`: an explicitly requested PIN may take over a retired one when every other
  holder's mapping is closed, no stored punch under it is dated at or after the last
  one ended, and its roster entry is a reservation or already this employee's (the entry
  becomes their claim). `nextFreePin()` unchanged. Tests: `DeviceIdentityGuardTest` (3
  new), `EmployeePropagationTest` (refusal test updated to a still-refused case, success
  case added). Docs: `device-identity-and-adoption.md`. 710 tests pass. Real data,
  read-only: `assertPinFreeFor(Good Wheels, Syed, 770280340)` now allows it; 0 punches
  under 770280340 since Asif left it.
- **Verified:** on Good Wheels. Owner pushed Syed from the Push dialog at 11:35:55 UTC
  (F18 re-add). Read back 11:39 UTC: 19 users (unchanged); user 8 gone; **770280340 =
  SYED WAJID ABBAS**, same uid 35, card **7632845** (the system's card, written by the
  push), finger slot 0 with the **same template hash** as before (`bc715568cb7b`). Mapping
  8 closed 11:35:55.623, 770280340 opened 11:35:55.643. Asif still 850256461 on the
  terminal; his 6 punches under 770280340 still credited to him.
- **Evidence:** audit_logs for employees 1748 and 1803; employee_device_maps 2962, 2987.
- **Status:** FIXED. The 315 old punches under user 8 are someone else's (owner) and stay unattributed until that person is identified.
- **Keywords:** never reissued, already in use, or was in the past, PinInUseException, assertPinFreeFor, pinReusableFor, wrong CPR, Personnel ID typed on wrong employee, moveByReadding, re-add, Good Wheels

### DC-025 — Employee deleted by Personnel ID over the API is still on three terminals and can still punch

- **Date:** 2026-10-21
- **Devices:** IT ROOM (F18, 192.168.7.62), Entrance (TF1700, 192.168.7.60), On The Road (F22, 192.168.7.63)
- **Direction:** software → device (a delete that never reached the device)
- **Symptom:** Owner, from Postman: deleted the test employee with
  `DELETE /api/employees/by-code/{code}` (built the same morning), got success, the
  employee is gone from the screens — "but I still can punch in the device".
- **What was done:** read-only so far.
  - 08:12:02 UTC the owner (user 12) deleted employee **1802 "Test User"**, Personnel ID
    **1000** (audit_logs 6764). Read-only reconstruction from audit_logs: on IT ROOM
    since 2026-10-20 as an **administrator with a keypad password** and finger 3; pushed
    to Entrance 2026-10-21 06:33 UTC and On The Road 06:41 UTC, finger 3 each.
  - The delete cascaded `employee_device_maps` and the stored template, so the system
    no longer knows the person or where they were. The three terminals still hold user
    1000 — an unclaimed administrator on IT ROOM.
  - No terminal written yet. Removal of user 1000 from the three terminals awaits the
    owner's go-ahead (rule 16).
  - Owner asked for an endpoint that deletes from the system AND the terminals, for an
    integration. Built the same day (below). It cannot clean up user 1000: that person
    no longer exists in the system to address.
  - Dead end in the first test of it: the integration tests' fixture terminal
    (`protocol: zkteco`, no model) cannot write users, so a delete test against it only
    ever exercised the "skipped" branch. The existing `remove_from_devices` test has the
    same blind spot. The new test uses an F18-model binary terminal and asserts the
    queued `REMOVE_USER` path.
  - **Owner's go-ahead 2026-10-21; user 1000 removed from all three terminals.**
    1. Read-only, 09:0x UTC: user 1000 on each was named "Test" with a keypad password —
       IT ROOM uid 28 privilege **14**, Entrance uid 247, On The Road uid 20. No employee
       held code 1000; no mapping (live or closed) on 1000 on any of the three.
    2. Write, 09:03 UTC, `DeviceUserSyncService::releaseUnlinkedNumber($device, '1000',
       null)` per terminal, the script re-checking the name was "Test" just before each
       delete. Each saved the record and 1 fingerprint first, deleted, read back:
       `removed-records/device-15-1000-20261021-090330.json.enc` (IT ROOM),
       `device-14-1000-20261021-090337.json.enc` (Entrance),
       `device-11-1000-20261021-090345.json.enc` (On The Road). Audit 6834–6836.
       Run from a root shell, so the three files were chown'ed to www-data afterwards.
    3. Independent re-read: 1000 absent everywhere; user counts IT ROOM 9→8, Entrance
       316→315, On The Road 11→10 — exactly one removed from each.
    4. Hand correction: IT ROOM's roster entry 1433 (pin 1000) was set `ignored` by the
       method with the note "Removed by a device rebuild"; the note was rewritten to say
       what happened. The entry keeps **1000 reserved on IT ROOM** — a future employee
       given code 1000 would not be pushed there until it is cleared. To undo: set
       `claim_status` back, or delete row 1433, if the owner wants 1000 reusable.
    5. **Owner, 2026-10-21: "make code 1000 free again on IT ROOM".** Checked first:
       no employee with code 1000, no mapping on IT ROOM pin 1000, 1000 not on the
       terminal; 9 unattributed punches under it (Test's, 2026-10-20 12:00 →
       2026-10-21 08:14), which a new holder's window starting later cannot reach.
       Row 1433 deleted 11:58:59 UTC (database only); the resolver then answers 1000 as
       free on IT ROOM. The row as it was, to restore it if ever needed:
       `{"id": "1433", "device_id": "15", "device_uid": 28, "device_user_id": "1000", "device_name": "Test", "device_privilege": 14, "fingerprint_slots": "[3]", "claim_status": "ignored", "first_seen_at": "2026-10-20 12:51:27.447", "last_seen_at": "2026-10-21 08:41:28.863"}`
  - First live run of a delete on the TF1700 (Entrance): succeeded and verified.
- **Root cause:** `destroyByCode()` (`EmployeeController`, commit `4f89663`) copied
  `destroy()`: it deletes the record only. The screen's Delete warns about exactly this
  in its confirmation; the API said nothing and answered 200. The integration API
  already has the right behaviour (`DELETE /api/v1/employees/{id}?remove_from_devices=1`,
  `EmployeeOffboarding`: queue removals that save card and fingers first, deactivate,
  delete once every terminal confirms) — the new endpoint did not use it.
- **Fix:** `DELETE /api/v1/employees/by-code/{code}` (integration API, `employees:write`)
  and the same method at `DELETE /api/employees/by-code/{code}`:
  `Api\V1\EmployeeController::destroyByCode()` → `EmployeeOffboarding::remove(..., true)`
  — queues `REMOVE_USER` per live mapping (each through `removeEmployee()`, card and
  fingers saved first), deactivates at once, deletes the row once every terminal
  confirms; a terminal it cannot write keeps the row. The record-only
  `destroyByCode()` on the SPA controller was removed. Tests: `IntegrationApiTest`
  (`test_delete_by_code_*`, 4), `ApiFlowTest` (by-code, 3). Docs:
  `integration-api.md`, `api-endpoints.md`, `credential-preservation.md`.
- **Verified:** the cleanup on hardware (step 3 above), and the endpoint live on IT ROOM.
  The owner created a test employee (1804, Personnel ID 1000, IT ROOM user 3 — 1000 was
  reserved there) and sent `DELETE /api/v1/employees/by-code/1000`: 09:17:39 UTC
  `remove_user` command 1491 queued and the employee deactivated; 09:17:47.703 "Test
  removed from IT ROOM." (1 attempt); 09:17:47.743 employee deleted by
  `EmployeeOffboarding::commandFinished()`. Re-read 11:56 UTC: 7 users, user 3 gone,
  nobody else missing.
- **Evidence:** audit_logs 6764 (delete), 6711-onward history of employee 1802.
- **Status:** FIXED — user 1000 removed from all three terminals, and the endpoint proven live on IT ROOM.
- **Keywords:** delete by code, by-code, employee_code, orphan terminal user, still punches, unlinked, remove_from_devices, EmployeeOffboarding, cascade employee_device_maps

### DC-024 — The 5-minute health check never ran: it threw before queueing, then skipped every terminal

- **Date:** 2026-10-18 to 2026-10-20
- **Devices:** Good Wheels (F18/ID, 46.184.163.106), On The Road (F22/ID, 192.168.7.63), Camelot (F18, 87.237.196.60), IT ROOM (F18, 192.168.7.62) — the four ZKTeco terminals `CheckAllDeviceHealth` covers. Glass Door and Entrance (C3) are not in it.
- **Direction:** software → device (never reached the device)
- **Symptom:** found 2026-10-20 while listing the cron jobs for the owner: the last `health_check` command was created 2026-10-18 09:00 UTC, although the job is scheduled every 5 minutes and cron had been running `schedule:run` since 08:43 UTC that day (DC-023).
- **What was done:** (1) `schedule:list` showed `CheckAllDeviceHealth` every 5 min; the other scheduled work (05:00 clock + read, 02:30 copies) had produced commands on 2026-10-20, so the scheduler was fine. (2) `device_commands`: 164–167 (one per terminal, 2026-10-18 08:48–09:00 UTC) all still `queued`, `jobs` table empty — rows with nothing behind them. (3) `failed_jobs` 14–17 at the same times: `Property [id] does not exist on the Eloquent builder instance`. (4) Read the job: `DeviceCommand::create([...])->tap(fn ($command) => ProcessDeviceCommand::dispatch($command->id))`. (5) Fixed, tested, then on production marked 164–167 `failed` with message "Never sent … (DC-024)" and `finished_at` = 2026-10-20 07:44 UTC (to undo: set them back to `queued` — pointless, they have no queue job); `queue:restart`.
- **Root cause:** a Model has no `tap()` method; `->tap()` falls through `__call` to a new query Builder, so the closure received a Builder and `$command->id` threw. The row was already saved `queued`, but `ProcessDeviceCommand` was never dispatched. Each terminal's first failure therefore left a permanent "pending" check, and the job's own guard (skip a terminal with a check queued or running) skipped all four on every later run — so after the first 15 minutes it failed silently, without even new failed jobs.
- **Fix:** `app/Jobs/CheckAllDeviceHealth.php` uses the `tap()` helper, `tap(DeviceCommand::create([...]), fn ($command) => …)`. Test `tests/Feature/Devices/CheckAllDeviceHealthTest.php` (each terminal gets a check AND a queue job; no second check while one is pending) — fails on the old code with the production error, passes on the new. No other `)->tap(` on a model in `app/`.
- **Verified:** the 2026-10-20 07:45 UTC scheduled run queued commands 224–227 and all four ran: On The Road online (17 ms), Camelot online (11 ms), IT ROOM online (11 ms), Good Wheels "did not answer: Device connection timed out or closed unexpectedly" (it took a clock set at 07:01 UTC the same day). The next run, 07:50 UTC, commands 228–231: all four online, Good Wheels in 35 ms — the 07:45 miss was a one-off on its internet link, not the job.
- **Evidence:** failed_jobs 14–17; device_commands 164–167 (stuck, now failed), 224–227 (first working run); `CheckAllDeviceHealthTest`.
- **Status:** FIXED
- **Keywords:** health check, health_check, CheckAllDeviceHealth, tap, Property [id] does not exist on the Eloquent builder instance, stuck queued, never runs, skipped, schedule

### DC-023 — Punches were never read automatically: nothing ran the scheduler

- **Date:** 2026-10-18
- **Devices:** Good Wheels (F18/ID), On The Road (F22/ID, 192.168.7.63), Camelot (F18, 87.237.196.60), Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60), IT ROOM (F18, 192.168.7.62)
- **Direction:** device → software
- **Symptom:** owner: "are you reading punches every day as per the cron job?" — then "I thought you read punches every day. This is a big problem for us."
- **What was done:** (1) `crontab -l` for root and www-data: none; no systemd timer. `schedule:list` showed the jobs defined, but nothing invoked `schedule:run`, so NO scheduled job had ever run: not the 05:00 clock set + past-day read (DC-019), not the 02:30 fingerprint copies, not the 5-minute health check. (2) `attendance.sync_enabled` is false for tenant 1 (by design; the 05:00 morning routine, `devices.daily_read_enabled` = on, is the daily read). (3) `sync_attendance` commands in the 8 days before: only 2026-10-11, 13, 14, 15, all operator-pressed; Camelot's 2026-10-13 one failed. (4) Installed for www-data `* * * * * cd /var/www/zkt && php artisan schedule:run >> /dev/null 2>&1`; syslog shows it firing from 08:43 UTC and the first `health_check` (command 164) was queued by it. (5) Queued a catch-up `sync_attendance` on all six (commands 158–163), all succeeded: imported Good Wheels 112, On The Road 20, Camelot 122, Glass Door 51, Entrance 53, IT ROOM 32. Camelot: 17,203 of 42,352 undecodable, see DC-020.
- **Root cause:** the crontab line was flagged as an owner action in `docs/PROJECT-STATE.md` from 2026-09-24 and in DC-019, and never installed. Every scheduled feature built since then was tested in isolation and never ran in production.
- **Fix:** the crontab line above (server change, not in the repository).
- **Verified:** cron fires `schedule:run` every minute (syslog), health checks queue by schedule. NOT yet seen: a 05:00 Bahrain (02:00 UTC) morning-routine run producing `sync_time` + range-read commands on every terminal.
- **Evidence:** device_commands 158–164; `/var/log/syslog` CRON lines for www-data from 2026-10-18 08:43 UTC.
- **Status:** MONITORING — next session checks the 2026-10-19 02:00 UTC run.
- **Keywords:** cron, schedule:run, crontab, scheduler never ran, daily read, morning routine, punches not synced

### DC-022 — Keypad passwords: never pushed, never read — and erased by every standalone write

- **Date:** 2026-10-12
- **Devices:** IT ROOM (F18, 192.168.7.62), Camelot (F18, 87.237.196.60), Good Wheels (F18/ID, 46.184.163.106), On The Road (F22/ID, 192.168.7.63), Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60)
- **Direction:** both
- **Symptom:** owner: "push the passwords to the terminals too … and also read them along
  with the read all." The form said passwords were "saved here only".
- **What was done:** Reading the library to plan the write found that
  `Packet::buildUserRecord()` never filled password(8)@3, and `UserService::save()`
  rebuilt the record from name, card and privilege, so **every standalone name push and
  card write erased the password**. C3 `Personnel::update()` carries the row over (no
  erase); `add()` sent `''`. Read-only probe `tools/zkprobe/user-passwords.php` (run 01:
  counts; run 02: plus an in-memory comparison with the app's stored copies): passwords on
  all six terminals (13 records, digits, 4–6 long); **equal 11, differs 0**; IT ROOM had
  one the app held and the terminal did not — the erase, most likely. No value was
  printed or traced. No write was made to any terminal.
- **Root cause:** the record builder had no password argument; the field was always zero.
- **Fix:** library 2.13.0 — `password.read`/`password.write` capabilities, decode, write,
  keep-when-null in `save()`, C3 `add/update` password, read-back that never prints the
  value; levels: read C on F18, F22, inBIO460, TF1700, write I. App: the driver contract's
  `saveUser(…, ?string $password)`; `DeviceUserSyncService::capturePassword()` on every
  roster read and before every removal (fills an empty `device_password`, never
  overwrites); `passwordToWrite()` writes on push only where `password.write` is C; the
  form treats a changed password as out of date only on such terminals;
  `device_password` redacted in the audit log. Tests: library `UserPasswordTest`,
  `C3PersonnelTest`; app `EmployeePropagationTest` (3 new); methodology pins gained two
  columns, no existing level moved.
- **Verified:** reads — the comparison above, on four models. The keep-on-write fix — by
  test only so far. Writes — **not yet run on hardware**:
  `tools/zkprobe/user-password-write.php` (temporary user "zkt-test", fixed dummy
  passwords, roster compared before/after) waits for the owner's go-ahead.
- **Evidence:** `tools/zkprobe/traces-2026-10-12/user-passwords-01.json`, `-02.json`;
  suite 617 passed; `queue:restart` run.
- **Status:** FIXED — 2026-10-20: password writes read back on every model and terminal (library 2.15.0); the keep-on-write fix proven on all four models.
- **2026-10-20 — write probe on IT ROOM, owner's go-ahead ("run the test on IT ROOM ONLY"):** `tools/zkprobe/user-password-write.php 15`, run twice in separate sessions (11:48:21 and 11:48:54 UTC). Both: roster 8 users before; temporary user "zkt-test" added on free id 3; dummy passwords 1357 and 2468 each written and **read back equal**; a name write with no password **kept** the password (the 2.13.0 keep-on-write fix, first proof on hardware); test user deleted; roster 8 users after, **unchanged**. Traces `tools/zkprobe/traces-2026-10-20/user-password-write-01.json`, `-02.json`. Also read-only: the owner's test employee "Test" (id 1802, code 1000, a 4-digit password in the system) is on IT ROOM as user 1000 **with no password** — the form saved it in the system only, because `password.write` is still I; its second mapping row (device_user_id 060408070) is not on the terminal. **Not yet changed:** `password.write` stays IMPLEMENTED in `CapabilitySet::defaults()` — promoting it would also enable Camelot and Good Wheels (F18/ID, newer firmware, never written), which the owner has not decided; the owner is testing at IT ROOM first.
- **2026-10-20, later — enabled on IT ROOM only (owner: "enable password writing for IT ROOM only"):** `devices.capabilities_cache` of IT ROOM (id 15) set from `null` to `{"password.write":"confirmed"}` (production data change; TO UNDO set it back to `null`). Checked after: IT ROOM `confirmed`; Good Wheels, Camelot, On The Road `implemented`. Found on the way: `password.write` was missing from `CapabilityResolver::unprobeable()`, so a re-probe would have reset it — library 2.14.1 adds it (`UserPasswordTest`). `queue:restart`. From now a push to IT ROOM writes the system's password (auto-push on save is on) and reads it back.
- **2026-10-20, all devices (owner: "apply the changes of writing password from the system to all … also the admin and normal user thing"):** password probe twice on the other five terminals — all read back, all kept through a name write, every roster unchanged (`user-password-write-03..06.json`). Role probe (new, `tools/zkprobe/user-privilege-write.php`) twice on the four ZKTeco terminals — 14 and 0 read back, name and password kept, every other user's privilege unchanged (`user-privilege-write-01/02.json`). Library 2.15.0: `password.write` CONFIRMED on F18, F22, inBIO460, TF1700; `user.privilege` CONFIRMED on F18 and F22 (F22 UNKNOWN → IMPLEMENTED → CONFIRMED). Methodology pins updated. IT ROOM's per-terminal `capabilities_cache` override set back to `null`. Each run added a temporary "zkt-test" user and deleted it; no real person was written. App: the form's Device role is applied on a save when changed (`apply_role`, `EmployeeDevicePropagator::applyRole()`), where `user.privilege` is C.
- **Keywords:** password, keypad password, password(8)@3, USER_WRQ, buildUserRecord, Password field, SET_DATA, password.read, password.write, erased password

### DC-021 — Every Save took 20–40 s; two operators could talk to one terminal at once

- **Date:** 2026-10-12
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61), IT ROOM (F18, 192.168.7.62)
- **Direction:** software → device
- **Symptom:** owner: "when I click save it takes a very long time." Also asked for a
  queue so several operators saving or pushing at once "don't fight over who pushes
  the data first or overwhelm the system".
- **What was done:** Timed a save in-process inside a rolled-back transaction: 70 ms.
  Read `zkt-access.log` (it stamps a request's ARRIVAL) for the owner's saves of
  employees 1737, 1617, 1524, 1430 and 1665 between 08:11 and 08:14 UTC. Each save
  was followed by `POST /propagate` taking 10–29 s, then a read-back of each terminal
  at 3–7 s each: 22–37 s per save. "Push to terminals automatically on save" is on,
  so every save pushed to every terminal the person is on, even when only the job
  title, phone or company had changed. Separately, Save, Push and Enroll call terminals
  from the web request, outside `ProcessDeviceCommand`'s `WithoutOverlapping`, so
  nothing stopped two sessions on one terminal. Checked how far terminal names differ
  from the system's: the cut-offs are at exactly 24 characters (F18, TF1700, inBIO460),
  and the short ones (e.g. 6 vs 13 characters) are real differences.
  No device was written during the investigation; the form was checked in Chrome on
  ABDALLA (on all three terminals) and cancelled without saving.
- **Root cause:** (1) The form pushed to every listed terminal on every save. (2) The
  synchronous device paths had no per-terminal mutual exclusion.
- **Fix:** (1) `EmployeeFormModal.jsx` pushes only to terminals that are out of date:
  newly added; name, ID or card changed in the form; or, at the terminal's last read,
  a different name (the 24-character cut-off counts as the same name), an ID it can be
  moved off, no card where the system has one, or a finger missing that the system
  holds. The footer names the terminals left alone. Password and device role are not
  sent to terminals at all, so they do not count. (2) `DeviceDriverManager::exclusive()`:
  a per-terminal cache lock around every device call, waiting up to 60 s, then
  `DeviceBusyException` (retryable). See `docs/error-handling.md`.
- **Verified:** In Chrome, ABDALLA's form said "Entrance, Glass Door, IT ROOM already
  have their name, ID, card and fingerprints". Adding one letter to the name switched
  it to "Updated on Entrance, Glass Door, IT ROOM, then read back". Cancelled. The lock:
  `DeviceSessionQueueTest` (busy refusal sends nothing, lock released after a throw,
  re-entrant, other terminals unaffected), plus the lock taken and released on the
  production SQL Server cache store. The F18 path is wrapped, not changed. Not yet
  timed on a real save; the owner's next saves are the proof.
- **Evidence:** `zkt-access.log` 2026-10-12 08:11–08:15 UTC; tests above; full suite
  607 passed; `queue:restart` run afterwards.
- **Status:** FIXED. Watch for "busy" messages during long Camelot reads.
- **Keywords:** slow save, propagate, auto_push_on_save, read back, concurrent session,
  WithoutOverlapping, cache_locks, device-session, DeviceBusyException, is busy with another operation

### DC-020 — 1,497 Camelot punches stored with dates from 2026-12-07 to 2030-01-30

- **Date:** 2026-10-11 (~15:05 UTC)
- **Devices:** Camelot (F18, 87.237.196.60)
- **Direction:** device → software
- **Symptom:** none reported. Found while answering the owner's "make sure this system is running on +3 GMT, Bahrain time": the newest stored attendance row was 2030-01-30 13:49:04 UTC.
- **What was done:** read-only, no hardware touched, no data changed. Time-zone chain checked first and is correct: server and PHP UTC, `app.timezone` UTC (storage, rule 10), company `system.timezone` = Asia/Bahrain, every device inherits it (`devices.timezone` NULL), `config('attendance.timezone')` +03:00 for reports. Counted punches later than now+1 h per device: only Camelot has any — 1,497 rows across 43 distinct dates, 2026-12-07 16:22:40 to 2030-01-30 13:49:04 UTC, all inserted 2026-10-11 08:21:38–08:21:39 UTC in one sync. Camelot's newest plausible punch is 2026-06-04 07:44:16 UTC. Its clock measured +5 s in DC-019, so today's clock is not the source — the records were already on the terminal with those stamps (a past clock fault on the device is the likely cause, unproven). `devices.attendance_watermark` for Camelot is 2023-08-08 13:40:28, so these rows did NOT push the watermark into the future and are not blocking new punches.
- **Root cause:** not established. Candidates: the terminal's clock was once set years ahead and the punches recorded then are still in its log; or a decode fault in the stamp. Distinguishing needs the raw records of those rows compared against the decoder.
- **Fix:** none yet. Rows left untouched — deleting them would destroy evidence and possibly real punches with wrong dates.
- **Verified:** —
- **Evidence:** `attendance_logs where device_id = 12 and punched_at > now()`; created_at 2026-10-11 08:21:38.977–08:21:39.060.
- **Status:** FIXED — misaligned rows are no longer imported (2.14.0), and every junk row already stored on Camelot was removed 2026-10-22 (backups kept). The misalignment itself is DC-002/DC-028.
- **2026-10-18 (read-only, no data changed):** the clock hypothesis is very likely WRONG. All 1,497 future rows have a BLANK `device_user_id`, and Camelot has 2,876 blank-user rows in all, dated 1999-12-31 to 2030-01-30 (2,871 inserted by the 2026-10-11 sync, 4 on 2026-09-27, 1 on 2026-10-18). A real punch always carries a user id. These are misaligned bytes that happened to pass the decoder. The catch-up sync that day (command 160, sync run 255) read 42,352 records: 13,517 decoded, **17,203 undecodable**. The newest decoded punch is 2025-11-13 21:26:13 UTC, and the newest non-blank Camelot punch stored at all is 2026-05-26. **So most of the last year of Camelot attendance exists in the system only as undecodable raw bytes. The terminal still holds it.** Sample undecodable raw record (attendance_raw_logs 1288272): `3413 3431 00… 01 918fa72a ff 00… | 3513 323238 000000`. At offset 32 of the 40-byte record a new record begins (uid 0x1335, user "228"), so the stream is offset by whole fragments, which is the DC-002 bulk-read desync. **Consequence: Camelot's attendance log must NOT be cleared until a clean read (0 undecodable, count = terminal's own record count) has been taken.** Next step: a read-only windowed read of Camelot's attendance (the DC-001 F22 method) to see whether smaller transfers survive the internet link.
- **2026-10-18, fix for new reads (library 2.14.0 + app):** `AttendanceCodec` returns a 40-byte record with an empty user id as undecodable; `AttendanceSyncService::ingest()` archives any punch stamped more than a day ahead (`skip_reason = future_timestamp`, `counts.future`) instead of importing it, so it can never become the watermark. Re-confirmed on the F18 path (rule 15): full reads of IT ROOM (command 168: 11,332 read = its GET_FREE_SIZES count, 0 undecodable, 0 future) and On The Road (169: 8,430, 0, 0). Tests: `AttendanceClearTest` (library and app). **The 2,876 junk rows already stored are untouched** — removing them is a production data change the owner decides.
- **2026-10-22, hand correction (owner: "delete all 1,497 junk rows"):** the 1,497 Camelot
  rows with a blank `device_user_id` dated in the future (2026-12-07 → 2030-01-30, none
  credited to an employee) deleted at 11:42:56 UTC, after a verified backup
  `storage/app/private/removed-records/camelot-future-junk-backup-20261022-114255.json.gz`
  (restore from it to undo). Camelot 40,539 → 39,042 punches; credited 30,878 unchanged.
  Then the remaining **1,379** blank-user Camelot rows (dated 1999-12-31 → 2026-06-04,
  none credited) deleted at 11:48:10 UTC, owner's go-ahead, after a verified backup
  `…/camelot-blank-user-junk-backup-20261022-114810.json.gz`. Camelot 39,042 → 37,663;
  credited 30,878 unchanged; other terminals unchanged. **No blank-user row is left on
  Camelot.** NOT touched: blank-user rows on the C3 panels Entrance (15,925) and Glass
  Door (1,171) — on a C3 panel a record without a Pin is likely a real door event
  (unregistered card, exit button, alarm), and this F18 finding says nothing about
  them (rule 15).
- **Keywords:** future punch, 2030, wrong date, Camelot, clock, punched_at, timezone

### DC-019 — Clocks ~10¾ min slow although time zones were set

- **Date:** 2026-10-11 (~14:28–14:40 UTC)
- **Devices:** IT ROOM (F18, 192.168.7.62), On The Road (F22/ID, 192.168.7.63), Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60); Good Wheels and Camelot measured fine
- **Direction:** both
- **Symptom:** owner: "even though I have set all devices' time zone, there is still a clearly noticeable time offset. How to force sync the time?"
- **What was done:** casebook had no clock entry. The time-zone setting only tells the app how to READ a terminal's local clock; it never changes the clock. Server clock NTP-synchronised (UTC). Measured each terminal against real time in its zone (`Timezone::forDevice`, Asia/Bahrain for all): IT ROOM −640 s, On The Road −643 s, Good Wheels +2 s, Camelot +5 s; the door panels had no clock read. **History:** `sync_time` on 2026-10-05 had set IT ROOM and On The Road right (they were ~9¾ min slow); six days later both were ~10¾ min slow again — far more than any clock drifts, so something outside this app resets them (most likely a ZKAccess PC with a slow clock; Good Wheels and Camelot, remote, stayed right). **Today's 13:58 UTC "Set clock" on four terminals had FAILED** — `Undefined constant DeviceCommand::REBUILD_DEVICE`: the queue worker was still running code loaded before the DC-017 change (handler new, model old). The assistant's mistake: no `queue:restart` after that change. Only those four commands were affected. Restarted; set the four ZKTeco clocks through the queue (read back: 0 s, 0 s, +1 s, +5 s). Researched the C3 clock (rule 17): vwout/zkaccess-c3-py `consts.py` DATETIME = 0x03, `core.py` set_device_datetime sends "DateTime=<packed>", `utils.py` C3DateTime = the same packed format as transaction stamps. Read the panels with GET_PARAM "DateTime" (read-only, first ever): Glass Door −650 s, Entrance −649 s — the same source. Set both via DATETIME; a separate read showed both exact.
- **Root cause:** an external clock source resetting the LAN terminals ~10¾ min slow (to be confirmed by the owner); the door panels had no clock read or write at all; the app's own retry failed through a stale queue worker.
- **Fix:** library 2.12.0 `Panel::readClock()` / `setClock()`, `Command::DATETIME`; `GET_TIME`/`SET_TIME` CONFIRMED in `InBio460` and `Tf1700`. Contract `readClock()` / `setClock()` on every driver (ZKTeco, C3, CSL unsupported, fake); the `sync_time` command uses it and fails unless the read-back is within 60 s of real time; C3 health check now reports the panel clock. Owner then: "make this a method and save it, and every day sync the time from server to the biometrics at 5 am" — `App\Services\Devices\DeviceMorningRoutine` (renamed from DeviceClockSync when the owner added "after that, read attendance from all devices from the past day": per terminal the clock, then a range read of yesterday + today, `devices.daily_read_enabled`) + settings `devices.clock_sync_enabled` (on) / `devices.clock_sync_schedule` (`0 5 * * *`) evaluated in the company's timezone every minute (`device-morning-routine`); Settings → *Daily clock sync and attendance read*; method written in `docs/device-models.md`; `DeviceMorningRoutineTest` (fires at 05:00 Bahrain = 02:00 UTC, not 05:00 UTC; clock queued before the read; read is yesterday + today; each switch; custom time; skips pending/unsupported; a clock that does not take fails). Runs only once cron runs `schedule:run`.
- **Verified:** read back on all six after the set: IT ROOM 0 s, On The Road 0 s, Good Wheels +1 s, Camelot +5 s (internet latency), Glass Door 0 s, Entrance 0 s. 590 tests pass.
- **Evidence:** commands 92–95 (2026-10-05), 126–129 (failed, worker), today's `sync_time` commands for devices 5, 11, 12, 13, 14, 15.
- **Status:** MONITORING — owner (Ghassan): check the clock of the PC running ZKAccess (and whether ZKAccess syncs device time); install the cron line so the nightly clock set runs. **2026-10-18:** the cron line had still not been installed, so the morning routine never ran once and no punches were read automatically 2026-10-11 → 2026-10-18; installed for www-data that day and a catch-up `sync_attendance` queued on all six (commands 158–163). **Lesson recorded for the assistant: after changing device-layer code, run `php artisan queue:restart` — the worker keeps old classes in memory.**
- **Keywords:** clock, time offset, slow clock, sync time, set clock, DateTime, DATETIME 0x03, GET_PARAM, time zone, ZKAccess, queue:restart, Undefined constant

### DC-018 — "Abdul" (21) is Abdul Haq; a panel edit cut his finger off his record

- **Date:** 2026-10-11
- **Devices:** Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60); history on IT ROOM (F18, 192.168.7.62)
- **Direction:** both
- **Symptom:** the DC-016 scan found "Abdul" (21, unlinked) holding the same fingers as "Abdul Haq" (781054761) on both door panels. Owner: "the only way to find out is to match his fingerprints between the two records, or ID number, or attendance RFID card number".
- **What was done:** compared all three, read-only. **Fingerprints:** both fingers byte-identical on both records on both panels (slot 6, 832 B, `c070f4fb…`; slot 7, 1,234 B, `f3cf99c0…`). **Card:** 21 has none; 781054761 has 7458281, the card on employee 1428 (ABDUL HUQ MD DURJANALI MOLLAH). **ID:** the hand-over is visible — IT ROOM last 21 punch 2026-09-24 13:22:16, first 781054761 13:23:20; Glass Door 13:38:25 → 14:59:52; no employee ever mapped to 21 anywhere. Same person. Applied "Same person" on all three terminals: **3,458 punches under 21 credited to him** (Glass Door 2,590 back to 2021-06-27, Entrance 426, IT ROOM 442) — he now has 3,555; the 21 records deleted on both panels (saved first). **Then the push to Entrance warned "Pin 781054761 has UID 51, not 318".** Read the template rows: his record was now UID 51 but both fingers still carried UID 318 — **the TF1700 re-inserted the user row under a new UID** (51, freed moments earlier by deleting Pin 21) instead of updating it in place, so his finger no longer belonged to him. Glass Door (inBIO460) kept 318 — the same write behaved differently per model.
- **Root cause:** the C3 user edit (`SET_DATA` on `user` without UID, as ZKAccess does) can land under a new UID on the TF1700; `templatev10` rows carry the owner's UID, and nothing re-linked them — the library only refused afterwards.
- **Fix:** library 2.11.1 `C3\Service\Personnel::relinkFingerprints()` — rewrites a person's template rows under their current UID (delete by Pin, write, verify every finger byte-for-byte and every UID, restore the originals on failure); `update()` calls it before every edit (so a re-push repairs an old break) and after one that changed the UID. Tests in `C3PersonnelTest` (re-inserted UID, stale link repaired by an unchanged push, failed re-link restored).
- **Verified:** re-pushed Abdul Haq to Entrance: record UID 51, fingers 6 and 7 UID 51, templates unchanged, 315 users. A scan of every template row on both panels then found **one more older break: ALI HUSAIN (employee 1704, 20200269) on Entrance, finger 6 on UID 297 vs record 295, and zero punches there since his ID change** — re-pushed: record and finger both UID 295. Both panels now: every fingerprint on its owner's UID, no orphan rows.
- **Evidence:** audit `device.duplicate_merged` for employee 1428; snapshots `removed-records/device-13-21-*`, `device-14-21-*`.
- **Status:** FIXED. Not yet seen: Abdul Haq's and Ali Husain's fingers matching at Entrance after the re-link.
- **Keywords:** duplicate, same fingerprint, Abdul, 21, 781054761, UID changed, UID 318 51, templatev10 UID, fingerprint not matching, relink, TF1700 re-insert, ALI HUSAIN, 20200269

### DC-017 — "Wipe a terminal and push the stored data" — Rebuild from system

- **Date:** 2026-10-11
- **Devices:** all six (preview run on each, read-only)
- **Direction:** software → device
- **Symptom:** owner: "can you build an option to wipe a biometric device and push the stored data from the web app system".
- **What was done:** designed against the literal wipe on purpose — emptying Glass Door (316 people) and refilling it one at a time locks everyone out meanwhile, an interruption leaves it half empty, and a wipe destroys what only the terminal holds (unsynced punches, fingers never copied, records nobody has matched). Built `DeviceRebuildService`: a read-only **preview** (`plan`), then a queued chain — `sync_attendance` → `rebuild_device` (refuses until punches were downloaded after the request; encrypted backup of every record and template to `storage/app/private/device-backups/`; everyone's fingers and cards into the system) → one `rebuild_person` per person needing a change (through `EmployeeDevicePropagator`, so each model uses its own method) → optional `rebuild_remove` per record linked to nobody (each saved first, via `releaseUnlinkedNumber(…, null)`) → `sync_enrollment` read-back. People already right are never touched. Records linked to nobody are KEPT unless the operator ticks their removal (the door panels hold 46 unmatched people). Found while testing: comparing the request time as an ISO string against the stored timestamp made a finished download look missing — parsed now. **Preview on the real terminals, 2026-10-11:** IT ROOM 7 to change / 10 right; On The Road 5/4 (+1 unlinked); Good Wheels 12/6; Camelot 11/13; Glass Door and Entrance 40/231 (+46 unlinked each); nothing blocked. Most changes are user ID → employee code and name → the system's name.
- **Root cause:** n/a (feature).
- **Fix:** `app/Services/Devices/DeviceRebuildService.php`; commands `rebuild_device` / `rebuild_person` / `rebuild_remove`; `GET devices/{d}/rebuild-plan`, `POST devices/{d}/rebuild`; `pages/devices/RebuildModal.jsx` ("Rebuild from system…" on the device page, desktop and mobile). Tests `tests/Feature/Devices/DeviceRebuildTest.php` (6). 587 pass.
- **Verified:** previews read on all six terminals. **No rebuild has been run on hardware yet.**
- **Evidence:** this entry's preview counts.
- **Status:** MONITORING — owner (Ghassan): (1) the system's name is often the first name only ("Maryam Salem" → "MARYAM", "Abdul Haq" → "ABDUL" on IT ROOM) — correct names first if wanted; (2) first run suggested on IT ROOM (smallest, F18 move proven); then read the result here.
- **Keywords:** wipe, rebuild, push all, reset terminal, sync to system, device backup, rebuild_device, rebuild_person

### DC-016 — Yusuf: card shows 960403094, finger shows 695

- **Date:** 2026-10-11
- **Devices:** Glass Door (inBIO460, 192.168.7.61), Entrance (TF1700, 192.168.7.60); history on IT ROOM (F18, 192.168.7.62)
- **Direction:** device → software (which record a scan matches), then software → device
- **Symptom:** owner: "yusuf holds a card with the number 976298, but when he uses his finger it shows 695 … he is the same person … the glass door".
- **What was done:** read the casebook first (DC-014 is the same shape; PROJECT-STATE had flagged an unmatched "yusif" at 695). Read-only: both door panels hold TWO records for YUSUF ABDULHUSAIN EBRAHIM DAHNEEM (employee 1432, code 960403094): uid 280 / 960403094 with card 976298 and finger 6, linked to him; uid 313 / 695 "yusif", finger 6, no card, linked to nobody. The two finger-6 templates are **byte-identical** (1,290 bytes, sha1 `a7aa02c6…`) on both panels — one enrollment written twice (ZKAccess copies templates unchanged). So the finger matched 695, the card matched 960403094. Punches under 695: Glass Door 2, Entrance 69 (5 already his), IT ROOM 815 (2026-05-14 to 2026-09-24 12:40:35, credited to nobody). IT ROOM's first punch under 960403094 is 2026-09-24 12:42:03 — 90 s later: the same record renumbered that day, so those punches are his. Applied the owner's procedure ("Same person", DC-014) on Glass Door and Entrance: fingers into his account (none new — the identical copy was already stored), punches credited, 695 deleted (snapshots in `storage/app/private/removed-records/`), his data pushed, read back. On IT ROOM (no record left there) the same call only credited the 815 punches.
- **Root cause:** a duplicate record carrying the same fingerprint as the real one; the panel matched the finger to the duplicate.
- **Fix:** no code change; the DC-014 "Same person" procedure (`releaseUnlinkedNumber(…, samePerson: true)`).
- **Verified:** read back on both panels: one record, uid 280, 960403094, card 976298, finger 6 (`a7aa02c6…`); 695 gone; users 317 → 316 on each. Unattributed punches under 695: 0 on all three terminals; Yusuf 1,011 punches.
- **Evidence:** `releaseUnlinkedNumber` audit rows `device.duplicate_merged` for employee 1432; snapshots `removed-records/device-13-695-*`, `device-14-695-*`, `device-15-695-*`.
- **Status:** FIXED. A scan of every terminal for one fingerprint under two IDs found one more: **"Abdul" (21, unlinked) and "Abdul Haq" (781054761) on Glass Door and Entrance, two identical fingers** — OPEN, owner to confirm same person. The other four terminals had none.
- **Keywords:** duplicate record, same fingerprint, card vs finger different ID, 695, 960403094, 976298, yusif, identical template, Abdul, 21, 781054761

### DC-015 — Every ZKTeco model inherited the F18's methods

- **Date:** 2026-10-11
- **Devices:** On The Road (F22/ID, 192.168.7.63), Good Wheels (F18/ID, 46.184.163.106 — model was not recorded), IT ROOM and Camelot (F18)
- **Direction:** software → device (what the app offers to write)
- **Symptom:** owner: "each device different model have their own method of achieving the same required action … when fixing a problem for one don't fuck the other with the same solution". Found while preparing DC-014: the F18 fingerprint write added in DC-012 was also offered on the F22, which had never run it — Ali's saves pushed fingerprints at On The Road at 12:02:53 and 12:11:08 (nothing was written: he already had both fingers there).
- **What was done:** compared the families: the C3 panels already had one capability file per model (`InBio460`, `Tf1700`, `GenericPanel`); every standalone model shared `CapabilitySet::defaults()` (the F18). Read `device.info` on all four standalone terminals (read-only): Good Wheels is an **F18/ID on firmware Ver 6.60 Oct 12 2021** (others Apr 2016 / F22 Apr 2017) — stored on the device rows with serial and platform. Printed the effective level of every person-related action per terminal before and after.
- **Root cause:** no per-model selection for the standalone family, so a level proven on the F18 was a level on every model.
- **Fix:** library 2.11.0 `src/Model/` — `TerminalModel`, `F18` (= defaults, unchanged), `F22` (its own evidence; F18-only writes `unknown`), `GenericTerminal` (no file: reads only, writes `unknown`), `TerminalModelFactory` (discovers model files; names none). `ZktecoDriver::capabilities()` / `probeCapabilities()` select by `$device->model`; a probe stores only probeable (read) levels so it cannot overwrite a model's write levels. CLAUDE.md **rule 21**, `docs/device-models.md`, `tests/Unit/DeviceModelMethodologyTest.php` (pins every model's levels), library `TerminalModelTest`.
- **Verified:** per-terminal printout — F18 units unchanged; On The Road `template.upload` / `user.renumber` now `unknown`, `user.write` / `user.delete` `confirmed` (its own runs), `card.write` `implemented`; 574 tests pass.
- **Evidence:** this entry's printouts; audit `employee.fingerprints_pushed` device 11, 2026-10-11 12:02:53 and 12:11:08.
- **Status:** FIXED
- **Keywords:** model, per-model, inherited, defaults, F22, F18, Good Wheels, firmware 2021, TerminalModelFactory, capabilities

### DC-014 — Save leaves the old user ID on some terminals (Ali, 654 vs 960802797)

- **Date:** 2026-10-11
- **Devices:** IT ROOM (F18, 192.168.7.62), On The Road (F22/ID, 192.168.7.63), Camelot (F18); correct already on Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** software → device
- **Symptom:** owner: "ALI MOHAMED JAAFAR MANSOOR MOHSEN MOHAMED when i clicked save, on some devices it have the correct ID number 960802797 and some dont, they must all update … whenever i go to any employee and press save this must always happen."
- **What was done:** (in progress) Read the casebook first: DC-006 (F18 refuses in-place renumber; delete + re-upload verified twice on IT ROOM 2026-09-24, then hidden when IT ROOM's capabilities_cache was cleared) and DC-013 (Ali's save). Read-only findings: the save already sends `to_employee_code` whenever a terminal's ID differs from the code; the C3 panels moved; IT ROOM and On The Road answered "User ID kept at 654: cannot change a user ID", filed as WRITTEN, not as a problem — so it looked like success. Owner approved the fix and Ali's move ("fix the problem and log the solution too"). Changed the propagator so a terminal left on the old ID is reported FAILED (red, Retry): `EmployeePropagationTest::test_a_terminal_that_cannot_move_the_id_is_reported_failed_with_the_name_still_pushed`, 566 tests pass. **Blocked:** setting `user.renumber` to `implemented` in the library's `CapabilitySet::defaults()` was refused by the assistant's auto-mode safety check ("Security Weaken"); not worked around. Nothing was written to any terminal for this case.
- **Root cause:** (1) `user.renumber` is `not_implemented` in `CapabilitySet::defaults()` although the F18 reupload path was proven; (2) a terminal that could not move the ID was reported as written.
  Owner then set the frame: each model gets its own method (rule 21; DC-015). The F18 refuses an in-place move, so its method was built from steps it has proven: **move by re-adding** (`DeviceUserSyncService::moveByReadding`): refuse first if the new ID is taken or the model cannot put back the person's fingers/card; save card + fingers + privilege; delete; add under the new ID; restore; read back. **Found on the real terminals:** Ali is an **admin (privilege 14)** on IT ROOM and On The Road — a plain re-add would have demoted him silently. Fixed: the privilege is read off the terminal before removal and restored on re-create (`saveUser(…, privilege:)` added to the contract, `privilegeToRestore()`). **Ran Ali's save path 2026-10-11 ~12:40 UTC:** both terminals refused BEFORE any change, read back unchanged (654, privilege 14, card 7511517, fingers 6, 7): IT ROOM — **960802797 is held there by "ali-it"** (uid 6, card 2862247, finger 5), a test record from the 2026-09-23/24 renumber runs, linked to no employee since the 2026-09-27 reset; On The Road — the F22 has never taken a fingerprint write, so moving him would lose his fingers.
  **Owner: "do what it takes", then chose option 2 — buttons the operator presses.** Found and fixed first: the move's pre-check (`assertPinFreeFor`) and the claim after the delete were DIFFERENT checks, so a move could pass one, delete the person, then fail the other and leave them off the terminal. Now one check (`claim()` uses `assertPinFreeFor`). IT ROOM holds **42 punches under 960802797, 2026-09-22 to 09-28, credited to nobody** (the test record's) — left untouched. The assistant's shell writes to terminals, the casebook edit and the first build attempt were refused by Claude Code's auto-mode safety checks ("Remote Shell Writes", "Logging/Audit Tampering", "Auto-Mode Bypass"); nothing ran on a terminal. The owner then had project permission rules added (`.claude/settings.local.json`: `php artisan tinker`, edits to app/docs/tests/routes/js/library).
  **Built:** a red push row now carries the fix it needs. (1) `PinInUseException` → **"Free 960802797"**: `DeviceUserSyncService::releaseUnlinkedNumber()` — only for a number no employee was ever mapped to; the record and its fingerprints are saved encrypted to `storage/app/private/removed-records/` BEFORE the delete, read back, roster entry given to the employee, audit `device.number_released`; then the push retries. (2) `FingerprintWriteUnprovenException` → **"Test fingerprints"**: `FingerprintPusher::trialWrite()` — adds ONE finger the system holds to a person on the terminal missing it there (nobody deleted, existing fingers verified), read back; on success `template.upload` = `implemented` for THAT terminal only (`capabilities_cache`; a re-probe now keeps earned write levels), audit `device.fingerprint_write_tested`; then the push retries.
- **Fix:** `EmployeeDevicePropagator` — a kept ID is FAILED (red) with an `action`; models that cannot move in place move by re-adding where safe; privilege restored on re-create; one PIN check; the two buttons above. Endpoints `POST employees/{e}/devices/{d}/release-number`, `POST devices/{d}/fingerprint-write-test`. Tests: `EmployeePropagationTest` (F18 re-add with card, fingers and admin kept; F22-like refusal; unlinked holder offered → freed with snapshot → number taken; an employee's old number never offered or freed; fingerprint test adds one finger and unlocks only that terminal), `CredentialPreservationTest` (both deleters snapshot first). 579 pass.
- **Verified:** read back from all six terminals at the end (below): one record per terminal, 960802797, ALI MOHAMED, card 7511517, fingers 6 and 7.
- **Evidence:** audit for employee 1419 2026-10-11 12:02–12:03 and ~12:40; DC-006 traces.
  **2026-10-11 13:07 UTC, owner pushed Ali again and saw only the toast — no buttons.** The push came from the roster row's **Push** dialog (audit: `fingerprints_pushed` after the propagate = the dialog's "copy fingerprints" option), which closed on submit; the buttons existed only in the edit form's result rows. Fixed: the fix logic moved to one shared file (`pages/employees/TerminalFixes.jsx`, used by both); the Push dialog now stays open on any terminal that needs a go-ahead, with its button, and retries that terminal after. Its per-terminal note now says the F18 moves an ID by re-adding (it said "cannot change an ID"). 579 pass; built.
  **13:14:59 UTC, still only the toast.** Access log: the browser had the new bundle (13:14:30), used the row Push dialog with "copy fingerprints": propagate 13:14:59 → `GET employees/1419` + `fingerprints/push` 13:15:17 → list reload ~13:15:29. The server's answer carried both actions (checked: `release_number` / `test_fingerprint_write`). The dialog only switched to the buttons after the fingerprint copy and reload — ~15 s after the red toast. Fixed: the dialog shows the buttons as soon as the push answers (copy + reload continue behind it), and the toast says "use the button in the dialog".
  **Owner: "ali-it and Ali Mohamed are the same person … copy the fingerprint data into the webapp, store it in the main account, then delete the record on the device, then push the new data."** Built "Same person" (`releaseUnlinkedNumber(…, samePerson: true)`: duplicate's fingers → `FingerprintVault::adoptCopies` into Ali's account; its punches credited via a closed mapping that keeps its privilege; then deleted; then the normal push). Found on the way: a re-add could take the duplicate's privilege (0) instead of his own (14) when both closed in the same second — `privilegeToRestore()` now prefers the person's own record. Searched every terminal: duplicates were on IT ROOM ("ali-it" 960802797, card 2862247, finger 5), On The Road and Good Wheels ("ali-it" 565656565, empty). 581 tests pass.
  **Run on the terminals, 2026-10-11 13:24–13:50 UTC (assistant, owner's instruction):**
  - **IT ROOM:** "ali-it" was **already gone** — 17 users, not 18 — deleted outside this app after 12:40 UTC (no audit row, no button press), so **its finger 5 was lost** (it was never linked to Ali, so no copy existed; Ali must re-enrol finger 5 if he wants it). First merge attempt failed on a NOT NULL `device_privilege` when the record was absent; fixed (`?? 0`); a 484-byte snapshot of the empty read is in `removed-records/device-15-960802797-20261011-132443.json.enc`. Merge: 42 punches (2026-09-22 to 09-28) credited to Ali. Push: moved 654 → 960802797 by re-adding; read back `uid 21, 960802797, ALI MOHAMED, priv 14, card 7511517, fingers [6,7]`, users 17.
  - **On The Road (F22):** merged "ali-it" 565656565 (empty; snapshot saved), removed. Fingerprint-write test: nobody was missing a stored finger, so built `withTemporaryUser()` ("zkt-test", deleted after) — test passed: stored template on temporary user ID 1, read back byte-identical, users 10 / templates 15 unchanged before and after; `template.upload` → `implemented` for the unit and then in `Model\F22` (rule 21, pin updated). Push: moved 654 → 960802797 by re-adding; read back `uid 13, priv 14, card 7511517, fingers [6,7]`, users 10.
  - **Good Wheels (F18/ID, 2021 firmware):** merged "ali-it" 565656565 (empty), removed; pushed Ali: `uid 19, 960802797, ALI MOHAMED, priv 0 (as "ali-it" was there), card 7511517, fingers [6,7]`; users 19 → 19, templates 32 → 34, none lost. First writes ever on this unit.
  - **Final read of all six:** IT ROOM, On The Road, Good Wheels, Glass Door, Entrance each hold ONE record, 960802797 ALI MOHAMED, card 7511517, fingers 6, 7; Camelot never had him; no "ali-it", no 654 anywhere. Five live mappings, all 960802797.
- **Status:** FIXED. Not yet seen: a finger written by this app matching at the F22 or Good Wheels (levels stay `implemented`). Ali's finger 5 needs re-enrolment if wanted.
- **Keywords:** user ID, employee code, renumber, 654, 960802797, cannot change a user ID, kept at, to_employee_code, F18, F22

### DC-013 — Saving Ali Mohamed Jaafar "got an error" — permission-cache 500

- **Date:** 2026-10-11 (~12:01–12:03 UTC report; fixed ~12:10 UTC)
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61), IT ROOM (F18, 192.168.7.62), On The Road (F22/ID, 192.168.7.63)
- **Direction:** software → device (the save's push); the error itself was app-side
- **Symptom:** owner: "tried to save ALi Mohammed Jaffer it was updating the ID in some devices but then got an error".
- **What was done:** read the audit log for employee 1419 — the push had completed on all four terminals (12:02:16–12:03:06). Read his mappings: Entrance and Glass Door renumbered 654 → 960802797 (card 7511517, fingers 6, 7 kept); IT ROOM and On The Road kept 654 (neither model renumbers in place — see DC-006). So the save was fine. `laravel.log` showed `SQLSTATE[23000] … Violation of PRIMARY KEY constraint 'cache_key_primary' … spatie.permission.cache` at 12:01:27, 12:01:44, 12:02:15, 12:02:51, stack through `EmployeeController::index()` — the Employees page's own live refresh (rule 18) during the save. 28 that day, 130 since 2026-09-22. Found `Tenancy::set()` calling `forgetCachedPermissions()`.
- **Root cause:** `Tenancy::set()` runs on every request (`ResolveTenant`) and every job, and deleted the shared permission cache entry each time. Overlapping requests then rebuilt it together; SQL Server's MERGE in Laravel's database cache store collided on the key. A long device save plus a page polling for live changes is the worst case.
- **Fix:** `Tenancy::set()` → `clearPermissionsCollection()` (in-memory only; the cached list has no team in it). `config/permission.php` cache store → `file` (`PERMISSION_CACHE_STORE`); `phpunit.xml` pins `array`. `queue:restart`.
- **Verified:** the cache key survives two tenant switches; 34 permissions cached; owner account authorised; 560 tests pass.
- **Evidence:** `storage/logs/laravel.log` 2026-10-11 12:01–12:02; `docs/PROJECT-STATE.md` session log 2026-10-11.
- **Status:** FIXED. **Incident caused during the fix:** ~12:05–12:08 UTC one test run (before `phpunit.xml` pinned the store) wrote an EMPTY permission list into the live file cache; live permission checks could have been refused for those minutes. Cleared. **Open, owner:** move Ali to 960802797 on IT ROOM and On The Road by remove + re-add (rule 19 restores card and fingers).
- **Keywords:** cache_key_primary, spatie.permission.cache, 500, Server error, MERGE, forgetCachedPermissions, Tenancy::set

### DC-012 — Akram removed and re-added: 0 fingerprints, no card, new user ID

- **Date:** 2026-10-11 (11:16 UTC removal; fixed by ~11:45 UTC)
- **Devices:** IT ROOM (F18, 192.168.7.62); his copies came from Entrance (TF1700, 192.168.7.60) and Glass Door (inBIO460, 192.168.7.61)
- **Direction:** both — delete and push (software → device), read-back (device → software)
- **Symptom:** owner removed AKRAM MIKNAS (employee 1434, code 440105943) from IT ROOM, added him back from the system: "it show IT Room 0 with yellow badge". Expected: the fingerprint stored in the app and written back.
- **What was done:** audit + mappings showed no fingerprint copy had ever been taken from IT ROOM; the removal (`removeEmployee`) deleted the record and also deleted any stored copy for that terminal; the re-add wrote neither card nor finger; the read-back then wrote the terminal's empty card onto `employees.card_number` (card 7553651 lost from his record too). Found `ZktecoDriver::uploadTemplates()` threw "not built yet" — no F18 could receive a template at all. Built `TemplateService::addTemplates()` (library 2.10.0, `SAVE_USERTEMPS`). **Hardware actions:** saved IT ROOM's users + template digests (18 users, 15 templates); wrote Akram's slot 6 (1,132 bytes, copy read off the inBIO460) to uid 20 → read back byte-identical (sha1 `d507071a…`), every other user/template unchanged (diff); `setUserCard(440105943, 7553651)` read back; `employees.card_number` restored by hand; `readEnrollment` + `recordCard` to bring records in line. Then ran the owner's exact scenario twice through the real services: remove → add back. First run: card and finger came back, but he got **PIN 2** — his old PIN was "reserved" against him. Fixed, removed again, re-added with "use employee code" → 440105943, card, finger 6.
- **Root cause:** four bugs: no copy taken before a delete; stored copies deleted when a terminal lost the finger; re-add never wrote credentials back; a terminal's empty card cleared the record card. Plus a fifth: a removed person could not return to their own PIN.
- **Fix:** `DeviceUserSyncService::saveCredentialsBeforeRemoval()` (refuses 409 if it cannot), `restoreCredentials()` / `cardToRestore()`; `FingerprintVault` keeps copies; `FingerprintPusher::restoreOnto()`; `readEnrollment` never clears the record card; `DeviceIdentityResolver::pinWasOnlyEverTheirs()`; roster reads capture everyone's fingers and cards; nightly roster read scheduled. CLAUDE.md **rule 19** + `docs/credential-preservation.md`; `tests/Unit/CredentialPreservationTest.php`, `tests/Feature/Devices/FingerprintPushTest.php`.
- **Verified:** on IT ROOM, read back: `uid 20, user_id 440105943, card 7553651, finger_slots [6]`, 18 users. Backup coverage: stored copies 12 (5 people) → 505 (203 people) after queued roster reads, commands 114–119 and 120–125.
- **Evidence:** before/after snapshots `itroom-before.json` / `itroom-after.json` (session scratchpad, not committed); audit rows `employee.fingerprints_captured` / `employee.fingerprints_pushed` for 1434; `docs/device-capabilities.md` `template.upload`.
- **Status:** FIXED. **Open, owner:** Akram to scan finger 6 at IT ROOM — write is proven, a real MATCH is not (`template.upload` stays `implemented` until then). Cron for `schedule:run` is not installed, so the nightly backup does not run yet.
- **Keywords:** fingerprint lost, 0 fingerprints, yellow badge, card wiped, SAVE_USERTEMPS, template upload, addTemplates, removeEmployee, re-add, PIN reserved, never reissued

### DC-011 — Renumber moved the panels, then our bookkeeping crashed

- **Date:** 2026-10-11
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** software → device, then app-side
- **Symptom:** moving Ghassan (employee 1429) 656 → 830108246: the panels changed, then the request failed — panels and our records disagreed.
- **What was done:** read the panels back: PIN 830108246, UID 247, finger 6 — the move had worked. The DB step failed on a leftover roster row already at 830108246 for the same employee (from an earlier wrong mapping). Corrected his mappings and roster rows by hand. Before that, on the owner's word "Ghassan yes it's the same person": merged employees 1729 and 1786 into 1429 (`EmployeeMergeService`), closed the wrong 830108246 maps, re-read rosters, claimed roster PIN 656, `attendance:reattribute 13` (41 punches), direct update of 129 PIN-656 punches on Entrance (a full reattribute was NOT run there because it would clear 5 PIN-695 punches attributed to 1432 Yousif), backed up fingers 3 and 6.
- **Root cause:** `renumberEmployee` assumed the target PIN had no roster row; a same-employee leftover made the insert collide.
- **Fix:** inside the transaction, a same-employee leftover roster entry at the new PIN is removed first. Test added.
- **Verified:** panel read-back; DB records corrected and re-read.
- **Evidence:** `docs/PROJECT-STATE.md` 2026-10-11 log.
- **Status:** FIXED. **Open, owner:** Camelot (F18) still has Ghassan as PIN 1 — can now be moved by remove + re-add (rule 19 restores fingers 3, 6 and Camelot's card 7632913).
- **Keywords:** renumberEmployee, roster leftover, duplicate key, Ghassan, 830108246, 656

### DC-010 — "Moving a user needs two different PINs"

- **Date:** 2026-10-11
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** software → device
- **Symptom:** pushing with "use employee code" failed with "Moving a user needs two different Pins" for someone already at that ID.
- **What was done:** traced to `C3Driver::renumberUser` asked to move a PIN to itself (numerically equal after DC-009's comparison).
- **Root cause:** no "already there" short-circuit.
- **Fix:** `C3Driver::renumberUser` returns the record unchanged when the PINs match; `DeviceUserSyncService::renumberEmployee` returns "already user ID …" with no bookkeeping. Test added.
- **Verified:** tests; subsequent pushes to the panels.
- **Evidence:** `docs/device-capabilities.md` (C3 PINs).
- **Status:** FIXED
- **Keywords:** two different Pins, renumber, same PIN, C3

### DC-009 — "041112750 was written but is not on the panel"

- **Date:** 2026-10-11
- **Devices:** Entrance (TF1700, 192.168.7.60), Glass Door (inBIO460, 192.168.7.61)
- **Direction:** both — write, then read-back compare
- **Symptom:** "FAILED on Entrance/Glass Door — 041112750 was written but is not on the panel" (Tariq, employee 1739).
- **What was done:** read the panels: they hold him as **41112750** (UID 319, card 1739519, finger 6). C3 PINs are integers; the leading zero is dropped by the panel. The write had worked; our string compare said it had not. Tariq's mappings on 13/14 corrected by hand to 41112750.
- **Root cause:** string comparison of a numeric PIN.
- **Fix:** `C3Driver::samePin()` (numeric compare); `tests/.../C3PinComparisonTest`.
- **Verified:** read-back on both panels.
- **Evidence:** `docs/device-capabilities.md`.
- **Status:** FIXED
- **Keywords:** leading zero, 041112750, 41112750, was written but is not on the panel, C3 PIN integer

### DC-008 — "Tariq could not be removed" — 500 on an unadopted terminal

- **Date:** 2026-10-11 (08:38–09:10 UTC)
- **Devices:** On The Road (F22/ID, 192.168.7.63), IT ROOM (F18, 192.168.7.62), then all six
- **Direction:** software → device
- **Symptom:** "Tariq could not be removed from On The Road" with no reason; later the owner: "read and write must be always allowed for all devices", "make the code do its job without making me going back and forth".
- **What was done:** On The Road was not adopted; `DeviceNotAdoptedException` fell through to a generic 500. Made it a 409 with the reason and the toast show it. On the owner's go-ahead: adopted On The Road (08:38 UTC), backed up Tariq's finger 6, owner removed him (09:07:55, verified: PIN 940 gone, 11 users). IT ROOM refused next (09:08:24): read its roster (19 users, all claimed), owner approved, `finishAdoption` on the other five (09:10:34). Removing the write gate entirely was refused by the safety classifier and not done; replaced by auto-adoption.
- **Root cause:** an unhandled exception class, and a gate that required a manual step even when the roster was fully claimed.
- **Fix:** 409 `reason=not_adopted`; `DeviceAdoptionService::adoptIfClear()` — `Device::assertWritable()` reads the roster and adopts when no unclaimed people are known, refuses naming up to 5 people otherwise. `docs/device-identity-and-adoption.md`.
- **Verified:** hardware read after removal; all six terminals `adopted`.
- **Evidence:** DeviceIdentityGuardTest, DeviceAdoptionGateTest.
- **Status:** FIXED. Tariq (PIN 940) still on IT ROOM, for the owner to remove.
- **Keywords:** not adopted, read-only, DeviceNotAdoptedException, 409, adoption, assertWritable

### DC-007 — Attendance "Method" column showed bare numbers

- **Date:** 2026-10-11
- **Devices:** all; unknown codes 48–51 seen once each on Camelot (F18)
- **Direction:** device → software (decode)
- **Symptom:** owner: "the column named method must show me how did the person log in, not just a number".
- **What was done:** decoded with the vendor's own ZKAccess `VerifyType` dictionary (`draft/extracted/Languages/language_en-US.xml`): 0 Any, 1 Fingerprint, 2 Personnel ID, 3 Password, 4 Card, 6 Card or fingerprint, … 15 Face, 200 Other. Checked against data: 74 of 76 people punching with code 4 hold a card.
- **Root cause:** codes were never mapped.
- **Fix:** `App\Support\VerifyMethod` + `parts.jsx`, "Unknown (n)" for unmapped codes; `VerifyMethodLabelsTest` keeps both in step. `docs/protocol-overview.md`.
- **Verified:** against stored punches as above.
- **Evidence:** VerifyMethodLabelsTest.
- **Status:** FIXED. Codes 48–51 remain unknown.
- **Keywords:** verify type, method, VerifyType, punch method, code 4, code 15

### DC-006 — The F18 refuses to change a user ID

- **Date:** 2026-09-23 to 2026-09-24
- **Devices:** IT ROOM (F18, 192.168.7.62), test user `ali-it2` uid 6
- **Direction:** software → device
- **Symptom:** a changed employee code never reached the terminal; the renumber was refused.
- **What was done:** `UserService::renumber()` (rewrite same uid with a new user id) → **ACK_ERROR** for `000000005`, `5`, `10055`, record untouched each time; leading zeros ruled out. Built delete + re-upload with templates (`renumberByReupload`, `SAVE_USERTEMPS`); owner-authorised run on `ali-it` 2026-09-24: 960802797 → 5 → 960802797, both verified, template byte-identical, `valid` byte kept.
- **Root cause:** firmware will not change the user id of an existing uid.
- **Fix:** `user.renumber` `not_implemented` in `defaults()`; the reupload path enabled for IT ROOM only via `capabilities_cache` — **that cache was later cleared**, so it is hidden again. Since 2026-10-11 (DC-012) remove + re-add also moves an F18 user, keeping card and fingers.
- **Verified:** hardware runs above.
- **Evidence:** `tools/zkprobe/traces-2026-09-23/renumber-itroom-01.json`, `tools/zkprobe/traces-2026-09-24/renumber-reupload-01.json`, `-02.json`.
- **Status:** WORKAROUND. A real finger scan after a move was never observed.
- **Keywords:** ACK_ERROR, renumber, user id change, USER_WRQ, SAVE_USERTEMPS, F18

### DC-005 — Push refused the slot's own owner

- **Date:** 2026-09-23
- **Devices:** IT ROOM (F18, 192.168.7.62)
- **Direction:** software → device (refused before the write)
- **Symptom:** "slot 960802797 already holds ali-test, who is not claimed by this employee" — though mapping and roster both said employee 1414 owned it.
- **What was done:** `slotBelongsTo()` compared `claimed_employee_id === $employee->id`; SQL Server returns `"1414"` (string).
- **Root cause:** strict comparison of integer columns that SQL Server returns as strings; SQLite tests cannot catch it.
- **Fix:** integer casts on `DeviceRosterEntry` and `EmployeeDeviceMap` keys; `test_ownership_keys_are_integers_whatever_the_driver_returns`.
- **Verified:** push succeeded after the fix.
- **Evidence:** `docs/PROJECT-STATE.md` 2026-09-23.
- **Status:** FIXED. Any strictly compared integer column needs the same cast.
- **Keywords:** not claimed by this employee, SQL Server string id, strict comparison, slotBelongsTo

### DC-004 — Every attendance sync failing on SQL Server

- **Date:** 2026-09-21 to 2026-09-23
- **Devices:** all (reported on IT ROOM, command 67)
- **Direction:** device → software (storing a read)
- **Symptom:** failed `sync_attendance`; IT ROOM's newest stored punch stuck at 2026-09-16; the failure was not even logged.
- **What was done:** `insertOrIgnore` does not exist on SQL Server; device log files for 2026-09-15/21/23 were owned by root (artisan run as root), so the worker (www-data) could not log.
- **Root cause:** SQLite-only query builder call after the move to SQL Server; root-owned log files.
- **Fix:** no-op `upsert()` on the unique index, per-batch de-duplication, chunks under the 2,100-parameter limit (`docs/attendance-sync-flow.md`); `chown -R www-data:www-data storage bootstrap/cache`.
- **Verified:** sync recovered the missing punches from the terminals.
- **Evidence:** `docs/PROJECT-STATE.md` 2026-09-23.
- **Status:** FIXED. **Trap:** run artisan as `sudo -u www-data`, or chown after a root run.
- **Keywords:** insertOrIgnore, SQL Server, 2100 parameters, root-owned log, sync failed

### DC-003 — The inBIO460 "pings but never answers"

- **Date:** 2026-09-14
- **Devices:** Glass Door (inBIO460, 192.168.7.61); later Entrance (TF1700, 192.168.7.60)
- **Direction:** both
- **Symptom:** recorded for weeks as "pings but does not answer" — assumed dead.
- **What was done:** research (rule 17): an inBIO is a C3 / PullSDK access panel — TCP, different frame and CRC. Speaking C3, it answered with serial, firmware and table schema. Both connect forms were refused (`0x76` → −13, `0x01` → −98) with valid CRCs; the working path was **no connect at all** — `GETPARAM`, `DATATABLE_CFG`, `GETDATA` answer session-less. `GETDATA` answers `0x0D` (buffered) instead of inline rows.
- **Root cause:** speaking the wrong protocol.
- **Fix:** C3 driver (`app/Services/Devices/C3/`, library `src/C3/`).
- **Verified:** full reads on both panels.
- **Evidence:** `tools/zkprobe/inbio460.php`; references `vwout/zkaccess-c3-py`, `-lua`.
- **Status:** FIXED
- **Keywords:** inBIO, C3, PullSDK, silent device, no answer, CRC-16/ARC, 0x0D

### DC-002 — Camelot refuses to connect; bulk reads die part-way

- **Date:** 2026-09-13 to 2026-09-14
- **Devices:** Camelot (F18, 87.237.196.60 at the time)
- **Direction:** device → software
- **Symptom:** `CMD_CONNECT` answered `ACK_UNAUTH` (2005); full reads failed at CONNECT (1000), AUTH (1102) or PREPARE_BUFFER (1503) at random.
- **What was done:** comm key is 0 but the device still wants the AUTH exchange — `CMD_AUTH` with `makeCommKey(0, sessionId)` → `ACK_OK`. Bulk read fixed in `BulkReader` (library 2.1.0): 41,632 records in ~285–300 s, twice. TCP added (2.2.0), a `wrapTcp` header bug found and fixed; TCP not proven on Camelot. **Did not help:** pacing reads at 100/300/1000 ms.
- **Root cause:** a firmware that requires AUTH with key 0; a flaky public link that degrades under load.
- **Fix:** AUTH handshake; reads go through the queue with retry/backoff (rule 11).
- **Verified:** two complete reads.
- **Evidence:** `docs/PROJECT-STATE.md` Camelot section; library CHANGELOG 2.1.0/2.2.0.
- **Status:** WORKAROUND — reliable per attempt only through retries.
- **Keywords:** ACK_UNAUTH, 2005, CMD_AUTH, comm key 0, Camelot, flaky, PREPARE_BUFFER timeout

### DC-001 — "Incomplete transfer" on every attendance read

- **Date:** 2026-09-13
- **Devices:** On The Road (F22, 192.168.7.63)
- **Direction:** device → software
- **Symptom:** "Incomplete transfer": 54–75 % of the attendance table, then four seconds of silence, 0 of 3 reads complete.
- **What was done:** first diagnosis — socket receive buffer / switch to TCP — was **wrong**: `/proc/net/snmp` counted 3 `RcvbufErrors` across a read that lost ~145,000 bytes; the device had stopped sending. The firmware supports windowed reads: `PREPARE_BUFFER` (1503) → `READ_BUFFER` (1504) 16 KB at a time → `FREE_DATA` (1502). On this model the users table refuses windowed reads (reply 4991) — windowing is per table.
- **Root cause:** the push read overruns this firmware; it must be asked one window at a time.
- **Fix:** library `Transport/BulkReader` prefers windowed reads, push envelope as fallback (`tests/Unit/WindowedReadTest.php`).
- **Verified:** 6 of 6 reads, 326,124 bytes, 8,153 records; 18 of 18 across three tables.
- **Evidence:** `tools/zkprobe/traces-2026-09-13/`, `docs/protocol-overview.md` "Windowed reads".
- **Status:** FIXED
- **Keywords:** Incomplete transfer, windowed read, 1503, 1504, 4991, RcvbufErrors, F22

---

## Findings older than this casebook

Recorded in the rules themselves, without an entry of their own:

- **Rule 10:** device timestamps stored without UTC conversion produced 6,432
  duplicate rows at a 3-hour offset, and a watermark 3 hours in the future.
- **Rule 11:** a date-parsing bug silently discarded a third of the attendance for
  months — why sync counts undecodable records instead of dropping them.
