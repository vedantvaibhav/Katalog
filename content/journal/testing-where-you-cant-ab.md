---
title: "Testing where you can't A/B"
dek: "When a marketplace gives each listing one main image and no traffic split, you can still get an honest answer; here are the designs that work, the traps that don't, and the code for each."
slug: testing-where-you-cant-ab
emotion: "Trust"
order: 28
cover: ""
readMinutes: 21
series: "Under the hood"
---

> **TL;DR**
>
> - On most marketplaces a listing has one main image at a time and you cannot split shoppers between two. So the clean A/B test is off the table. Honest answers are not.
> - "We changed the picture and sales went up" is the weakest evidence there is. Season, ranking, price, stock and plain luck all move at the same time.
> - **Switchbacks**: alternate the two pictures in randomised time blocks. Drop the hours just after each switch. Analyse by block, not by hour.
> - **Matched SKU pairs**: pair similar listings, flip a coin inside each pair for who gets the new picture. Pairing cut the standard error by about two-thirds in our example.
> - **Difference-in-differences**: compare the change in listings that switched with the change in listings that did not. Check the two groups moved together before the switch.
> - **Synthetic control**: for one important listing, build a weighted twin from listings that did not change, and test the gap with placebos.
> - Write the design down before the switch. All of these become storytelling if you choose the method after seeing the data.

The previous post in this series was about choosing a control on your own site, where you can split traffic and show half your shoppers the control and half a variation. Lovely. Clean. Randomised.

Now leave your own site.

On a big marketplace, a listing usually gets one main image at a time. Everybody who searches sees the same tile. Some marketplaces offer a built-in experiment tool for some sellers and some listing elements, with their own rules on duration and eligibility. Many offer nothing. Quick commerce apps, retail partner sites and comparison engines usually give you even less. And these are often the places where the picture matters most, because the tile in a search grid is the whole first impression. It is the click before the click.

So what do you do when the platform will not randomise for you? You randomise something else: time, or listings. Or, when you cannot randomise at all, you build the comparison carefully enough that it is still evidence. This post walks through four designs, from strongest to weakest, with code for each.

All numbers in the examples are simulated and illustrative.

## First, the trap: before and after

The most common marketplace "test" goes like this. Change the main image on Monday. Compare the two weeks after with the two weeks before. Sales are up 20%. Celebrate.

Here is everything else that might have changed in those four weeks:

| What moved | How it fakes a picture effect |
|---|---|
| Season and payday | Demand rises for everyone in the category. Your listing rises with it. |
| Ranking | Marketplaces rerank constantly. A small rise in clicks can lift your position, which lifts clicks again. Real, but hard to attribute. |
| Price and promotions | A coupon, a competitor's stockout, a platform sale. |
| Stock | If a size was out before, sales were capped. Back in stock looks like a winning picture. |
| Regression to the mean | You probably changed the picture *because* the listing had a bad month. Bad months tend to be followed by more normal ones, picture or no picture. |
| Reviews | A new batch of reviews landed in the same week. |

Regression to the mean deserves its own sentence, because it fools careful people. If you pick the listings to get new pictures because they are at their worst, they will improve on average next month even if you do nothing at all. Any before/after on a hand-picked set of underperformers is biased upward, and nothing in the before/after data will tell you by how much.

The difference-in-differences example later in this post shows the size of the trap: the naive before/after says +21%, the true effect is +10%.

The rest of this post is four ways out.

## Design 1: switchbacks (randomise time)

If you cannot split shoppers, split the clock. Show picture A for a block of time, then B, then A or B again, with the order chosen at random. Each block is one unit of the experiment. This is a **switchback** design, and it is the closest thing to a real randomised test when the platform shows one image at a time.

### Choosing the block length

Two forces pull in opposite directions:

- **Shorter blocks** give you more units, so more precision, and they balance out time-of-day and day-of-week effects better.
- **Longer blocks** reduce **carryover**: the bit at the start of each block that is still contaminated by the previous one. On a marketplace, a new main image can take hours to show up everywhere because of caches and indexing. Shoppers who added to their basket yesterday on picture A check out today on picture B.

A good rule: make the block several times longer than the carryover, and throw away the start of each block where a switch just happened (the **washout**). If a switch takes about two hours to land everywhere, 12-hour blocks with a 2-hour washout lose a sixth of your data and keep the rest clean.

Make sure the platform lets you switch images that often without penalties or a fresh review each time. If it does not, use daily blocks, or move on to design 2.

### Randomise within the day

Do not just alternate A, B, A, B. If A always gets the mornings, A is tested on morning shoppers. Randomise inside each day: a coin decides whether A gets the morning block and B the evening, or the reverse. Every day then contains one block of each, and day-to-day swings cancel out in the comparison.

### Worked example

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(1)
DAYS, BLOCK_H = 28, 12                      # 28 days of 12-hour blocks
TRUE_LIFT = 1.06                            # illustrative: challenger is +6% on CTR
WASHOUT_H = 2                               # hours a switch takes to fully land

# 1. The schedule: within each day, a coin flip decides which image gets
#    the morning block and which gets the evening block.
blocks = []
for d in range(DAYS):
    for b, img in enumerate(rng.permutation(["A", "B"])):
        blocks.append({"day": d, "block": b, "image": img})
blocks = pd.DataFrame(blocks)
blocks["block_id"] = np.arange(len(blocks))

# 2. Hourly data, as a marketplace report would give it (all illustrative).
hours = blocks.loc[blocks.index.repeat(BLOCK_H)].reset_index(drop=True)
hours["hour_in_block"] = np.tile(np.arange(BLOCK_H), len(blocks))
prev_img = blocks["image"].shift(1).fillna("A").values[hours["block_id"]]
weekend = (hours["day"] % 7 >= 5)
hours["impressions"] = rng.poisson(800 * (1 + 0.25 * weekend) * (1 + 0.3 * hours["block"]))
base_ctr = 0.020 * (1 + 0.1 * np.sin(hours["day"] / DAYS * np.pi))
landed = (hours["image"].values == prev_img) | (hours["hour_in_block"] >= WASHOUT_H)
showing_B = np.where(landed, hours["image"] == "B", prev_img == "B")
hours["clicks"] = rng.binomial(hours["impressions"], base_ctr * np.where(showing_B, TRUE_LIFT, 1.0))

# 3. Analyse at the block level (the unit we randomised), not the hour.
def estimate(h, drop_washout):
    if drop_washout:
        h = h[h["hour_in_block"] >= WASHOUT_H]
    g = h.groupby(["block_id", "day", "block", "image"], as_index=False)[["impressions", "clicks"]].sum()
    g["ctr"] = g["clicks"] / g["impressions"]
    # within each day, B's CTR over A's CTR, then average the log ratios
    wide = g.pivot(index="day", columns="image", values="ctr")
    log_ratio = np.log(wide["B"] / wide["A"])
    return log_ratio

for drop in (False, True):
    lr = estimate(hours, drop)
    est = np.exp(lr.mean()) - 1
    # randomisation inference: flip the sign of each day's ratio at random
    null = [np.exp((lr * rng.choice([-1, 1], len(lr))).mean()) - 1 for _ in range(5_000)]
    p = np.mean(np.abs(null) >= abs(est))
    label = "dropping washout hours" if drop else "all hours            "
    print(f"{label}: lift {est:+.1%}, p = {p:.3f}")
```

```text
all hours            : lift +3.9%, p = 0.055
dropping washout hours: lift +6.0%, p = 0.010
```

The true effect in the simulation is +6%. Using every hour, the switch hours drag the estimate toward zero (+3.9%) and the result is borderline. Dropping the two washout hours of each block recovers the right size and a clear p-value. Throwing data away made the answer better. That sentence makes some people itchy. It is still true.

Three details in that code are doing a lot of work:

1. **The analysis unit is the block**, the thing that was randomised. Hours inside a block are not independent; treating them as separate data points makes the standard error far too small.
2. **The comparison is within day**: B's click-through over A's on the same day, as a log ratio. That cancels weekends, paydays and the slow monthly drift.
3. **The p-value comes from randomisation inference**: we re-flip the coin for each day thousands of times and see how often a random schedule gives a result as big as ours. No distribution assumptions, and it matches exactly how the schedule was made.

### Getting the data

Marketplace reports often come daily, not hourly. If you only have daily numbers, your block is a day, and your schedule should randomise days in pairs or weeks (for each pair of consecutive days, flip which gets A). If the report includes ad or search impressions by hour, you can go finer. Keep a log of exactly when each image went live, as reported by the platform, not when someone pressed upload. In our setup, that switch log lives in The Warehouse next to the image files, so the analysis can line up blocks with what shoppers actually saw.

### When switchbacks break

- **Ranking feedback.** If the marketplace's ranking reacts to your click-through within hours, B's good morning improves A's afternoon position. Longer blocks and washout help; nothing fully fixes it.
- **Shoppers who visit twice** see both pictures. For a tile, that is mostly fine. For a gallery they study before a big purchase, they may be confused. Use switchbacks for tiles and main images, not for full gallery redesigns.
- **Platform limits.** Frequent changes can trigger re-review. Check the rules before scheduling 56 switches.

## Design 2: matched SKU pairs (randomise listings)

If switching often is not allowed, randomise across listings instead. Take listings that are similar, pair them up, and in each pair flip a coin for which one gets the new picture style. Then compare within pairs.

This is how a picture *style* gets tested, rather than one picture. "Does the warm-light, on-model main image beat the clean packshot, across our dresses?" Every listing gets its own Sloosh-made version of the style, the product kept exact, each one through our two AI QC layers and a human check before it goes up. The coin decides which listing in each pair actually uses it.

### How to pair

Pair on what predicts the outcome. For marketplace conversion, that is usually:

- Category and sub-category (do not pair a dress with a jacket).
- Price band.
- Pre-period conversion rate or orders, over 6 to 8 weeks.
- Rating and review count, if you have them.

Simple approach: within each category and price band, sort by the pre-period metric and pair neighbours. Fancier approaches (minimising a distance across several variables) help when you have many variables; with one or two, sorting is fine.

### Worked example

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(4)

# Illustrative catalog: 120 SKUs in one category, with 8 weeks of pre-period data.
n = 120
skus = pd.DataFrame({
    "sku": [f"SKU-{i:03d}" for i in range(n)],
    "price_band": rng.integers(1, 5, n),              # 1 = cheapest quarter
    "pre_sessions": rng.lognormal(8.0, 0.5, n).round(),
})
skus["pre_cvr"] = np.clip(rng.normal(0.035, 0.012, n), 0.01, None)

# 1. Pair up: within a price band, sort by pre-period conversion rate
#    and pair neighbours. Odd SKU out sits this round out.
pairs = []
for band, g in skus.sort_values("pre_cvr").groupby("price_band"):
    ids = g["sku"].tolist()
    for i in range(0, len(ids) - 1, 2):
        pairs.append((ids[i], ids[i + 1]))

# 2. Inside each pair, a coin decides who gets the new main image.
assign = []
for k, (a, b) in enumerate(pairs):
    treated = a if rng.random() < 0.5 else b
    assign += [{"pair": k, "sku": a, "treated": int(a == treated)},
               {"pair": k, "sku": b, "treated": int(b == treated)}]
assign = pd.DataFrame(assign).merge(skus, on="sku")

# 3. Four weeks of test data (illustrative: the new image is +8% on conversion).
sessions = rng.poisson(assign["pre_sessions"] / 2)
cvr = assign["pre_cvr"] * rng.normal(1, 0.05, len(assign)) * np.where(assign["treated"] == 1, 1.08, 1.0)
assign["orders"] = rng.binomial(sessions, np.clip(cvr, 0, 1))
assign["sessions"] = sessions
assign["cvr"] = assign["orders"] / assign["sessions"]

# 4. Paired analysis: one log ratio per pair, then a t-interval on the mean.
w = assign.pivot(index="pair", columns="treated", values="cvr")
d = np.log(w[1] / w[0])
m, se = d.mean(), d.std(ddof=1) / np.sqrt(len(d))
lo, hi = np.exp(m - 2.0 * se) - 1, np.exp(m + 2.0 * se) - 1
print(f"{len(d)} pairs, lift {np.exp(m) - 1:+.1%}  (approx 95% CI {lo:+.1%} to {hi:+.1%})")

# 5. For contrast: the same data, ignoring the pairing.
t, c = assign[assign.treated == 1]["cvr"], assign[assign.treated == 0]["cvr"]
se_u = np.sqrt(np.log(t).var(ddof=1) / len(t) + np.log(c).var(ddof=1) / len(c))
print(f"unpaired standard error {se_u:.4f} vs paired {se:.4f}")
```

```text
58 pairs, lift +6.9%  (approx 95% CI +1.5% to +12.5%)
unpaired standard error 0.0720 vs paired 0.0259
```

True effect in the simulation: +8%. The paired estimate lands at +6.9% with an interval that excludes zero. Look at the second line: ignoring the pairs nearly triples the standard error. Pairing is free precision, because the biggest source of noise between listings, that some listings just sell more, is removed before the comparison starts.

### Why the coin matters

You will be tempted to choose which listing in each pair gets the new picture. "This one is selling less, let's give it the new picture." Don't. The moment a person chooses, the treated group is different in ways that predict the outcome, and the comparison is broken in the same way as before/after. The coin is what makes this an experiment.

### When pairs break

- **Cannibalisation.** If the two listings in a pair compete for the same shoppers (two colours of the same dress), a better picture on one steals from the other, and the difference is doubled. Pair listings that do not compete: same category and price band, different products.
- **Too few pairs.** With 10 pairs, a single odd pair can swing the result. Aim for 30 or more. At catalog scale this is rarely the problem; SHEIN puts more than 5,000 SKUs a month through us, five images each, and a style test across a few hundred listings is a normal week.
- **Uneven stock.** A listing that runs out mid-test ends its pair. Decide in advance: drop pairs with stockouts, and say so.

## Design 3: difference-in-differences (no randomisation, a comparison group)

Sometimes the switch has already happened. Forty listings got new main images in week nine, for reasons that had nothing to do with a test (a new season's shoot, a new drop, a rebrand of the range). Can you still learn something?

Yes, with care. **Difference-in-differences** (DiD) compares how much the changed listings moved with how much a comparison group of unchanged listings moved over the same weeks. Season, platform sales and category trends hit both groups, so subtracting one change from the other removes them.

Plainly:

- Effect = (treated after − treated before) − (comparison after − comparison before)

Work on the log scale (log of orders), so the answer reads as a percentage and big listings do not dominate.

### Worked example

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(12)

# Illustrative: 40 SKUs got new marketplace main images in week 9 (treated),
# 60 similar SKUs did not (comparison). 16 weeks of weekly orders.
weeks = np.arange(16)
season = 1 + 0.30 * np.sin((weeks - 4) / 16 * 2 * np.pi)     # a shared seasonal swing
rows = []
for i in range(100):
    treated = i < 40
    level = rng.lognormal(3.5, 0.4)                            # each SKU's own size
    for w in weeks:
        effect = 1.10 if (treated and w >= 8) else 1.0         # true +10% after the switch
        mu = level * season[w] * effect
        rows.append({"sku": i, "week": w, "treated": int(treated),
                     "post": int(w >= 8), "orders": rng.poisson(mu)})
df = pd.DataFrame(rows)
df["log_orders"] = np.log1p(df["orders"])

# 1. The naive before/after on treated SKUs only
t = df[df.treated == 1]
naive = t[t.post == 1]["orders"].mean() / t[t.post == 0]["orders"].mean() - 1
print(f"naive before/after on treated SKUs: {naive:+.1%}")

# 2. Two-by-two difference-in-differences on log orders
m = df.groupby(["treated", "post"])["log_orders"].mean()
did = (m[1, 1] - m[1, 0]) - (m[0, 1] - m[0, 0])
print(f"difference-in-differences: {np.exp(did) - 1:+.1%}")

# 3. Same thing as a regression with SKU and week fixed effects, and a
#    cluster bootstrap over SKUs for the uncertainty.
def twfe(d):
    y = d["log_orders"] - d.groupby("sku")["log_orders"].transform("mean")
    y = y - d.groupby("week")["log_orders"].transform("mean") + d["log_orders"].mean()
    x = (d["treated"] * d["post"]).astype(float)
    x = x - x.groupby(d["sku"]).transform("mean")
    x = x - x.groupby(d["week"]).transform("mean") + x.mean()
    return (x * y).sum() / (x * x).sum()

est = twfe(df)
boots = []
sku_ids = df["sku"].unique()
for _ in range(300):
    pick = rng.choice(sku_ids, len(sku_ids), replace=True)
    b = pd.concat([df[df.sku == s].assign(sku=k) for k, s in enumerate(pick)])
    boots.append(twfe(b))
lo, hi = np.percentile(boots, [2.5, 97.5])
print(f"fixed-effects DiD: {np.exp(est) - 1:+.1%}  (95% CI {np.exp(lo) - 1:+.1%} to {np.exp(hi) - 1:+.1%})")

# 4. Parallel-trends check: the gap between groups, week by week, before the switch
gap = df.groupby(["week", "treated"])["log_orders"].mean().unstack()
gap = (gap[1] - gap[0]).round(3)
print("pre-period gap by week:", gap[:8].tolist())
```

```text
naive before/after on treated SKUs: +21.1%
difference-in-differences: +11.5%
fixed-effects DiD: +11.5%  (95% CI +8.2% to +15.9%)
pre-period gap by week: [-0.117, -0.039, -0.144, -0.139, -0.118, -0.091, -0.116, -0.147]
```

True effect: +10%. The naive before/after says +21%, because the switch happened as the season was rising. DiD gets +11.5% with an interval that includes the truth.

The fixed-effects version is the same idea written as a regression: each listing gets its own level, each week gets its own level, and the one remaining coefficient is the effect. It extends easily to many listings switching in the same week. The confidence interval comes from a **cluster bootstrap**: resample whole listings, not individual weeks, because a listing's weeks are correlated with each other.

### The assumption you must check: parallel trends

DiD only works if, without the switch, the two groups would have moved in parallel. You cannot check the counterfactual, but you can check the past. The last line of the output prints the gap between groups for each week before the switch. It bounces around a constant (about −0.12), with no trend. That is what you want. If the gap was steadily closing before the switch, the comparison group was not a good comparison, and DiD will attribute that pre-existing trend to the picture.

Good habits:

- Plot the pre-period gap every time. If it trends, stop.
- Choose the comparison group **before** looking at the post-period. Same category, same price bands, same channel, images unchanged.
- Watch for spillover: if the changed listings take sales from the comparison listings, the comparison group falls and the effect looks bigger than it is.
- Be suspicious when the switch was chosen because of performance (the regression-to-the-mean trap again). DiD handles shared trends, not "we only changed the pictures on the ones having a bad month".

## Design 4: synthetic control (one listing, a built twin)

Sometimes there is only one treated unit worth caring about: the hero listing, the one that drives a big share of a brand's marketplace sales. You changed its main image. There are no 40 listings to compare with, and you cannot run a switchback because the risk of a bad afternoon on your best seller is too high.

**Synthetic control** builds a twin. Take a pool of donor listings whose images did not change. Find the weighted mix of them that best tracks the hero's daily numbers before the switch, with weights that are zero or positive and add up to one. After the switch, that weighted mix is your estimate of what the hero would have done without the new picture. The gap is the effect.

The weight restriction matters: because every weight is between 0 and 1 and they sum to 1, the twin is always an average of real listings, never an extrapolation. If no average of the donors can track the hero, the method tells you so through a poor pre-period fit.

### Worked example

This one uses projected gradient descent to fit the weights, so it runs with plain NumPy.

```python
import numpy as np

rng = np.random.default_rng(3)

# Illustrative: one hero listing changes its main image on day 42.
# 20 donor listings (same category, images unchanged) are the raw material
# for its synthetic twin. 70 days of daily sessions-to-order conversion.
T, T0, J = 70, 42, 20
common = 0.03 + 0.004 * np.sin(np.arange(T) / 7 * 2 * np.pi)          # weekly rhythm
trend = np.linspace(0, 0.006, T)                                        # slow category drift
loadings = rng.uniform(0.6, 1.4, J)
donors = np.array([common * l + trend * rng.uniform(0.5, 1.5) for l in loadings]).T
donors += rng.normal(0, 0.0015, donors.shape)
true_w = np.zeros(J); true_w[[2, 7, 11]] = [0.5, 0.3, 0.2]
hero = donors @ true_w + rng.normal(0, 0.001, T)
hero[T0:] *= 1.07                                                       # true +7% after the switch

def project_to_simplex(v):
    """Closest point to v with all weights >= 0 and summing to 1."""
    u = np.sort(v)[::-1]
    css = np.cumsum(u)
    k = np.nonzero(u * np.arange(1, len(v) + 1) > (css - 1))[0][-1]
    tau = (css[k] - 1) / (k + 1)
    return np.maximum(v - tau, 0)

def fit_weights(Y0_pre, y1_pre, steps=20_000):
    """Synthetic control weights by projected gradient descent on squared error."""
    w = np.full(Y0_pre.shape[1], 1 / Y0_pre.shape[1])
    lr = 1 / np.linalg.norm(Y0_pre, 2) ** 2
    for _ in range(steps):
        grad = Y0_pre.T @ (Y0_pre @ w - y1_pre)
        w = project_to_simplex(w - lr * grad)
    return w

def run(y1, Y0):
    w = fit_weights(Y0[:T0], y1[:T0])
    synth = Y0 @ w
    gap = y1 - synth
    rmspe_pre = np.sqrt(np.mean(gap[:T0] ** 2))
    rmspe_post = np.sqrt(np.mean(gap[T0:] ** 2))
    effect = y1[T0:].mean() / synth[T0:].mean() - 1
    return w, effect, rmspe_post / rmspe_pre

w, effect, ratio = run(hero, donors)
print("biggest weights:", {f"donor_{j}": round(float(w[j]), 2) for j in np.argsort(w)[::-1][:4]})
print(f"estimated effect: {effect:+.1%}   post/pre error ratio: {ratio:.1f}")

# Placebo test: pretend each donor was the one that changed, using the rest
# (and not the hero) as its donor pool. Where does the hero rank?
ratios = []
for j in range(J):
    others = np.delete(donors, j, axis=1)
    ratios.append(run(donors[:, j], others)[2])
rank = 1 + sum(r >= ratio for r in ratios)
print(f"hero ranks {rank} of {J + 1} on post/pre error ratio  ->  p ~ {rank / (J + 1):.3f}")
```

```text
biggest weights: {'donor_2': 0.33, 'donor_7': 0.25, 'donor_14': 0.12, 'donor_10': 0.07}
estimated effect: +7.9%   post/pre error ratio: 3.4
hero ranks 1 of 21 on post/pre error ratio  ->  p ~ 0.048
```

True effect: +7%. The estimate is +7.9%. The twin leans mostly on donors 2 and 7, which in the simulation are the real ingredients of the hero, and the weights still spread a little onto others, as they do in real data.

### Placebo tests are the significance test

How do you know +7.9% is not just how far the hero wanders from any twin? You run the same method on every donor, pretending each one was the listing that changed, and record how badly its twin fits after the fake switch compared with before. That ratio of post-switch error to pre-switch error is large when something real happened after the switch. If the hero's ratio is the biggest of all 21, the chance of that by luck is about 1 in 21.

That is also the method's limit: with 20 donors, the smallest possible p-value is about 0.05. To claim more, you need more donors, or several treated listings.

### When synthetic control breaks

- **Poor pre-period fit.** If the twin cannot follow the hero before the switch, the post-switch gap means nothing. Look at the plot, not just the number.
- **Donors that were affected.** If a donor's sales dropped because shoppers moved to the hero, the twin falls and the effect looks bigger. Exclude close substitutes from the donor pool.
- **Something else happened to the hero on the same day.** A price change, a deal badge, a new review batch. Synthetic control cannot separate two changes to the same listing on the same day. Change one thing.

## Which design, when

| Situation | Best design | Unit | Main risk |
|---|---|---|---|
| Platform has a built-in split test for main images and you are eligible | Use it | Shopper | Their rules on duration and metric; read them |
| One listing, image can be changed often, tile or main image | Switchback | Time block | Carryover, ranking feedback |
| Testing a picture style across many similar listings | Matched pairs | Listing | Cannibalisation inside pairs |
| Change already happened on a group, similar unchanged listings exist | Difference-in-differences | Listing × week | Non-parallel trends, selection |
| Change on one important listing, many unchanged donors | Synthetic control | Listing × day | Poor fit, contaminated donors |
| Changed one listing, nothing to compare with | None. Say so. | | |

The last row is real. Sometimes the honest output is "we cannot tell". Saying that out loud is better than a number nobody should believe.

## How this fits the factory

Our loop is conversion rate optimisation (CRO) for pictures, and the marketplace is one stage in its funnel of tests. Sloosh generates the variations for a goal, the two AI QC layers and a human check make sure each picture is accurate and on-brand, and cheap screens (paid social, email, pre-scoring) narrow hundreds of variations to a shortlist. Then the shortlist meets the real shelf, up against the listing's current picture as the control, which on a marketplace means one of the four designs above.

The Warehouse holds the parts that make these designs honest:

- The **schedule** for every switchback, written before the first switch.
- The **pairs** and the coin flips, stored before the test starts, so nobody can quietly re-pair afterwards.
- The **comparison group or donor pool**, chosen and frozen before the post-period is looked at.
- The **switch log**: when each image went live as the platform reported it.
- The **result at the attribute level**: not "image 4 won", but "on-model, warm light, three-quarter angle beat packshot on dress tiles, in a matched-pair test, in this season".

That last one is what makes the next loop smarter. Each marketplace result, even a weaker quasi-experimental one, gets stored with the design that produced it, so later decisions can weight a switchback result more heavily than a DiD result.

## Failure modes, collected

| What goes wrong | How you notice | What to do |
|---|---|---|
| Before/after on hand-picked listings | "Sales up 20% since the new picture" | Treat as a hint, not a result. Run one of the four designs. |
| Switch takes hours to land | Effect smaller in first hours of blocks | Washout: drop those hours |
| Analysing hours instead of blocks | Tiny p-values from a week of data | Aggregate to the randomised unit |
| Schedule not random | A always got weekends | Randomise within day or within week |
| Picking which pair member gets the picture | "We gave it to the one that needed it" | Coin flip, logged in advance |
| Competing listings in a pair | Treated up, partner down, by similar amounts | Pair non-substitutes |
| Pre-trends in DiD | Gap between groups drifts before switch | Different comparison group, or no claim |
| Comparison group chosen after looking | Suspiciously clean result | Freeze the group before the post-period |
| Synthetic twin fits badly | Pre-period gap is large and wavy | More or better donors, or no claim |
| Two things changed on the same day | Price and picture both moved | Change one thing at a time |

## What we'd do on Monday

- [ ] List the marketplaces and partner sites where your pictures appear, and for each, what it lets you do: split tests, how often images can change, what reports come out and at what granularity.
- [ ] Pick the listings that matter. For a hero listing that allows frequent switching, draft a switchback schedule: 12-hour or daily blocks, randomised within day, washout written down.
- [ ] For a style test across a range, build matched pairs on category, price band and 6 to 8 weeks of pre-period conversion. Flip the coins. Save the assignment before anything goes live.
- [ ] For any image change that already happened, find a comparison group and plot the pre-period gap before computing a single effect.
- [ ] Keep a switch log with the time each image went live according to the platform.
- [ ] Decide the primary metric (usually sessions-to-order or tile click-through) and the guardrail (returns, ratings mentioning colour or fit) before the test.
- [ ] Write the design, the unit and the analysis down in one page before the first switch. Store it next to the results.
- [ ] When a design is not possible, say "we cannot tell yet" and move the test somewhere it can run, like paid social or your own site, where you can split traffic.

The platform decides how many pictures can be live at once. It does not decide whether you learn something from them.
