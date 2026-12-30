#!/usr/bin/env bash
#
# biMetric deploy (owner, 2026-12-27). Run by the CI/CD workflow's deploy job, as root through sudo:
#
#     sudo /usr/local/sbin/zkt-deploy <commit-sha> <migrate|no-migrate>
#
# It is INSTALLED, not run from the repository (docs/deployment.md, one-time setup). A push therefore cannot
# change what runs as root without someone re-installing this file by hand.
#
# Order, and the refusals that come BEFORE anything changes:
#   1. one deploy at a time (lock)
#   2. refuse if the live folder has uncommitted changes, or commits that are not on GitHub
#   3. refuse if the commit is not on origin/main
#   4. refuse if it brings a migration and the run was not approved for migrations
#   -- nothing has changed up to here --
#   5. fast-forward to the commit; packages; migrations (approved only, with maintenance mode); frontend
#      build; queue restart
#   6. checks: the site answers, the queue worker runs, the scheduler is in cron
#
# Output goes to the workflow log and to storage/logs/deploy.log.
set -euo pipefail

APP=/var/www/zkt
TARGET="${1:?usage: zkt-deploy <commit-sha> <migrate|no-migrate>}"
MIGRATE="${2:-no-migrate}"
LOG="$APP/storage/logs/deploy.log"
WWW=www-data
# Git refuses folders owned by another user (the code is www-data's, this runs as root), and composer reads
# the device library through git too. Trust them for this run only, so a fresh server needs no global config.
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'

exec > >(tee -a "$LOG") 2>&1
say() { printf '%s  %s\n' "$(date -u '+%Y-%m-%d %H:%M:%S UTC')" "$*"; }
fail() { say "REFUSED: $*"; exit 1; }
as_www() { sudo -u "$WWW" -H "$@"; }

exec 9>/var/lock/zkt-deploy.lock
flock -n 9 || fail "another deploy is running."

cd "$APP"
say "deploy of $TARGET requested ($MIGRATE)"

# 2. The live folder must hold nothing GitHub does not.
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    git status --short --untracked-files=no | head -20
    fail "the live folder has uncommitted changes (above). Commit and push them, or discard them, then run again."
fi
git fetch --quiet origin main
if [ -n "$(git rev-list origin/main..HEAD)" ]; then
    git log --oneline origin/main..HEAD
    fail "the live folder has commits that are not on GitHub (above). Push them first."
fi

# 3. Only a commit on main.
git cat-file -e "$TARGET^{commit}" 2>/dev/null || fail "commit $TARGET is not known here after fetching."
git merge-base --is-ancestor "$TARGET" origin/main || fail "commit $TARGET is not on origin/main."
OLD=$(git rev-parse HEAD)
if [ "$OLD" != "$TARGET" ] && ! git merge-base --is-ancestor "$OLD" "$TARGET"; then
    fail "the live folder ($OLD) is not behind $TARGET; nothing to fast-forward."
fi

# 4. Migrations: the files in the target commit that the database has not run.
NEW_FILES=$(git ls-tree --name-only "$TARGET" database/migrations/ | sed -e 's#^database/migrations/##' -e 's#\.php$##' | sort)
RAN=$(as_www php -r '
    require "vendor/autoload.php"; $app = require "bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    echo implode("\n", Illuminate\Support\Facades\DB::table("migrations")->pluck("migration")->all());' | sort)
PENDING=$(comm -23 <(printf '%s\n' "$NEW_FILES") <(printf '%s\n' "$RAN") | sed '/^$/d' || true)
if [ -n "$PENDING" ] && [ "$MIGRATE" != "migrate" ]; then
    printf '  pending: %s\n' $PENDING
    fail "this deploy brings database migrations (above). Nothing was changed. Run it from Actions > CI/CD > Run workflow with \"Run database migrations\" ticked."
fi

# -- from here on the live system changes --
say "updating $OLD -> $TARGET"
git merge --ff-only --quiet "$TARGET"
chown -R --from=root "$WWW:$WWW" "$APP" 2>/dev/null || true

LOCK_CHANGED=$(git diff --name-only "$OLD" "$TARGET" -- composer.lock package-lock.json || true)

# Packages. Composer runs as root: root holds the deploy key for the device library (docs/library-installation.md).
if [ "$OLD" = "$TARGET" ] || printf '%s' "$LOCK_CHANGED" | grep -q composer.lock; then
    COMPOSER_ALLOW_SUPERUSER=1 composer install --no-interaction --prefer-dist --optimize-autoloader --no-progress
    chown -R "$WWW:$WWW" "$APP/vendor"
fi

if [ -n "$PENDING" ]; then
    say "running migrations: $(echo $PENDING)"
    as_www php artisan down --retry=15 || true
    trap 'as_www php artisan up || true' EXIT
    as_www php artisan migrate --force
    as_www php artisan up
    trap - EXIT
fi

if printf '%s' "$LOCK_CHANGED" | grep -q package-lock.json; then
    npm ci --no-audit --no-fund
fi
npm run build
chown -R "$WWW:$WWW" "$APP/public/build"

as_www php artisan queue:restart

# 6. Checks.
sleep 3
problems=()
code=$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: zkt.takeone.bh' http://127.0.0.1/app/login || echo 000)
[ "$code" = 200 ] || problems+=("the site answered $code instead of 200")
for w in zkt-queue zkt-queue-2; do
    systemctl is-active --quiet "$w" || problems+=("the queue worker $w is not running")
done
crontab -l -u "$WWW" 2>/dev/null | grep -q 'schedule:run' || problems+=("the scheduler is missing from www-data's crontab")

if [ ${#problems[@]} -gt 0 ]; then
    printf '  problem: %s\n' "${problems[@]}"
    say "DEPLOYED $TARGET WITH PROBLEMS. To go back: cd $APP && git reset --hard $OLD && npm run build && sudo -u $WWW php artisan queue:restart"
    exit 1
fi
say "deployed $TARGET. Previous: $OLD"
