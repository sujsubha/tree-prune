#!/usr/bin/env bash
# End-to-end API check for the first working version.
# Usage: scripts/smoke-test.sh [base-url]   (default http://localhost:8080)
# Needs: curl, jq, python3. Creates a demo tree; safe to run repeatedly.
set -euo pipefail
API="${1:-http://localhost:8080}"
U=(-H "X-User-Name: Smoke Test Arborist" -H "Content-Type: application/json")
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
pass() { echo "  ok  $1"; }
fail() { echo "  FAIL $1"; exit 1; }

# Tiny valid PNG (64x48, green) without external tools.
python3 - "$TMP/tree.png" <<'PY'
import struct, sys, zlib
w, h = 64, 48
raw = b"".join(b"\x00" + b"\x2e\x7d\x32" * w for _ in range(h))
def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
open(sys.argv[1], "wb").write(png)
PY
cp "$TMP/tree.png" "$TMP/trunk.png"

echo "TreePrune smoke test against $API"
TREE=$(curl -sf "${U[@]}" -X POST "$API/api/trees" -d '{"tag":"SMOKE-'$RANDOM'","locationText":"Front yard","condition":"FAIR","inspector":"Smoke Test"}' | jq -r .id)
[ -n "$TREE" ] && pass "create tree $TREE" || fail "create tree"

IMGS=$(curl -sf -H "X-User-Name: Smoke Test Arborist" -F "files=@$TMP/tree.png;type=image/png" -F "files=@$TMP/trunk.png;type=image/png" -F phase=BEFORE -F viewType=FULL_TREE "$API/api/trees/$TREE/images")
[ "$(echo "$IMGS" | jq length)" = "2" ] && pass "upload 2 photos" || fail "upload photos"
IMG=$(echo "$IMGS" | jq -r '.[0].id')
[ "$(echo "$IMGS" | jq '.[0].widthPx')" = "64" ] && pass "image dimensions read" || fail "image dimensions"
curl -sf -o /dev/null "$API/api/images/$IMG/content" && pass "serve photo" || fail "serve photo"

BR=$(curl -sf "${U[@]}" -X POST "$API/api/trees/$TREE/branches" -d '{"imageId":"'$IMG'","category":"DEADWOOD","path":[{"x":0.2,"y":0.3},{"x":0.5,"y":0.35}]}' | jq -r .id)
[ -n "$BR" ] && pass "draw branch" || fail "draw branch"

PLAN=$(curl -sf "${U[@]}" "$API/api/trees/$TREE/plans/current" | jq -r .plan.id)
[ -n "$PLAN" ] && pass "get draft plan" || fail "draft plan"

C1=$(curl -sf "${U[@]}" -X POST "$API/api/plans/$PLAN/cuts" -d '{"imageId":"'$IMG'","branchId":"'$BR'","category":"DEADWOOD","x":0.25,"y":0.31,"reason":"No foliage, bark peeling"}')
[ "$(echo "$C1" | jq -r .reviewStatus)" = "PROPOSED" ] && pass "cut created as PROPOSED" || fail "cut status"
C1=$(echo "$C1" | jq -r .id)

C2=$(curl -sf "${U[@]}" -X POST "$API/api/plans/$PLAN/cuts" -d '{"imageId":"'$IMG'","category":"LOW_CLEARANCE","x":0.6,"y":0.8,"clearanceReason":"DRIVEWAY","desiredClearanceFt":14,"safetyFlags":["LARGE_LIMB"],"source":"AI","aiConfidence":0.42}')
[ "$(echo "$C2" | jq -r .reviewStatus)" = "PROPOSED" ] && pass "AI-sourced cut is NOT auto-approved" || fail "AI cut status"
[ "$(echo "$C2" | jq -r .requiresProfessional)" = "true" ] && pass "safety flag => requires professional" || fail "requiresProfessional"
C2=$(echo "$C2" | jq -r .id)

CODE=$(curl -s -o /dev/null -w '%{http_code}' "${U[@]}" -X POST "$API/api/plans/$PLAN/approve" -d '{}')
[ "$CODE" = "409" ] && pass "cannot approve plan with unreviewed cuts" || fail "approve guard ($CODE)"

CODE=$(curl -s -o /dev/null -w '%{http_code}' -H "Content-Type: application/json" -X POST "$API/api/cuts/$C1/review" -d '{"decision":"APPROVED"}')
[ "$CODE" = "400" ] && pass "anonymous user cannot approve a cut" || fail "anonymous review guard ($CODE)"

curl -sf "${U[@]}" -X POST "$API/api/cuts/$C1/review" -d '{"decision":"APPROVED","note":"Confirmed dead on site"}' >/dev/null && pass "approve cut C-1"
curl -sf "${U[@]}" -X POST "$API/api/cuts/$C2/review" -d '{"decision":"REJECTED","note":"Raise canopy instead next season"}' >/dev/null && pass "reject cut C-2"

V=$(curl -sf "${U[@]}" -X POST "$API/api/plans/$PLAN/approve" -d '{"notes":"Smoke test approval"}')
[ "$(echo "$V" | jq -r .plan.status)" = "APPROVED" ] && pass "approve plan" || fail "approve plan"
echo "$V" | jq -e '.warnings | map(.code) | index("OAK_WILT_PAINT_WOUNDS")' >/dev/null && pass "Live Oak guidance warnings present" || fail "warnings"

CODE=$(curl -s -o /dev/null -w '%{http_code}' "${U[@]}" -X POST "$API/api/plans/$PLAN/cuts" -d '{"imageId":"'$IMG'","category":"OTHER","x":0.1,"y":0.1}')
[ "$CODE" = "409" ] && pass "approved plan is frozen" || fail "frozen plan ($CODE)"

N=$(curl -sf "${U[@]}" -X POST "$API/api/trees/$TREE/plans")
[ "$(echo "$N" | jq -r .plan.version)" = "2" ] && [ "$(echo "$N" | jq '.cuts | length')" = "1" ] && pass "new plan version copies non-rejected cuts" || fail "new version"

EVENTS=$(curl -sf "$API/api/plans/$PLAN/audit" | jq '.events | length')
[ "$EVENTS" -ge 5 ] && pass "audit trail has $EVENTS events" || fail "audit trail"

CODE=$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "$API/api/images/$IMG")
[ "$CODE" = "409" ] && pass "photo used by a plan cannot be deleted" || fail "image delete guard ($CODE)"

echo "All checks passed. Demo tree id: $TREE"
