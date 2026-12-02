---
title: "QC at factory speed, and the numbers that keep it honest"
dek: "When a catalog runs to tens of thousands of images a month, quality control stops being someone squinting at a screen and becomes a measured system: two AI layers, a human gate, and a dashboard that notices when any of them starts lying."
slug: qc-at-factory-speed
emotion: "Trust"
order: 32
cover: ""
readMinutes: 27
series: "Under the hood"
---

> **TL;DR**
>
> - Catalog QC checks three things: is the product exactly the product (colour, logo, stitching, fit), is the image free of artefacts, and does it follow the brand's and the platform's rules.
> - Layer 1 is fast and suspicious: cheap checks on every attempt, tuned to catch nearly every defect, happy to fail good images because regenerating is cheap. Layer 2 is slow and careful: a reference-aware model that looks again at what layer 1 passed. A human gate sits before anything reaches a brand.
> - Two layers only help if they fail differently. Build them on different signals.
> - Count false passes and false fails separately and price them. A false pass costs trust; a false fail costs an attempt. Set thresholds where the costs balance, not at 0.5.
> - You can't look at everything, so sample: stratified, weighted towards the edge, with a proper confidence interval on the defect rate that escaped.
> - Scores drift. Calibrate them, watch their distribution, and keep a golden set you re-run on every change.

Here is a fact from our own work. For SHEIN we catalog more than 5,000 SKUs a month, five images each, and it now takes 88% fewer attempts to reach a usable image than it did a year ago.

That second number is a QC number, though it doesn't look like one. "Attempts to reach a usable image" only means something if somebody, or something, decides what "usable" is, every single time, consistently, at a pace of tens of thousands of images a month. An 88% drop means the same usable image now costs about an eighth of the tries. Numbers like that move from two directions: better generation in Sloosh, and knowing exactly why each attempt failed, which is what a measured QC system tells you.

This post is about how that system is built: what it checks, why it has two AI layers and a human, and the handful of numbers we watch so that none of the three quietly starts lying. It is also the first gate of our conversion rate optimisation (CRO) work: every picture that passes goes on to be tested as a variation against the brand's control, and a variation that misstates the product should never get the chance to beat it.

## Why catalog QC is its own problem

General image quality checks ask "is this a nice picture?". Catalog QC asks something much stricter: **is this a true picture of a product someone can buy?**

A beautiful image of a jacket with the wrong number of buttons is a defect. A plainer image with every button right is a pass. Catalog imagery is a promise. If the picture shows a navy that arrives as royal blue, the shopper sends it back and trusts the next picture a little less.

So the checks split into three families, and the first family matters most.

### Family 1: product fidelity

The product must be the product. Every attribute a shopper could notice, and complain about, must match the reference (the packshot, the tech pack, the physical sample).

| Check | What goes wrong | How we look for it |
|---|---|---|
| Colour | Shade shifts under styled light; navy drifts to black, ecru to white | Colour difference on the masked garment against the reference, under a normalised white point |
| Logo and print | Letters melt, a logo mirrors, a print's repeat changes scale | Aligned crop compared to reference: structural similarity, keypoint matches, OCR on text |
| Construction | Stitching lines vanish or double; pockets, buttons, zips, seams move or multiply | Counting and locating parts against a reference part list; a vision model with a checklist |
| Fit and silhouette | A slim cut turns relaxed; a crop top grows; a hem changes length | Outline comparison against the reference silhouette, normalised to the body |
| Material | Matte goes shiny, knit goes smooth, suede goes plastic | A vision model asked specifically about texture, with the reference beside it |
| Hardware and trims | Gold buckle turns silver; drawstrings disappear | Part checklist with colour per part |

### Family 2: artefacts

These are the tells of a picture that was made badly, however it was made. They hurt trust even when the product is right.

- Hands: extra or fused fingers, hands melting into fabric.
- Faces and bodies: asymmetry, unnatural joints, two left feet (literally).
- Edges: halos round the subject, cut-out seams, hair that turns to mist.
- Backgrounds: warped straight lines, repeated objects, impossible shadows, signs with gibberish text.
- Technical: resolution below spec, compression blocks, banding in smooth gradients.

### Family 3: rules

Every brand has rules, and every sales platform has rules. Both are boring and both are binding.

- **Brand rules:** approved backgrounds and settings, crop conventions, the face-to-frame ratio, how models are cast and styled, what must never appear (competitor products, certain props, alcohol, whatever the brand has decided).
- **Platform rules:** marketplaces often require a plain background on the first image, no text overlays, a minimum resolution, a product fill percentage. Fail these and the listing gets suppressed, which is a fast way to make zero sales.

Rules are the easiest family to check automatically, because they are written down. The trick is that they *are* written down, somewhere, in a PDF nobody has opened since it was approved. Turning a brand book into machine-checkable rules is half the onboarding work.

### Severity

Not every defect is equal. We grade them:

| Severity | Meaning | Example | Action |
|---|---|---|---|
| Blocker | Misrepresents the product or breaks a hard rule | Wrong colour; logo mirrored; text overlay on a marketplace first image | Never ships. Regenerate. |
| Major | Visible to a normal shopper, hurts trust | Six fingers; warped background line behind the model | Regenerate or retouch |
| Minor | Visible to a professional on zoom | Slight halo on hair; a shadow a touch too soft | Ship if the brand's policy allows; log it |

Severity is a field on every defect record. It's what lets the dashboard say "blockers escaped: 0" separately from "minors escaped: some", which are very different sentences.

## How you measure colour, concretely

"The colour is off" is an opinion. A colour difference number is not. The standard tool is the **CIELAB** colour space, built so that equal distances look roughly equally different to a human eye, and a colour difference called **Delta E**.

The simplest version, Delta E 76, is the straight-line distance between two colours in Lab:

`ΔE = square root of ((L1 − L2)² + (a1 − a2)² + (b1 − b2)²)`

A rule of thumb many colour people use: below about 1 is invisible to most people, 2 to 3 is noticeable side by side, above 5 looks like a different colour. The refined formula, **CIEDE2000**, corrects for the eye's uneven sensitivity (we are fussier about some hues than others) and is what you'd use in production. The idea is the same.

In practice you never compare whole images. You compare the **garment pixels only** (from a segmentation mask), take a robust summary (the median, not the mean, so a shadow fold doesn't dominate), and compare under normalised white balance, otherwise golden-hour light will fail everything.

```python
import numpy as np

def srgb_to_lab(rgb):
    """rgb: (..., 3) floats in 0..1, sRGB. Returns CIELAB (D65)."""
    rgb = np.asarray(rgb, float)
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]])
    xyz = lin @ M.T
    xyz = xyz / np.array([0.95047, 1.0, 1.08883])            # D65 white
    f = np.where(xyz > (6 / 29) ** 3, np.cbrt(xyz), xyz / (3 * (6 / 29) ** 2) + 4 / 29)
    L = 116 * f[..., 1] - 16
    a = 500 * (f[..., 0] - f[..., 1])
    b = 200 * (f[..., 1] - f[..., 2])
    return np.stack([L, a, b], axis=-1)

def garment_delta_e(img, mask, ref_lab_median):
    """Median Lab of the masked garment pixels vs the reference's median Lab (Delta E 76)."""
    lab = srgb_to_lab(img[mask])
    med = np.median(lab, axis=0)
    return float(np.linalg.norm(med - ref_lab_median)), med

# Illustrative: a navy reference, and a generated image whose navy drifted lighter
rng = np.random.default_rng(0)
navy = np.array([0.10, 0.14, 0.32])
ref_pixels = np.clip(navy + 0.02 * rng.normal(size=(5000, 3)), 0, 1)
ref_med = np.median(srgb_to_lab(ref_pixels), axis=0)

img = np.clip(np.full((256, 256, 3), 0.9) + 0.01 * rng.normal(size=(256, 256, 3)), 0, 1)
mask = np.zeros((256, 256), bool); mask[60:200, 80:180] = True
img[mask] = np.clip(navy * 1.25 + 0.02 * rng.normal(size=(mask.sum(), 3)), 0, 1)

de, med = garment_delta_e(img, mask, ref_med)
print(f"Delta E = {de:.1f}")   # about 8 here: a different navy, a blocker
```

What threshold to use is a business decision, not a physics one, and it differs by category. A brand selling solid-colour basics where colour *is* the product wants a tight threshold. A brand selling heavily printed fabric can tolerate more drift in the average because the print carries the identity. We set a threshold per category, write it down, and tune it against human judgement (more on that in the calibration section).

The same pattern works for every measurable fidelity check: mask the part, measure against the reference, compare to a threshold that was set against human labels. Logos use **structural similarity (SSIM)** on an aligned crop plus OCR when there's text. Silhouette uses intersection-over-union of normalised outlines. Parts use a detector's count against the reference list.

## Layer 1 and layer 2: two different jobs

Why two AI layers, and not one bigger one? Because the two jobs pull in opposite directions.

### Layer 1: fast, cheap, suspicious

Layer 1 runs on **every attempt**. At factory volume that is a lot of attempts, so it has to be quick and cheap. It is built mostly from deterministic measurements and small, specialised models:

- Technical checks: resolution, aspect ratio, compression, file format.
- Rule checks: background colour on a marketplace first image, text detection where text is banned, product fill share.
- Fidelity measurements: Delta E on the garment, SSIM on the logo crop, silhouette overlap, part counts.
- Artefact detectors: small classifiers for hands, faces and edges, each trained on its own narrow job.

Layer 1 is tuned for **recall**: catch nearly every defect, and accept that it will also fail some good images. That trade is fine here because a false fail in layer 1 costs one more attempt in Sloosh, which is seconds and a little compute. A false pass in layer 1 is not fatal either, because layer 2 is behind it.

### Layer 2: slow, reference-aware, careful

Layer 2 runs only on what layer 1 passed. It is a strong vision-language model given the candidate image, the reference images, the product's attribute sheet and a checklist. It answers each checklist item separately, in a fixed format, with a reason and a confidence.

```text
Reference: packshot front, packshot back, detail of logo, tech sheet.
Candidate: generated on-model image, 3/4 view.

For each item answer PASS, FAIL or UNSURE, then one short reason.
1. Garment colour matches reference under neutral light.
2. Logo: same letters, same orientation, same placement.
3. Button count and placement match the tech sheet.
4. Hem length relative to the hip matches the reference.
5. Visible stitching lines match the reference.
6. Hands: five fingers each, natural joints, no merging with fabric.
7. Background: no warped lines, no repeated objects, no readable text.
8. Brand rule: setting is one of the approved settings for this campaign.
```

Layer 2 is tuned for **precision at the boundary**. It's the one that has to say "yes, that subtle stitching difference is real" or "no, that's a fold in the fabric, it's fine". It is slower and more expensive per image, which is why it never sees the obvious failures; layer 1 already threw those away.

Two design rules make layer 2 work:

1. **One item per question, and always with the reference.** A model asked "is this image good?" says yes far too often. A model asked "does the logo in image B read the same as the logo in image A?" is much harder to fool.
2. **UNSURE is a real answer.** It routes the image to a person. A model that's never unsure is a model that's sometimes confidently wrong.

### The human gate

A person sits after layer 2, before anything reaches a brand. The human does three jobs:

1. **Decide the unsure cases.** Everything layer 2 marked UNSURE.
2. **Audit a sample of passes.** This is how we measure what escaped (next section but one).
3. **Own new territory.** A new brand, a new category, a new generation model or a new kind of setting gets heavier human review until the numbers say the AI layers handle it.

Then the brand sees the batch in its own review, edits and approves. That's a fourth set of eyes, but we never count on it. If a brand reviewer is catching our defects, our QC is broken and the brand is doing our job.

:::loop How QC sits in the factory
Sloosh makes an attempt. Layer 1 measures it in moments and fails anything suspicious, which sends Sloosh back for another attempt with the failure reason attached. Layer 2 reads what survives against the reference, item by item. Unsure cases and a sample of passes go to a person. Every verdict, score and reason is written to The Warehouse, which is how the next batch fails less.
:::

## Why two layers help, and when they don't

Here's the appeal in one formula. Say a defective image slips past layer 1 with probability m1 (layer 1's miss rate) and past layer 2 with probability m2. If the two layers' mistakes are **independent**, the chance a defect slips past both is:

`miss rate of both = m1 × m2`

With an illustrative 10% miss rate each, that's 1%. Two mediocre filters make one good one.

The catch is the word *independent*. If both layers are fooled by the same thing (say, both struggle with dark navy in low light), their misses are correlated, and the combined miss rate is much closer to the worse of the two than to the product.

That's why the layers are deliberately built on **different signals**: layer 1 mostly on pixel measurements and narrow detectors, layer 2 on a broad model reasoning against a reference. They fail in different ways. And it's why we measure the correlation instead of assuming it away:

```python
import numpy as np

def joint_miss(m1_misses, m2_misses):
    """Arrays of 0/1 over known-defective images: did each layer miss it?"""
    m1, m2 = np.mean(m1_misses), np.mean(m2_misses)
    both = np.mean(m1_misses & m2_misses)
    return dict(m1=m1, m2=m2, independent_guess=m1 * m2, actual_both=both,
                lift=both / (m1 * m2) if m1 * m2 else np.nan)

# Illustrative: 2,000 known defects; a shared weakness on 'dark low-light' images
rng = np.random.default_rng(11)
n = 2000
hard = rng.random(n) < 0.15                       # the shared weakness
miss1 = (rng.random(n) < np.where(hard, 0.40, 0.05))
miss2 = (rng.random(n) < np.where(hard, 0.35, 0.05))
print({k: round(float(v), 4) for k, v in joint_miss(miss1, miss2).items()})
```

You'll see a "lift" around 2.5: the layers miss together two and a half times more often than independence predicts. When that lift is high for a slice (a category, a colour family, a lighting setup), that slice needs a third signal or more human review.

## Precision, recall and the price of each mistake

Let's define terms the way QC uses them. The "positive" class is **defective**, because a defect is what we're hunting.

| | Actually defective | Actually fine |
|---|---|---|
| QC says FAIL | True fail (caught) | **False fail** (good image rejected) |
| QC says PASS | **False pass** (defect escaped) | True pass |

- **Recall** (catch rate) = caught defects ÷ all defects. "Of the bad images, how many did we stop?"
- **Precision** = true fails ÷ all fails. "Of the images we rejected, how many deserved it?"
- **Escape rate** = false passes ÷ all passes. "Of what we shipped, how much was bad?" This is the number a brand feels.

### The costs are not symmetric

A **false fail** costs one more attempt: generation time, compute, a little delay. In a factory that's cheap and it's bounded.

A **false pass** costs much more, and the cost grows the further the defect gets. Caught by our human: a re-do and some wasted review time. Caught by the brand's reviewer: lost trust and a slower approval cycle for every future batch. Not caught at all: a shopper buys a jacket with four buttons when the picture showed five, and sends it back.

So you shouldn't set thresholds to maximise accuracy, or at the default 0.5. You set them to **minimise expected cost**:

`expected cost = (cost of a false pass × number of false passes) + (cost of a false fail × number of false fails)`

There's a neat result when the score is a calibrated probability of "defective": fail the image when that probability is above

`threshold = cost of false fail ÷ (cost of false fail + cost of false pass)`

If a false pass costs 20 times a false fail (illustrative units, no currency), the threshold is 1 ÷ 21, about 0.05. In words: fail anything with even a 5% chance of being defective. That's why layer 1 looks so suspicious. It's not paranoia; it's arithmetic.

Here's the sweep, on illustrative scores:

```python
import numpy as np
import pandas as pd

def sweep(scores, is_defect, cost_fp, cost_ff, grid=np.linspace(0.01, 0.99, 99)):
    """scores: model's P(defective). Returns cost and rates per threshold."""
    rows = []
    for t in grid:
        fail = scores >= t
        false_pass = np.sum(~fail & is_defect)
        false_fail = np.sum(fail & ~is_defect)
        tp = np.sum(fail & is_defect)
        rows.append(dict(
            threshold=round(t, 2),
            recall=tp / max(is_defect.sum(), 1),
            precision=tp / max(fail.sum(), 1),
            pass_rate=1 - fail.mean(),
            escape_rate=false_pass / max((~fail).sum(), 1),
            cost=cost_fp * false_pass + cost_ff * false_fail,
        ))
    return pd.DataFrame(rows)

# Illustrative: 10,000 attempts, 12% truly defective, a reasonably good scorer
rng = np.random.default_rng(3)
n = 10_000
is_defect = rng.random(n) < 0.12
scores = np.clip(np.where(is_defect, rng.beta(5, 2, n), rng.beta(1.2, 6, n)), 0, 1)

s = sweep(scores, is_defect, cost_fp=20, cost_ff=1)
best = s.loc[s.cost.idxmin()]
print(best.round(3).to_dict())
print(s[s.threshold.isin([0.05, 0.10, 0.20, 0.50])].round(3).to_string(index=False))
```

On this fake data the cheapest threshold is about 0.35, with recall near 99% and an escape rate of about 0.2%. The "balanced" 0.5 costs about twice as much: recall falls to about 90% and the escape rate rises to about 1.4%, all to save attempts that were cheap anyway.

Why 0.35 and not the 0.05 the formula promised? Because these fake scores, like most raw model scores, are not calibrated probabilities. That gap is exactly why the calibration section below exists.

### What false fails do to attempts

There's a direct line from QC thresholds to the "attempts per usable image" number. If each attempt has probability g of being genuinely good, and QC wrongly rejects a fraction f of good ones, then the chance an attempt is accepted is about g × (1 − f) (plus whatever defects slip through, which you're trying to keep near zero). Attempts follow a **geometric distribution**, so:

`expected attempts per usable image = 1 ÷ (g × (1 − f))`

Illustratively, with g = 0.5 and f = 0.2, that's 1 ÷ 0.4 = 2.5 attempts. Cut false fails to f = 0.05 and it's about 2.1. Raise g by improving generation and it falls further. Both levers matter, and QC data is how you find the second one: every layer 1 and layer 2 fail comes with a reason code, and the reason codes tell Sloosh's side what to fix first.

## Sampling for human review

You can't have people look at every image. At 5,000+ SKUs a month and five images each, that's 25,000+ images, and that's one client. So the human audit is a sample, and a sample is only worth something if you can say how sure it makes you.

### What to sample

Not uniformly. A uniform sample spends most of its effort confirming that obvious passes are obvious. We use **stratified sampling**: split passed images into strata and sample each at its own rate.

| Stratum | Why | Illustrative sampling rate |
|---|---|---|
| Layer 2 confidence near the threshold | Where mistakes live | High |
| New category, brand or generation model | Untested territory | Very high at first, decaying as evidence builds |
| Categories with a history of escapes | Known weak spots | Medium–high |
| Confident passes, established categories | Proving the boring cases stay boring | Low, never zero |

Never zero matters. A stratum you stop sampling is a stratum where drift can hide.

### Estimating the escape rate properly

When strata are sampled at different rates, a raw average of the sample is biased (it over-represents the hard cases). Weight each sampled image by the inverse of its sampling rate. That's the standard **inverse-probability weighting** (also called the Horvitz–Thompson idea). Then put a confidence interval on the result.

For a single proportion we like the **Wilson score interval**, which behaves sensibly when the rate is small and the sample isn't huge, which is exactly our situation.

And when a sample finds **zero** defects, there's the delightful **rule of three**: if you inspect n items and find no defects, the 95% upper bound on the defect rate is about 3 ÷ n. Inspect 300 confident passes, find nothing, and you can say the escape rate in that stratum is below about 1%. You can't say it's zero. Nobody can.

```python
import numpy as np

def wilson(k, n, z=1.96):
    """Wilson score interval for k successes in n trials."""
    if n == 0:
        return (0.0, 1.0)
    p = k / n
    denom = 1 + z**2 / n
    centre = (p + z**2 / (2 * n)) / denom
    half = z * np.sqrt(p * (1 - p) / n + z**2 / (4 * n**2)) / denom
    return (max(0.0, centre - half), min(1.0, centre + half))

def stratified_escape_rate(strata):
    """strata: list of (population_size, sampled, defects_found)."""
    N = sum(s[0] for s in strata)
    est = sum(pop * (d / n) for pop, n, d in strata if n) / N
    # variance of a stratified proportion (ignoring finite population correction)
    var = sum((pop / N) ** 2 * (d / n) * (1 - d / n) / n for pop, n, d in strata if n)
    return est, (max(0, est - 1.96 * var**0.5), est + 1.96 * var**0.5)

# Illustrative month of passes
strata = [
    # (passed images in stratum, sampled by humans, defects found)
    (2_000, 400, 9),     # near threshold
    (1_500, 300, 4),     # new category
    (21_500, 300, 0),    # confident passes, known categories
]
est, ci = stratified_escape_rate(strata)
print(f"escape rate ~ {est:.2%}  (95% CI {ci[0]:.2%} to {ci[1]:.2%})")
print("confident stratum, rule of three upper bound:", f"{3/300:.1%}")
print("near-threshold Wilson:", tuple(round(float(x), 4) for x in wilson(9, 400)))
```

Notice what the confident stratum does to the estimate. It found nothing, so it contributes zero to the point estimate, but its uncertainty is real: the rule of three says it could be hiding up to 1% of 21,500 images. If that bothers you (it should bother you a bit), the fix is a larger sample in the biggest stratum, not a smaller one.

### How many to sample

To estimate a proportion p to within a margin e at 95% confidence, you need about

`n = 1.96² × p × (1 − p) ÷ e²`

For an escape rate around 2% and a margin of ±1 point, that's 3.84 × 0.02 × 0.98 ÷ 0.0001, about 750 images. For ±0.5 points it's four times that. Precision on small rates is expensive, which is one more reason to spend the sample where defects are likely.

### Human labels are noisy too

The human is the ground truth, until two humans disagree. For each defect type, have two reviewers independently label a slice and compute **Cohen's kappa** (agreement corrected for chance; we walk through it in "What is in a picture?" in this series). If reviewers agree poorly on "minor halo on hair", the definition is the problem, not the reviewers. Write example images for every defect code, pass and fail, and put them in front of the reviewer.

Watch for **fatigue**. Error rates climb late in long sessions. Mix in a few known-answer images (from the golden set, below) and track each reviewer's hit rate on them by hour of session. Without blame; it's an instrument reading, not a performance review.

## Calibration: making a score mean what it says

Layer 2 outputs a confidence. Is "0.9 sure it's fine" actually right 90% of the time? Usually not, out of the box. Models tend to be overconfident.

**Calibration** is checking and fixing that. Bucket the scores (0–0.1, 0.1–0.2, and so on), and in each bucket compare the average score to the actual defect rate from human-labelled samples. Plot one against the other: that's a **reliability diagram**. A perfectly calibrated model sits on the diagonal.

The summary number is **expected calibration error (ECE)**: the average gap between predicted and actual, weighted by how many images are in each bucket.

`ECE = sum over buckets of (bucket size ÷ total) × |average predicted − actual rate|`

If the model is off, fit a small correction on top. **Platt scaling** fits a logistic curve from raw score to probability; **isotonic regression** fits any increasing step function. Platt is safer with little data; isotonic is more flexible with lots.

```python
import numpy as np

def ece(prob, outcome, bins=10):
    edges = np.linspace(0, 1, bins + 1)
    idx = np.clip(np.digitize(prob, edges) - 1, 0, bins - 1)
    total = 0.0
    for b in range(bins):
        m = idx == b
        if m.any():
            total += m.mean() * abs(prob[m].mean() - outcome[m].mean())
    return total

def platt_fit(raw, y, iters=200, lr=0.1):
    """Fit p = sigmoid(a*logit(raw) + b) by gradient descent on log loss."""
    x = np.log(np.clip(raw, 1e-6, 1 - 1e-6) / np.clip(1 - raw, 1e-6, 1))
    a, b = 1.0, 0.0
    for _ in range(iters):
        p = 1 / (1 + np.exp(-(a * x + b)))
        a -= lr * np.mean((p - y) * x)
        b -= lr * np.mean(p - y)
    return lambda r: 1 / (1 + np.exp(-(a * np.log(np.clip(r, 1e-6, 1 - 1e-6) / np.clip(1 - r, 1e-6, 1)) + b)))

# Illustrative: an overconfident scorer of P(defective)
rng = np.random.default_rng(8)
true_p = rng.beta(1.0, 6.0, 5000)
y = (rng.random(5000) < true_p).astype(float)
raw = 1 / (1 + np.exp(-2.5 * np.log(true_p / (1 - true_p))))   # stretched: overconfident

calibrate = platt_fit(raw[:2500], y[:2500])                    # fit on half
print("ECE raw       :", round(ece(raw[2500:], y[2500:]), 3))
print("ECE calibrated:", round(ece(calibrate(raw[2500:]), y[2500:]), 3))
```

Fit the calibration on one half of your labelled data and check it on the other, as above, or you're grading your own homework. And recalibrate whenever the model, the prompt or the mix of categories changes, because calibration is a property of the model *and the data it sees*, not of the model alone.

Why bother? Because the cost-based threshold from earlier, cost of false fail ÷ (both costs), only works if the score is a real probability. Uncalibrated, that elegant formula picks the wrong threshold with total confidence.

## Drift: the system that was right last month

QC systems decay quietly. Nothing breaks. The numbers just slowly stop meaning what they meant. Sources of drift in a factory:

- **Input drift.** New categories, new brands, new settings, a new season's colours, a new generation model in Sloosh producing a new style of mistake.
- **Score drift.** The distribution of layer 2 scores shifts, even if accuracy hasn't (yet).
- **Label drift.** Reviewers' sense of "minor" creeps as they see thousands of images.
- **Goodhart drift.** When a measure becomes a target, it stops being a good measure. If generation is tuned against QC scores, it can learn to produce images that satisfy the checker rather than the shopper. Human audits and golden sets are the guard.

### The golden set

Keep a fixed, labelled set of a few hundred hard images: known defects of every code, known tricky passes (a fold that looks like a seam, a print that looks like an artefact). Re-run both AI layers on it **every time anything changes**: a model version, a prompt, a threshold. That's regression testing, borrowed straight from software. If recall on the golden set drops, the change doesn't ship. Add every interesting escape to the golden set, so the system can't make the same mistake twice without someone noticing.

### Population stability index

To spot score drift without waiting for labels, compare this week's score distribution to a reference week's with the **population stability index (PSI)**. Bucket the scores; for each bucket compute (this week's share − reference share) × the natural log of (this week's share ÷ reference share); add them up. Common rules of thumb: below 0.1 is stable, 0.1 to 0.25 deserves a look, above 0.25 means something moved.

```python
import numpy as np

def psi(reference, current, bins=10):
    edges = np.quantile(reference, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    r = np.histogram(reference, edges)[0] / len(reference)
    c = np.histogram(current, edges)[0] / len(current)
    r, c = np.clip(r, 1e-6, None), np.clip(c, 1e-6, None)
    return float(np.sum((c - r) * np.log(c / r)))

rng = np.random.default_rng(4)
ref = rng.beta(2, 8, 20_000)
same = rng.beta(2, 8, 5_000)
shifted = rng.beta(2.6, 7, 5_000)        # e.g. a new category with darker colours
print("PSI same week:", round(psi(ref, same), 3), "| PSI shifted:", round(psi(ref, shifted), 3))
```

## The dashboard, in SQL

All of this lands as one events table. Every verdict from every layer is a row.

```sql
CREATE TABLE qc_events (
    attempt_id     TEXT NOT NULL,
    image_id       TEXT,                 -- set once an attempt becomes a shippable image
    sku_id         TEXT NOT NULL,
    brand_id       TEXT NOT NULL,
    category       TEXT NOT NULL,
    layer          TEXT NOT NULL,        -- 'l1', 'l2', 'human', 'brand'
    verdict        TEXT NOT NULL,        -- 'pass', 'fail', 'unsure'
    score          REAL,                 -- calibrated P(defective), where the layer has one
    defect_code    TEXT,                 -- 'colour', 'logo', 'hands', 'rule_bg', ...
    severity       TEXT,                 -- 'blocker', 'major', 'minor'
    sample_stratum TEXT,                 -- for human audits: which stratum it was drawn from
    model_version  TEXT,
    created_at     TEXT NOT NULL         -- ISO timestamp
);
```

**Daily funnel by layer.** How many attempts entered each layer, and what share passed?

```sql
SELECT
    date(created_at)                                         AS day,
    layer,
    COUNT(*)                                                 AS verdicts,
    ROUND(AVG(verdict = 'pass'), 3)                          AS pass_rate,
    ROUND(AVG(verdict = 'unsure'), 3)                        AS unsure_rate
FROM qc_events
WHERE layer IN ('l1', 'l2', 'human')
GROUP BY day, layer
ORDER BY day, layer;
```

**Attempts per usable image, by category and week.** The SHEIN-style number, for any client and category.

```sql
WITH per_sku AS (
    SELECT
        strftime('%Y-%W', MIN(created_at))                   AS week,
        category,
        sku_id,
        COUNT(DISTINCT attempt_id)                           AS attempts,
        COUNT(DISTINCT CASE WHEN layer = 'human' AND verdict = 'pass'
                            THEN image_id END)               AS usable
    FROM qc_events
    GROUP BY category, sku_id
)
SELECT week, category,
       ROUND(1.0 * SUM(attempts) / NULLIF(SUM(usable), 0), 2) AS attempts_per_usable
FROM per_sku
GROUP BY week, category
ORDER BY week, category;
```

**Overturn rate.** How often does the human disagree with layer 2's pass? This is the closest thing to a live escape rate, and the single number we look at first each morning.

```sql
SELECT
    date(h.created_at)                                       AS day,
    h.category,
    COUNT(*)                                                 AS audited,
    SUM(h.verdict = 'fail')                                  AS overturned,
    ROUND(AVG(h.verdict = 'fail'), 4)                        AS overturn_rate
FROM qc_events h
JOIN qc_events l2
  ON l2.attempt_id = h.attempt_id AND l2.layer = 'l2' AND l2.verdict = 'pass'
WHERE h.layer = 'human'
GROUP BY day, h.category
ORDER BY day, h.category;
```

(This is the raw rate. For the escape rate the brand should hear, weight by stratum as in the Python above.)

**What's failing, and is it getting better?** Reason codes are the to-do list for generation.

```sql
SELECT
    strftime('%Y-%W', created_at)                            AS week,
    defect_code,
    COUNT(*)                                                 AS fails,
    ROUND(1.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY strftime('%Y-%W', created_at)), 3) AS share_of_week
FROM qc_events
WHERE verdict = 'fail' AND layer IN ('l1', 'l2')
GROUP BY week, defect_code
ORDER BY week, fails DESC;
```

**A control chart on the overturn rate.** A **p-chart** draws limits at the long-run average plus or minus three standard errors for each day's sample size. A day outside the limits is a signal, not noise.

```sql
WITH daily AS (
    SELECT date(h.created_at) AS day,
           COUNT(*)            AS n,
           SUM(h.verdict = 'fail') AS k
    FROM qc_events h
    JOIN qc_events l2 ON l2.attempt_id = h.attempt_id AND l2.layer = 'l2' AND l2.verdict = 'pass'
    WHERE h.layer = 'human'
    GROUP BY day
),
centre AS (SELECT 1.0 * SUM(k) / SUM(n) AS p FROM daily)
SELECT d.day, d.n, ROUND(1.0 * d.k / d.n, 4) AS rate,
       ROUND(c.p, 4) AS centre_line,
       ROUND(MIN(1, c.p + 3 * sqrt(c.p * (1 - c.p) / d.n)), 4) AS upper_limit,
       CASE WHEN 1.0 * d.k / d.n > c.p + 3 * sqrt(c.p * (1 - c.p) / d.n) THEN 'investigate' ELSE '' END AS flag
FROM daily d CROSS JOIN centre c
ORDER BY d.day;
```

(`sqrt` is built into most SQL engines; in some it needs a maths extension switched on.)

### What goes on the dashboard

| Panel | Question it answers | Alert when |
|---|---|---|
| Funnel by layer | Where are attempts dying? | Pass rate at any layer moves outside its control limits |
| Attempts per usable image | Is the factory getting cheaper per good image? | Rises two weeks running in a category |
| Overturn rate (weighted) | What escaped layer 2? | Outside the p-chart limits; any blocker |
| Defect mix | What should generation fix next? | A new code enters the top three |
| Unsure rate | Is layer 2 losing its nerve? | Doubles against its baseline |
| Score PSI | Has the input changed? | Above 0.25 |
| Golden set recall | Did the last change break something? | Any drop, on any change |
| Brand rejects | Is the brand doing our job? | Any blocker at all |

## Failure modes

- **Correlated layers.** Both AI layers share a blind spot; the two-layer maths quietly stops working. Measure joint misses per slice.
- **Thresholds set once, on old data.** The category mix changed, the generation model changed, the threshold didn't. Re-tune after any big change, using fresh human labels.
- **Base-rate shifts.** If generation gets much better, defects get rarer, and the same layer 2 now has lower precision (a larger share of its fails are false fails). Nothing broke; the arithmetic moved. Expect it, and re-tune.
- **The unsure bucket as a dumping ground.** If unsure grows, humans drown and start rubber-stamping. Cap it, watch it, and fix the checklist items that cause it.
- **Goodhart.** Generation tuned to pass QC, not to please shoppers. Human audits on a fixed sampling plan, and a golden set the generator never sees, keep it honest.
- **Auditing only failures.** If humans only look at what was rejected, you learn precision and never learn recall. Sample passes.
- **One threshold for every category.** Colour tolerance for a solid tee and for a floral print should not be the same number.
- **Forgetting severity.** A dashboard that says "escape rate 1.2%" without splitting blockers from minors will either panic people or lull them.
- **Brand reviewers as the safety net.** If brand rejects are your main signal, the loop is too long and too expensive in trust. Our human gate exists so the brand reviews taste, not mistakes.

## What we'd do on Monday

- [ ] Write the defect taxonomy: fidelity, artefacts, rules. One code per defect, a severity for each, two example images (pass and fail) per code.
- [ ] Turn the brand book and the platform specs into checkable rules. Every rule a machine can check is a rule a person doesn't have to.
- [ ] Split checks into layer 1 (cheap, measurable, every attempt, tuned for recall) and layer 2 (reference-aware, checklist, tuned for precision at the boundary). Make sure they rely on different signals.
- [ ] Price a false pass and a false fail in plain units, per severity. Set thresholds from the costs, not at 0.5.
- [ ] Create the `qc_events` table. Log every verdict, score, reason code, severity and model version.
- [ ] Set up stratified human sampling of passes, never zero in any stratum. Report the weighted escape rate with a confidence interval, and use the rule of three when a stratum finds nothing.
- [ ] Measure reviewer agreement with Cohen's kappa per defect code. Fix definitions that score low.
- [ ] Calibrate layer 2's scores on held-out human labels. Track ECE.
- [ ] Build a golden set of a few hundred hard images. Re-run it on every change and block the change if recall drops.
- [ ] Put the eight panels above on one dashboard, with control limits and PSI, and look at the overturn rate first thing every morning.

Quality at factory speed isn't about having sharper eyes than a person. It's about having a system that knows, in numbers, how often it's wrong, and notices the day that changes.
