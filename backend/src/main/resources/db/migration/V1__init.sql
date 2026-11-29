-- TreePrune AI: first working version schema.
-- Covers Stage 1 (tree record + photos) and Stage 2 (branches + proposed cuts + plan).
-- Execution, inspection, findings, users and organizations come in later migrations
-- (see docs/02-architecture.md for the full target ERD).

CREATE TABLE species (
    code            VARCHAR(40) PRIMARY KEY,
    common_name     VARCHAR(120) NOT NULL,
    scientific_name VARCHAR(160),
    enabled         BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO species (code, common_name, scientific_name, enabled)
VALUES ('LIVE_OAK', 'Live Oak', 'Quercus virginiana / Quercus fusiformis', TRUE);

CREATE TABLE site (
    id          UUID PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    address     VARCHAR(400),
    notes       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tree (
    id              UUID PRIMARY KEY,
    tag             VARCHAR(80) NOT NULL,           -- the human "Tree ID" (tag number, inventory id)
    species_code    VARCHAR(40) NOT NULL REFERENCES species(code),
    site_id         UUID REFERENCES site(id),
    location_text   VARCHAR(400),
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    condition       VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN',  -- GOOD | FAIR | POOR | UNKNOWN
    inspector       VARCHAR(160),
    assessed_at     TIMESTAMPTZ,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tree_site ON tree(site_id);

CREATE TABLE tree_image (
    id              UUID PRIMARY KEY,
    tree_id         UUID NOT NULL REFERENCES tree(id) ON DELETE CASCADE,
    phase           VARCHAR(20) NOT NULL DEFAULT 'BEFORE',      -- BEFORE | DURING | AFTER
    view_type       VARCHAR(30) NOT NULL DEFAULT 'FULL_TREE',   -- FULL_TREE | TRUNK | SCAFFOLD | LOWER_CANOPY | BRANCH_DETAIL | OTHER
    caption         VARCHAR(400),
    original_name   VARCHAR(400),
    content_type    VARCHAR(100) NOT NULL,
    size_bytes      BIGINT NOT NULL,
    width_px        INTEGER,
    height_px       INTEGER,
    storage_key     VARCHAR(400) NOT NULL,
    sha256          VARCHAR(64) NOT NULL,
    uploaded_by     VARCHAR(160),
    uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_image_tree ON tree_image(tree_id);

-- A branch is a polyline drawn on one image. Coordinates are normalised 0..1
-- (x from left, y from top) so they survive resizing/thumbnails.
CREATE TABLE branch (
    id          UUID PRIMARY KEY,
    tree_id     UUID NOT NULL REFERENCES tree(id) ON DELETE CASCADE,
    image_id    UUID NOT NULL REFERENCES tree_image(id) ON DELETE CASCADE,
    label       VARCHAR(20) NOT NULL,          -- B-1, B-2 ... unique per tree
    category    VARCHAR(30) NOT NULL,          -- DEADWOOD | CROSSING_RUBBING | LOW_CLEARANCE | OTHER
    path        JSONB NOT NULL,                -- [{"x":0.1,"y":0.2}, ...]
    source      VARCHAR(10) NOT NULL DEFAULT 'MANUAL',  -- MANUAL | AI
    ai_confidence DOUBLE PRECISION,
    notes       TEXT,
    created_by  VARCHAR(160),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (tree_id, label)
);

CREATE TABLE pruning_plan (
    id          UUID PRIMARY KEY,
    tree_id     UUID NOT NULL REFERENCES tree(id) ON DELETE CASCADE,
    version     INTEGER NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'DRAFT',   -- DRAFT | APPROVED | SUPERSEDED
    title       VARCHAR(200),
    notes       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    approved_by VARCHAR(160),
    approved_at TIMESTAMPTZ,
    UNIQUE (tree_id, version)
);

CREATE TABLE proposed_cut (
    id                  UUID PRIMARY KEY,
    plan_id             UUID NOT NULL REFERENCES pruning_plan(id) ON DELETE CASCADE,
    image_id            UUID NOT NULL REFERENCES tree_image(id),
    branch_id           UUID REFERENCES branch(id) ON DELETE SET NULL,
    label               VARCHAR(20) NOT NULL,       -- C-1, C-2 ... unique per plan
    category            VARCHAR(30) NOT NULL,
    x                   DOUBLE PRECISION NOT NULL,  -- normalised 0..1
    y                   DOUBLE PRECISION NOT NULL,
    reason              TEXT,
    notes               TEXT,
    source              VARCHAR(10) NOT NULL DEFAULT 'MANUAL',
    ai_confidence       DOUBLE PRECISION,
    safety_flags        JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_professional BOOLEAN NOT NULL DEFAULT FALSE,
    clearance_reason    VARCHAR(30),                -- WALKWAY | DRIVEWAY | ROOF | STRUCTURE | SIGNAGE | SIGHTLINE | OTHER
    desired_clearance_ft DOUBLE PRECISION,
    review_status       VARCHAR(20) NOT NULL DEFAULT 'PROPOSED',  -- PROPOSED | APPROVED | REJECTED
    reviewed_by         VARCHAR(160),
    reviewed_at         TIMESTAMPTZ,
    review_note         TEXT,
    created_by          VARCHAR(160),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (plan_id, label),
    CHECK (x >= 0 AND x <= 1 AND y >= 0 AND y <= 1)
);
CREATE INDEX idx_cut_plan ON proposed_cut(plan_id);

-- Append-only audit trail of decisions on plans and cuts.
CREATE TABLE audit_event (
    id          UUID PRIMARY KEY,
    entity_type VARCHAR(40) NOT NULL,
    entity_id   UUID NOT NULL,
    action      VARCHAR(40) NOT NULL,
    actor       VARCHAR(160),
    detail      JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_entity ON audit_event(entity_type, entity_id);
