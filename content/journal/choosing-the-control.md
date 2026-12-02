---
title: "Choosing the control: the baseline every picture has to beat"
dek: "Before a single new picture is tested, someone has to decide what it is up against, freeze it, and keep it honest for weeks; this is how we do that, with the maths and the code."
slug: choosing-the-control
emotion: "Trust"
order: 27
cover: ""
readMinutes: 22
series: "Under the hood"
---

> **TL;DR**
>
> - The control for an imagery test is the picture set that is live today, exactly as shoppers see it. Not "no image", not a grey box, not last year's shoot.
> - Freeze it. Write down every file, every slot, every crop and how it is compressed, and check every day that nothing has quietly changed.
> - Keep a small holdout that sees the frozen control for a whole quarter. It is the only honest way to know what all your "winners" added up to.
> - New pictures get a sugar rush. Look at lift by week, not just the total, and run in whole weeks so the weekend counts as much as Tuesday.
> - Use pre-period data (CUPED) to cut the noise. In the worked example below it kept about half the variance, which means about half the traffic for the same answer.
> - Set guardrails before you start: return rate and page speed. A picture that sells more and comes back more is not a winner.

In every conversion rate optimisation (CRO) test, everybody stares at the variation. The shiny new picture, warm light, model mid-stride. Someone says "oh, that's nice". Nobody stares at the control.

This post is about the control, because that is where most imagery tests go wrong, quietly. A badly chosen baseline throws no error. It hands you a confident number that means nothing, and you build the next quarter on it.

When a brand asks us for a deep dive (drop your URL on [the audit](/audit), get it back within 24 hours), much of the work is this: what is live, what counts as the control on each surface, and how to set up the test so every picture we make afterwards has an honest bar to clear. Here is how, with the formulas and code you can run.

## Why the control matters more than the variation

A test answers "how much better or worse is B than A?" The answer is a difference, and a difference has two ends. If A is wrong, the number is wrong, however beautiful B is. Three ways A goes wrong, most common first:

1. **It is the wrong thing.** The test compares the variation against something shoppers would never actually see.
2. **It moves.** The control was right on day one, then a merchandiser swapped the second image on day nine, and from then on you were testing against a different page.
3. **It is compared at the wrong time.** The variation ran in November, the control "ran" in October, and November has a sale in it.

Each gets a section, then holdouts, variance reduction and guardrails.

## What the control actually is for pictures

### The live set, not "no image"

For imagery, the control is **the full set of pictures live right now, on that surface, in that order, at that size, with that compression.** It is what a shopper sees if you do nothing, and "do nothing" is the real alternative to "ship the new pictures".

It is tempting to pick something else. The list we keep pinned up:

| Candidate control | Why people pick it | Why it is wrong |
|---|---|---|
| No image, or a placeholder | Makes the variation look heroic | Nobody would ever ship that. You learn that pictures beat no pictures. You knew that. |
| Last season's shoot | "That's the old look" | It is not live. You are testing against a page no shopper sees. |
| The one image the team likes least | Easy win for the new set | Picks the easiest opponent on purpose. The lift is real and useless. |
| A single image | Simpler to build | The PDP shows five or six. Swapping one changes how the other five read. |
| The live set, minus the video | Video is "a separate test" | If video is live, it is part of what shoppers see. Leave it in, in both arms. |
| **The live set, exactly as served** | Boring | Correct. |

### The control is a set, not a picture

On a product page, pictures work as a sequence: the first stops the scroll, the second answers "what does it look like on", the third shows the fabric. Swap the first and you change the job of the second. So the unit of control is the **set**: every slot, in order.

If the variation replaces only the hero, the control is still the whole live set, and the variation is "the live set with slot 1 replaced". Write it that way in the test plan.

### Each surface has its own control

Each surface a SKU lives on has its own live set:

| Surface | What the control is | Metric it is judged on |
|---|---|---|
| Listing tile (PLP, search, category grid) | The one image on the tile, at tile size | Click-through from the tile |
| Product page (PDP) | The full gallery, in order | Add-to-cart, conversion, revenue per visitor |
| Paid social | The current running creative | Click-through, cost per add-to-cart |
| Email | The image in the last send of that template | Click-through |
| Marketplace listing | The current main image and gallery | Sessions to orders (see the next post in this series for how to test where you cannot split traffic) |

A tile test and a PDP test on the same SKU are two different experiments with two different controls. Do not let them share a number.

## Freezing the control

Once you know what the control is, stop it from changing. Sounds trivial. It is not.

### Things that quietly change a control mid-test

- A merchandiser reorders the gallery because a colour sold out.
- The CDN starts serving a new format or a new compression level to one browser.
- A seasonal badge appears on the tile.
- The price changes. (Not a picture, but it moves the metric, and if it moves differently for the two arms because of timing, it moves the difference.)
- Someone "fixes" a colour cast on the control image because it looked off.

That last one is our favourite, because it is kind. The test now compares the variation against a control that is also a variation.

### Write it down: the control manifest

The fix is boring and works: before the test starts, write a manifest of the control with a fingerprint of every file, and check daily that what is live still matches.

```python
import hashlib, json
from datetime import datetime, timezone
from pathlib import Path

def fingerprint(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()[:16]

def freeze_control(sku, image_paths, surface="pdp"):
    """Write down exactly what the control is: which files, in which order."""
    slots = [{"slot": i + 1, "file": Path(p).name, "sha256_16": fingerprint(p)}
             for i, p in enumerate(image_paths)]
    manifest = {"sku": sku, "surface": surface, "slots": slots,
                "frozen_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    manifest["set_id"] = hashlib.sha256(
        json.dumps(slots, sort_keys=True).encode()).hexdigest()[:12]
    return manifest

def drifted(manifest, image_paths):
    """True if what is live no longer matches what was frozen."""
    now = freeze_control(manifest["sku"], image_paths, manifest["surface"])
    return now["set_id"] != manifest["set_id"]
```

Store the manifest, and run `drifted()` every morning against what is being served. `True` means someone changed the control: find out what happened and decide whether the days after are usable. Usually they are not. Fingerprint what is **served**, not the design folder, so a CDN recompression shows up too.

In our world, The Warehouse keeps these manifests: for every SKU, which set was live when, which tests it was the control for, and what beat it. When a new variation comes out of Sloosh six months later, it is compared against the control that was actually live, not someone's memory of it. (If your manifests live in a database, the daily check is one join between the manifest table and today's served images, returning any slot whose hash differs. An empty result is a good morning.)

### Check the split before you check the result

A frozen control is no use if the arms are not getting the traffic you asked for. If you asked for 50/50 and got 51/49 on a hundred thousand visitors, that is not luck. Something is eating visitors in one arm: a redirect, a slower page that loses people before the tracking fires, a bot filter that treats one arm differently. This is called a **sample ratio mismatch**, and it is the cheapest bug check in experimentation. (In the code, the variation's arm is called `challenger`.)

```python
from math import erfc, sqrt

def srm_p_value(n_control, n_challenger, expected_share=0.5):
    """Chi-square test (1 degree of freedom) that the split is what we asked for."""
    total = n_control + n_challenger
    exp_c, exp_t = total * expected_share, total * (1 - expected_share)
    chi2 = (n_control - exp_c) ** 2 / exp_c + (n_challenger - exp_t) ** 2 / exp_t
    return erfc(sqrt(chi2 / 2))

print(f"{srm_p_value(50_210, 49_790):.3f}")   # fine
print(f"{srm_p_value(50_900, 49_100):.2e}")   # something is eating challenger visitors
```

The first split is noise. The second is a broken test, and no clever analysis will rescue it. We run this before anyone looks at conversion. It is also the first check in an **A/A test**: run the control against itself for a week, and everything should look boring. If an A/A test finds a "winner", fix the plumbing.

## Holdouts: the control that outlives the test

A problem that only shows up once you are good at testing: the variation wins by 4%, you ship it, it becomes the new control. Next one wins by 3%. Ship. After a quarter you have "won" twelve tests and the lifts sum to 40-something percent. Revenue did not go up 40-something percent. Several normal things happened:

- **Winner's curse.** Picking winners also picks the tests whose noise happened to point up, so measured lifts of winners overstate true lifts, more so when tests are small.
- **Lifts do not add.** Two pictures that each fix "cannot tell the fabric" do not fix it twice.
- **Novelty wears off**, and **the market moved** underneath you.

The clean way to measure what the shipped winners added up to is a **holdout**: a small, fixed share of shoppers who see the frozen control all quarter, while everyone else gets whatever the loop has shipped.

### How big should the holdout be?

Small enough to be cheap, big enough to see the cumulative effect, which is usually bigger than any single test's. Plainly:

- Cost of the holdout ≈ holdout share × cumulative lift × revenue over the period.
- Precision of the holdout comparison depends mainly on the size of the smaller group, which is the holdout.

Illustrative numbers: if the loop's shipped pictures together lift conversion by 8% (illustrative), a 5% holdout costs 5% × 8% = 0.4% of the period's conversions. That is the price of knowing. With the sample-size formula further down, you can check whether 5% of your traffic over a quarter is enough to see an 8% difference. On a big catalog it usually is. On a small one, make the holdout 10% and accept the cost, or measure at the category level instead of the shopper level.

### Rules for a holdout that stays honest

- Assign by a hashed, stable shopper ID so people stay put across visits. Logged-out shoppers on new devices leak a little; measure it.
- The holdout gets the **frozen** control: the manifest from the start of the period. It does not get "whatever was live last week".
- Redraw it at a fixed cadence (quarterly is common).
- Never use the holdout for anything else. Its only job is to be left alone.

## Novelty, primacy and the shape of a lift

New pictures get looked at partly because they are new. Returning shoppers notice the change and linger. That is a **novelty effect**: big lift in week one, smaller in week three. The opposite, a **primacy effect**, is regulars preferring the gallery they know, so the lift starts low and grows. Either way the test's total is an average over a curve, and you ship into the flat part. So look at the curve.

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(4)

# Illustrative: 21 days, a challenger image set that is shiny-new at first.
rows = []
for day in range(21):
    for arm in ("control", "challenger"):
        visitors = 40_000
        base = 0.030                                   # 3.0% add-to-cart, illustrative
        if arm == "challenger":
            # real lift of 4% relative, plus a novelty bump that fades over about a week
            base *= 1.04 + 0.12 * np.exp(-day / 3)
        carts = rng.binomial(visitors, base)
        rows.append({"day": day, "arm": arm, "visitors": visitors, "carts": carts})
df = pd.DataFrame(rows)

daily = df.pivot(index="day", columns="arm", values="carts") / 40_000
daily["rel_lift"] = daily["challenger"] / daily["control"] - 1

# Bucket by week and look at the trend
daily["week"] = daily.index // 7 + 1
print(daily.groupby("week")["rel_lift"].mean().round(3))

# A simple slope test: does lift fall with exposure day?
x = daily.index.values.astype(float)
y = daily["rel_lift"].values
slope, intercept = np.polyfit(x, y, 1)
print(f"lift slope per day: {slope:+.4f}  (negative = novelty fading)")
```

On this simulated data (all illustrative: 40,000 visitors per arm per day, 3% base add-to-cart, a true 4% lift plus a 12% novelty bump that fades), the output looks like this:

```text
week
1    0.110
2    0.072
3    0.051
Name: rel_lift, dtype: float64
lift slope per day: -0.0044  (negative = novelty fading)
```

The three-week average says about 8%. The truth, once the shine wears off, is about 4%. If you had stopped after week one you would have reported 11%.

What to do about it:

- **Run long enough to see the curve flatten.** For picture tests, three weeks is a sensible floor when returning shoppers are a big share of traffic.
- **Split new from returning shoppers.** Novelty lives in returning shoppers; new ones have no old picture to compare with. A flat 4% for new shoppers is your number.
- **Report the settled effect, not the average**: the last full week, or where a fitted curve levels out. Say which.



## Seasonality: never compare across time

The single rule: **the control runs at the same time as the variation.** Not before. Not "last month's numbers". At the same time, on randomly split traffic.

Pictures interact with the season more than buttons do. A warm-lit outdoor coat picture might win in November and lose in April because the shopper's head is somewhere else. A before/after comparison mixes "the picture changed" with "the weather changed", and you cannot unmix them afterwards.

Practical rules:

- **Run whole weeks.** Start and stop on the same weekday. Weekend shoppers behave differently, and a 10-day test counts three of the weekdays twice, so its average leans towards whoever shops on those days.
- **Do not start a test the day before a sale.** If a sale lands in the middle, report before, during and after separately. A sale changes who is shopping, and a picture that wins with bargain hunters may lose with full-price shoppers.
- **Tag every result with its season** in The Warehouse. "Warm light beat cool light on outerwear" is a weaker fact than "warm light beat cool light on outerwear in late autumn, on PDP, for returning shoppers". The second one tells the next loop when to try it again.

## CUPED: same answer, less traffic

Now the fun part. Most of the noise in an e-commerce metric is that shoppers differ: a few spend a lot, most spend nothing, and that was true before the test began. If you know what each shopper spent before, you can subtract the part of their in-test spend you could have predicted, and what remains is quieter.

That is **CUPED** (controlled-experiment using pre-experiment data): a regression adjustment with one covariate, and one of the best effort-to-payoff tricks in experimentation.

### The formula, plainly

For each shopper:

- Y = the metric during the test (spend, orders, add-to-carts).
- X = the same metric (or a close cousin) in a fixed window before the test, say the 28 days before.
- θ (theta) = covariance of Y and X, divided by variance of X. Work it out on all shoppers, both arms pooled.
- Adjusted metric: Y_cuped = Y − θ × (X − average of X).

Then compare arms on Y_cuped exactly as you would on Y. The difference in means is still unbiased, because X was measured before anyone was assigned, so it cannot be affected by the pictures. The variance shrinks by a factor of (1 − ρ²), where ρ is the correlation between X and Y.

If ρ is 0.7, you keep 1 − 0.49 = 51% of the variance. Sample size scales with variance, so you need about half the traffic for the same precision.

### Worked example in Python

```python
import numpy as np
from math import erf, sqrt

rng = np.random.default_rng(2)

# Illustrative data: 40,000 shoppers who saw the product page in both periods.
n = 40_000
# Pre-period spend per visitor (the 28 days before the test). Heavy-tailed, like real spend.
pre = rng.gamma(shape=0.6, scale=40.0, size=n)
# In-period spend is correlated with pre-period spend, plus noise.
arm = rng.integers(0, 2, size=n)          # 0 = control (live set), 1 = challenger set
true_lift = 0.8                            # illustrative: +0.8 per visitor
post = 0.7 * pre + rng.gamma(shape=0.6, scale=30.0, size=n) + true_lift * arm

def p_value(z):
    return 2 * (1 - 0.5 * (1 + erf(abs(z) / sqrt(2))))

def diff_in_means(y, arm):
    a, b = y[arm == 0], y[arm == 1]
    d = b.mean() - a.mean()
    se = sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
    return d, se, p_value(d / se)

# 1. Plain comparison
d, se, p = diff_in_means(post, arm)
print(f"plain : lift={d:.3f}  se={se:.3f}  p={p:.4f}")

# 2. CUPED: theta from the pooled data, then adjust
theta = np.cov(post, pre, ddof=1)[0, 1] / pre.var(ddof=1)
post_cuped = post - theta * (pre - pre.mean())
d, se_c, p = diff_in_means(post_cuped, arm)
print(f"cuped : lift={d:.3f}  se={se_c:.3f}  p={p:.4f}")

rho = np.corrcoef(post, pre)[0, 1]
print(f"theta={theta:.3f}  rho={rho:.3f}  expected variance kept={1 - rho**2:.2f}")
print(f"actual variance kept={(se_c / se) ** 2:.2f}")
```

The output (all numbers illustrative, simulated with a true lift of 0.8 per visitor):

```text
plain : lift=0.496  se=0.320  p=0.1210
cuped : lift=0.727  se=0.231  p=0.0017
theta=0.704  rho=0.690  expected variance kept=0.52
actual variance kept=0.52
```

Same shoppers, same data. Without CUPED, a shrug (p = 0.12). With it, the standard error drops by about a third and the answer is clear. The variance kept matches 1 − ρ² almost exactly, a nice check that the code does what the formula says.

### Building X in SQL

The covariate has to come from **before** the test started, for **every** shopper in the test. Something like:

```sql
-- Pre-period spend per shopper, for the 28 days before the test began.
WITH test_shoppers AS (
    SELECT shopper_id, arm, MIN(first_exposed_at) AS first_exposed_at
    FROM experiment_exposures
    WHERE test_id = :test_id
    GROUP BY shopper_id, arm
),
pre AS (
    SELECT o.shopper_id, SUM(o.order_value) AS pre_spend
    FROM orders o
    WHERE o.ordered_at >= :test_start - INTERVAL '28 days'
      AND o.ordered_at <  :test_start          -- strictly before the test
    GROUP BY o.shopper_id
)
SELECT t.shopper_id, t.arm,
       COALESCE(p.pre_spend, 0)               AS pre_spend,
       (p.shopper_id IS NULL)::INT            AS no_history
FROM test_shoppers t
LEFT JOIN pre p USING (shopper_id);
```

The window is anchored to the **test start**, not each shopper's first exposure; otherwise late arrivals get a pre-window that overlaps the test.

### CUPED gotchas

- **New shoppers have no history.** Set X to 0 and add the `no_history` flag as a second covariate (that is just a regression with two variables instead of one). Do not drop them; they are often the shoppers pictures matter most for.
- **Never use an in-test variable as X.** Pages viewed or time on page during the test can be moved by the pictures, and adjusting for them biases the answer.
- **It does not fix a broken test.** CUPED reduces noise. It does nothing for a sample ratio mismatch, a drifting control, or a novelty curve.
- **SKU-level tests work too.** When we randomise by SKU instead of by shopper (common for catalog-wide changes, where you cannot show one shopper two versions of the same grid), X is each SKU's conversion rate in the pre-period. Correlations of 0.8 and above are common at SKU level, because a SKU's performance is very sticky.

### What it does to sample size

The usual formula for visitors per arm, comparing two conversion rates:

n per arm = (z_α/2 + z_β)² × 2 × p̄ × (1 − p̄) / δ²

where p̄ is the average of the two rates, δ is the absolute difference you want to detect, z_α/2 is 1.96 for a two-sided 5% test and z_β is 0.84 for 80% power. In code:

```python
from math import ceil

def visitors_per_arm(base_rate, rel_mde, z_alpha=1.96, z_power=0.84):
    """Visitors needed in each arm to detect a relative lift of rel_mde
    on a conversion rate, two-sided alpha 0.05, power 0.80."""
    p1 = base_rate
    p2 = base_rate * (1 + rel_mde)
    p_bar = (p1 + p2) / 2
    delta = p2 - p1
    n = (z_alpha + z_power) ** 2 * 2 * p_bar * (1 - p_bar) / delta ** 2
    return ceil(n)

for mde in (0.02, 0.05, 0.10):
    print(f"MDE {mde:.0%}: {visitors_per_arm(0.03, mde):,} visitors per arm")
```

```text
MDE 2%: 1,279,746 visitors per arm
MDE 5%: 207,704 visitors per arm
MDE 10%: 53,152 visitors per arm
```

(Illustrative base rate of 3%.) A 5% relative lift needs about 208,000 visitors per arm. With CUPED at ρ = 0.7, multiply by roughly 0.51: about 106,000. On many catalogs that is a three-week test instead of a six-week one, and when hundreds of concepts go through a funnel, as in the factory, the halving compounds at every stage.

That formula assumes you look once, at the end. Check every morning and stop when it looks good, and your real false-positive rate is far above 5%. Commit to a fixed horizon, or use a **sequential test** built for peeking.

## Guardrails: what must not get worse

A control is also the baseline for things you must not break. Pick them before the test, write down how much worse is acceptable, and test that properly.

### Returns

The guardrail that matters most for pictures. A picture that makes a dress look a shade warmer may sell more, come back more, and make the shopper trust the next picture less. It is why trust imagery exists: true colour, fit on more than one body, fabric close-ups.

The catch is time. Returns arrive two to five weeks after the order. So:

- Collect returns on each arm's orders for a fixed window (30 days is common) before the verdict is final. Meanwhile watch proxies: size-guide opens, "colour different from picture" return reasons.
- Decide in advance how much worse is tolerable. That is a business call, not a statistical one.

Then test it as **non-inferiority**: is the variation *not worse than control by more than the margin*? A one-sided test, and not the same as "no significant difference". Absence of evidence is not evidence of safety.

```python
from math import erf, sqrt

def norm_cdf(z):
    return 0.5 * (1 + erf(z / sqrt(2)))

def non_inferiority_rate(bad_c, n_c, bad_t, n_t, margin):
    """One-sided test that the challenger's bad-event rate (returns, say) is
    not worse than control's by more than `margin` (absolute, e.g. 0.01 = 1 point).
    H0: p_t - p_c >= margin.  Small p-value = safe to ship on this guardrail."""
    p_c, p_t = bad_c / n_c, bad_t / n_t
    diff = p_t - p_c
    se = sqrt(p_c * (1 - p_c) / n_c + p_t * (1 - p_t) / n_t)
    z = (diff - margin) / se
    return diff, norm_cdf(z)

# Illustrative: orders from each arm, and how many came back within 30 days.
diff, p = non_inferiority_rate(bad_c=1_140, n_c=4_800, bad_t=1_196, n_t=4_900, margin=0.02)
print(f"return rate diff = {diff:+.4f}, non-inferiority p = {p:.3f}")
```

```text
return rate diff = +0.0066, non-inferiority p = 0.061
```

Illustrative numbers: the variation's return rate is 0.66 points higher, the margin is 2 points, and p = 0.06 says we cannot yet rule out a true difference of 2 points or more. Not proven safe. The answer is "wait for more returns data", not "ship, it looks small".

### Page speed

New pictures are often heavier: a detailed background compresses worse than a plain studio one. If the variation's arm loads slower, part of what you measure is speed, not picture. So:

- **Serve both arms through the same image pipeline.** Same formats, same compression settings, same sizes. Otherwise you are testing a compression setting.
- **Measure real-user page speed per arm**: time for the largest image to paint, 75th percentile, on phones. Set a margin (say no more than 100 ms worse, illustrative) and treat a breach as a failed test even if conversion rose; a lighter version of the same picture would likely do better still.

### The other usual suspects

| Guardrail | Why it matters for pictures | Typical check |
|---|---|---|
| Return rate | Pictures that oversell come back | Non-inferiority, after a 30-day window |
| Page speed (largest image paint, p75, phones) | Heavier images, slower page | Non-inferiority, per arm, from real users |
| Revenue per visitor | A lift in add-to-cart can come with a shift to cheaper variants | Report alongside conversion, never instead of it |
| Bounce from PDP | A hero that does not match the tile that was clicked | Two-sided test |
| Zoom and swipe depth | Shoppers digging for information the picture did not give | Descriptive, read with returns |

## How the deep dive sets this up

When a brand drops its URL in for a deep dive, this is what comes back within 24 hours on the control side:

1. **An inventory of what is live.** For each surface (tile, PDP gallery, marketplace listing where there is one), what the current set is, slot by slot. That becomes the first manifest.
2. **The proposed control per surface**, written the way this post describes: "the live PDP set, slots 1 to 6, as served", not "the old images".
3. **A primary metric and guardrails** per surface, with suggested non-inferiority margins for the brand to accept or change.
4. **An honest read of traffic**: roughly how big a lift each surface can detect in a few weeks, with and without pre-period data, so nobody plans a test that cannot possibly finish.
5. **A holdout plan** sized to the brand's traffic.

Then the factory runs. Sloosh makes the variations. Every picture goes through two AI QC layers and a human check before it gets anywhere near a shopper: the product has to be exact, the colour true, the set coherent. The control is frozen, the tests run, and The Warehouse remembers the winners, what they beat, and every control that held its place. At the volume we work at (SHEIN runs more than 5,000 SKUs a month through us, five images each), a control that is written down is the only kind that survives.

## Failure modes, collected

| What goes wrong | How you notice | What to do |
|---|---|---|
| Control is not what shoppers see | Test plan says "old images" or "no image" | Redefine as the live set, as served |
| Control drifts mid-test | Manifest drift check fires | Cut the analysis at the drift date, or restart |
| Split is off | Sample ratio mismatch p-value tiny | Stop. Find the leak. Do not analyse. |
| A/A test finds a "winner" | Exactly that | Fix the plumbing before running anything real |
| Novelty inflates the lift | Lift falls week on week; returning shoppers drive it | Report the settled lift; run three weeks or more |
| Control and variation run at different times | "We compared to last month" | Rerun concurrently. There is no fix after the fact. |
| Heavier images slow the page | p75 paint time worse in the variation's arm | Same pipeline for both; compress; retest |
| Returns arrive after the verdict | Return rate creeps up a month later | Hold the verdict until the returns window closes |
| Peeking | Test "won" on day 4 and lost by day 21 | Fixed horizon, or a sequential method |
| Summed lifts do not match revenue | Twelve wins, a fraction of the sum in the bank | Holdout; report holdout result, not the sum |

## What we'd do on Monday

- [ ] List every surface where a SKU's pictures show up. For each, write down what is live, slot by slot. That is your control.
- [ ] Fingerprint the served files and store the manifest. Schedule the drift check daily.
- [ ] Pick a primary metric per surface and two guardrails: return rate and page speed. Write the margins down before anyone sees data.
- [ ] Pull 28 days of pre-period data per shopper (or per SKU) and check its correlation with the metric. If ρ is above 0.5, use CUPED.
- [ ] Work out the sample size with the CUPED reduction, and fix the test length in whole weeks, three at least.
- [ ] Run an A/A test for a week. Check the split. Check that nothing "wins".
- [ ] Carve out a holdout (5 to 10%) on a stable, hashed shopper ID, on the frozen control, for the quarter.
- [ ] When the test ends, report the settled lift by week, by new versus returning, with guardrails, and hold the final call until the returns window closes.
- [ ] Store the control, the variation, the season and the result together, so the next loop starts from what was learned. (In our case, The Warehouse does this. A well-kept spreadsheet beats nothing.)

The variation gets all the attention. The control decides whether the attention was worth anything.
