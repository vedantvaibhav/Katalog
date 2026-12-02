---
title: "What is in a picture? Attributes, embeddings and finding what wins"
dek: "To learn which pictures sell, you first have to turn a picture into numbers: tags you can read, embeddings you can't, and a regression that knows hero products get the big shoots."
slug: what-is-in-a-picture
emotion: "Trust"
order: 31
cover: ""
readMinutes: 26
series: "Under the hood"
---

> **TL;DR**
>
> - A picture is a bundle of decisions: light, setting, pose, crop, colour grade, model, motion. Write those decisions down as columns and a catalog becomes a table you can query.
> - Tag with a vision model, then audit a random slice by hand. Measure the tagger's agreement with people per attribute, and drop or fix any attribute it can't see reliably.
> - Embeddings catch what your tag list forgot. Cluster them to find "looks" nobody named, then name them.
> - Regress outcomes on attributes, but control for the product. Hero products get the big shoots, and a naive model will happily credit the light for what the jacket did.
> - Look for interactions ("warm light helps outerwear, hurts swimwear") and only trust them when a controlled test confirms them.
> - Everything we learn goes into The Warehouse at the attribute level, so the next batch of 300 starts smarter than the last.

Every catalog team has had this conversation.

"The outdoor shots did better."

"Did they, though? We only shot the hero products outdoors."

"Well, they *looked* better."

And then everyone goes to lunch and nothing is learned.

This post is about turning a photograph, which feels like one indivisible thing, into features you can count, compare and test. Once a picture is a row in a table, you can ask the table questions. Which light sells coats? Does a model in motion beat a model standing still?

We need this at factory scale. Sloosh, our creative harness, makes several hundred concepts for one product goal in a batch. The Warehouse, our memory, remembers every SKU, picture, test and result. Neither is much use unless a picture can be described in a way a computer can reason about.

Fair warning: there is maths, there is code, and there is a section on confounding, which is the most important part and the one most people skip because the word sounds like a disease.

## A picture is a bundle of decisions

A photographer, an art director or a model of ours makes a few dozen decisions before a picture exists. Here is the working list we use for catalog imagery. It is not the only possible list; it is one that has survived contact with real catalogs.

| Attribute | Type | Example values | Why it might matter |
|---|---|---|---|
| Light | categorical | soft daylight, hard sun, warm studio, cool studio, golden hour, flash | Sets mood and shows (or hides) texture |
| Setting | categorical | plain studio, street, interior, nature, beach, abstract set | Tells the shopper where the product lives |
| Pose | categorical | standing front, three-quarter, walking, seated, leaning, back | Shows fit and drape; motion shows movement |
| Crop | categorical | full body, three-quarter, waist up, detail, product only | Decides what the eye lands on first |
| Colour grade | categorical + numeric | neutral, warm, cool, faded, high contrast; mean hue, saturation | Changes perceived colour of the product |
| Model | categorical | on-model, ghost, flat lay; plus body type, age band, count | Lets shoppers picture themselves |
| Motion | binary / ordinal | still, implied motion, video | Life on the page; also file weight |
| Framing | numeric | product area as share of frame, subject offset from centre | Small products vanish in wide shots |
| Background busyness | numeric | edge density, number of distinct objects | Noise versus context |
| Sequence position | ordinal | 1st image, 2nd, ... 5th | The first image does a different job |

A few things to notice.

**Some attributes are decided, some are measured.** When Sloosh makes an image, we *know* we asked for golden-hour light, because it was in the brief. That is a decided attribute and it comes free. Product area share has to be measured from the finished image. Decided attributes are cheap and exact; measured ones are expensive and noisy. A catalog's existing pictures usually come with neither, because the brief lives in someone's inbox.

**Some attributes only make sense together.** Pose is meaningless for a flat lay. Model body type is meaningless for a ghost mannequin. Write down which attributes apply to which picture types, or you will end up with a column full of "n/a" that your regression quietly treats as a category of its own.

### The schema

Here is the table we actually want. One row per image, not per product, because a product page has five images and they do different jobs.

```sql
CREATE TABLE image_attributes (
    image_id         TEXT PRIMARY KEY,
    sku_id           TEXT NOT NULL,
    sequence_pos     INTEGER NOT NULL,      -- 1 = first image on the page
    source           TEXT NOT NULL,         -- 'brief' (decided) or 'tagger' or 'human'
    light            TEXT,
    setting          TEXT,
    pose             TEXT,
    crop             TEXT,
    colour_grade     TEXT,
    model_type       TEXT,                  -- 'on_model', 'ghost', 'flat_lay', 'product_only'
    motion           TEXT,                  -- 'still', 'implied', 'video'
    product_area     REAL,                  -- share of frame, 0..1
    bg_busyness      REAL,                  -- 0..1, measured
    tagger_version   TEXT,
    tagged_at        TEXT
);

CREATE TABLE image_outcomes (
    image_id     TEXT NOT NULL,
    day          TEXT NOT NULL,
    surface      TEXT NOT NULL,             -- 'plp_tile', 'pdp', 'paid_social', 'marketplace'
    impressions  INTEGER NOT NULL,
    clicks       INTEGER NOT NULL,
    add_to_carts INTEGER NOT NULL,
    orders       INTEGER NOT NULL,
    revenue      REAL NOT NULL,
    returns      INTEGER NOT NULL
);
```

Two tables, on purpose. Attributes change rarely (when you re-tag). Outcomes arrive every day. Keeping them apart means you can re-tag the whole catalog with a better tagger next month and every historical outcome still joins.

Keep the `source` and `tagger_version` columns. When a tagger upgrade quietly moves a slice of your "warm" labels to "neutral", you want to find exactly which rows moved.

## Tagging: vision models do the reading, people check the reading

Nobody is going to label 40,000 images by hand, so a vision-language model does it: you show it the image, you ask it a constrained question, and you parse the answer. "Classify the lighting in this product photograph as exactly one of: soft_daylight, hard_sun, warm_studio, cool_studio, golden_hour, flash. Answer with the label only." It works surprisingly well for broad, visible things (setting, crop, model type) and surprisingly badly for subtle ones (warm versus neutral colour grade, implied motion).

Three rules make it work in practice.

**Closed vocabularies only.** Never ask "describe the lighting". You will get poetry, and poetry does not GROUP BY. Give it a fixed list, plus an `unsure` option. The `unsure` option is important: a model forced to pick will pick confidently and wrongly.

**One question per attribute.** Ask for all ten at once and the answers bleed into each other: a model that has just said "beach" becomes oddly keen on "golden hour".

**Measure what you can measure with pixels.** Product area share does not need a language model. A segmentation mask and a division does it, deterministically, for a fraction of the cost. Mean hue and saturation of the background are one line of array maths. Save the language model for things that need judgement.

### The human audit

Here is the part people skip. The tagger is a measuring instrument, and every instrument has error. You need to know how much, per attribute, before you trust any analysis built on it.

The method:

1. Draw a simple random sample of images. Not the first 200, not the ones someone found interesting. Random. About 200 to 400 is plenty to start (we'll see why in a second).
2. Have two people label each sampled image, independently, with the same closed vocabulary. They do not see the tagger's answer or each other's.
3. Compare people with people (is the attribute even well-defined?) and the tagger with people (can the machine see it?).

The number you want is **Cohen's kappa**, which is agreement corrected for chance. Plain agreement is misleading: if 90% of your images are "still", a tagger that always says "still" agrees 90% of the time and knows nothing.

The formula, in words: kappa equals observed agreement minus the agreement you'd expect by chance, divided by one minus the agreement you'd expect by chance.

`kappa = (p_observed - p_chance) / (1 - p_chance)`

where `p_chance` is the sum, over every label, of (share of rater A using that label) times (share of rater B using that label).

```python
import numpy as np
import pandas as pd

def cohens_kappa(a, b):
    """Agreement between two raters on the same items, corrected for chance."""
    a, b = pd.Series(a, dtype="string"), pd.Series(b, dtype="string")
    labels = sorted(set(a.dropna()) | set(b.dropna()))
    p_obs = (a == b).mean()
    pa = a.value_counts(normalize=True).reindex(labels, fill_value=0)
    pb = b.value_counts(normalize=True).reindex(labels, fill_value=0)
    p_chance = float((pa * pb).sum())
    return (p_obs - p_chance) / (1 - p_chance)

# Illustrative audit sample: two people and the tagger on 300 images
rng = np.random.default_rng(7)
truth = rng.choice(["soft_daylight", "warm_studio", "cool_studio", "golden_hour"], 300, p=[.4, .3, .2, .1])

def noisy(labels, flip, rng):
    out = labels.copy()
    m = rng.random(len(out)) < flip
    out[m] = rng.choice(np.unique(labels), m.sum())
    return out

human_a = noisy(truth, 0.10, rng)
human_b = noisy(truth, 0.12, rng)
tagger  = noisy(truth, 0.30, rng)

print("human vs human :", round(cohens_kappa(human_a, human_b), 2))
print("tagger vs human:", round(cohens_kappa(tagger, human_a), 2))
```

With these made-up error rates you'll see something like 0.78 between the people and 0.61 between the tagger and a person. Here is how we read kappa in practice. These are working thresholds, not laws:

| Kappa | What we do |
|---|---|
| Above 0.8 | Trust the attribute for analysis |
| 0.6 to 0.8 | Use it, but report results with the agreement number next to them |
| 0.4 to 0.6 | Fix the vocabulary or the prompt, re-audit |
| Below 0.4 | Drop the attribute, or tag it by hand on the images that matter |

And here is the subtle bit. **If two people can't agree, the tagger is not the problem.** A kappa of 0.45 between your two human raters on "colour grade" means the label itself is fuzzy. "Warm" to one person is "neutral" to another. Fix the definition first: write examples of each label, add a reference strip, or replace the category with a measured number (mean colour temperature of the background) that nobody has to argue about.

### How big should the audit be?

The standard error of a proportion is the square root of p × (1 − p) ÷ n. With true agreement near 85% and 300 images audited, that is about 2 percentage points, so your measured agreement is good to roughly ±4 points. Plenty for "trust, fix or drop". What you do need is to re-audit whenever the tagger, the category or the image source changes. Agreement measured on dresses says little about cookware.

## Embeddings: the attributes you forgot to name

Your attribute list is a theory, and theories are incomplete. Maybe what separates winners from losers is something you never tagged: eyes to camera versus away, a shallow depth of field, a second person at the edge of the frame.

An image embedding is a list of numbers (typically 512 to 1,024 of them) that a neural network produces for an image, arranged so that images that look alike, or mean alike, land near each other. You can't read an individual number. "Dimension 317 = 0.042" means nothing to a person. But distances mean a lot: two pictures with a small cosine distance between them are, to the model, similar.

Contrastive image-text models are the common choice here, because their embedding space was trained to line up with language. That has a lovely side effect: you can embed a phrase like "a model walking on a city street at dusk" and find the images nearest to it. It's a tagger with an open vocabulary, for when you want to explore before you commit to a closed one.

### Cosine similarity, plainly

Cosine similarity between two vectors is their dot product divided by the product of their lengths. If you normalise every embedding to length one first (do this; always), cosine similarity is just the dot product.

`cos_sim(a, b) = (a · b) / (|a| × |b|)`

1 means pointing the same way; 0 means unrelated.

### Clustering to find looks nobody named

Take every embedding in a category, cluster them, then look at each cluster with your own eyes. Each cluster is a candidate "look". Some will match attributes you already have ("all the flat lays"). Some will be surprising ("this cluster is every picture where the model is laughing").

The workhorse is **k-means**. It is not the cleverest algorithm, but it is fast, easy to explain and fine for a first pass. Here it is in plain numpy, so you can see there is no magic:

```python
import numpy as np
import pandas as pd

def normalise(x):
    return x / np.linalg.norm(x, axis=1, keepdims=True)

def kmeans_cosine(X, k, iters=50, seed=0):
    """Spherical k-means: k-means on unit vectors, using cosine similarity."""
    rng = np.random.default_rng(seed)
    X = normalise(X)
    centres = X[rng.choice(len(X), k, replace=False)]
    for _ in range(iters):
        sims = X @ centres.T                  # (n, k) cosine similarities
        labels = sims.argmax(axis=1)
        new = np.vstack([
            X[labels == j].mean(axis=0) if (labels == j).any() else centres[j]
            for j in range(k)
        ])
        new = normalise(new)
        if np.allclose(new, centres):
            break
        centres = new
    return labels, centres

# Illustrative: 3 hidden "looks" in 600 fake 64-dim embeddings
rng = np.random.default_rng(1)
true_centres = normalise(rng.normal(size=(3, 64)))
which = rng.integers(0, 3, 600)
X = true_centres[which] + 0.35 * rng.normal(size=(600, 64))

labels, centres = kmeans_cosine(X, k=3)
print(pd.crosstab(which, labels))   # each hidden look should land in one cluster
```

In production, use a library implementation with several random restarts. **Choosing k** has no right answer, only useful ones:

- **Silhouette score.** For each image, how much closer is it to its own cluster than to the next nearest? Average that. Higher is better. Try k from 4 to 30 and look for a peak or a plateau.
- **The eyeball test.** Show a person 12 random images from each cluster. If they can name the cluster in five words, it's a useful cluster. If they say "uh, these are... pictures", merge it.

### From clusters back to attributes

Here is the loop that keeps the attribute list alive:

1. Cluster embeddings within a category.
2. Have a person name each cluster that isn't already explained by existing attributes.
3. If a named cluster looks like it matters (it shows up disproportionately among winners or losers), promote it to a proper attribute with a closed vocabulary.
4. Tag it, audit it, measure kappa. Now it's a first-class column.

Embeddings are for discovery. Attributes are for decisions. You can tell a brand "warm light lifts add-to-cart for outerwear". You cannot tell a brand "cluster 14 lifts add-to-cart", or rather you can, but they'll stop inviting you to meetings.

### Embedding failure modes

- **They encode the product, not just the picture.** Two images of the same red dress, one in a studio and one on a beach, are often closer to each other than two different dresses on the same beach. If you cluster a mixed catalog you'll mostly rediscover your product categories. Fix: cluster within a category, or subtract a per-SKU mean embedding so only the "how it was shot" part remains.
- **They see things you don't care about.** Watermarks, image size, a recurring prop. One cluster that is "every image with the old logo in the corner" is a data cleaning job, not an insight.
- **They change between model versions.** Vectors from two versions are not comparable. Store the version next to every vector; one version per index.

## Joining pictures to outcomes

Which outcome to attach depends on the surface:

| Surface | The picture's job | The metric that fits |
|---|---|---|
| Listing tile (PLP, marketplace grid) | Earn the click | Click-through rate: clicks ÷ impressions |
| Product page | Earn the cart, then the order | Add-to-cart rate; revenue per visitor |
| Paid social | Stop the scroll, earn the click | Click-through, then cost per order |
| After purchase | Match reality | Return rate (yes, a picture metric) |

The SQL to build an analysis table for listing tiles looks like this. Note we roll up to image level over a window, and keep the SKU next to every row; we'll need it in a minute.

```sql
SELECT
    a.image_id,
    a.sku_id,
    a.light,
    a.setting,
    a.pose,
    a.crop,
    a.model_type,
    a.motion,
    SUM(o.impressions)                                   AS impressions,
    SUM(o.clicks)                                        AS clicks,
    1.0 * SUM(o.clicks) / NULLIF(SUM(o.impressions), 0)  AS ctr
FROM image_attributes a
JOIN image_outcomes  o ON o.image_id = a.image_id
WHERE o.surface = 'plp_tile'
  AND a.sequence_pos = 1
  AND o.day BETWEEN '2026-10-01' AND '2026-10-31'
GROUP BY a.image_id, a.sku_id, a.light, a.setting, a.pose, a.crop, a.model_type, a.motion
HAVING SUM(o.impressions) >= 500;
```

The `HAVING` clause matters: 4 clicks on 40 impressions is a 10% click-through rate with an error bar the size of a house. Drop thin rows, or weight by impressions in the model.

## Regressing outcomes on attributes

The obvious move is a regression: predict the outcome from the attributes and read off what each is "worth". For a click-through rate, the natural choice is **logistic regression** on the counts: each impression is a trial, each click is a success. The coefficients come out in log-odds, which you convert to something human by exponentiating (an odds ratio) or by computing the predicted rate with and without the attribute.

Here it is in numpy, fitted by iteratively reweighted least squares (IRLS). In practice you'd use a statistics library; writing it once by hand is how you learn what it does.

```python
import numpy as np
import pandas as pd

def fit_logit_binomial(X, successes, trials, iters=25, ridge=1e-6):
    """Logistic regression on grouped counts via IRLS. Returns coefs and std errors."""
    X = np.asarray(X, float)
    beta = np.zeros(X.shape[1])
    for _ in range(iters):
        eta = X @ beta
        p = 1 / (1 + np.exp(-eta))
        W = trials * p * (1 - p)                     # weights
        z = eta + (successes - trials * p) / np.maximum(W, 1e-12)
        XtW = X.T * W
        H = XtW @ X + ridge * np.eye(X.shape[1])
        beta_new = np.linalg.solve(H, XtW @ z)
        if np.max(np.abs(beta_new - beta)) < 1e-8:
            beta = beta_new
            break
        beta = beta_new
    se = np.sqrt(np.diag(np.linalg.inv(H)))
    return beta, se

def design(df, cats, numeric=()):
    """Intercept + one-hot (drop first level) + numeric columns."""
    parts = [pd.Series(1.0, index=df.index, name="intercept")]
    for c in cats:
        parts.append(pd.get_dummies(df[c], prefix=c, drop_first=True, dtype=float))
    for c in numeric:
        parts.append(df[c].astype(float))
    return pd.concat(parts, axis=1)
```

Now some illustrative data, built so that we know the truth. The setup: 400 SKUs, each with a hidden "product appeal". Outdoor settings genuinely add a small amount to click-through. And, crucially, the team tended to shoot their most appealing products outdoors, which is exactly what happens in real life.

```python
rng = np.random.default_rng(42)
n_sku = 400
sku = pd.DataFrame({
    "sku_id": [f"S{i:03d}" for i in range(n_sku)],
    "appeal": rng.normal(0, 0.5, n_sku),            # hidden quality of the product
})
# Each SKU has 3 tile images tested over time; better products more often got outdoor shots
rows = []
for _, s in sku.iterrows():
    p_outdoor = 1 / (1 + np.exp(-2.5 * s.appeal))    # the confounding
    for k in range(3):
        outdoor = rng.random() < p_outdoor
        light = rng.choice(["soft_daylight", "warm_studio", "cool_studio"])
        true_logit = -3.2 + s.appeal + 0.10 * outdoor + (0.05 if light == "soft_daylight" else 0)
        imps = int(rng.integers(2_000, 8_000))
        clicks = rng.binomial(imps, 1 / (1 + np.exp(-true_logit)))
        rows.append(dict(sku_id=s.sku_id, setting="outdoor" if outdoor else "studio",
                         light=light, impressions=imps, clicks=clicks))
df = pd.DataFrame(rows)

X = design(df, ["setting", "light"])
beta, se = fit_logit_binomial(X.values, df.clicks.values, df.impressions.values)
naive = pd.DataFrame({"coef": beta, "se": se}, index=X.columns)
print(naive.round(3))
```

One reading note: the dummy coding drops the first level alphabetically, so "outdoor" is the baseline and the row you see is `setting_studio`. Run it and the naive model says studio is about 0.55 below outdoor in log-odds, which is to say outdoor is worth about +0.55. The true effect we built in is 0.10. The naive model has over-credited the setting about five-fold. Every bit of the extra is the product's appeal, sneaking in through the back door.

That is confounding, and it is the single most common way image analysis goes wrong.

## Confounding: hero products get the big shoots

True of almost every catalog, and for good reason: **the best products get the biggest shoots.**

The hero jacket gets the location shoot and the golden-hour beach. The basics get a plain studio shot on a Tuesday afternoon. Then a regression across the catalog discovers, to great excitement, that location shoots "drive conversion". They might. The data can't tell you, because the pictures and the products arrived together.

In the language of causal inference, product appeal is a **confounder**: it causes both the treatment (which picture the product got) and the outcome (how well it sells). Any comparison that doesn't account for it mixes the two effects into one number.

### Fix 1: compare within a product (fixed effects)

The cleanest fix for observational catalog data is to only compare pictures *of the same product*. If SKU 117 had a studio tile for two weeks and an outdoor tile for two weeks, the difference between those periods says something about the setting, because the jacket didn't change.

In regression terms, add a dummy variable for every SKU. This is a **fixed-effects** model. Each SKU gets its own baseline, and the attribute coefficients are estimated only from variation *within* SKUs.

```python
X_fe = design(df, ["setting", "light", "sku_id"])
beta_fe, se_fe = fit_logit_binomial(X_fe.values, df.clicks.values, df.impressions.values)
fe = pd.DataFrame({"coef": beta_fe, "se": se_fe}, index=X_fe.columns)
print(fe.loc[[c for c in fe.index if c.startswith(("setting", "light"))]].round(3))
```

Now `setting_studio` lands near −0.11 (so outdoor is worth about +0.11), with a standard error under 0.01. Much smaller, much more honest, and still positive. The setting does help; it just helps a fifth as much as the naive model claimed.

The cost: SKUs with only one picture contribute nothing. In a catalog where every product has exactly one first image, fixed effects leave you with almost no data. That is the method telling you the truth: you never ran the comparison.

### Fix 2: run the comparison (randomise)

This is where a factory changes the game. When Sloosh makes several variations of the same product's image, product exact, attributes varied, and tests them against the control (the picture the product has now), you stop digging causal effects out of messy history. You assign variations at random and measure. That is conversion rate optimisation (CRO) for pictures, done as an experiment rather than an argument. If a coin decides which SKUs get the outdoor tile, product appeal can't be correlated with the setting, because coins don't read merchandising plans.

Analyse with SKU fixed effects anyway. It costs nothing and shrinks the error bars by soaking up the large between-product variation.

### Fix 3: when you can't randomise, adjust and be modest

With only history, use the standard observational toolkit: control for every product-level variable you can measure (price, category, age of listing, stock depth, margin tier, prior sales rank), consider **propensity score** weighting (model the probability that a product got the "treatment" picture, then weight to balance the groups), and report results as associations, not effects.

The honest sentence for a brand is: "Products shot outdoors sold better, but they were also your better products. Adjusting for what we can measure, the outdoor setting is associated with a small lift. We recommend keeping the current picture as the control and testing an outdoor variation against it." It is less exciting than "outdoor wins!". It is also true.

### Other confounders to watch for

Product appeal is the big one. It has cousins:

| Confounder | How it sneaks in | The fix |
|---|---|---|
| Time | New pictures launch with a new season, a sale or a campaign | Compare variants running at the same time; add day fixed effects |
| Position | Hero products get top-of-grid slots and better pictures | Record grid position; control for it or randomise it |
| Traffic source | Paid traffic sees campaign images; organic sees catalog images | Analyse per source; never pool them blindly |
| Price | Premium products get premium styling | Control for price band; compare within band |
| Stock | Images of low-stock items get fewer clicks because sizes are gone | Exclude out-of-stock periods |

## Interaction effects: "it depends" is a real answer

The question "does warm light help?" usually has the answer "for what?".

Warm light on a wool coat says cosy. Warm light on a white swimsuit can make the white look cream, which shows up later as returns. A model in motion shows how a skirt moves and does nothing for a handbag.

These are **interaction effects**: the effect of one attribute depends on the level of another. In a regression you model them by adding a product term, for example a column that is 1 when light is warm *and* category is outerwear.

```python
# Illustrative: does warm light work differently for outerwear and swimwear?
rng = np.random.default_rng(3)
n = 3000
d = pd.DataFrame({
    "category": rng.choice(["outerwear", "swimwear"], n),
    "light": rng.choice(["neutral", "warm"], n),
})
d["warm"] = (d.light == "warm").astype(float)
d["outer"] = (d.category == "outerwear").astype(float)
true = -3.0 + 0.15 * d.warm * d.outer - 0.10 * d.warm * (1 - d.outer)
d["impressions"] = rng.integers(1_000, 4_000, n)
d["clicks"] = rng.binomial(d.impressions, 1 / (1 + np.exp(-true)))

X = pd.DataFrame({
    "intercept": 1.0,
    "outer": d.outer,
    "warm": d.warm,                  # effect of warm light for swimwear (the base category)
    "warm_x_outer": d.warm * d.outer # how much MORE warm light helps outerwear
})
b, s = fit_logit_binomial(X.values, d.clicks.values, d.impressions.values)
print(pd.DataFrame({"coef": b, "se": s}, index=X.columns).round(3))
```

You should see `warm` around −0.10 (warm light slightly hurts swimwear in this made-up world) and `warm_x_outer` around +0.25 (so for outerwear the total effect is about −0.10 + 0.25 = +0.15). Averaged over both categories, warm light looks like it does nearly nothing. The average hides two opposite truths.

### The garden of forking paths

Interactions are where analysis goes to get into trouble. With ten attributes, each with four or five levels, across twenty categories, there are thousands of possible two-way interactions. Test them all at the usual 5% threshold and you will "find" a hundred or so by pure chance.

Defences, in order of how much we rely on them:

1. **Pre-register the interactions you care about.** Before the batch runs, write down "we expect light × category to matter for outerwear". Test those. Everything else is exploration.
2. **Correct for multiple comparisons when you explore.** The **Benjamini–Hochberg** procedure controls the false discovery rate: sort your p-values, compare the i-th smallest to (i ÷ m) × q where m is the number of tests and q your tolerated share of false discoveries, and keep everything up to the largest one that passes.
3. **Use shrinkage.** A **hierarchical** (multilevel) model, or plain ridge regression, pulls small, noisy interaction estimates towards zero and leaves big, well-supported ones alone. It's an automatic scepticism dial.
4. **Confirm with a fresh test.** An interaction found by exploring is a hypothesis. It becomes a finding when the next batch, designed to test it, agrees.

```python
def benjamini_hochberg(pvals, q=0.10):
    """Return a boolean mask of discoveries at false discovery rate q."""
    p = np.asarray(pvals)
    m = len(p)
    order = np.argsort(p)
    thresh = q * (np.arange(1, m + 1) / m)
    passed = p[order] <= thresh
    k = np.max(np.where(passed)[0]) + 1 if passed.any() else 0
    mask = np.zeros(m, bool)
    mask[order[:k]] = True
    return mask

# Illustrative: 200 interaction tests, 8 real ones
rng = np.random.default_rng(5)
p_null = rng.uniform(size=192)
p_real = rng.uniform(0, 0.002, size=8)
pvals = np.concatenate([p_real, p_null])
print("naive 'significant':", (pvals < 0.05).sum())
print("after BH (q=0.10):  ", benjamini_hochberg(pvals).sum())
```

Naively you'll get around 20 "findings", most of them noise. After the correction you'll get about a dozen: all 8 real ones, plus the handful of false discoveries a 10% rate allows for.

## Designing batches so the analysis is easy

All of this gets easier when the data was designed to be analysed, and a factory chooses which variants exist.

### Full factorial versus fractional

A **full factorial** design makes every combination: three lights × three settings × two poses × two crops is 36 variants per SKU, and every main effect and interaction is estimable. A **fractional factorial** makes a chosen subset (say 12) so main effects and the interactions you care about stay estimable, at the cost of *aliasing* higher-order interactions. Three-way interactions ("warm light AND beach AND walking") are unlikely and unactionable, so that is a fair trade.

| Design | Variants per SKU (illustrative) | Can estimate | Good for |
|---|---|---|---|
| One-at-a-time | 1 + levels changed | Each main effect, against one baseline | A quick first read |
| Full factorial | Product of all levels (e.g. 36) | All main effects and interactions | Small attribute sets, high stakes |
| Fractional factorial | A balanced subset (e.g. 12) | Main effects + chosen 2-way interactions | Most factory batches |
| Embedding-diverse sample | Any | Discovery, not clean effects | Early exploration of a new category |

### Balance and orthogonality

The property that matters is **balance**: every level of every attribute appears equally often, and every pair of attributes is spread evenly across each other. When that's true, the attributes are uncorrelated (**orthogonal**) in your data, and the regression can tell their effects apart. When it isn't (say, every beach image is also golden hour), the regression can't separate beach from golden hour no matter how much traffic you buy.

A quick check before you launch a batch:

```python
def balance_report(variants: pd.DataFrame, cols):
    """Cramér's V between every pair of design columns. Near 0 is what you want."""
    out = []
    for i, a in enumerate(cols):
        for b in cols[i + 1:]:
            t = pd.crosstab(variants[a], variants[b]).values.astype(float)
            n = t.sum()
            exp = t.sum(1, keepdims=True) * t.sum(0, keepdims=True) / n
            chi2 = ((t - exp) ** 2 / np.where(exp == 0, 1, exp)).sum()
            v = np.sqrt(chi2 / (n * (min(t.shape) - 1)))
            out.append((a, b, round(float(v), 3)))
    return pd.DataFrame(out, columns=["attr_a", "attr_b", "cramers_v"])

import itertools
grid = pd.DataFrame(list(itertools.product(
    ["soft_daylight", "warm_studio", "golden_hour"],
    ["studio", "street", "nature"],
    ["standing", "walking"],
)), columns=["light", "setting", "pose"])
print(balance_report(grid, ["light", "setting", "pose"]))   # all zeros: perfectly balanced
```

A full grid scores zero across the board. If you drop half the combinations because "golden hour in a studio looks silly", re-run the check. Some combinations really are silly, and that's fine, but know what you lost.

## Where this lands: The Warehouse

Every image, its attributes, its embedding (with model version), its outcomes per surface, and every effect we estimated, with its interval and batch, goes into The Warehouse. That gives a brand three things:

1. **Priors for the next batch.** A new outerwear SKU starts from "for this brand's outerwear, warm light and in-motion poses have tested well; waist-cut studio crops have not". The next 300 concepts lean towards what's known and spend a slice on what isn't.
2. **A searchable history.** "Show me every first image for knitwear that beat its control by more than its own error bar." That's a SQL query, not an archaeology project.
3. **Honest memory of what didn't work.** Most learning is negative. The Warehouse remembers the losers too, which stops the same disappointing idea from being re-tested every spring by someone new.

:::loop How this sits in the factory
Sloosh makes the variants with the brief's attributes recorded at birth. Two AI QC layers and a human check make sure the product is exact before anything is shown. The batch is designed for balance, run with randomised assignment, analysed with product fixed effects, and the effects (with their error bars) are written to The Warehouse. The next batch reads them first.
:::

## Failure modes, collected

- **The tagger and the people disagree and nobody checks.** Audit first, analyse second.
- **Categories with "n/a" treated as a level.** "Pose = n/a" for flat lays becomes the most powerful predictor in your model, because it's really a proxy for "this is a flat lay". Model picture types separately, or code the attribute as not applicable and exclude.
- **Too many attributes, too little traffic.** Fifty levels and 300 images is not a regression; it is a random number generator.
- **Mixing surfaces.** The image that wins the listing tile is not always the image that wins the product page. A loud, contrasty tile can earn clicks from people who then don't buy. Model each surface separately and look at revenue per visitor, not just clicks.
- **Ignoring returns.** A colour grade that makes a product look richer than it is can lift conversion and then lift returns more. If your outcome stops at "ordered", you'll optimise for disappointment.
- **Novelty effects.** Any new image gets a bump because returning visitors notice something changed. Run long enough to see it fade, or use a control that is also new.
- **Survivorship in the archive.** If the archive only keeps the images that were approved, you never see the ones that were rejected, and you can't learn why. Keep the rejects, with the reason.

## A worked example, end to end

Here is one question flowing through the system. Everything in it is illustrative.

**The question.** A brand's knitwear tiles get fewer clicks on the listing grid than the rest of the catalog. Could a different picture lift them?

1. **Describe.** Pull every knitwear first image with attributes and tile outcomes. Most are plain studio, standing front, full body: that is the control every variation has to beat. The knitwear audit shows kappa above 0.8 for setting, crop and pose but 0.5 for colour grade, so colour grade is swapped for a measured background temperature.
2. **Explore.** Cluster the embeddings. A small cluster of close crops showing the knit texture has higher click-through, but it is mostly the premium yarns. Confounded.
3. **Design.** Take 40 SKUs across price bands. Sloosh makes a balanced grid per SKU: two crops × two settings × two poses, eight variations, 320 images, product held exact, each tested against the current tile. All of them pass two AI QC layers and a human.
4. **Test.** Randomise which variant each impression shows, and run until each variant has the impressions a power calculation asks for.
5. **Analyse.** Logistic regression on clicks with SKU fixed effects, main effects, and the one pre-registered interaction (crop × price band). Illustrative result: the close crop lifts click-through in every price band, setting barely matters, seated poses do slightly worse.
6. **Confirm on the money.** Take the winning tile style into a product page test and check revenue per visitor and returns.
7. **Remember.** Effects, error bars and batch ID go to The Warehouse. Next time knitwear arrives, texture close-ups start as the favourite.

Nobody had to argue about whether anything "looked better".

## What we'd do on Monday

If you want to start describing your own pictures as data, here's the order we'd go in:

- [ ] Write down your attribute list (start with the ten in the table above) and the closed vocabulary for each. Add `unsure` to every list.
- [ ] Mark each attribute as decided (from the brief) or measured (from the image). Start recording decided attributes at creation time from now on. It's free.
- [ ] Create the two tables: attributes per image, outcomes per image per day per surface. Keep tagger versions.
- [ ] Tag your current first images with a vision model, one attribute per question.
- [ ] Draw a random sample of 300, get two people to label it blind, and compute Cohen's kappa per attribute, people versus people and tagger versus people. Drop or fix anything below 0.6.
- [ ] Embed every image with one model version. Cluster within each category. Name the clusters; promote any that look important to proper attributes.
- [ ] Run the naive regression and the SKU fixed-effects regression side by side. The gap between them is how much confounding you've been living with.
- [ ] Pick one question that the fixed-effects model can't answer for lack of within-product variation. Design a balanced batch to answer it, randomise, and test.
- [ ] Write every result, including the boring and negative ones, somewhere permanent with its error bar and the date.
- [ ] Re-audit the tagger whenever the tagger, the category or the image source changes.

None of this needs a giant team. It needs one table, one audit and a stubborn refusal to believe that the light did what the jacket did.
