# 3. Frontend screens and navigation

```
Trees list ──► Tree detail ──► Annotate & plan cuts ──► Plan review (approve / print)
   (create)     (record, photos)   (draw branches, mark cuts,     (all photos with marks,
                                     edit, review per cut)          table, warnings, audit)
                    └──────────────────────────────────────────────►┘
Later: ──► Execution checklist (Stage 3) ──► Before/after inspection & report (Stage 4)
```

Global header: Basic / Professional toggle, "Your name" (used for audit), CV status
("AI detection: no model yet"). Mode is remembered in the browser.

| Screen | Route | Basic mode | Professional mode |
|---|---|---|---|
| Trees | `/` | Plain wording, example tag "Front yard oak" | Inventory-style list |
| Tree detail | `/trees/:id` | Photo-taking tips, "What have you noticed?" | Lat/lng, inspector, recommended photo set |
| Annotate | `/trees/:id/annotate` | Safety notice; cut status read-only; "Why are you concerned?" | Approve / reject / reset per cut with note |
| Plan review | `/trees/:id/plan` | "Share with an arborist" (print/PDF) | Approve plan; audit trail |

## Annotation interaction (built)
- Tools: **Select / move**, **Draw branch** (click points; Enter, double-click or *Finish*), **Mark cut point** (click). Escape cancels.
- The category chips double as the legend and the category picker for new marks.
- Selecting a branch, then marking a cut, links the cut to it and inherits its category.
- Drag a cut marker to adjust it; drag a selected branch's white handles to adjust its path.
- Side panel: cut editor (category with plain-language help, branch link, reason, clearance reason + target ft for low-clearance, five safety checkboxes, notes), review box (Pro), list of marks on this photo, STOP/CAUTION warnings.
- Photo strip at the bottom switches photos and shows the cut count per photo.

## Accessible markers
Colour is never the only cue: each category has a **shape + letter + text label**.

| Category | Colour | Shape | Glyph |
|---|---|---|---|
| Possible deadwood | red | circle | D |
| Crossing / rubbing | orange | diamond | X |
| Low clearance | blue | triangle | L |
| Other | purple | square | O |
| Approved (any category) | green | category shape kept | ✓ |
| Rejected | grey | category shape kept | ✕ |

Professional-only cuts get a ⚠ after their label. AI-sourced branches will render dashed.
Keyboard focus is visible; the canvas itself still needs a keyboard alternative (backlog UX-3).

Screenshots of the working build are in [`screenshots/`](screenshots/).
