# 7. Safety, accuracy and professional standards

## What the software does today
- Separates **visual marking** (anyone), **assessment notes**, **approved decisions** (named reviewer, per cut and per plan) and, later, **workmanship inspection**.
- Never auto-approves. AI-sourced cuts are created `PROPOSED` like any other (enforced server-side and tested).
- Five safety flags make a cut professional-only: power lines, large limb, overhead work, could fall on something, crack/decay/unsure. Basic mode shows "Do not attempt this yourself".
- Plan-level warnings with sources: photo-based limitation (always), professional-only cuts, power lines, unreviewed cuts, many cuts (excess-pruning caution), oak-wilt season, wound painting.
- Gives **no cutting technique instructions** to Basic users.

## Guidance currently encoded (summary — verify before pilot)
| Rule | Source to verify against | Status |
|---|---|---|
| Avoid pruning/wounding oaks Feb 1 – Jun 30 in Texas unless unavoidable | Texas A&M Forest Service oak wilt guidance (texasoakwilt.org) | Encoded as STOP warning; dates need confirmation |
| Paint all fresh oak wounds immediately, any season; clean tools between trees | Same | Encoded as INFO |
| Work near energised lines only by qualified line-clearance workers | OSHA 29 CFR 1910.269, ANSI Z133 | Encoded as STOP |
| Avoid excessive live-canopy removal in one season | ANSI A300 Part 1 (Pruning), ISA BMP Tree Pruning | Generic CAUTION at ≥15 cuts; no percentage computed |

## Research still required before any prescriptive recommendation
1. ANSI A300 Part 1 (pruning objectives, cut types, live-canopy limits) and ISA *Best Management Practices: Tree Pruning*.
2. ANSI Z133 safety requirements to drive the professional-only rules.
3. Texas A&M Forest Service oak wilt current recommendations, including any regional variation.
4. City ordinances for pilot locations (protected-tree sizes, permits, oak-wilt pruning rules).
5. Live Oak-specific structure guidance (e.g. handling of low, sweeping limbs that are characteristic of the species).

Each encoded rule must cite its source in the `PlanWarning.source` field, and be signed off by a
certified arborist before the pilot. Until then the UI labels sources as "summary, pending arborist review".
