---
title: "Inside The Warehouse: a data model for pictures that remember"
dek: "The tables, keys and queries behind our memory: how every SKU, picture, prompt, test and result is stored so the next question takes one query instead of one argument."
slug: inside-the-warehouse
emotion: "Trust"
order: 29
cover: ""
readMinutes: 21
series: "Under the hood"
---

> **TL;DR**
>
> - A folder of JPEGs remembers what a picture looks like. It forgets why it was made, what it was tested against, who saw it, and whether it sold. That second list is the valuable part.
> - The Warehouse stores eight things: brands, SKUs, assets, attribute tags, generations (the prompt and settings lineage from Sloosh), experiments, exposures and outcomes. Plus QC reviews, because two AI layers and a human check are data too.
> - Assets are immutable and addressed by a content hash. Edits make new rows with a parent pointer. Nothing is overwritten, so any old result can be explained exactly.
> - Tags come from three sources (what the prompt asked for, what an AI tagger saw, what a human confirmed) and we keep all three, because the gap between them is a signal.
> - The question "which attributes win for outerwear on mobile" is one SQL query: compare arms within each experiment, then pool across experiments with inverse-variance weights. It is below, runnable.
> - Every number in this post is illustrative unless it says otherwise.

Every catalog team has a folder somewhere called something like `FINAL_final_v3_USE_THIS`. Inside it are a few thousand JPEGs, some of them excellent. One of them, `parka_navy_warm_outdoor_02.jpg`, once beat everything else on a product page for six weeks. Nobody remembers that. The person who ran the test left. The test tool's free trial ended. The filename is the only memory left, and it is lying: the light in it is not even warm, someone just typed that.

That is fine at twenty pictures a season. It stops being fine at five pictures for each of five thousand SKUs a month (a real number: it is what we do for SHEIN), or when you screen two or three hundred concepts against one goal. At that scale the pictures are not the asset. The memory of what they did is.

The Warehouse is where that memory lives: the record behind our conversion rate optimisation (CRO), holding every control, every variation and what happened when they met. This post walks through its data model, its versioning and lineage, and the queries that make it worth building. The SQL is Postgres and runs as written. Steal it.

## What the memory has to answer

A data model is a promise to answer certain questions cheaply. Ours, in the order a brand asks them:

1. **What is this picture?** Which SKU, which file.
2. **Where did it come from?** Prompt, settings, model version, the real product photos that went in, the picture it was edited from.
3. **Is it any good?** What the two AI QC layers and the human said, and why.
4. **What is in it?** Warm or cool light, studio or outdoor, still or moving model, crop.
5. **Where did it run, and who saw it?** Experiment, arm, surface, device.
6. **What happened next?** Clicks, add-to-carts, purchases, returns.
7. **What did we learn?** Which attributes tend to win, for which category, surface and device.

Everyone wants question 7. You cannot answer it unless 1 to 6 were stored carefully, months earlier, by people who were busy. So careful storage has to be the easy path.

## The shape of it

Here is the whole thing on one table before we go into the DDL.

| Entity | One row is | Changes? | Why it exists |
|---|---|---|---|
| `brand` | a brand we work with | rarely | everything is scoped to a brand |
| `category` | a node in a product tree | rarely | "outerwear" must include "parkas" |
| `sku` | one product in one colourway | slowly | the thing being sold |
| `generation` | one run in Sloosh | never | prompt, settings, model, seed, parent |
| `asset` | one file (reference photo, still, video) | never | the bytes, by content hash |
| `attribute` | one value of one visual dimension | never (retired, not edited) | the vocabulary of what a picture shows |
| `asset_attribute` | one tag on one asset from one source | never | what is in the picture, and who says so |
| `qc_review` | one verdict from one QC layer | never | two AI layers plus a human |
| `experiment` | one test with a hypothesis | until it ends | the question being asked |
| `arm` / `arm_asset` | one treatment, and which picture sits in which slot | never once live | what a shopper actually saw |
| `exposure` | the first time a unit saw a SKU in an experiment | never | the denominator |
| `outcome` | one event after exposure | never | the numerator |
| `attribute_belief` | our current estimate for an attribute in a context | recomputed | the memory, summarised |

Almost nothing changes, on purpose; more on that below. And the thing everyone wants, `attribute_belief`, is derived from everything above it, so it can be rebuilt, audited or thrown away when we find a better method.

## The DDL, table by table

### Brands, categories and SKUs

```sql
CREATE TABLE brand (
    brand_id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug        text NOT NULL UNIQUE,
    name        text NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- A tree: apparel > outerwear > parkas. Shared across brands, so
-- "outerwear" means the same thing for everyone and learning can travel.
CREATE TABLE category (
    category_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id   bigint REFERENCES category (category_id),
    slug        text NOT NULL UNIQUE,      -- 'apparel/outerwear/parkas'
    name        text NOT NULL
);

CREATE TABLE sku (
    sku_id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    brand_id     bigint NOT NULL REFERENCES brand,
    external_ref text   NOT NULL,          -- the brand's own SKU code
    title        text   NOT NULL,
    colourway    text,
    launched_on  date,
    UNIQUE (brand_id, external_ref)
);

-- Category can change (a "jacket" gets re-filed as "outerwear/shackets").
-- Keep the history so old tests are read with the category they ran under.
CREATE TABLE sku_category (
    sku_id      bigint NOT NULL REFERENCES sku,
    category_id bigint NOT NULL REFERENCES category,
    valid_from  timestamptz NOT NULL,
    valid_to    timestamptz,               -- null = current
    PRIMARY KEY (sku_id, valid_from)
);
```

Brands keep their own category names; we map them onto one shared tree. If "jackets & coats" and "outerwear" are two unrelated strings, nothing one teaches can help the other. (What travels is the shape of an effect, never a brand's data; see failure modes.)

`sku_category` is a type 2 slowly changing dimension: a new row with a validity window instead of an update. Fussy, until someone re-files 400 SKUs and every historical "outerwear" query silently changes its answer.

### Generations: where a picture came from

Every picture we make is made in Sloosh, and every run in Sloosh leaves a row here. This is lineage: the full recipe, plus a pointer to the run it was derived from.

```sql
CREATE TABLE generation (
    generation_id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku_id          bigint NOT NULL REFERENCES sku,
    parent_id       bigint REFERENCES generation,   -- edited from / varied from
    goal            text   NOT NULL,                -- 'lift mobile add-to-cart, outerwear'
    prompt          text   NOT NULL,
    negative_prompt text,
    model_name      text   NOT NULL,
    model_version   text   NOT NULL,
    seed            bigint,
    settings        jsonb  NOT NULL DEFAULT '{}',   -- steps, guidance, aspect, crop, grade...
    created_by      text   NOT NULL,                -- a person, or 'routine:<name>'
    created_at      timestamptz NOT NULL DEFAULT now()
);

-- Which real product photos went in. The product must stay exact,
-- so we always know which reference it was held to.
CREATE TABLE generation_input (
    generation_id bigint NOT NULL REFERENCES generation,
    asset_id      bigint NOT NULL,                  -- FK added below
    role          text   NOT NULL CHECK (role IN ('product_reference', 'style_reference', 'edit_source')),
    PRIMARY KEY (generation_id, asset_id, role)
);
```

Three choices worth defending. Things we filter on (model, version, seed) are columns; the long tail that changes with every model goes in `jsonb`, and a key that keeps turning up in `WHERE` clauses gets promoted. `goal` is `NOT NULL`, because a picture made for no reason is one nobody can learn from. And `parent_id` makes a tree, not a chain: one good picture spawns twenty variations, some of which spawn more.

### Assets: the bytes, by content hash

```sql
CREATE TABLE asset (
    asset_id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku_id        bigint NOT NULL REFERENCES sku,
    kind          text   NOT NULL CHECK (kind IN ('reference', 'still', 'video')),
    generation_id bigint REFERENCES generation,     -- null for real product photos
    content_hash  text   NOT NULL UNIQUE,           -- sha256 of the file bytes
    storage_uri   text   NOT NULL,
    width_px      int,
    height_px     int,
    duration_ms   int,                              -- video only
    created_at    timestamptz NOT NULL DEFAULT now(),
    CHECK ((kind = 'reference') = (generation_id IS NULL))
);

ALTER TABLE generation_input
    ADD FOREIGN KEY (asset_id) REFERENCES asset;
```

The content hash is a picture's real identity: same bytes, same picture; a one-pixel crop is a new row, because it might perform differently. The `CHECK` says real product photos have no generation and every generated asset has one. No orphans with unknown recipes.

### Attribute tags: what is in the picture, and who says so

This is the table that makes learning possible. A picture is a bag of pixels; a tagged picture is a row in a design matrix.

```sql
-- The vocabulary. One row per value of a visual dimension.
CREATE TABLE attribute (
    attribute_id  int  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dimension     text NOT NULL,    -- light, setting, pose, model, crop, grade, format
    value         text NOT NULL,    -- warm, outdoor, in-motion, full-length...
    vocab_version int  NOT NULL DEFAULT 1,
    retired_at    timestamptz,      -- never deleted, never renamed
    replaced_by   int  REFERENCES attribute,
    UNIQUE (dimension, value)
);

CREATE TABLE asset_attribute (
    asset_id       bigint NOT NULL REFERENCES asset,
    attribute_id   int    NOT NULL REFERENCES attribute,
    source         text   NOT NULL CHECK (source IN ('intent', 'ai_tagger', 'human')),
    confidence     real   CHECK (confidence BETWEEN 0 AND 1),
    tagger_version text,
    tagged_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (asset_id, attribute_id, source)
);

-- What we trust when we learn: if a human tagged the asset, use only the
-- human tags; otherwise use confident AI tags.
CREATE VIEW asset_tag_trusted AS
SELECT DISTINCT t.asset_id, t.attribute_id
FROM asset_attribute t
WHERE t.source = 'human'
   OR (t.source = 'ai_tagger' AND t.confidence >= 0.8
       AND NOT EXISTS (SELECT 1 FROM asset_attribute h
                       WHERE h.asset_id = t.asset_id AND h.source = 'human'));
```

The three sources are the clever bit. **Intent** tags come from the prompt (free, instant, sometimes wrong: models do not always do as they are told). **AI tagger** tags come from a separate vision model looking at the finished picture. **Human** tags come from the final check.

We keep all three instead of merging them into one "truth", because disagreements are signal. Intent says warm, tagger says cool: the generation drifted or the tagger is wrong, and someone should look. Per dimension, intent-versus-observed agreement is a quality metric for Sloosh itself: if "in-motion" poses land 70% of the time and "warm light" 98% (illustrative), we know where to work.

For learning we want one answer per asset, and `asset_tag_trusted` picks it. Never learn from intent tags: you would measure what you asked for, not what the shopper saw.

### QC reviews: two AI layers and a human, as rows

```sql
CREATE TABLE qc_review (
    review_id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_id    bigint NOT NULL REFERENCES asset,
    layer       text   NOT NULL CHECK (layer IN ('ai_1', 'ai_2', 'human')),
    verdict     text   NOT NULL CHECK (verdict IN ('pass', 'fix', 'fail')),
    reasons     text[] NOT NULL DEFAULT '{}',   -- 'logo_distorted', 'colour_off_reference'...
    reviewer    text   NOT NULL,                -- model+version, or a person
    reviewed_at timestamptz NOT NULL DEFAULT now()
);

-- An asset may enter an experiment only once a human has passed it.
CREATE VIEW asset_cleared AS
SELECT asset_id
FROM qc_review
GROUP BY asset_id
HAVING bool_or(layer = 'human' AND verdict = 'pass')
   AND NOT bool_or(verdict = 'fail');
```

Failures are rows too. "Colour off reference" counted by model version tells you which recipes to retire, and human verdicts are ready-made labels for a better first QC layer. `asset_cleared` is the human gate, written down: nothing reaches a brand's shoppers without it.

### Experiments, arms, and which picture sat where

```sql
CREATE TABLE experiment (
    experiment_id  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    brand_id       bigint NOT NULL REFERENCES brand,
    name           text   NOT NULL,
    hypothesis     text   NOT NULL,
    surface        text   NOT NULL CHECK (surface IN
                     ('pdp', 'plp_tile', 'marketplace_tile', 'paid_social', 'email')),
    stage          text   NOT NULL CHECK (stage IN ('screen', 'validate', 'rollout')),
    design         text   NOT NULL CHECK (design IN ('ab', 'bandit')),
    primary_metric text   NOT NULL,         -- 'add_to_cart', 'tile_click', 'purchase'
    window_hours   int    NOT NULL DEFAULT 24,
    started_at     timestamptz,
    ended_at       timestamptz
);

CREATE TABLE arm (
    arm_id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    experiment_id bigint NOT NULL REFERENCES experiment,
    label         text   NOT NULL,
    is_control    boolean NOT NULL DEFAULT false,
    UNIQUE (experiment_id, label)
);

-- What a shopper in this arm saw for this SKU, slot by slot.
-- Position 1 is the first image: the tile, the thumbnail, the hero.
CREATE TABLE arm_asset (
    arm_id   bigint   NOT NULL REFERENCES arm,
    sku_id   bigint   NOT NULL REFERENCES sku,
    position smallint NOT NULL CHECK (position >= 1),
    asset_id bigint   NOT NULL REFERENCES asset,
    PRIMARY KEY (arm_id, sku_id, position)
);

-- The decision, and the person who made it.
CREATE TABLE experiment_decision (
    experiment_id bigint PRIMARY KEY REFERENCES experiment,
    winner_arm_id bigint REFERENCES arm,      -- null = no winner, keep control
    decided_by    text   NOT NULL,            -- always a person
    rationale     text   NOT NULL,
    decided_at    timestamptz NOT NULL DEFAULT now()
);
```

An arm is a treatment, not a picture: "warm outdoor hero, then fabric close-up, then fit on two bodies" across forty parkas. `arm_asset` records which file sat in which slot for which SKU, because "the picture won" is never precise enough. First image or third?

`stage` is our funnel: screen where impressions are cheap, validate a shortlist against the control on the product page with a proper A/B test, roll out the winner as the new control. It lets a query say "validated product-page tests only" in one line.

### Exposures and outcomes

```sql
CREATE TABLE exposure (
    experiment_id bigint NOT NULL REFERENCES experiment,
    arm_id        bigint NOT NULL REFERENCES arm,
    unit_id       text   NOT NULL,     -- hashed visitor id; never a name or email
    sku_id        bigint NOT NULL REFERENCES sku,
    device        text   NOT NULL CHECK (device IN ('mobile', 'desktop', 'tablet', 'app')),
    channel       text,                -- paid_social, search, direct, email...
    first_seen_at timestamptz NOT NULL,
    PRIMARY KEY (experiment_id, unit_id, sku_id)
);

CREATE TABLE outcome (
    experiment_id bigint NOT NULL,
    unit_id       text   NOT NULL,
    sku_id        bigint NOT NULL,
    event         text   NOT NULL CHECK (event IN
                    ('tile_click', 'add_to_cart', 'purchase', 'return')),
    value         numeric,             -- order line value, for revenue per visitor
    occurred_at   timestamptz NOT NULL,
    FOREIGN KEY (experiment_id, unit_id, sku_id) REFERENCES exposure
);

CREATE INDEX outcome_lookup ON outcome (experiment_id, unit_id, sku_id, event, occurred_at);
```

The primary key on `exposure` does statistical work: one unit, one SKU, one experiment, one row, the first. That prevents the commonest bug in home-made testing, counting page views as people and admiring the pleasingly tight confidence intervals. The foreign key from `outcome` says the rest: no exposure, no credit. In production both tables are partitioned by month and dwarf everything else.

## Versioning: why nothing is overwritten

The rule is simple: **rows describing something that happened are never updated.** A generation happened. A QC verdict happened. A shopper saw an arm. You can add new facts later; you cannot edit old ones.

Here is what that buys you, concretely:

| Situation | With overwrites | Append-only |
|---|---|---|
| Re-tag all assets with a better tagger | old learnings silently change | old tags kept with `tagger_version`; compare both |
| A picture is retouched after a test | the test now "proves" a picture nobody saw | the retouch is a new asset with a new hash and a parent |
| A SKU is re-filed to another category | historical category queries shift | `sku_category` validity windows keep old answers stable |
| An attribute is renamed ("golden hour" to "warm") | half the history is under each name | old row retired with `replaced_by`; queries follow the pointer |
| A model version changes | can't tell which pictures came from which | `model_version` on every generation |

Controlled vocabularies rot: "golden-hour" and "warm-light" become two half-sized tags meaning one thing. Retiring with a `replaced_by` pointer lets one view fold old names into new:

```sql
CREATE VIEW attribute_current AS
WITH RECURSIVE chain AS (
    SELECT attribute_id AS original_id, attribute_id, replaced_by
    FROM attribute
    UNION ALL
    SELECT c.original_id, a.attribute_id, a.replaced_by
    FROM chain c JOIN attribute a ON a.attribute_id = c.replaced_by
)
SELECT original_id, attribute_id AS current_id
FROM chain
WHERE replaced_by IS NULL;
```

## Lineage: walking the family tree

Once every generation knows its parent, "where did this winner come from?" is a recursive query. This one walks up from an asset to the root of its tree, oldest first, with the prompt at every step:

```sql
WITH RECURSIVE ancestry AS (
    SELECT g.generation_id, g.parent_id, g.prompt, g.model_version, g.seed, 0 AS depth
    FROM generation g
    JOIN asset a ON a.generation_id = g.generation_id
    WHERE a.asset_id = 4211                 -- the winner
    UNION ALL
    SELECT p.generation_id, p.parent_id, p.prompt, p.model_version, p.seed, c.depth + 1
    FROM generation p
    JOIN ancestry c ON p.generation_id = c.parent_id
)
SELECT depth, generation_id, model_version, seed, left(prompt, 80) AS prompt
FROM ancestry
ORDER BY depth DESC;
```

Walk down instead and you see what a winner spawned; descendants that keep winning mean the recipe found something real and should become a routine. Lineage also answers "can you make that again for the new colourway?": same recipe, new product reference.

## The query everyone wants: which attributes win for outerwear on mobile

Now the payoff. The question: across all validated product-page tests on outerwear, among mobile shoppers, which first-image attributes lift add-to-cart?

The tempting answer is wrong: group all exposures by "warm hero, yes or no" and compare. Warm pictures were not assigned at random across tests; maybe they mostly ran in winter, for a brand that converts well anyway. That is confounding, and its famous form is Simpson's paradox: an attribute can win in the pooled data while losing inside every single test.

So compare like with like. Inside one experiment shoppers were randomised, so arms with the attribute versus arms without is fair. Take that difference per experiment, then combine, weighting precise ones more: the inverse-variance weighted mean, or fixed-effect meta-analysis.

In plain formulas, for one attribute:

- In experiment *k*: `d_k = p_with_k - p_without_k`
- Its variance: `v_k = p_with_k(1 - p_with_k)/n_with_k + p_without_k(1 - p_without_k)/n_without_k`
- Weight: `w_k = 1 / v_k`
- Pooled lift: `D = sum(w_k * d_k) / sum(w_k)`
- Its standard error: `SE = sqrt(1 / sum(w_k))`

Here it is in SQL:

```sql
WITH RECURSIVE outerwear AS (
    SELECT category_id FROM category WHERE slug = 'apparel/outerwear'
    UNION ALL
    SELECT c.category_id FROM category c JOIN outerwear o ON c.parent_id = o.category_id
),
-- each unit: which arm, which SKU, did it add to cart within the window
units AS (
    SELECT e.experiment_id, e.arm_id, e.sku_id,
           EXISTS (SELECT 1 FROM outcome o
                   WHERE o.experiment_id = e.experiment_id
                     AND o.unit_id = e.unit_id
                     AND o.sku_id = e.sku_id
                     AND o.event = 'add_to_cart'
                     AND o.occurred_at >= e.first_seen_at
                     AND o.occurred_at <  e.first_seen_at
                                          + make_interval(hours => x.window_hours)
           )::int AS converted
    FROM exposure e
    JOIN experiment x   ON x.experiment_id = e.experiment_id
    JOIN sku_category sc ON sc.sku_id = e.sku_id
                        AND e.first_seen_at >= sc.valid_from
                        AND (sc.valid_to IS NULL OR e.first_seen_at < sc.valid_to)
    WHERE e.device = 'mobile'
      AND x.surface = 'pdp'
      AND x.stage = 'validate'
      AND sc.category_id IN (SELECT category_id FROM outerwear)
),
-- the trusted tags on the first image each arm showed for each SKU
hero AS (
    SELECT DISTINCT aa.arm_id, aa.sku_id, ac.current_id AS attribute_id
    FROM arm_asset aa
    JOIN asset_tag_trusted t  ON t.asset_id = aa.asset_id
    JOIN attribute_current ac ON ac.original_id = t.attribute_id
    WHERE aa.position = 1
),
-- per experiment and attribute: conversion with and without it
per_exp AS (
    SELECT a.attribute_id, u.experiment_id,
           avg(u.converted)  FILTER (WHERE h.arm_id IS NOT NULL) AS p1,
           count(*)          FILTER (WHERE h.arm_id IS NOT NULL) AS n1,
           avg(u.converted)  FILTER (WHERE h.arm_id IS NULL)     AS p0,
           count(*)          FILTER (WHERE h.arm_id IS NULL)     AS n0
    FROM units u
    CROSS JOIN (SELECT DISTINCT attribute_id FROM hero) a
    LEFT JOIN hero h ON h.arm_id = u.arm_id
                    AND h.sku_id = u.sku_id
                    AND h.attribute_id = a.attribute_id
    GROUP BY a.attribute_id, u.experiment_id
),
scored AS (
    SELECT attribute_id, experiment_id, n1, n0,
           p1 - p0 AS d,
           -- variance of the difference; the +0.5/+1 keeps it above zero
           -- when a side happens to have no conversions at all
           ((p1 * n1 + 0.5) / (n1 + 1)) * (1 - (p1 * n1 + 0.5) / (n1 + 1)) / n1
         + ((p0 * n0 + 0.5) / (n0 + 1)) * (1 - (p0 * n0 + 0.5) / (n0 + 1)) / n0 AS v
    FROM per_exp
    WHERE n1 >= 200 AND n0 >= 200          -- both sides present, not tiny
)
SELECT at.dimension, at.value,
       count(*)                                  AS experiments,
       sum(n1 + n0)                              AS units,
       round(sum(d / v) / sum(1 / v) * 100, 2)   AS lift_pts,
       round(sqrt(1 / sum(1 / v)) * 100, 2)      AS se_pts,
       round(sum(d / v) / sum(1 / v) / sqrt(1 / sum(1 / v)), 2) AS z
FROM scored s
JOIN attribute at ON at.attribute_id = s.attribute_id
GROUP BY at.dimension, at.value
HAVING count(*) >= 3
ORDER BY z DESC;
```

A few details that are easy to miss:

- The category join uses the validity window: a SKU counts under the category it had **when the shopper saw it**. The conversion window comes from the experiment row.
- `DISTINCT` in `hero` matters: a picture tagged both "golden-hour" (retired) and "warm" folds into one "warm" row, not two, so no shopper is counted twice.
- The `+ 0.5` and `+ 1` in the variance are a small continuity correction. Without them, an arm with zero add-to-carts has a variance of exactly zero, an infinite weight, and quietly takes over the whole pooled answer. It is a classic bug in home-made pooling, and it never throws an error, which is what makes it classic.
- `n1 >= 200 AND n0 >= 200` drops experiments where the attribute was in every arm or in none. Those experiments tell you nothing about the attribute, and including them would just add noise.
- `HAVING count(*) >= 3` refuses to report an attribute seen in fewer than three experiments. One test is an anecdote.
- `lift_pts` is in percentage points of add-to-cart rate, not percent. Say which you mean in every report; people confuse them constantly.

### What the output looks like

Illustrative output, invented for this post to show the shape:

| dimension | value | experiments | units | lift_pts | se_pts | z |
|---|---|---|---|---|---|---|
| pose | in-motion | 9 | 184,000 | 0.61 | 0.18 | 3.39 |
| light | warm | 12 | 251,000 | 0.44 | 0.15 | 2.93 |
| setting | outdoor | 11 | 232,000 | 0.29 | 0.16 | 1.81 |
| crop | full-length | 8 | 150,000 | 0.12 | 0.20 | 0.60 |
| setting | studio-white | 10 | 205,000 | -0.35 | 0.17 | -2.06 |

How to read it: on mobile outerwear product pages, a moving model in the first image has been worth about 0.6 points of add-to-cart rate on average across nine tests, and that is about three standard errors from zero. Plain white studio heroes have tended to come out a little behind in these tests. Full-length crop is a shrug.

How not to read it: as a law. Attributes are correlated (if moving models were usually outdoors, the credit is shared and this view cannot split it). A fixed-effect pool assumes one effect everywhere; parkas and rain shells probably differ. And with twenty attributes, one wins by luck. All three are handled by a hierarchical model that estimates attributes jointly, lets categories differ while borrowing strength, and shrinks noise. That is the companion post, [Learning across SKUs](#/learning-across-skus). This query is its input.

### Storing what we believe

The output of that model lands back in the Warehouse as a derived table, versioned by the method that produced it:

```sql
CREATE TABLE attribute_belief (
    attribute_id   int    NOT NULL REFERENCES attribute,
    category_id    bigint NOT NULL REFERENCES category,
    surface        text   NOT NULL,
    device         text   NOT NULL,
    metric         text   NOT NULL,
    estimate       double precision NOT NULL,   -- lift in log-odds
    std_error      double precision NOT NULL,
    n_experiments  int    NOT NULL,
    method_version text   NOT NULL,             -- 'hier-logit-2026.11'
    computed_at    timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (attribute_id, category_id, surface, device, metric, method_version)
);
```

When a brief comes in ("outerwear variations, mobile first"), the generation routine reads this table to spend its two or three hundred concepts: lean into what tends to win, a deliberate slice on what is uncertain, almost nothing on reliable losers. "The next 300 start smarter" is a `SELECT`.

## Why memory beats a folder of JPEGs

Put side by side:

| Question | Folder of JPEGs | The Warehouse |
|---|---|---|
| Which picture is live on SKU X right now? | ask whoever uploaded it | `arm_asset` of the rollout experiment |
| Can we remake it for the new colourway? | find the freelancer | prompt, model version, seed, reference on the generation row |
| Did it pass QC, and who said so? | hope | three `qc_review` rows |
| What control did it beat? | a slide, maybe | the arms of its experiment |
| Did it win on mobile too? | no idea | filter `exposure.device` |
| What tends to win for outerwear? | the loudest person's opinion | one query, with error bars |
| Is the effect fading? | nobody notices | compare beliefs over `computed_at` |

The folder still holds the bytes (`storage_uri` points at it). It is just the least interesting part. The value is in the edges: picture to recipe, to test, to outcome, to attribute. It works on the production side too: SHEIN's pictures need 88% fewer attempts to reach a usable image than a year ago, and a good part of that is every failed attempt stored with its recipe and QC reasons, so failing recipes get retired.

## Failure modes

The model above prevents some mistakes by construction. These are the ones it cannot prevent on its own.

**Tag drift.** A new tagger calls more pictures "warm", every belief moves, and it looks like the market changed when only the ruler did. Re-tag into new rows with `tagger_version` and compare before switching.

**Sample ratio mismatch.** An arm meant to get 50% got 46%: a cache, a bot filter, or a heavy hero image that loads slowly and loses impatient mobile shoppers before the exposure fires. Check the split with a chi-square test before reading any result.

**Survivorship.** Store only winners and every belief is inflated. Losers are half the information.

**Peeking and novelty.** Acting every morning on a fixed-horizon test inflates false positives; fix the horizon, or use a sequential test or bandit and record `design`. And a new look can win for two weeks just for being new: check lift by week of exposure.

**Mixing stages.** Paid-social screens are cheap, fast and noisy, with different audiences. Good priors, poor proof. Filter on `stage` on purpose.

**Leaking across brands.** Only the shape of an effect travels ("warm light tends to help outerwear on mobile"), never a brand's rows, pictures or numbers. Enforce it with row-level security, not good intentions. And `unit_id` stays a hash: you do not need a name to learn which light sells parkas.

## What we'd do on Monday

If you are building this for your own catalog, in order:

- [ ] Agree the seven questions at the top, in your own words.
- [ ] Give every picture a content hash today. It is the one thing painful to retrofit.
- [ ] Stop overwriting. Edits become new rows with a parent pointer.
- [ ] Start a controlled attribute vocabulary with ten values, not two hundred. Dimensions: light, setting, pose, crop, model, format. Add values only when a brief needs them.
- [ ] Store intent tags from every prompt now. Add an AI tagger next. Have humans confirm tags on anything that goes into a test.
- [ ] Record QC verdicts, including failures and their reasons, per layer.
- [ ] Log exposures once per unit per SKU per experiment, with device and surface. Check the traffic split on every test before reading results.
- [ ] Record which picture sat in which gallery slot for which SKU in every arm, not just "arm B".
- [ ] Run the outerwear-on-mobile query on whatever you have. The first run always finds a logging bug.
- [ ] Put a person's name on every experiment decision.

At loop speed, pictures arrive faster than anyone can look at them. What compounds is the memory: every test making the next brief a little less of a guess. That is the whole job of The Warehouse, and it is mostly discipline about a dozen tables.
