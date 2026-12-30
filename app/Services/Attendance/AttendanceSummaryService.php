<?php

namespace App\Services\Attendance;

use App\Support\AttendanceRules;
use App\Models\Employee;
use Carbon\Carbon;

/**
 * Computes an employee's per-day attendance breakdown and payroll-hours total
 * against the office's local timezone/shift, moved verbatim (behaviour-wise)
 * out of the old Inertia controller so it can be reused by the JSON API,
 * reports, and dashboards. All queries run under the current tenant scope.
 *
 * Attendance is defined by the first and last punch of each scheduled work day
 * only; a work day with no punches is "absent" unless a holiday or waiver
 * excuses it (then it's credited the full shift so payroll isn't reduced).
 *
 * It reads NOTHING itself. Punches, holidays, waivers and the per-day shift marks
 * all arrive in a SummaryBatch, which one caller builds for a whole roster and this
 * one builds for a single employee. That is what keeps the payroll report and the
 * employee screen on the same arithmetic — see SummaryBatch for the numbers that
 * forced the split.
 */
class AttendanceSummaryService
{
    /**
     * The local-time window a (possibly absent) range actually means: no end
     * date is today, and no start date is the 29 days before that end.
     *
     * Public because callers have to be able to STATE the window they got. A
     * report that defaulted the range and then printed "all dates" on the cover
     * would be describing a different document than the one it is.
     *
     * @return array{0:Carbon,1:Carbon}
     */
    public static function window(?string $from, ?string $to): array
    {
        $tz = config('attendance.timezone');

        $toDate = $to ? Carbon::parse($to, $tz)->endOfDay() : now($tz)->endOfDay();
        $fromDate = $from ? Carbon::parse($from, $tz)->startOfDay() : $toDate->copy()->subDays(29)->startOfDay();

        return [$fromDate, $toDate];
    }

    /**
     * @param  ?SummaryBatch  $batch  rows and shift marks already read for a SET of
     *                                employees over this same window. Pass one when
     *                                summarising more than one person; leaving it
     *                                null builds a batch of this employee alone, so
     *                                both callers run identical code.
     * @return array{employee:array,from:string,to:string,daily:array,off_days:array,categories:array,total_punches:int,total_payroll_hours:float}
     */
    public function summary(Employee $employee, ?string $from = null, ?string $to = null, ?SummaryBatch $batch = null, ?int $forCompany = null): array
    {
        $tz = config('attendance.timezone');

        [$fromDate, $toDate] = self::window($from, $to);

        $batch ??= SummaryBatch::for([$employee], $fromDate, $toDate);

        /*
         * A person at several places (owner, 2026-12-30). Each day belongs to the company where its first punch
         * was (SummaryBatch::dayOwner), is judged by that company's rules, and is counted only in that company's
         * report; a day with no punch (absent, holiday, waiver) only in the main company's. $forCompany asks for
         * one company's share; without it (the person's own report) every company's share is put together, so
         * the person's own totals are the sum of the companies' and no day is counted twice.
         */
        $memberships = $batch->membershipsOf($employee->id);
        if ($memberships !== null && $forCompany === null) {
            return $this->combine(array_map(
                fn (int $c) => $this->summary($employee, $from, $to, $batch, $c),
                $memberships['companies'],
            ), $employee, $memberships);
        }
        $company = $memberships === null ? null : (in_array($forCompany, $memberships['companies'], true) ? $forCompany : $memberships['primary']);
        $isMain = $memberships === null || $company === $memberships['primary'];
        $profile = $memberships === null ? null : $batch->profileForCompany($company);

        $logs = $batch->logsFor($employee->id);

        // Grouped by WORK day: the calendar day for a day shift, and for an overnight one (17:00–02:00)
        // the day its shift began — the 02:00 punch closes the evening before (AttendanceRules::workDayOf).
        $rules = $profile['rules'] ?? $batch->rulesFor($employee->id);
        $workDays = $profile['days'] ?? $batch->daysFor($employee->id);
        $firstDay = $fromDate->format('Y-m-d');
        $lastDay = $toDate->format('Y-m-d');
        // No fixed hours (open 24 hours, 2026-11-26): the work day is found from the punches themselves — a gap
        // of more than 10 hours starts a new one, dated by its first punch — so a night worker's 22:00 in and
        // 06:00 out stay one day.
        $punchesByDay = [];
        $firstDevice = [];
        $previous = null;
        $sessionDay = null;
        foreach ($logs as $log) {
            $local = $log->punched_at->copy()->setTimezone($tz);
            if ($rules->noFixedHours) {
                if ($previous === null || ($local->getTimestamp() - $previous->getTimestamp()) > AttendanceRules::NO_FIXED_HOURS_GAP_MINUTES * 60) {
                    $sessionDay = $local->format('Y-m-d');
                }
                $previous = $local;
                $day = $sessionDay;
            } else {
                $day = $rules->workDayOf($local);
            }
            if ($day >= $firstDay && $day <= $lastDay) {
                $punchesByDay[$day][] = $local;
                $firstDevice[$day] ??= $log->device_id === null ? null : (int) $log->device_id;
            }
        }

        $byDay = [];
        $otherCompanyDays = [];
        foreach ($punchesByDay as $day => $times) {
            // Several places: a day that began at another of their companies is that company's, not this one's.
            if ($memberships !== null && $batch->dayOwner($employee->id, $firstDevice[$day] ?? null) !== $company) {
                $otherCompanyDays[$day] = true;

                continue;
            }
            $byDay[$day] = ['first' => $times[0], 'last' => end($times), 'count' => count($times)];
        }

        $shiftLengthHours = $profile['hours'] ?? $batch->shiftLengthHoursFor($employee->id);

        $categories = [
            'early' => 0, 'come_late' => 0, 'leave_on_time' => 0, 'leave_late' => 0,
            'absent' => 0, 'excused' => 0, 'missed_punch_out' => 0,
        ];
        $daily = [];
        $totalPayrollHours = 0;

        /*
         * The work days, and each day's shift marks, come from the batch. They
         * depend only on the date and the rule set (the employee's company's own,
         * else the default) — so recomputing them here meant four Carbon::parse()
         * calls per person per day, the largest cost in the payroll report.
         */
        foreach ($workDays as $day) {
            $key = $day['key'];
            $info = $byDay[$key] ?? null;
            // Several places: a day another company owns is not this one's, and a day with no punch is only the
            // main company's (never absent, or excused, twice).
            if ($info === null && (($otherCompanyDays[$key] ?? false) || ! $isMain)) {
                continue;
            }
            $holiday = $batch->holidayOn($key, $employee->id, $company);
            $waiver = $batch->waiverOn($employee->id, $key);

            $arrival = null;
            $departure = null;
            $hours = 0;
            $payrollHours = 0;

            if ($info && $rules->noFixedHours) {
                // Open 24 hours: present, never late or early, paid first to last punch.
                $status = 'present';
                $arrival = 'early';
                $categories['early']++;
                if ($info['count'] > 1) {
                    $departure = 'leave_on_time';
                    $categories['leave_on_time']++;
                    $hours = round($info['first']->diffInMinutes($info['last']) / 60, 1);
                    $payrollHours = $hours;
                } else {
                    $categories['missed_punch_out']++;
                }
            } elseif ($info) {
                $status = 'present';
                $expectedStart = $day['expectedStart'];
                $expectedEnd = $day['expectedEnd'];

                $arrival = $info['first']->lte($expectedStart) ? 'early' : 'come_late';
                $categories[$arrival]++;

                if ($info['count'] > 1) {
                    $departure = $info['last']->gte($expectedEnd) ? 'leave_late' : 'leave_on_time';
                    $categories[$departure]++;
                    $hours = round($info['first']->diffInMinutes($info['last']) / 60, 1);

                    $windowStart = $day['windowStart'];
                    $windowEnd = $day['windowEnd'];
                    $clippedStart = $info['first']->greaterThan($windowStart) ? $info['first'] : $windowStart;
                    $clippedEnd = $info['last']->lessThan($windowEnd) ? $info['last'] : $windowEnd;
                    $payrollHours = $clippedEnd->greaterThan($clippedStart)
                        ? round($clippedStart->diffInMinutes($clippedEnd) / 60, 1)
                        : 0;
                } else {
                    $categories['missed_punch_out']++;
                }
            } elseif ($holiday || $waiver) {
                $status = 'excused';
                $categories['excused']++;
                $payrollHours = $shiftLengthHours;
            } else {
                $status = 'absent';
                $categories['absent']++;
            }

            $totalPayrollHours += $payrollHours;

            $daily[] = [
                'date' => $key,
                'status' => $status,
                'excused_reason' => $holiday?->name ?? $waiver?->reason ?? ($waiver ? 'Waived' : null),
                'excused_source' => $holiday ? 'holiday' : ($waiver ? 'waiver' : null),
                'hours' => $hours,
                'payroll_hours' => $payrollHours,
                'first' => $info ? $info['first']->format('g:i A') : null,
                'last' => $info ? $info['last']->format('g:i A') : null,
                // Minutes after local midnight, for charts that plot time of day.
                // Past 1440 for the small hours of an overnight shift (02:00 = 1560), so they compare with
                // AttendanceRules::endMinutes() directly.
                'first_minutes' => $info ? AttendanceRules::minutesInto($info['first'], $key) : null,
                'last_minutes' => $info && $info['count'] > 1 ? AttendanceRules::minutesInto($info['last'], $key) : null,
                'arrival' => $arrival,
                'departure' => $departure,
                'missed_punch_out' => $info !== null && $info['count'] === 1,
                // Several places: which company this day belongs to (null for everyone else).
                'company_id' => $company,
            ];
        }

        /*
         * Punches on days that are NOT scheduled work days. They count toward none of
         * the figures above — a Saturday is never late or absent — but they are real
         * attendance, and a statement that printed only work days would show somebody
         * who came in on their day off as not having come in at all.
         */
        $workDayKeys = array_flip(array_column($workDays, 'key'));
        $offDays = [];
        foreach ($byDay as $key => $info) {
            if (isset($workDayKeys[$key])) {
                continue;
            }
            $offDays[] = [
                'date' => $key,
                'first_minutes' => AttendanceRules::minutesInto($info['first'], $key),
                'last_minutes' => $info['count'] > 1 ? AttendanceRules::minutesInto($info['last'], $key) : null,
                'missed_punch_out' => $info['count'] === 1,
            ];
        }

        return [
            'employee' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'employee_code' => $employee->employee_code,
                'email' => $employee->email,
                'department' => $employee->department,
                'photo_url' => $employee->photo_url,
                'is_active' => $employee->is_active,
            ],
            'from' => $fromDate->format('Y-m-d'),
            'to' => $toDate->format('Y-m-d'),
            'daily' => $daily,
            'off_days' => $offDays,
            'categories' => $categories,
            'total_punches' => $memberships === null ? $logs->count() : array_sum(array_column($byDay, 'count')),
            'total_payroll_hours' => round($totalPayrollHours, 1),
        ];
    }

    /**
     * One person's report over all their companies (2026-12-30): each company's share, put together. A day
     * appears once (in the company that owns it), so the totals are the sum of the shares.
     *
     * @param  list<array<string,mixed>>  $parts
     */
    private function combine(array $parts, Employee $employee, array $memberships): array
    {
        $first = $parts[0];
        $daily = array_merge(...array_column($parts, 'daily'));
        usort($daily, fn ($a, $b) => strcmp($a['date'], $b['date']));
        $offDays = array_merge(...array_column($parts, 'off_days'));
        usort($offDays, fn ($a, $b) => strcmp($a['date'], $b['date']));
        $categories = $first['categories'];
        foreach (array_slice($parts, 1) as $p) {
            foreach ($p['categories'] as $k => $v) {
                $categories[$k] = ($categories[$k] ?? 0) + $v;
            }
        }

        return array_merge($first, [
            'daily' => $daily,
            'off_days' => $offDays,
            'categories' => $categories,
            'total_punches' => array_sum(array_column($parts, 'total_punches')),
            'total_payroll_hours' => round(array_sum(array_column($parts, 'total_payroll_hours')), 1),
        ]);
    }
}
