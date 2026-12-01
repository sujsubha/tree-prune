# 5. Computer-vision development plan

## Position
A single detector will not decide what to prune. The CV system's job is to **propose candidate
regions with honest confidence**, so a person reviews them faster. Decisions stay human
(see architecture decision 2). Capabilities are labelled `NONE → PROTOTYPE → VALIDATED`
in every API response; only arborist-validated metrics can move a capability to VALIDATED.

## Pipeline (progressive)
| Step | What | Why |
|---|---|---|
| 0 (now) | Contract stub returning `NO_MODEL` | Wire app ↔ service without pretending |
| 1 | **Data from the app itself**: every manual branch path and cut, with category, review decision and photo view type, is already stored with normalised coordinates. Add an export job to YOLO/COCO format | The annotation tool *is* the labelling tool; reviewed cuts are higher-quality labels |
| 2 | **Branch / canopy segmentation** (YOLOv8-seg, or SAM-assisted polygons to speed labelling) | Branches are thin, long and overlapping; boxes are a poor fit |
| 3 | **Condition detectors** on top: `deadwood_candidate` (leafless, bark sloughing, colour); `crossing_contact` (geometric: intersecting branch masks + a small classifier); `low_limb` (mask + user-drawn clearance zone, mostly geometry, not learning) | Mix of learned and rule-based components per category |
| 4 | Calibration (temperature scaling / isotonic) on a held-out set; show calibrated confidence only | Raw YOLO scores are not probabilities |
| 5 | Before/after (Milestone 4): image registration (feature matching/homography) between before and after photos from similar viewpoints, then check whether planned cut regions changed; `stub` and `fresh_cut` detectors | Quality inspection needs comparison, not single-image detection |
| 6 | Model registry (`model_version` table: name, weights hash, dataset version, metrics) and later quantization (ONNX/INT8) for on-device | Edge only after a model is worth shipping |

## Dataset
- Classes (draft): [`ai-services/computer-vision/training/classes.yaml`](../ai-services/computer-vision/training/classes.yaml).
- Target first set: 300–500 Live Oak photos across 30+ trees, multiple angles, seasons and lighting, labelled in the app; split **by tree** (train 70 / val 15 / test 15) so the same tree never appears in two splits.
- Augmentation: flips, scale, colour jitter, blur; *no* vertical flips (gravity matters for low-limb).
- Record provenance per label: annotator, role, manual vs AI-corrected, app version.

## Evaluation
- Per class: precision/recall at fixed confidence, mAP50 for detection, mask IoU for segmentation.
- Product metric: **false positives per tree** and **% of arborist-approved cuts that had a matching suggestion**.
- Pilot gate (Milestone 5): arborist review of a blind sample before any capability is labelled beyond PROTOTYPE.

## Feedback loop
AI findings → shown dashed/"suggestion" → user accepts, edits or rejects → stored with
`source=AI`, original region and corrected region → exported for retraining.
