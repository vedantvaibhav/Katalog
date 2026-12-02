---
title: "Logging an image experiment so you can trust it"
dek: "Most broken image tests are not broken by the statistics; they are broken by the log, so here is how to log exposure, assignment, bots and CDN caching so the numbers deserve belief."
slug: logging-an-image-experiment
emotion: "Trust"
order: 26
cover: ""
readMinutes: 22
series: "Under the hood"
---

> **TL;DR**
>
> - An image test is only as good as its log. The statistics are the easy part; most bad results come from logging the wrong moment, the wrong person or the wrong picture.
> - **Assignment** decides which picture someone *should* see. Make it a deterministic hash of the experiment key and a stable unit ID, never a coin flip stored in a cookie.
> - **Exposure** records that they *could actually have seen it*: picture rendered, at least half in the viewport, for at least a moment. Log it the same way in every variant, including control, and log the picture that was really drawn, not the one you meant to draw.
> - Run a **sample ratio mismatch (SRM)** check before you look at any result. With a planned 50/50 split, a chi-square above 10.83 (p below 0.001) means something in the pipeline is eating one variant's users. Stop and find it.
> - Images bring their own traps: heavier pictures load later and lose exposures, CDNs serve the cached control to the treatment group, client-side swaps flash the old picture first, and bots love image URLs. Each has a check, and each check is a short SQL query, all included below.

There is a particular kind of meeting that happens about three weeks into an image test.

The new first image, the one with warm light and the model walking, is "winning" by 9%. Everyone is pleased. Then someone asks how many people were in each group, and the answer is 51,840 in control and 48,160 in the new picture, on a test that was meant to be split 50/50. The room goes quiet. Somebody says "that's close enough, surely". It is not. If the split were really fair, a gap that size would turn up by chance with a probability of about 10^-31. Something is wrong with the pipe, and whatever is wrong with the pipe is probably also behind the 9%.

This is the plumbing post: what to log, the checks to run before you look at a result, and the image-specific ways a good test gets quietly ruined. SQL you can paste, Python you can run.

Why we care: this is conversion rate optimisation (CRO) for pictures. Sloosh makes hundreds of variations for one goal, a bandit screens them on cheap traffic (see our post on Thompson sampling), and a shortlist goes to a proper A/B test against the control, the brand's current picture. Every result lands in The Warehouse and shapes the next batch. If the log lies, the lie gets remembered and compounded. A factory that learns from bad data just crowns the wrong winners faster.

## Three words you must keep separate

Most logging bugs come from blurring these three.

| Word | Question it answers | When it happens | Who decides |
|---|---|---|---|
| **Assignment** | Which picture should this person see? | First time the person reaches the experiment's surface (or earlier) | A hash function |
| **Exposure** | Could this person actually have seen it? | The picture is drawn and in view | The browser or app |
| **Outcome** | What did they do afterwards? | Click, add to cart, purchase, return | The person |

The analysis population is **exposed units**: people who were assigned *and* had a real chance to see the picture. Outcomes only count if they happen after the first exposure.

Why not analyse everyone assigned? You can (the **intention-to-treat** view, always unbiased), but if assignment happens on arrival, most people never reach that product page, and the effect drowns in people the picture never touched. Analysing exposed units (a **triggered analysis**) is far more sensitive, *as long as the trigger is identical in every variant*. That last clause is where the trouble lives.

## Assignment: hash, don't flip

### The unit

Pick the **unit of randomisation** first: a logged-in customer ID if most traffic is logged in, otherwise a first-party anonymous ID set on first visit and kept. Almost never the session: the same person would see different pictures on different days. The analysis must use the same unit; randomise by person and compute click-through per impression, and your standard errors are wrong (see the metrics section).

### The hash

Assignment should be a pure function: same unit, same experiment, same answer, on any server, with no lookup. Hash the experiment key with the unit ID and map it to a bucket.

```python
import hashlib

def bucket(unit_id: str, experiment_key: str, buckets: int = 10_000) -> int:
    """Deterministic bucket in [0, buckets). Same unit + same experiment
    always lands in the same bucket; a new experiment_key reshuffles."""
    h = hashlib.sha256(f"{experiment_key}:{unit_id}".encode()).digest()
    return int.from_bytes(h[:8], "big") % buckets

def assign(unit_id, experiment_key, variants, weights, traffic=1.0):
    """variants: ['control', 'warm_street'], weights: [0.5, 0.5].
    traffic: share of units in the experiment at all."""
    b = bucket(unit_id, experiment_key)
    if b >= traffic * 10_000:
        return None                                   # not in the experiment
    # Re-hash with a second salt so the in/out decision and the
    # variant split are independent of each other.
    v = bucket(unit_id, experiment_key + ":variant") / 10_000
    edge = 0.0
    for name, w in zip(variants, weights):
        edge += w
        if v < edge:
            return name
    return variants[-1]

# assign("anon-42", "pdp-first-image-outerwear-07", ["control", "warm_street"], [0.5, 0.5], traffic=0.4)
```

Why each detail matters:

- **The experiment key is in the hash.** Hash only the unit ID and the same people land in "variant B" of every test you ever run, so one test's effect leaks into the next.
- **Two salts.** "In the experiment or not" and "which variant" use different hashes, so ramping traffic from 10% to 40% moves nobody already in the test.
- **No coin flips in cookies.** Lose the cookie and the person is re-flipped: half of them switch variants.
- **Log the assignment anyway.** One row, and you can audit the hash later.

### Ramping without breaking things

Never change the split *weights* mid-test (say 90/10 to 50/50). Arrival date correlates with almost everything (season, promotions, payday), so pooling the two periods mixes populations unevenly: a textbook route to Simpson's paradox. Ramp *traffic*, keep *weights* fixed, and if weights must change, start a new experiment key.

## Exposure: what counts as "saw the picture"

This is the heart of image testing, and it is where image tests differ most from button-colour tests.

### The definition we use

An exposure is logged when, for a given unit and experiment slot:

1. The picture element for that slot has been **rendered** (it has decoded and painted, not merely been requested), and
2. At least **50% of its area is inside the viewport**, and
3. That has stayed true for at least **500 milliseconds** (continuous).

The thresholds are a choice, not a law. Pick them up front, write them down, apply them identically to every variant.

In a browser, this is an `IntersectionObserver` with a threshold of 0.5, a timer, and a check that the image has finished decoding. Log **once per unit per slot per page view**, then deduplicate per unit in the analysis.

### First image vs gallery

Where the picture sits changes what "exposed" means.

| Slot | Who sees it | Exposure trigger | Trap |
|---|---|---|---|
| Listing tile (PLP, search, marketplace) | Anyone who scrolls past | Tile 50% in view for 500 ms | Lazy loading: tiles far down never render for fast scrollers |
| First image on product page | Nearly everyone who opens the page | Hero 50% in view for 500 ms | Usually fine; easiest test to log |
| Gallery image 2 to 5 | Only people who swipe or scroll the gallery | That specific image in view | The variant can change *who* swipes |
| Zoom / full-screen | People who tap to zoom | Zoom opened on that image | Same as above, but worse |

The gallery row is the one that bites. Say you test a new second image, a close-up of the fabric, and analyse "people who saw image 2". But the thumbnail strip shows a hint of image 2, so the new close-up may make more people swipe, or fewer. The group that reaches image 2 now differs between variants *because of the treatment*. This is **conditioning on a post-treatment variable**, and it can produce any answer you like.

The safe rules:

- **Trigger on something the variant cannot influence.** For a gallery test, trigger on "product page opened and hero in view", which happens before the variant can do anything, and analyse everyone who triggered. Less sensitive, but honest.
- **If you trigger on reaching the slot, prove the variant did not change who reaches it.** Check that the share of triggered units out of page-openers is the same in both variants (that is an SRM check at the trigger level; see below). If it is not, fall back to the earlier trigger.

### Counterfactual logging: control must log too

The most common triggered-analysis bug: the new picture gets a nice exposure event, while control, the page as it stands, logs nothing or logs a different event at a different moment. The analysis then compares "people who fired the new event" with "people who loaded the page": different populations, meaningless comparison.

The fix: **every variant, including control, fires the same exposure event, from the same code path, under the same rule**, and carries the variant name. For control, that means logging that the person saw the control picture in the slot under test. This is sometimes called **counterfactual logging**: control records the moment it *would* have shown the treatment.

### Heavier pictures lose exposures

Specific to images, and easy to miss. If exposure requires the picture to have rendered, a slower picture gets fewer exposures. People who leave in two seconds, on slow networks, or scroll fast are exposed to the light picture and not the heavy one. The heavy picture's audience is now more patient and better connected than control's: **survivorship bias**, delivered by your CDN.

Symptoms: a small SRM on exposures that is not present on assignments, worse on mobile, worse in regions with slower networks.

Two fixes, use both:

1. **Make variants the same weight.** In our pipeline this is part of QC: once a Sloosh picture passes two AI QC layers and a human, it is exported to the same sizes and formats as control and checked against a byte budget (say within 10% of control at each size; illustrative). Failures are re-exported, not tested.
2. **Log "slot in view" separately from "picture rendered".** "Slot in view" does not depend on loading, so it is an unbiased trigger. Compare rendered-to-in-view between variants: 96% for treatment against 99% for control is a performance problem masquerading as a creative result.

## The event schema

Here is the minimum schema we would want for an image experiment. It is written for Postgres; it is plain enough to translate to any warehouse.

```sql
-- One row per unit per experiment, written when assignment is computed.
CREATE TABLE assignments (
  experiment_key  TEXT        NOT NULL,
  unit_id         TEXT        NOT NULL,
  variant         TEXT        NOT NULL,
  assigned_at     TIMESTAMPTZ NOT NULL,
  hash_bucket     INTEGER     NOT NULL,   -- 0..9999, for auditing the hash
  PRIMARY KEY (experiment_key, unit_id)
);

-- What each variant is supposed to show, per slot.
CREATE TABLE experiment_variants (
  experiment_key  TEXT    NOT NULL,
  variant         TEXT    NOT NULL,
  slot            INTEGER NOT NULL,       -- 1 = first image, 2..n = gallery, 0 = tile
  asset_id        TEXT    NOT NULL,       -- the picture's ID in the asset store
  PRIMARY KEY (experiment_key, variant, slot)
);

-- One row per exposure (dedupe per unit in analysis, not at write time).
CREATE TABLE exposures (
  event_id        TEXT        PRIMARY KEY,   -- client-generated UUID, for idempotent retries
  experiment_key  TEXT        NOT NULL,
  unit_id         TEXT        NOT NULL,
  variant         TEXT        NOT NULL,      -- what the client believed it was in
  slot            INTEGER     NOT NULL,
  surface         TEXT        NOT NULL,      -- 'pdp', 'plp', 'search', 'email', ...
  asset_id        TEXT        NOT NULL,      -- what was ACTUALLY drawn (from the src URL)
  visible_ms      INTEGER     NOT NULL,      -- time in view when the event fired
  render_ms       INTEGER,                   -- request to paint, for the weight check
  cache_status    TEXT,                      -- CDN header if exposed to the client: HIT/MISS
  page_view_id    TEXT        NOT NULL,
  user_agent      TEXT,
  is_bot          SMALLINT    NOT NULL DEFAULT 0,  -- filled by a pipeline step, see below
  ts              BIGINT      NOT NULL       -- epoch seconds, server-received time
);

-- Outcomes. Same unit_id as above.
CREATE TABLE events (
  event_id        TEXT        PRIMARY KEY,
  unit_id         TEXT        NOT NULL,
  event_name      TEXT        NOT NULL,      -- 'tile_click', 'add_to_cart', 'purchase', 'return'
  ts              BIGINT      NOT NULL,
  value           NUMERIC(12,2)              -- order value for purchases; null otherwise
);
```

The three fields people forget:

- **`asset_id` from what was drawn.** Not from the variant table. The client reads the actual image URL it painted (in a browser, the image element's `currentSrc`) and maps it to an asset ID. The gap between "what we meant" and "what we drew" is the single most useful debugging number in image testing.
- **`event_id` generated on the client.** Mobile networks retry. Without an idempotency key, retries become duplicate exposures, and duplicates are never evenly spread across variants.
- **`render_ms` and `cache_status`.** They turn "why is there an SRM?" from a week of guessing into one query.

Asset IDs also link every exposure to the picture's attributes in The Warehouse (light, setting, pose, crop, colour grade). That is what lets a result become a lesson at the attribute level, rather than "picture 7 won once".

## Check 1: sample ratio mismatch

**Run this before you look at any metric.** If it fails, the metrics are not worth looking at.

A sample ratio mismatch means the number of units in each variant is further from the planned split than chance allows. The test is a **chi-square goodness-of-fit** test. Written plainly:

```
for each variant:  expected = total units * planned share
chi-square = sum over variants of (observed - expected)^2 / expected
degrees of freedom = number of variants - 1
```

For two variants (one degree of freedom), the thresholds worth remembering:

| Chi-square | p-value | What to do |
|---|---|---|
| below 3.84 | above 0.05 | Fine |
| 3.84 to 10.83 | 0.001 to 0.05 | Look, but do not panic; re-check daily |
| above 10.83 | below 0.001 | Stop. Find the cause before reading any result |

We use p below 0.001 as the alarm, not 0.05, because you run this check on every test, every day, and at 0.05 you would get false alarms constantly.

### Worked example (illustrative numbers)

Planned 50/50. Observed 50,600 in control and 49,400 in treatment, out of 100,000.

```
expected each = 50,000
chi-square = (600^2 / 50,000) + (600^2 / 50,000) = 7.2 + 7.2 = 14.4
p ≈ 0.00015
```

A 50.6/49.4 split looks harmless. It is not: 14.4 is well over 10.83. The same 1.2-point gap on 1,000 units would be meaningless, and on 100,000 it is an alarm. SRM checks get *more* sensitive as tests get bigger, which is exactly what you want.

In SQL, straight off the exposure table (for a p-value from the chi-square in Python, `math.erfc(math.sqrt(chi2 / 2))` is exact for two variants):

```sql
-- Sample ratio mismatch on exposed units, planned 50/50
WITH exposed AS (
  SELECT variant, COUNT(DISTINCT unit_id) AS units
  FROM exposures
  WHERE experiment_key = 'pdp-first-image-outerwear-07'
    AND is_bot = 0
  GROUP BY variant
),
totals AS (
  SELECT SUM(units) AS n FROM exposed
)
SELECT
  e.variant,
  e.units,
  t.n * 0.5                                         AS expected,
  ROUND(1.0 * e.units / t.n, 4)                     AS observed_share,
  SUM((e.units - t.n * 0.5) * (e.units - t.n * 0.5) / (t.n * 0.5))
    OVER ()                                         AS chi_square
FROM exposed e CROSS JOIN totals t
ORDER BY e.variant;
-- alarm if chi_square > 10.83 (two variants)
```

### Run it at every layer

The trick that turns SRM from an alarm into a diagnosis: run it on **each step of the pipe** and see where the ratio breaks.

| Layer | Count | If SRM appears here first, suspect |
|---|---|---|
| Assignments | Units assigned | The hash, the traffic ramp, a redirect that drops one variant |
| Page views with assignment | Units that loaded the page | Variant-specific redirects or errors, caching of the whole page |
| Slot in view | Units whose slot came into view | Layout shifts, the variant pushing the slot down |
| Picture rendered | Units whose picture painted | Image weight, CDN misses, broken URLs |
| Exposure (in view 500 ms) | Analysis population | All of the above, plus bots filtered unevenly |

If assignments are 50/50 and "picture rendered" is 51/49, the problem is between those two rows, and it is almost always performance or caching.

## Check 2: did people see the picture they were assigned?

The **assignment mismatch rate**: the share of exposures where the drawn picture is not the assigned one.

```sql
-- Did people see the picture they were assigned?
SELECT
  x.variant,
  COUNT(*)                                                  AS exposures,
  SUM(CASE WHEN x.asset_id <> v.asset_id THEN 1 ELSE 0 END) AS wrong_picture,
  ROUND(100.0 * SUM(CASE WHEN x.asset_id <> v.asset_id THEN 1 ELSE 0 END)
        / COUNT(*), 2)                                      AS wrong_pct,
  ROUND(100.0 * SUM(CASE WHEN x.cache_status = 'HIT' THEN 1 ELSE 0 END)
        / COUNT(*), 1)                                      AS cdn_hit_pct
FROM exposures x
JOIN experiment_variants v
  ON v.experiment_key = x.experiment_key
 AND v.variant        = x.variant
 AND v.slot           = x.slot
WHERE x.experiment_key = 'pdp-first-image-outerwear-07'
  AND x.is_bot = 0
GROUP BY x.variant
ORDER BY x.variant;
```

On a healthy test, control's `wrong_pct` is zero and treatment's is a fraction of a percent. A few percent in treatment and zero in control is the signature of caching, which deserves its own section.

## Caching and CDN pitfalls

Images go through more caches than anything else on a page: CDN edge, image transformation service, browser cache, service worker, an app's own image cache. Any of them can serve the wrong picture.

### Pitfall 1: same URL, different picture

The tempting implementation: keep the image URL as `/products/coat-123/main.jpg` and have the server decide, based on a cookie, which file to return. The CDN caches whichever version it saw first, under that URL, and serves it to everybody. Your treatment group sees control. Your test shows "no difference", because there was no difference in what people saw.

The fix: **every variant is a different URL**, ideally content-hashed (`/a/7f3c9e.jpg`). The page decides which URL to put in the HTML; the image itself is a plain, immutable, cacheable file. Never make an image response depend on a cookie (`Vary: Cookie` on an image is a red flag). Content-hashed URLs also stop a returning browser, or an app's image cache, from showing a cached copy of the control picture to someone assigned the variation.

### Pitfall 2: the whole page is cached with the variant baked in

If pages are rendered on the server, cached at the edge, and assigned during rendering, the first visitor's variant is baked into the cached HTML and served to everyone until it expires. It shows up as an SRM that varies wildly by region and hour. Fixes, best first: assign at the edge and put the variant in the cache key; fill the slot on the client; or skip full-page caching on experiment pages (expensive, but honest).

### Pitfall 3: the flash of the old picture

Client-side swaps (load control, then swap in treatment with JavaScript) show treatment users the control picture first, sometimes for a while. You are testing "control, a flicker, the new picture" against "control", which biases against the new picture. Decide the variant before first paint, or hide the slot until it is known, for the same time in every variant.

### Pitfall 4: resizing services treat variants differently

A transformation service may pick different formats or quality per source file (one has transparency and gets PNG). Now variants differ in weight and sharpness as well as content. Export every variant with the same settings, and watch `render_ms` by variant and device.

## Bots

Bots do not buy coats, but they do load pictures, and some run full browsers that fire your exposure events perfectly. A crawler that ignores cookies gets a new ID every request and adds a flood of exposed "users" who never click, which dilutes effects. If one variant's page is easier to crawl, bots pile up there, which also creates SRM.

A practical bot filter, applied **identically to every variant**, decided **before the test**:

| Signal | Rule (illustrative thresholds) |
|---|---|
| Declared user agent | Known crawler and preview strings |
| Headless markers | Automation flags reported by the client |
| Speed | More than 60 exposures per minute from one unit |
| No interaction | Hundreds of page views, zero scroll, zero pointer or touch events |
| Single-hit units | One page view, no interaction, ID never seen again (careful: real people bounce too) |
| Network origin | Known data-centre address ranges (store a flag, not the address) |

Two rules about the filter itself:

1. **Filter by unit, not by event.** If a unit is a bot, drop all its rows. Otherwise you keep half a bot.
2. **Run the SRM check on the bots you removed.** If it removes 3.1% of control and 4.8% of treatment, the filter is reacting to the treatment, and you need to know.

## Per-variant metrics

Once SRM is clean and the mismatch rate is low, you can finally look at results.

### Unit-level metrics

The simplest correct approach: build **one row per exposed unit**, with outcomes that happened after their first exposure, then average.

```sql
-- Per-variant metrics, one row per exposed unit first
WITH first_exposure AS (
  SELECT unit_id, variant, MIN(ts) AS first_seen
  FROM exposures
  WHERE experiment_key = 'pdp-first-image-outerwear-07'
    AND is_bot = 0
  GROUP BY unit_id, variant
),
per_unit AS (
  SELECT
    f.unit_id,
    f.variant,
    -- only count outcomes that happen after the first exposure
    MAX(CASE WHEN e.event_name = 'add_to_cart' THEN 1 ELSE 0 END)        AS atc,
    MAX(CASE WHEN e.event_name = 'purchase'    THEN 1 ELSE 0 END)        AS bought,
    COALESCE(SUM(CASE WHEN e.event_name = 'purchase' THEN e.value END), 0) AS revenue
  FROM first_exposure f
  LEFT JOIN events e
    ON e.unit_id = f.unit_id
   AND e.ts     >= f.first_seen
   AND e.ts     <  f.first_seen + 7 * 86400          -- 7-day attribution window, epoch seconds
  GROUP BY f.unit_id, f.variant
)
SELECT
  variant,
  COUNT(*)                                     AS units,
  ROUND(AVG(atc), 4)                           AS atc_rate,
  ROUND(AVG(bought), 4)                        AS conversion,
  ROUND(AVG(revenue), 3)                       AS revenue_per_unit,
  -- standard error of each mean: sqrt(variance / n)
  ROUND(SQRT((AVG(atc * atc) - AVG(atc) * AVG(atc)) / COUNT(*)), 5)          AS atc_se,
  ROUND(SQRT((AVG(revenue * revenue) - AVG(revenue) * AVG(revenue))
             / COUNT(*)), 4)                   AS revenue_se
FROM per_unit
GROUP BY variant
ORDER BY variant;
```

A unit in both variants (shared devices, ID merges after login) appears twice in `first_exposure`. Exclude them; if more than a fraction of a percent are, your unit ID is not stable enough.

To compare two variants:

```
difference          = mean_treatment - mean_control
standard error      = sqrt( se_treatment^2 + se_control^2 )
95% interval        = difference ± 1.96 * standard error
```

Revenue per unit is heavy-tailed (mostly zeros, a few big baskets), so its standard error is wide. Two standard techniques help: **winsorising** (cap each unit's revenue at, say, the 99.9th percentile, decided before the test), and **CUPED**, which subtracts the part of each unit's outcome that is predictable from their pre-test behaviour and can shrink variance a lot for returning customers.

### Ratio metrics: click-through per impression

Tile click-through is usually clicks divided by impressions. But you randomised *people*: one person who sees a tile eight times and never clicks contributes eight correlated non-clicks. Treating impressions as independent understates the standard error and makes noise look like a win. The fix is the **delta method**: treat click-through as a ratio of two per-unit averages.

```
per unit:  c = clicks, i = impressions
R          = mean(c) / mean(i)
var(R)    ≈ [ var(c) - 2 * R * cov(c, i) + R^2 * var(i) ] / ( n * mean(i)^2 )
```

```sql
-- Tile click-through as a ratio metric, with the delta method
WITH per_unit AS (
  SELECT
    x.unit_id,
    x.variant,
    COUNT(*)                                                       AS imps,
    SUM(CASE WHEN c.event_id IS NOT NULL THEN 1 ELSE 0 END)        AS clicks
  FROM exposures x
  LEFT JOIN tile_clicks c ON c.exposure_id = x.event_id
  WHERE x.experiment_key = 'plp-tile-knitwear-03'
    AND x.is_bot = 0
  GROUP BY x.unit_id, x.variant
),
moments AS (
  SELECT
    variant,
    COUNT(*)                         AS n,
    AVG(1.0 * clicks)                AS mc,
    AVG(1.0 * imps)                  AS mi,
    AVG(1.0 * clicks * clicks) - AVG(1.0 * clicks) * AVG(1.0 * clicks) AS vc,
    AVG(1.0 * imps * imps)     - AVG(1.0 * imps)   * AVG(1.0 * imps)   AS vi,
    AVG(1.0 * clicks * imps)   - AVG(1.0 * clicks) * AVG(1.0 * imps)   AS cov
  FROM per_unit
  GROUP BY variant
)
SELECT
  variant,
  n                                             AS units,
  ROUND(mc / mi, 5)                             AS ctr,
  ROUND(SQRT((vc - 2 * (mc / mi) * cov + (mc / mi) * (mc / mi) * vi)
             / (n * mi * mi)), 6)               AS ctr_se
FROM moments
ORDER BY variant;
```

This assumes a `tile_clicks` table linking each click to its exposure (`exposure_id`). That link also makes "clicks with no exposure" countable: it should be near zero. All the queries here run as written on Postgres and SQLite, so you can test them on a sample first.

## Run an A/A test first

Before the first real image test on a new surface, run an **A/A test**: both variants show the same picture, through exactly the same pipeline, with the same logging. Run it for a week.

You should see no SRM, a near-zero mismatch rate, and no real difference in any metric. What you often see the first time: an SRM, a bot filter that removes more of one arm, a caching rule nobody knew existed. Finding those in an A/A test costs a week; finding them in a real test costs a wrong decision and a wrong memory in The Warehouse.

Once the pipeline is healthy, a continuous small A/A slice (say 1% of traffic) is a cheap smoke alarm that keeps running.

## Failure modes, collected

| Symptom | Likely cause | Check |
|---|---|---|
| SRM on exposures, not on assignments | Heavier treatment picture, slower render | `render_ms` by variant and device; slot-in-view vs rendered ratio |
| SRM that varies by region and hour | Full-page caching with the variant baked in | SRM grouped by region and hour |
| Treatment mismatch rate of a few percent, control zero | Same image URL for both variants | `cdn_hit_pct`, response headers, URL per variant |
| Treatment looks slightly worse on engagement, everywhere | Flash of the old picture | Time from page start to final picture, by variant |
| Gallery test shows a huge effect | Triggered on reaching the slot; variant changed who reaches it | SRM at the trigger layer vs page-openers |
| Tile test "significant" on small differences | Impressions treated as independent | Delta-method standard error |
| Duplicate exposures on mobile | Retries without idempotency keys | Duplicate `event_id` count |
| Clicks with no exposure | Exposure rule too strict, or event loss | Clicks not linked to an exposure |

## How this fits the factory

Logging is the same pipeline on every test, which is the only way to run hundreds and trust all of them.

- **Sloosh** exports every picture with a stable asset ID, to the same sizes, formats and byte budget as control.
- **QC** is two AI layers plus a human check, so every picture in a test is an honest picture of the product. Logging tells you which picture people saw; QC makes sure that picture told the truth.
- **Health checks** (SRM at every layer, mismatch rate, render time, bot share) run before anyone sees a result. A test that fails a check is fixed or discarded, never "interpreted".
- **The Warehouse** stores the results joined to each asset's attributes, so the next batch starts from what was actually learnt.

## What we'd do on Monday

- [ ] Pick a unit ID that survives a week, and assign by hashing it with the experiment key (separate salts for traffic and variant).
- [ ] Define exposure in writing: rendered, at least 50% in view, for at least 500 ms. Fire it from the same code in every variant, control included.
- [ ] Log the drawn picture's asset ID from the actual image URL, plus `render_ms`, `cache_status` and a client-generated `event_id`.
- [ ] Give every picture variant its own content-hashed URL. Search your config for `Vary: Cookie` on images.
- [ ] Decide the variant before first paint. Export all variants with the same sizes, formats and byte budget.
- [ ] Agree the bot filter before the test; filter by unit; run SRM on what it removes.
- [ ] Add the SRM query at every layer of the pipe to your daily checks, with the alarm at chi-square above 10.83 for two variants.
- [ ] Use unit-level metrics, and the delta method for any per-impression ratio.
- [ ] Run a one-week A/A test on each new surface before the first real image test.
- [ ] Store results with asset IDs, so every win becomes an attribute-level lesson.

None of this is glamorous: nobody frames an SRM check. But every picture we put in front of a shopper is a question, and the log is how we hear the answer. Get the plumbing right once, and you can ask several hundred questions at a time and believe what comes back.
