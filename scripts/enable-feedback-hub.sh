#!/usr/bin/env bash
# Bật Feedback Hub cho tizia.vn trong MỘT lần chạy (xem docs/feedback-hub.md).
#
#   bash scripts/enable-feedback-hub.sh
#
# Làm lần lượt:  1) tạo/cập nhật dự án "tizia" trên hub từ docs/feedback-hub.project.json
#                2) nhập 227 yêu cầu cũ vào hub (nếu bạn đưa khoá operator; bỏ trống thì bỏ qua bước này)
#                3) ghi FEEDBACK_HUB_URL + FEEDBACK_HUB_SECRET vào .env trên prod (có sao lưu) rồi tạo lại container
#                4) kiểm tra /api/feedback-config trả enabled:true
# Mật khẩu / khoá chỉ gõ vào đây (ẩn), không in ra, không ghi vào repo. Khoá ký đi thẳng từ hub sang .env prod
# qua ssh (stdin), không qua dòng lệnh. Muốn quay lại hộp cũ: xoá 2 dòng FEEDBACK_HUB_* trong .env prod rồi
# `docker compose up -d --force-recreate --no-deps tizia`.
set -euo pipefail

HUB_URL="${HUB_URL:-https://fit.neu.edu.vn/feedbackhub}"
HUB_REPO="${HUB_REPO:-$HOME/Documents/Code/FeedbackHub}"
SSH_HOST="${SSH_HOST:?đặt SSH_HOST = alias ssh của máy chủ (trong ~/.ssh/config)}"
PROD_DIR="${PROD_DIR:?đặt PROD_DIR = thư mục mã nguồn trên máy chủ (nơi có .env)}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"

[ -f "$HUB_REPO/scripts/setup-project.mjs" ] || { echo "Không thấy $HUB_REPO/scripts/setup-project.mjs (đặt HUB_REPO=…)"; exit 1; }

echo "Hub: $HUB_URL"
read -r -p "Email quản trị hub: " HUB_ADMIN_EMAIL
read -r -s -p "Mật khẩu quản trị hub (ẩn): " HUB_ADMIN_PASSWORD; echo
read -r -s -p "Khoá operator fhk_o_… để nhập yêu cầu cũ (ẩn; Enter để bỏ qua): " HUB_OPERATOR_KEY; echo

echo; echo "1/4 Tạo/cập nhật dự án trên hub…"
OUT="$(HUB_URL="$HUB_URL" HUB_ADMIN_EMAIL="$HUB_ADMIN_EMAIL" HUB_ADMIN_PASSWORD="$HUB_ADMIN_PASSWORD" \
  node "$HUB_REPO/scripts/setup-project.mjs" "$HERE/docs/feedback-hub.project.json" --print-secret)"
echo "$OUT" | grep -v '^Khoá ký token'
SECRET="$(echo "$OUT" | sed -n 's/^Khoá ký token[^:]*: //p')"
unset HUB_ADMIN_PASSWORD
[ "${#SECRET}" -ge 16 ] || { echo "Không lấy được khoá ký — dừng, chưa đổi gì trên prod."; exit 1; }

if [ -n "$HUB_OPERATOR_KEY" ]; then
  echo; echo "2/4 Nhập yêu cầu cũ (thử khô trước)…"
  ssh "$SSH_HOST" "docker exec tizia node scripts/hub-import.mjs --dry-run --hub '$HUB_URL' --project tizia" | tail -8
  read -r -p "Nhập thật? [y/N] " yn
  if [ "$yn" = y ] || [ "$yn" = Y ]; then
    printf '%s\n' "$HUB_OPERATOR_KEY" | ssh "$SSH_HOST" \
      "read -r k; docker exec -e HUB_OPERATOR_KEY=\"\$k\" tizia node scripts/hub-import.mjs --hub '$HUB_URL' --project tizia" | tail -12
  else
    echo "Bỏ qua nhập thật."
  fi
else
  echo; echo "2/4 Bỏ qua nhập yêu cầu cũ (không có khoá operator) — chạy sau bằng lệnh trong docs/feedback-hub.md."
fi
unset HUB_OPERATOR_KEY

echo; echo "3/4 Ghi .env prod và tạo lại container tizia…"
printf '%s\n' "$SECRET" | ssh "$SSH_HOST" "set -e; cd '$PROD_DIR'; read -r s
  cp .env .env.bak-feedbackhub-\$(date +%Y%m%d%H%M%S)
  grep -v '^FEEDBACK_HUB_' .env > .env.new || true
  printf 'FEEDBACK_HUB_URL=%s\nFEEDBACK_HUB_SECRET=%s\n' '$HUB_URL' \"\$s\" >> .env.new
  cat .env.new > .env; rm -f .env.new
  docker compose up -d --force-recreate --no-deps tizia >/dev/null 2>&1"
unset SECRET

echo; echo "4/4 Kiểm tra…"
for i in 1 2 3 4 5 6 7 8; do
  R="$(curl -s -m 10 https://tizia.vn/api/feedback-config || true)"
  case "$R" in *'"enabled":true'*) echo "OK: $R"; exit 0;; esac
  sleep 5
done
echo "Chưa thấy enabled:true (nhận: ${R:-trống}). Xem: ssh $SSH_HOST 'docker logs --tail 40 tizia'"; exit 1
