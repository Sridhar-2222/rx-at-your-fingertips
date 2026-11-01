#!/usr/bin/env bash
# Exercises simultaneous confirmations against the synthetic fixture built by local-db-test.sh.
# Never use this script against a hosted or production database.
set -euo pipefail
DBURL="${1:?pass the local throwaway DB URL from local-db-test.sh}"
case "$DBURL" in
  *localhost*|*127.0.0.1*|*host=/*) ;;
  *) echo "Refusing: database URL must be local" >&2; exit 2 ;;
esac
DIST='85000000-0000-0000-0000-00000000000d'
CHEM1='85000000-0000-0000-0000-00000000000c'
CHEM2='85000000-0000-0000-0000-00000000000e'
CHEM_USER1='00000000-0000-0000-0000-000000000861'
CHEM_USER2='00000000-0000-0000-0000-000000000862'
DIST_USER1='00000000-0000-0000-0000-000000000851'
DIST_USER2='00000000-0000-0000-0000-000000000852'
tmp="$(mktemp -d)"
gate_pid=""; response1_pid=""; response2_pid=""
cleanup() {
  for pid in "$response1_pid" "$response2_pid" "$gate_pid"; do
    [ -n "$pid" ] && kill "$pid" 2>/dev/null || true
  done
  rm -rf "$tmp"
}
trap cleanup EXIT
psqlq=(psql "$DBURL" -qAt -v ON_ERROR_STOP=1)

inventory="$("${psqlq[@]}" -c "SELECT id FROM public.distributor_inventory WHERE distributor_id='$DIST' AND source_product_name='TEST Paracetamol 500' AND is_active ORDER BY id LIMIT 1")"
[ -n "$inventory" ] || { echo "FAIL concurrency fixture inventory missing" >&2; exit 1; }
available="$("${psqlq[@]}" -c "SELECT (i.on_hand - coalesce(sum(r.reserved_qty) FILTER (WHERE r.status='reserved'),0))::text FROM public.distributor_inventory i LEFT JOIN public.distributor_stock_reservations r ON r.inventory_id=i.id WHERE i.id='$inventory' GROUP BY i.on_hand")"
awk -v n="$available" 'BEGIN { exit !(n > 0) }' || { echo "FAIL concurrency fixture has no available stock" >&2; exit 1; }

submit_order() {
  local user="$1" chemist="$2"
  "${psqlq[@]}" <<SQL | awk 'NF { value=$0 } END { print value }'
SELECT t.as_user('$user');
SELECT public.submit_order('$chemist', '$DIST', gen_random_uuid(), 'synthetic concurrency test',
  jsonb_build_array(jsonb_build_object('product_name','TEST Paracetamol 500','inventory_id','$inventory','qty',$available)));
RESET ROLE;
SQL
}
order1="$(submit_order "$CHEM_USER1" "$CHEM1")"
order2="$(submit_order "$CHEM_USER2" "$CHEM2")"
[ -n "$order1" ] && [ -n "$order2" ] && [ "$order1" != "$order2" ] || { echo "FAIL could not create two distinct pending requests" >&2; exit 1; }
item1="$("${psqlq[@]}" -c "SELECT id FROM public.order_items WHERE order_id='$order1' ORDER BY id LIMIT 1")"
item2="$("${psqlq[@]}" -c "SELECT id FROM public.order_items WHERE order_id='$order2' ORDER BY id LIMIT 1")"

# Hold the inventory row lock until both SECURITY DEFINER confirmation calls are blocked on it.
PGAPPNAME=rxf-stock-lock-gate "${psqlq[@]}" -c "BEGIN; SELECT id FROM public.distributor_inventory WHERE id='$inventory' FOR UPDATE; SELECT pg_sleep(15); COMMIT;" >"$tmp/gate.out" 2>&1 &
gate_pid=$!
for _ in $(seq 1 100); do
  gate_ready="$("${psqlq[@]}" -c "SELECT count(*) FROM pg_stat_activity WHERE application_name='rxf-stock-lock-gate' AND state='active' AND query ILIKE '%pg_sleep(15)%'")"
  [ "${gate_ready:-0}" -ge 1 ] && break
  kill -0 "$gate_pid" 2>/dev/null || { cat "$tmp/gate.out"; echo "FAIL inventory lock gate ended early" >&2; exit 1; }
  sleep 0.1
done
if [ "${gate_ready:-0}" -lt 1 ]; then echo "FAIL inventory row lock gate did not reach its hold point" >&2; exit 1; fi

respond() {
  local user="$1" order="$2" item="$3" app="$4" out="$5"
  PGAPPNAME="$app" "${psqlq[@]}" >"$out" 2>&1 <<SQL
SELECT t.as_user('$user');
SELECT public.respond_order('$order', false,
  jsonb_build_array(jsonb_build_object('id','$item','confirmed_qty',$available)));
RESET ROLE;
SQL
}
respond "$DIST_USER1" "$order1" "$item1" "rxf-stock-race-1" "$tmp/response1.out" & response1_pid=$!
respond "$DIST_USER2" "$order2" "$item2" "rxf-stock-race-2" "$tmp/response2.out" & response2_pid=$!

simultaneous=0
for _ in $(seq 1 80); do
  waiting="$("${psqlq[@]}" -c "SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND application_name IN ('rxf-stock-race-1','rxf-stock-race-2') AND state='active' AND wait_event_type='Lock' AND query ILIKE '%respond_order%'")"
  if [ "${waiting:-0}" -ge 2 ]; then simultaneous=1; break; fi
  sleep 0.1
done
wait "$gate_pid"
gate_pid=""
set +e
wait "$response1_pid"; status1=$?
wait "$response2_pid"; status2=$?
set -e
response1_pid=""; response2_pid=""

if [ "$simultaneous" -ne 1 ]; then
  echo "FAIL both confirmation sessions were not simultaneously waiting on the inventory lock" >&2
  "${psqlq[@]}" -c "SELECT application_name, state, wait_event_type, wait_event, left(query,120) FROM pg_stat_activity WHERE application_name LIKE 'rxf-stock-%'" >&2 || true
  cat "$tmp/response1.out" "$tmp/response2.out" >&2
  exit 1
fi
if ! { [ "$status1" -eq 0 ] && [ "$status2" -ne 0 ]; } && ! { [ "$status2" -eq 0 ] && [ "$status1" -ne 0 ]; }; then
  echo "FAIL expected exactly one successful and one rejected simultaneous confirmation" >&2
  cat "$tmp/response1.out" "$tmp/response2.out" >&2
  exit 1
fi
if [ "$status1" -ne 0 ] && ! grep -q 'insufficient_stock' "$tmp/response1.out"; then
  cat "$tmp/response1.out" >&2; echo "FAIL losing confirmation did not report insufficient_stock" >&2; exit 1
fi
if [ "$status2" -ne 0 ] && ! grep -q 'insufficient_stock' "$tmp/response2.out"; then
  cat "$tmp/response2.out" >&2; echo "FAIL losing confirmation did not report insufficient_stock" >&2; exit 1
fi

accepted="$("${psqlq[@]}" -c "SELECT count(*) FROM public.orders WHERE id IN ('$order1','$order2') AND status='accepted'")"
pending="$("${psqlq[@]}" -c "SELECT count(*) FROM public.orders WHERE id IN ('$order1','$order2') AND status='submitted'")"
reserved="$("${psqlq[@]}" -c "SELECT coalesce(sum(reserved_qty),0)::text FROM public.distributor_stock_reservations WHERE order_id IN ('$order1','$order2') AND status='reserved'")"
[ "$accepted" -eq 1 ] && [ "$pending" -eq 1 ] || { echo "FAIL competing orders ended in unexpected states ($accepted accepted, $pending submitted)" >&2; exit 1; }
awk -v a="$available" -v r="$reserved" 'BEGIN { exit !(r == a) }' || { echo "FAIL reservation total $reserved does not equal available stock $available" >&2; exit 1; }
echo "PASS atomic simultaneous confirmation: 2 sessions blocked on one inventory lock; 1 accepted, 1 insufficient_stock; reserved=$reserved"
