# 6. Assumptions and critical questions

Work proceeded on these assumptions. Please correct any that are wrong.

## Assumptions made
1. **Texas first.** Seasonal and oak-wilt guidance targets Texas (Quercus virginiana and Q. fusiformis); time zone America/Chicago.
2. **Web app first**, responsive, used on a laptop or tablet. Phone camera upload works through the browser; a native app is not planned for the MVP.
3. **Single user / single organisation in the MVP.** No login yet. The name entered in the header is recorded in audit fields only.
4. **"Large limb" ≈ over 4 in (10 cm) diameter** for the homeowner professional-only flag. Placeholder pending arborist input.
5. **Approval = one qualified person** approving each cut and then the plan. No multi-step sign-off yet.
6. **A cut point is a single point** on one photo (plus an optional branch path). A cut seen in two photos is two marks for now; cross-photo linking comes later.
7. **Photos: JPEG/PNG/WebP up to 25 MB.** iPhone HEIC must be converted (most phones do this on upload via the browser).
8. **Local storage** (Docker volume) until AWS is needed.
9. Clearance targets are entered by the user in feet; the app does not suggest a clearance height.

## Questions that change the design (answer when convenient)
1. **Who approves?** Must an approver be ISA-certified (store certification number)? Can a homeowner self-approve low-risk deadwood under a set size?
2. **Pilot partner:** do you have an arborist or county forestry contact for Milestone 5? Their inspection checklist would shape Stage 4.
3. **Report format:** is a printable HTML/PDF enough, or do you need a specific municipal form?
4. **Location data:** do trees need map coordinates/GIS export (county inventories) in the first release or later?
5. **Photos:** any existing Live Oak image set (from the earlier YOLOv8 project) we can import and label?
6. **Regulations:** which cities first? Several Texas cities have protected/heritage tree rules and oak-wilt requirements that may need permit fields.
