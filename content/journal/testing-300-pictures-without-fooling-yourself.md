---
title: "Testing 300 pictures without fooling yourself"
dek: "Multiple comparisons, peeking and the winner's curse, simulated in a hundred lines of Python, and the habits that keep a factory of tests honest."
slug: testing-300-pictures-without-fooling-yourself
emotion: "Trust"
order: 24
cover: ""
readMinutes: 19
series: "Under the hood"
---

> **TL;DR**
>
> - Test 300 pictures at a 5% significance level and, even if every one of them is identical, you should expect around 15 "winners". That is not a bug in the tool. It is what 5% means.
> - Pick the best of 300 identical pictures and its lift looks like **+12%** on average in our simulation (illustrative: 3% click-through, 20,000 views each). Nothing happened. That is the **winner's curse**.
> - Pick the best of 300 where a few really are better, and the screen reports about **+15%**. Re-test that winner on fresh traffic and you see about **+8%**, close to its true **+7%**. The re-test is the number to plan with.
> - Control the **false discovery rate** with **Benjamini–Hochberg** instead of praying or using Bonferroni. In the simulation it finds more than twice as many real winners as Bonferroni while keeping the average share of false winners near 5%.
> - Peeking at a test every day and stopping at the first p < 0.05 turns a promised 5% false positive rate into about **24%**. Use a fixed horizon, a stricter **sequential boundary**, or an always-valid method.
> - Every number in this post comes from simulations with illustrative inputs. The code is below; change the inputs to your own and run it.

The previous post in this series, "How many pictures can you actually test?", was about traffic: how many visitors you need before a test can see anything. This one is about the opposite problem. Once you have the traffic and the pictures, how do you avoid seeing things that are not there?

This is conversion rate optimisation (CRO) at picture scale, and it matters a lot for us. Sloosh makes a few hundred visual concepts from one brief. Two AI QC layers and a human check keep them faithful to the product. Then we test them as variations against the control, the brand's current picture, in a funnel: screen many where views are cheap, shortlist a few, validate on the product page, store what we learned in The Warehouse. Every step in that funnel involves comparing many things at once and choosing the best. That is the exact situation in which statistics is most willing to lie to you, politely, with a confident p-value.

So here are the four ways a picture factory fools itself, each with a simulation you can run, and the habits that stop it.

## The setup

All simulations use the same toy world, because it is easy to reason about:

- A listing tile or ad with an illustrative click-through rate of **3%**.
- Each picture gets a fixed number of views (20,000 or 60,000 depending on the experiment).
- Most pictures are exactly as good as control. A few (about 5%, so roughly 15 of 300) are genuinely better by 8% or 10% relative.

Real life is messier: effects come in a spread, not two values, and traffic is not perfectly even. But the toy world is enough to show the failure modes clearly, and the code is short enough to change.

Here is the whole script. It needs only NumPy.

```python
import numpy as np
from statistics import NormalDist

rng = np.random.default_rng(42)
PHI = np.vectorize(NormalDist().cdf)

def z_stat(c1, n1, c2, n2):
    """Pooled two-proportion z statistic (arm 2 minus arm 1)."""
    p = (c1 + c2) / (n1 + n2)
    return (c2 / n2 - c1 / n1) / np.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))

def p_value(c1, n1, c2, n2):
    return 2 * (1 - PHI(np.abs(z_stat(c1, n1, c2, n2))))

def benjamini_hochberg(pvals, q=0.10):
    """Boolean mask of discoveries at false discovery rate q."""
    p = np.asarray(pvals)
    m = len(p)
    order = np.argsort(p)
    below = p[order] <= q * np.arange(1, m + 1) / m
    keep = np.zeros(m, dtype=bool)
    if below.any():
        keep[order[: np.nonzero(below)[0].max() + 1]] = True
    return keep

# 1. Best of k identical pictures
def best_of_k(k, n=20_000, rate=0.03, sims=2_000):
    lifts = np.empty(sims)
    for i in range(sims):
        control = rng.binomial(n, rate) / n
        lifts[i] = (rng.binomial(n, rate, size=k) / n).max() / control - 1
    return lifts.mean(), np.percentile(lifts, [10, 50, 90])

# 2. Screen, pick the winner, re-test it on fresh traffic
def winner_then_retest(k=300, n=20_000, base=0.03, real_share=0.05, real_lift=0.08, sims=1_000):
    seen, retest, truth = [], [], []
    for _ in range(sims):
        true = np.where(rng.random(k) < real_share, base * (1 + real_lift), base)
        obs = rng.binomial(n, true) / n
        w = obs.argmax()
        seen.append(obs[w] / (rng.binomial(n, base) / n) - 1)
        retest.append((rng.binomial(n, true[w]) / n) / (rng.binomial(n, base) / n) - 1)
        truth.append(true[w] / base - 1)
    return np.mean(seen), np.mean(retest), np.mean(truth)

# 3. No correction vs Bonferroni vs Benjamini-Hochberg
def corrections(k=300, n=60_000, control_mult=1, base=0.03, real_share=0.05,
                real_lift=0.10, sims=300):
    rules = ("none", "bonferroni", "bh")
    stats = {r: {"wins": 0, "false": 0, "true": 0, "fdp": []} for r in rules}
    n_real = 0
    nc = n * control_mult
    for _ in range(sims):
        real = rng.random(k) < real_share
        true = np.where(real, base * (1 + real_lift), base)
        p = p_value(rng.binomial(nc, base), nc, rng.binomial(n, true), n)
        n_real += real.sum()
        hits = {"none": p < 0.05, "bonferroni": p < 0.05 / k,
                "bh": benjamini_hochberg(p, 0.10)}
        for r, h in hits.items():
            s = stats[r]
            s["wins"] += h.sum(); s["false"] += (h & ~real).sum(); s["true"] += (h & real).sum()
            s["fdp"].append((h & ~real).sum() / max(h.sum(), 1))
    for r in rules:
        s = stats[r]
        print(f"  {r:>10}: {s['wins']/sims:5.1f} winners/run, {s['false']/sims:5.1f} false, "
              f"average false share {np.mean(s['fdp']):.0%}, "
              f"real effects found {s['true']/n_real:.0%}")

# 4. Peeking at an A/A test every day
def peeking(threshold_z=1.96, days=20, daily=2_000, rate=0.03, sims=4_000):
    hits = 0
    n = daily * np.arange(1, days + 1)
    for _ in range(sims):
        a = rng.binomial(daily, rate, size=days).cumsum()
        b = rng.binomial(daily, rate, size=days).cumsum()
        hits += (np.abs(z_stat(a, n, b, n)) > threshold_z).any()
    return hits / sims

if __name__ == "__main__":
    print("1. Best of k identical pictures (3% CTR, 20,000 views each)")
    for k in (1, 10, 50, 300):
        mean, (p10, p50, p90) = best_of_k(k)
        print(f"  k={k:>3}: average winning lift {mean:+.1%}  "
              f"(10th {p10:+.1%}, median {p50:+.1%}, 90th {p90:+.1%})")

    print("2. Winner of 300, then a re-test")
    seen, again, truth = winner_then_retest()
    print(f"  lift in screen {seen:+.1%}, lift in re-test {again:+.1%}, true lift {truth:+.1%}")

    print("3. 300 pictures, about 15 genuinely 10% better, control same size as an arm")
    corrections(control_mult=1)
    print("   ...same, control four times bigger")
    corrections(control_mult=4)

    print("4. A/A test peeked daily for 20 days")
    for z in (1.96, 2.5, 2.8):
        print(f"  stop when |z| > {z}: false winner rate {peeking(z):.1%}")
```

It runs in under a second. The output, which the rest of this post walks through:

```text
1. Best of k identical pictures (3% CTR, 20,000 views each)
  k=  1: average winning lift +0.2%  (10th -7.2%, median +0.0%, 90th +7.6%)
  k= 10: average winning lift +6.3%  (10th +0.0%, median +6.2%, 90th +12.7%)
  k= 50: average winning lift +9.2%  (10th +3.0%, median +9.0%, 90th +15.6%)
  k=300: average winning lift +11.9%  (10th +6.0%, median +11.6%, 90th +18.2%)
2. Winner of 300, then a re-test
  lift in screen +15.4%, lift in re-test +7.7%, true lift +7.1%
3. 300 pictures, about 15 genuinely 10% better, control same size as an arm
        none:  25.0 winners/run,  12.1 false, average false share 35%, real effects found 85%
  bonferroni:   3.1 winners/run,   0.0 false, average false share 0%, real effects found 20%
          bh:   8.9 winners/run,   1.7 false, average false share 5%, real effects found 48%
   ...same, control four times bigger
        none:  28.7 winners/run,  14.0 false, average false share 46%, real effects found 97%
  bonferroni:   8.1 winners/run,   0.0 false, average false share 0%, real effects found 53%
          bh:  14.6 winners/run,   1.7 false, average false share 9%, real effects found 85%
4. A/A test peeked daily for 20 days
  stop when |z| > 1.96: false winner rate 24.4%
  stop when |z| > 2.5: false winner rate 7.9%
  stop when |z| > 2.8: false winner rate 3.5%
```

## Failure 1: the best of 300 is always flattered

Start with the cleanest possible case. Every picture is exactly as good as control. True click-through is 3% everywhere. You show each one 20,000 times and look at the leaderboard.

| Pictures compared | Average lift of the "winner" | 10th percentile | 90th percentile |
|---|---|---|---|
| 1 | +0.2% | −7.2% | +7.6% |
| 10 | +6.3% | 0.0% | +12.7% |
| 50 | +9.2% | +3.0% | +15.6% |
| 300 | +11.9% | +6.0% | +18.2% |

With one picture, the "lift" is pure noise centred on zero, as it should be. With 300, the top of the leaderboard shows a lift of about 12%, and in one run out of ten it shows more than 18%. **Nothing is better.** You are looking at the luckiest of 300 coin-flippers and admiring their technique.

This is the **winner's curse**, and its cousin **regression to the mean**: when you select something *because* its measured value is extreme, part of that extremity is noise, and the noise will not be there next time.

Why does it grow with k? Each picture's observed rate is the truth plus noise with a standard error of about `sqrt(p × (1 − p) / n)`. At p = 3% and n = 20,000, that is about 0.12 percentage points, or 4% relative. The maximum of k independent normal draws sits at roughly:

```text
expected max of k standard normals ≈ sqrt(2 × ln(k))   (rough, for large k)

k = 10   → about 2.1 standard errors  (exact: 1.54)
k = 300  → about 3.4 standard errors  (exact: about 2.88)
```

2.88 standard errors × 4% ≈ 11.5%, and the control's own noise adds a little more. That is the +11.9% in the table. You can predict the size of your own luck before you run a single test.

**The rule of thumb:** the more pictures you compare, the more you should discount the winner's measured lift, and the discount is roughly `sqrt(2 × ln(k))` standard errors.

## Failure 2: the winner is real, but smaller than it looked

Now a more realistic world. About 15 of the 300 pictures are genuinely 8% better. The rest are the same as control. You screen all 300 and pick the top one.

| Stage | Average lift seen |
|---|---|
| Screen (pick the best of 300) | +15.4% |
| Re-test the winner on fresh traffic | +7.7% |
| True lift of the chosen winner | +7.1% |

Two things are going on.

First, the selection usually works: the winner's true lift averages +7.1%, close to the full +8%, so most of the time you picked one of the good pictures. Screening is not useless. It is the right tool for finding the good ones.

Second, the screen *doubles* the apparent effect. If you forecast revenue from +15.4%, you will be disappointed by about half. The re-test, on fresh traffic, gives an unbiased estimate because the noise that helped the picture win the first round is not in the second.

### Holdout re-tests are the cheap cure

The fix is simple and boring: **never report the effect size from the round that selected the winner.** Select on one set of data, measure on another.

In practice that means:

1. Screen on channel traffic (paid social, listing tiles, email, marketplace).
2. Take the shortlist into a **fresh** test, with new visitors, a new control and a pre-registered metric.
3. Report the lift from step 2 only. Store both in The Warehouse, labelled, so the screening-to-validation shrink becomes something you can measure across many rounds.

That last point is valuable. After enough rounds you will know your own typical shrink (for example, "screening lifts in this category halve on re-test"), and you can plan with it.

### Shrinkage, if you cannot re-test yet

When a re-test is not possible yet, you can at least pull extreme results back towards the average. **Empirical Bayes shrinkage** estimates how much real variation exists between pictures (total observed variance minus the variance you would expect from noise alone), then moves each picture's estimate towards the overall mean in proportion to how noisy it is. A simple version fits a Beta prior to the 300 observed rates and reports each picture's posterior mean.

Be candid about what it does. In our toy world, a beta-binomial shrinkage pulled the winner's average +15% down to about +3%, while the truth was about +7%. It overcorrected, because a world where 95% of pictures are identical and 5% are better is not shaped like a Beta distribution. Shrinkage beats the raw leaderboard for ranking and sanity, but it is a model, and when the model is wrong, so is the number. The holdout re-test does not need a model. Prefer it.

## Failure 3: 300 tests, 15 false winners

Every significance test at alpha = 0.05 has a 5% chance of a false positive when nothing is going on. Run 300 such tests and, if all 300 pictures are the same as control, you expect 15 false winners. This is the **multiple comparisons problem**, and it does not care that each test was done carefully.

There are two classic ways to control it, and they answer different questions.

| Method | What it controls | Plain meaning | Rule for 300 tests at 5% |
|---|---|---|---|
| None | Per-test error | Each test alone is wrong 5% of the time | p < 0.05 |
| Bonferroni | **Family-wise error rate** (FWER) | Chance of even one false winner across all 300 is at most 5% | p < 0.05 / 300 ≈ 0.00017 |
| Benjamini–Hochberg | **False discovery rate** (FDR) | Among the pictures you call winners, the expected share that are false is at most q | Sort p-values; keep the largest i with p_(i) ≤ q × i / m, and everything below it |

For a factory, FWER is usually the wrong question. You are not certifying a drug. You are building a shortlist. A shortlist with one dud out of ten is fine, because the shortlist gets re-tested anyway. What you cannot afford is a shortlist that is mostly duds, or one so strict it misses most of the real winners. That is exactly what FDR controls.

### Benjamini–Hochberg in plain steps

1. Run all m tests and collect their p-values.
2. Sort them from smallest to largest: p_(1) ≤ p_(2) ≤ … ≤ p_(m).
3. For each rank i, compute the threshold q × i / m. With q = 0.10 and m = 300, rank 1 must be below 0.00033, rank 10 below 0.0033, rank 30 below 0.01.
4. Find the largest rank i where p_(i) is below its threshold.
5. Call ranks 1 to i discoveries, even if some smaller ranks missed their own threshold.

It is ten lines of code (the `benjamini_hochberg` function above) and it is the single most useful habit in this post.

### What the simulation says

300 pictures, about 15 genuinely 10% better, 60,000 views per arm, one shared control the same size as an arm.

| Rule | Winners per run | False winners | Average false share | Real winners found |
|---|---|---|---|---|
| No correction | 25.0 | 12.1 | 35% | 85% |
| Bonferroni | 3.1 | 0.0 | 0% | 20% |
| Benjamini–Hochberg, q = 0.10 | 8.9 | 1.7 | 5% | 48% |

No correction finds most of the real winners and buries them in a third false ones. Bonferroni is perfectly clean and finds one real winner in five. Benjamini–Hochberg sits where a shortlist should: a small, mostly real list, finding more than twice what Bonferroni finds.

### The shared control trap

There is one subtle thing in that table. Benjamini–Hochberg averaged 1.7 false winners out of 8.9, which is about 19% if you pool all runs, yet the *average* false share per run is 5%. Both are true. The difference is the shared control.

All 299 challengers are compared with the same control. If the control has an unlucky week and comes in low, *every* challenger looks better at once, and that one run produces a burst of false winners. Most runs are clean; a few are bad together. FDR is a promise about the average, and the average is kept, but your one real run might be the unlucky one.

Two fixes:

- **Make the control bigger.** When many arms share one control, the textbook allocation (from **Dunnett's test**) gives the control about sqrt(k) times the traffic of each challenger. Even four times helps a lot. In the simulation, a control four times bigger lifted Benjamini–Hochberg from 48% to **85%** of real winners found, with the average false share at 9%, still under q = 0.10.
- **Check the control against history.** If the control's rate this week is far from its last eight weeks, be suspicious of a leaderboard where everything won.

## Failure 4: peeking

The dashboard updates every hour. The test is planned for 20 days. On day 6 one picture shows p = 0.03. It is very tempting to call it.

Here is what that habit costs. The simulation runs an **A/A test** (two identical arms) for 20 days at 2,000 visitors a day per arm, checks every day, and stops the first time the p-value dips below 0.05.

| Stopping rule, checked daily for 20 days | False winner rate |
|---|---|
| Stop when \|z\| > 1.96 (p < 0.05) | 24.4% |
| Stop when \|z\| > 2.5 | 7.9% |
| Stop when \|z\| > 2.8 | 3.5% |

The promise was 5%. Daily peeking delivered about 24%: nearly one A/A test in four declares a winner between two identical pictures. The reason is that the z statistic wanders as data comes in, like a random walk, and if you check often enough it will cross any fixed line at some point. A p-value is only valid at the sample size you planned.

### Three honest ways to look early

**1. Fixed horizon.** Decide the sample size in advance (the previous post has the calculator), do not look at significance until you reach it, then look once. Look at *health* (sample ratio, errors, page speed) as often as you like.

**2. Group sequential testing.** Plan a few looks in advance and use a stricter threshold at each. A constant threshold across all looks is a **Pocock boundary**; one that is very strict early and relaxes towards 1.96 at the end is an **O'Brien–Fleming boundary**, usually the better choice because it keeps almost all the power of the fixed-horizon test. The general tool is an **alpha spending function**, which lets you decide how much of your 5% to "spend" at each look. The table above is a crude version: with 20 daily looks, a constant boundary around |z| > 2.8 keeps the false winner rate under 5%.

**3. Always-valid inference.** Methods such as the **mixture sequential probability ratio test** (mSPRT) produce p-values and confidence intervals that stay valid however often you look. You pay with somewhat wider intervals at any fixed sample size. For a busy dashboard that dozens of people watch, this is often the right trade, because people *will* look.

### What about bandits?

**Thompson sampling** and other multi-armed bandits do not have a peeking problem in the same way, because they are not trying to declare a winner at a fixed error rate. They are trying to send traffic to good arms while they learn. That makes them great for the screening stage of a picture factory: fewer impressions spent on variations that are losing to the control.

But bandit results suffer badly from Failure 1 and Failure 2. A bandit shows the apparent winner more, so the final click-through rates it reports are both selected and adaptively sampled, and simple averages are biased. Use a bandit to *choose* the shortlist. Use a fresh, fixed test to *measure* it.

## Putting it together: the honest funnel

Here is how the four fixes slot into the factory, stage by stage.

| Stage | Question | Danger | Guard |
|---|---|---|---|
| Generate (Sloosh) | What should we try? | Near-duplicates that cannot be told apart | Brief by attribute; make concepts different on purpose |
| QC (two AI layers plus a human) | Is it faithful and on-brand? | Pictures that win by misrepresenting the product | Reject drift in colour, fit and detail before any shopper sees it |
| Screen (300 → 20) | Which are probably good? | Winner's curse, peeking | Bandit or even split; rank, do not certify; ignore the effect sizes |
| Shortlist (20 → 5) | Which are really better? | Multiple comparisons, shared control | Fixed horizon, Benjamini–Hochberg at q = 0.10, bigger control |
| Validate (5 → 1 or 2) | How much better, on the page, in money? | Over-forecasting | Fresh traffic, pre-registered metric ladder, CUPED, holdout |
| Remember (The Warehouse) | What did we learn? | Storing screening lifts as truth | Store both rounds, labelled; track the shrink over time |

:::loop Why memory makes this cheaper over time
Each round, The Warehouse keeps the attributes of every picture, the screening lift, the validation lift and the shrink between them. That history becomes a prior: next time, the brief starts from attributes that held up on re-test, the expected spread of effects is known, and the shrink can be planned for instead of discovered.
:::

## Writing it down: a pre-registration template

Most of the damage above is done after the data arrives, by well-meaning people choosing what to believe. A short written plan, made before the test starts, removes most of the temptation. Ours is a table in The Warehouse; yours can be a doc.

| Field | Example (illustrative) |
|---|---|
| Hypothesis | Warm daylight first images lift listing click-through for outerwear |
| Arms | Control plus 19 challengers from one Sloosh brief |
| Unit | Visitor, sticky assignment |
| Primary metric | Listing tile click-through per visitor |
| Guardrails | Add-to-cart rate, page load time, sample ratio |
| MDE and power | +10% relative, 80% |
| Sample size | From the calculator, per arm, control sized up |
| Looks | Health daily; significance once at the planned sample size |
| Correction | Benjamini–Hochberg, q = 0.10 |
| Decision | Discoveries go to a fresh PDP validation test; effect sizes from this round are not reported |

The SQL for the readout can be equally plain. Pre-registration is easier to keep when the analysis is a query everyone can see.

```sql
-- Per-arm readout for one screening test, unit = visitor.
-- assignments(test_id, visitor_id, arm, assigned_at)
-- events(visitor_id, event_name, ts)

WITH exposed AS (
    SELECT a.arm, a.visitor_id, a.assigned_at
    FROM assignments a
    WHERE a.test_id = 'outerwear-first-image-r3'
),
clicked AS (
    SELECT DISTINCT x.visitor_id
    FROM exposed x
    JOIN events e
      ON e.visitor_id = x.visitor_id
     AND e.event_name = 'listing_tile_click'
     AND e.ts >= x.assigned_at
)
SELECT
    x.arm,
    COUNT(*)                                        AS visitors,
    COUNT(c.visitor_id)                             AS clickers,
    COUNT(c.visitor_id)::float / COUNT(*)           AS click_rate
FROM exposed x
LEFT JOIN clicked c ON c.visitor_id = x.visitor_id
GROUP BY x.arm
ORDER BY x.arm;
```

Feed the per-arm counts into the `p_value` and `benjamini_hochberg` functions above. Before you read the result, check that visitor counts per arm match the planned split with a chi-squared test. A **sample ratio mismatch** means the comparison is broken, and no correction can fix a broken comparison.

## More ways to fool yourself (shorter list)

**Many metrics.** Test one picture on ten metrics and one will "win" by luck. Name one primary metric in advance; treat the others as guardrails or as ideas for the next test.

**Many segments.** "It lost overall but won for mobile shoppers in the north on weekends" is multiple comparisons wearing a disguise. Segment results are hypotheses for the next round, not conclusions from this one.

**The garden of forking paths.** Excluding outliers *after* seeing which arm they help, switching from add-to-cart to click-through because the latter is significant, extending the test "just one more week" because it is close. Each choice is reasonable; together they turn a 5% error rate into something much larger. Pre-registration is the cure.

**Re-running until it wins.** If a picture fails, gets slightly tweaked and is re-tested, and the process repeats until something passes, you have run a multiple comparison across time. Count every attempt.

**Novelty.** A striking new first image can win the first week because it is new. Compare week one with week two before you believe a screening winner.

**Publishing only the wins.** If The Warehouse only remembers winners, the next round's priors will be too optimistic. Store the losers and the nulls too. They are most of the information, and a round where the control holds is a result, not a failure.

## A note on numbers

All numbers in this post come from the simulation above, with illustrative inputs: a 3% click-through rate, 20,000 or 60,000 views per picture, 5% of pictures genuinely better by 8% or 10%. Your inputs will differ, and the right move is to change them and re-run. None of these numbers are client results. Our real numbers are the ones in our case studies, about how fast and how reliably the factory makes catalog imagery: for example, Derby saw 114% better ROAS and 40% lower content cost across 2,000+ images. Faster pictures are exactly why this post exists. When pictures stop being scarce, honest measurement becomes the scarce thing.

## What we'd do on Monday

1. **Run the script.** Paste it, run it, then change `rate`, `n` and `k` to your own channel. Note how big the best-of-k inflation is for your setup.
2. **Stop reporting screening lifts.** Any lift measured in the round that chose the winner gets a label: "selection round, inflated". Only re-test lifts go in forecasts.
3. **Adopt Benjamini–Hochberg** at q = 0.10 for every test with more than two arms. Put the function in your analysis notebook template.
4. **Size the control up** whenever many arms share one control: start at four times an arm, or sqrt(k) times if you can afford it.
5. **Pick a looking policy** and write it on the dashboard: fixed horizon, a group sequential boundary, or an always-valid method. Hide p-values until the planned sample if you have to.
6. **Use bandits to choose, not to measure.** Thompson sampling for the screen; fresh fixed tests for the shortlist.
7. **Pre-register** every test with the template above. One primary metric, one correction method, one decision rule.
8. **Automate the sample ratio check** and block the readout when it fails.
9. **Store everything** in The Warehouse, or wherever your memory lives: screening lift, validation lift, the shrink between them, losers and nulls included.
10. **Keep the human check.** No statistic tells you whether a winning picture shows the product truthfully. Two AI QC layers catch drift; a person decides what reaches a shopper. A picture that wins by flattering the product loses later, in returns and in trust.
