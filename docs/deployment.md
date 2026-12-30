# Deployment and CI/CD

**Last updated: 2026-12-27** (owner's decisions that day: deploy on every push to `main`; migrations only
when approved).

## What happens on a push

| Step | Where | What |
|---|---|---|
| **test** | a GitHub machine (`ubuntu-latest`) | `composer install`, the full PHP suite on SQLite, `npm ci` and `npm run build`. No production data and no production database is involved. |
| **deploy** | **this server**, through a self-hosted runner labelled `zkt-production` | Only for a push to `main` whose tests passed: `sudo /usr/local/sbin/zkt-deploy <sha> <migrate\|no-migrate>` |

The workflow is `.github/workflows/ci-cd.yml`; the deploy is `scripts/deploy.sh`, **installed** as
`/usr/local/sbin/zkt-deploy`. It is installed rather than run from the repository so that a push cannot
change what runs as root. After editing `scripts/deploy.sh`, install it again (one-time setup, step 4).

### The deploy refuses BEFORE changing anything when

- another deploy is running;
- the live folder has **uncommitted changes**, or **commits that are not on GitHub**. Push them first. Work
  committed straight on this server is still fine, as long as it is pushed;
- the commit is not on `origin/main`;
- the commit brings a **database migration** and the run was not approved for one.

### Migrations

A push that adds a migration stops with "this deploy brings database migrations" and the list. Nothing was
changed. To run it: **GitHub → Actions → CI/CD → Run workflow**, branch `main`, tick **Run database
migrations**. That deploy puts the site in maintenance mode, runs `php artisan migrate --force`, and brings
it back, even if the migration fails.

### After the deploy

It fast-forwards the live folder, runs `composer install` (when `composer.lock` changed, or on a re-run),
the migrations if approved, `npm ci` (when `package-lock.json` changed), `npm run build`, and
`php artisan queue:restart`. Then it checks three things: the site answers `/app/login` with 200,
`zkt-queue` is active, and www-data's crontab has `schedule:run`. A failed check marks the run red and prints
the exact command to go back to the previous commit.

The log is the workflow run, and `storage/logs/deploy.log`.

## One-time setup

These steps need **admin** on `GhassanYusuf/biMetric` (secrets and runners), and root on this server.

### 1. A read-only key for the device library (for the test job)

On your own computer, not this server, so the private key never passes through anything else:

```
ssh-keygen -t ed25519 -N "" -C "biMetric CI (read-only)" -f bimetric-ci
```

- `GhassanYusuf/biometric-protocol` → Settings → **Deploy keys** → Add: paste `bimetric-ci.pub`, title
  "biMetric CI", **leave "Allow write access" off**.
- `GhassanYusuf/biMetric` → Settings → Secrets and variables → **Actions** → New repository secret:
  name `BIOMETRIC_LIBRARY_KEY`, value = the whole content of `bimetric-ci` (the private file).
- Delete both files from your computer afterwards.

### 2. The `production` environment (optional, recommended)

`GhassanYusuf/biMetric` → Settings → **Environments** → New environment `production`. Under "Deployment
branches" allow only `main`. GitHub creates the environment on the first deploy if you skip this, but
without the branch rule.

### 3. The runner on this server

Create a user for it. The runner never runs as root; it only runs `zkt-deploy` through sudo.

```
sudo useradd --system --create-home --shell /bin/bash github-runner
```

Then follow **`GhassanYusuf/biMetric` → Settings → Actions → Runners → New self-hosted runner → Linux x64**.
That page shows the exact download and the one-time token. Run its commands **as `github-runner`** in
`/home/github-runner/actions-runner`, and when `./config.sh` asks:

- runner group: default
- name: `zkt-production`
- **labels: `zkt-production`**
- work folder: default

Then, as root, in that folder, install it as a service that starts on boot:

```
cd /home/github-runner/actions-runner
sudo ./svc.sh install github-runner
sudo ./svc.sh start
```

### 4. Install the deploy script and allow the runner to run it

```
sudo install -o root -g root -m 0755 /var/www/zkt/scripts/deploy.sh /usr/local/sbin/zkt-deploy
echo 'github-runner ALL=(root) NOPASSWD: /usr/local/sbin/zkt-deploy' | sudo tee /etc/sudoers.d/zkt-deploy
sudo chmod 440 /etc/sudoers.d/zkt-deploy
sudo visudo -cf /etc/sudoers.d/zkt-deploy
```

### 5. First run

GitHub → Actions → CI/CD → **Run workflow** on `main`. Both jobs should go green, and
`storage/logs/deploy.log` should end with `deployed <sha>`.

## Queue workers (2026-12-30)

Two identical workers, `zkt-queue` and `zkt-queue-2`. The service files are in `deploy/systemd/` and are
installed by `sudo bash deploy/install-queue-workers.sh`.

- **Two lanes.** `--queue=interactive,default`: what an operator waits on goes on `interactive`
  (`DeviceCommand::INTERACTIVE`: push, remove, enrol, delete finger, clear card, restart, read info, rebuild one
  person). Both workers take that lane first. The hourly reads, clock jobs, health checks and roster reads stay
  on `default`. Before this, a push waited about 11 minutes behind the 09:00 reads.
- **Two workers.** A long read on one terminal (JJs took about 4 minutes) no longer holds up another terminal.
  Two jobs never touch the same terminal at once: `ProcessDeviceCommand`'s per-device lock.
- **`DB_QUEUE_RETRY_AFTER=1900` in `.env`**, above `--timeout=1800`. Without it, a job still running after the
  default 90 s would be handed to the other worker and run twice. A City One push takes about 150 s.
- **`TimeoutStopSec=1900`:** a stop or restart lets the job in hand finish, so a push is never cut off between
  removing and re-adding someone.
- `php artisan queue:restart` restarts both workers.

On a new server, run `deploy/install-queue-workers.sh` after the code and `.env` are in place.

## Staging (CT104 `ZktStaging`, 192.168.1.57)

A second LXC exists for staging (owner, 2026-12-27). Not wired into the pipeline yet. The natural next step
is a second runner there, labelled `zkt-staging`, deploying pull requests or a `staging` branch, with its own
`.env` (its own database, never `NewAttendance`) and **no real terminals**. See PROJECT-STATE, "Servers".

## Going back

The failing run prints the command. In general:

```
cd /var/www/zkt && sudo git reset --hard <previous-sha> && sudo npm run build && sudo -u www-data php artisan queue:restart
```

A migration is not undone by this. Roll it back with `php artisan migrate:rollback` only when its `down()`
is safe, and read it first.

## Moving to another server

The workflow and the scripts travel in git. What does not, and has to be redone on the new server:

1. PHP 8.4 (pdo_sqlsrv, sqlsrv, pdo_sqlite, bcmath, zip), Node 20, Composer, Apache with `AllowOverride All`.
   Keep `/icons/` free: Apache's default `alias.conf` takes it, which is why the app icons are at
   `/app-icons/`.
2. `git clone` into `/var/www/zkt` and set owner `www-data`.
3. Copy **`.env`** (database, MQTT, app key) and the files outside git:
   - `storage/app/private` (the training video, among others)
   - `storage/app/public` (employee photos and company logos)
   - `draft/` if it is still wanted
4. Root's SSH access to the **device library**: a deploy key on `GhassanYusuf/biometric-protocol` and the
   `github-biometric` host alias (`docs/library-installation.md`). Then
   `composer install && npm ci && npm run build`.
5. The queue worker service `zkt-queue` (systemd) and www-data's crontab line
   `* * * * * cd /var/www/zkt && php artisan schedule:run >> /dev/null 2>&1`. Verify a real scheduled run,
   not `schedule:list` (DC-023).
6. Network: the new server must reach SQL Server (192.168.7.8), the LAN terminals (192.168.7.x) and the
   internet terminals. Their sites may only accept the old server's address.
7. Cloudflare / DNS for zkt.takeone.bh.
8. Steps 3 and 4 of the one-time setup above, on the new server. Then remove the old runner in GitHub →
   Settings → Actions → Runners.
