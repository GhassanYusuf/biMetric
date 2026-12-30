#!/usr/bin/env bash
# Installs the two queue workers (owner, 2026-12-30). Run as root:  sudo bash deploy/install-queue-workers.sh
#   1. .env: DB_QUEUE_RETRY_AFTER=1900 (above the workers' --timeout=1800), so a long job is never run twice
#   2. zkt-queue.service (now also reading the "interactive" queue) and zkt-queue-2.service
#   3. restart the first, start and enable the second
set -euo pipefail
APP=/var/www/zkt
cd "$APP"

if grep -q '^DB_QUEUE_RETRY_AFTER=' .env; then
    sed -i 's/^DB_QUEUE_RETRY_AFTER=.*/DB_QUEUE_RETRY_AFTER=1900/' .env
else
    printf '\n# Above the queue workers'"'"' --timeout=1800, so a long job is never handed to the other worker (2026-12-30).\nDB_QUEUE_RETRY_AFTER=1900\n' >> .env
fi
echo ".env: $(grep '^DB_QUEUE_RETRY_AFTER=' .env)"

install -o root -g root -m 0644 deploy/systemd/zkt-queue.service /etc/systemd/system/zkt-queue.service
install -o root -g root -m 0644 deploy/systemd/zkt-queue-2.service /etc/systemd/system/zkt-queue-2.service
systemctl daemon-reload
systemctl restart zkt-queue
systemctl enable --now zkt-queue-2
sleep 3
for u in zkt-queue zkt-queue-2; do printf '%-12s %s\n' "$u" "$(systemctl is-active "$u")"; done
pgrep -af 'queue:work' | grep -v pgrep
