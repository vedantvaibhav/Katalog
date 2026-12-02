---
title: "How many pictures can you actually test?"
dek: "The maths that decides whether your 300 new pictures become 300 answers or 300 shrugs, with a calculator you can run tonight."
slug: how-many-pictures-can-you-actually-test
emotion: "Trust"
order: 23
cover: ""
readMinutes: 21
series: "Under the hood"
---

> **TL;DR**
>
> - Making 300 pictures is now the easy part. Getting a trustworthy answer about 300 pictures is the hard part, and it is mostly a traffic problem.
> - The number that rules everything is the **minimum detectable effect** (MDE): the smallest lift you can reliably tell apart from noise. Halve it and you need roughly four times the visitors.
> - On a product page with an illustrative 8% add-to-cart rate, spotting a 5% relative lift needs about **74,000 visitors per arm**. Three hundred arms, corrected for multiple comparisons, needs about **60 million visitors**. Nobody has that on one page.
> - Revenue per visitor is far noisier than add-to-cart. With an illustrative 2.5% purchase rate, the same 5% lift needs about **half a million visitors per arm**.
> - So you do not test 300 pictures on one page. You **screen** them where views are cheap (listing tiles, paid social, email, marketplaces), **shortlist** 5 to 10, and **validate** two or three on the page. And you test **attributes across many products**, not single pictures on one product.
> - There is a small Python calculator below, plus the SQL to pull your own baselines. Every number in this post is illustrative unless it says otherwise. Run the calculator on your own data before you believe any of them.

We make pictures fast. Sloosh can turn one product into a few hundred honest, on-brand visual concepts in the time it used to take to book a studio. Two AI QC layers and a human check throw out the ones that drift from the real product. The Warehouse remembers every picture, every test and every result.

Which leads to the question people ask us within five minutes of seeing the factory: "Great. So we just A/B test all 300 on the product page?"

No. And the reason is not taste, budget or politics. It is arithmetic. This post walks through that arithmetic slowly enough that you can redo it for your own store, and then shows what the maths says you *can* do, which turns out to be quite a lot.

## The four numbers that decide everything

Every sample size question for a conversion rate optimisation (CRO) test comes down to four inputs. If you can fill in these four, you can answer "how many pictures can we test?" for any page or channel.

| Input | Plain meaning | Typical choice |
|---|---|---|
| Baseline rate (p) | How often the thing happens today, per visitor | Pull it from your data (see the SQL below) |
| Minimum detectable effect (MDE) | The smallest lift you want to be able to see | 5% to 20% relative, depending on the channel |
| Significance level (alpha) | How often you accept a false "winner" when nothing changed | 0.05, two-sided |
| Power (1 − beta) | How often you catch a real lift of exactly the MDE size | 0.8 |

Two things about this table catch people out.

First, the MDE is a **decision**, not a measurement. You do not discover it; you choose it. The question is: "What is the smallest improvement that would make me replace the control?" If a 2% lift in add-to-cart would not change anything you do, do not pay for the traffic to detect it.

Second, the MDE is usually stated as a **relative** lift ("5% better than the control") but the maths runs on the **absolute** difference. A 5% relative lift on an 8% rate is 8.0% → 8.4%, an absolute gap of 0.4 percentage points. A 5% relative lift on a 1% click-through rate is 1.00% → 1.05%, an absolute gap of 0.05 points. Same headline, eight times smaller target, and since sample size scales with one over the gap squared, a lot more traffic.

## The formula, in plain words

For a rate (add-to-cart, click-through, purchase), the visitors you need in **each** arm are approximately:

```text
n per arm = (z_alpha × sqrt(2 × p̄ × (1 − p̄)) + z_power × sqrt(p1 × (1 − p1) + p2 × (1 − p2)))²
            ─────────────────────────────────────────────────────────────────────────────
                                            (p2 − p1)²

p1      = baseline rate
p2      = baseline rate × (1 + MDE)
p̄       = (p1 + p2) / 2
z_alpha = 1.96 for alpha 0.05 two-sided
z_power = 0.84 for 80% power
```

The shape of it, which is all you need to carry in your head:

```text
n per arm ≈ 16 × p × (1 − p) / (absolute difference)²
```

The 16 comes from 2 × (1.96 + 0.84)², rounded. This is a good back-of-envelope rule and it tells you three things straight away:

1. **Sample size grows with the square of precision.** Want to detect a lift half the size? Four times the visitors.
2. **Low base rates hurt.** At small p, p × (1 − p) is roughly p, but the absolute difference is p × MDE, so n scales like 1 / (p × MDE²). Halving the base rate roughly doubles the sample.
3. **Nothing in the formula cares how many pictures you made.** It is per arm. Every extra arm needs its own n.

That third point is where the 300-picture dream meets the ground.

## Baselines for picture tests

To make this concrete we need baseline rates. These are **illustrative** numbers for a mid-sized fashion store. They are in a plausible range, but yours will differ, sometimes a lot. Use the SQL further down to get your own.

| Where the picture lives | Metric | Illustrative baseline |
|---|---|---|
| Product page (PDP), first image and gallery | Add-to-cart per visitor | 8% |
| Product page | Purchase per visitor | 2.5% |
| Listing page tile (PLP), first image | Click-through per visitor who sees the tile | 3% |
| Paid social creative | Click-through per impression | 1% |
| Email hero image | Click per recipient who opens | 2% |
| Marketplace search tile | Click-through per impression | 2% |

Notice that the picture sits at a different point in the funnel in each row. That matters, because the closer you are to money, the rarer and noisier the event, and the more traffic you need.

## A calculator you can run tonight

Here is the whole thing in standard-library Python. No installs. Paste it into a file and run it.

```python
from math import ceil, sqrt
from statistics import NormalDist

Z = NormalDist().inv_cdf

def n_per_arm_proportion(p_base, rel_lift, alpha=0.05, power=0.8, comparisons=1):
    """Visitors needed in EACH arm to detect a relative lift on a rate.

    p_base      baseline rate, e.g. 0.08 for 8% add-to-cart
    rel_lift    smallest relative lift you care about, e.g. 0.05 for +5%
    comparisons number of variants compared against control (Bonferroni)
    """
    p1 = p_base
    p2 = p_base * (1 + rel_lift)
    a = alpha / comparisons                 # split alpha across comparisons
    z_a = Z(1 - a / 2)                      # two-sided
    z_b = Z(power)
    p_bar = (p1 + p2) / 2
    num = (z_a * sqrt(2 * p_bar * (1 - p_bar))
           + z_b * sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2
    return ceil(num / (p2 - p1) ** 2)

def n_per_arm_mean(cv, rel_lift, alpha=0.05, power=0.8, comparisons=1):
    """Visitors per arm for a mean metric such as revenue per visitor.

    cv  coefficient of variation of the per-visitor metric (sd / mean)
    """
    a = alpha / comparisons
    z_a, z_b = Z(1 - a / 2), Z(power)
    return ceil(2 * (z_a + z_b) ** 2 * cv ** 2 / rel_lift ** 2)

def rpv_cv(conv_rate, order_value_cv):
    """CV of revenue per visitor when most visitors spend nothing.

    RPV = (bought ? order value : 0). With conversion p and order value
    CV c, Var(RPV) / E(RPV)^2 = (1 + c^2) / p - 1.
    """
    return sqrt((1 + order_value_cv ** 2) / conv_rate - 1)

def mde_for_traffic(p_base, visitors_per_arm, alpha=0.05, power=0.8, comparisons=1):
    """Smallest relative lift you can detect with a fixed number of visitors per arm."""
    lo, hi = 1e-4, 10.0
    for _ in range(100):                    # bisection: n falls as the lift grows
        mid = (lo + hi) / 2
        if n_per_arm_proportion(p_base, mid, alpha, power, comparisons) > visitors_per_arm:
            lo = mid
        else:
            hi = mid
    return hi

def arms_you_can_afford(weekly_visitors, weeks, p_base, rel_lift, alpha=0.05, power=0.8):
    """Largest k such that control + k variants, Bonferroni-corrected, fit in the traffic."""
    total = weekly_visitors * weeks
    best = 0
    for k in range(1, 1001):
        n = n_per_arm_proportion(p_base, rel_lift, alpha, power, comparisons=k)
        if n * (k + 1) <= total:
            best = k
        else:
            break
    return best

if __name__ == "__main__":
    print("PDP add-to-cart 8%, +5%, one variant:", n_per_arm_proportion(0.08, 0.05))
    print("PDP add-to-cart 8%, +10%, one variant:", n_per_arm_proportion(0.08, 0.10))
    print("PDP add-to-cart 8%, +5%, 299 variants:", n_per_arm_proportion(0.08, 0.05, comparisons=299))
    print("Listing click-through 3%, +5%:", n_per_arm_proportion(0.03, 0.05))
    print("Purchase 2.5%, +5%:", n_per_arm_proportion(0.025, 0.05))
    cv = rpv_cv(0.025, 1.0)
    print("Revenue per visitor CV:", round(cv, 2), "| n for +5%:", n_per_arm_mean(cv, 0.05))
    print("MDE at 8% with 20,000 per arm:", round(mde_for_traffic(0.08, 20_000), 3))
```

A note on the `comparisons` argument. When you compare k variants against one control, each comparison gets its own chance of a false winner. The crudest fix, the **Bonferroni correction**, divides alpha by k. It is conservative (it assumes the worst about how the tests overlap), which makes it a fair *upper bound* for planning. The companion post, "Testing 300 pictures without fooling yourself", covers smarter corrections such as the **false discovery rate**. For sizing a test, Bonferroni is the honest pessimist you want in the room.

## Worked example 1: one PDP, one new first image

You have a product page. Illustrative add-to-cart rate: 8%. You want to know if a new first image (warm daylight, model walking, instead of a studio still) beats the control: the first image live today.

Running the calculator:

| Smallest lift you care about | Visitors per arm | Total (control + 1 variant) |
|---|---|---|
| +5% relative (8.0% → 8.4%) | 73,853 | about 148,000 |
| +10% relative (8.0% → 8.8%) | 18,872 | about 38,000 |
| +20% relative (8.0% → 9.6%) | about 4,900 | about 9,800 |

If that PDP sees an illustrative 50,000 visitors a week, a 10% MDE is a comfortable one-week test, a 5% MDE is a three-week test, and anything smaller is a quarter of your year.

Read that the other way round too. Suppose you can only spare 20,000 visitors per arm. The calculator's `mde_for_traffic` says the smallest lift you can reliably see is about **9.7%**. Any real improvement smaller than that will mostly come back as "not significant". That does not mean the picture did nothing. It means the test could not see it. A null result from an underpowered test is silence, not a verdict.

## Worked example 2: 300 pictures on one PDP

Now the dream. Same page, 8% add-to-cart, 300 concepts from Sloosh: one control and 299 variations. You want to know which ones beat the control by at least 5%.

With 299 comparisons, Bonferroni splits alpha 0.05 into 299 slices of about 0.00017 each. Per arm, you now need:

```text
n per arm, +5% MDE, 299 comparisons  ≈ 199,590 visitors
total for 300 arms                     ≈ 59,877,000 visitors
```

Sixty million visitors. To one product page. At an illustrative 50,000 a week, that is about 23 years, by which point the product, the season, the shoppers and possibly the internet will have changed.

Even with a generous 20% MDE, 300 arms need several million visitors to one page. This is why the honest answer to "can we A/B test 300 PDP images?" is no. Not "no, unless you're big". Just no. The traffic does not exist on a single page anywhere.

The good news is that this is the wrong question. The useful questions are:

- Where can I show pictures to a *lot* of people cheaply?
- Can I test the *idea* behind a picture across many products at once?
- How few candidates do I actually need to validate on the page?

## Why revenue per visitor is so expensive

Most teams want to judge pictures on revenue, which is correct in spirit. Here is the catch.

Revenue per visitor (RPV) is a mean of a very lumpy number. Most visitors spend nothing. The few who buy spend different amounts. The noise in RPV comes from both "did they buy?" and "how much?".

If purchase rate is p and the order value has a coefficient of variation c (its standard deviation divided by its mean), then the coefficient of variation of RPV is:

```text
CV(RPV) = sqrt( (1 + c²) / p − 1 )
```

With an illustrative purchase rate of 2.5% and an order-value CV of 1 (which is common: a long tail of big baskets), CV(RPV) is about **8.9**. For a mean metric, visitors per arm are roughly:

```text
n per arm ≈ 2 × (z_alpha + z_power)² × CV² / MDE²
          ≈ 15.7 × 79 / 0.0025
          ≈ 496,000 visitors for a 5% lift
```

Compare that with the 74,000 for add-to-cart. Revenue per visitor needs nearly seven times the traffic for the same relative lift. And it is fragile: a single customer buying twelve coats can move an arm.

| Metric at the PDP (illustrative) | Visitors per arm for +5% |
|---|---|
| Add-to-cart, 8% | 73,853 |
| Purchase, 2.5% | 250,846 |
| Revenue per visitor, CV 8.9 | 496,050 |

### What to do about it

- **Cap outliers.** Winsorise order value at, say, the 99th percentile before computing RPV. Write down the cap before the test, not after you see the data.
- **Use CUPED.** This is a variance reduction trick: adjust each visitor's result using something you knew about them before the test, usually their spend or activity in the previous few weeks. The adjusted metric is `Y_adj = Y − θ × (X − mean(X))`, with `θ = cov(X, Y) / var(X)`. The variance shrinks by a factor of `(1 − ρ²)`, where ρ is the correlation between before and during. An illustrative ρ of 0.5 cuts the sample you need by a quarter. For new visitors there is no "before", so CUPED helps less on acquisition traffic.
- **Use a ladder of metrics.** Screen pictures on a cheap, frequent metric (click-through, add-to-cart). Validate the final two or three on revenue per visitor and returns. You do not need RPV to rule out the 290 losers. You need it to confirm the last few.

## Getting your own baselines

Everything above depends on baseline rates and variance from your own store. Here is the SQL we start with. It assumes an events table with one row per event and an orders table; rename to match your schema.

```sql
-- Per-visitor baselines for one product page template over the last 8 weeks.
-- events(visitor_id, event_name, product_id, ts)
-- orders(visitor_id, order_id, revenue, ts)

WITH pdp_visitors AS (
    SELECT DISTINCT visitor_id
    FROM events
    WHERE event_name = 'pdp_view'
      AND ts >= CURRENT_DATE - INTERVAL '56 days'
),
per_visitor AS (
    SELECT
        v.visitor_id,
        MAX(CASE WHEN e.event_name = 'add_to_cart' THEN 1 ELSE 0 END) AS added,
        COALESCE(SUM(o.revenue), 0)                                   AS revenue
    FROM pdp_visitors v
    LEFT JOIN events e
           ON e.visitor_id = v.visitor_id
          AND e.ts >= CURRENT_DATE - INTERVAL '56 days'
    LEFT JOIN orders o
           ON o.visitor_id = v.visitor_id
          AND o.ts >= CURRENT_DATE - INTERVAL '56 days'
    GROUP BY v.visitor_id
)
SELECT
    COUNT(*)                                  AS visitors,
    COUNT(*) / 8.0                            AS visitors_per_week,
    AVG(added)                                AS add_to_cart_rate,
    AVG(CASE WHEN revenue > 0 THEN 1 ELSE 0 END) AS purchase_rate,
    AVG(revenue)                              AS rpv_mean,
    STDDEV_SAMP(revenue)                      AS rpv_sd,
    STDDEV_SAMP(revenue) / NULLIF(AVG(revenue), 0) AS rpv_cv
FROM per_visitor;
```

Two things to watch. The join to orders above can double-count revenue if a visitor has several add-to-cart events; in production, aggregate events and orders separately per visitor and then join. And the unit is the **visitor**, not the page view. Randomise by visitor and analyse by visitor, or your variance estimate will be too small and your tests will lie to you with confidence.

For listing tiles and ads, the natural unit is often the impression. Click-through per impression is a ratio of two random counts per user, so if one user can see a tile many times, treat it as a ratio metric and use the **delta method** for its variance, or simply analyse "clicked at least once" per user.

## What the maths says you can do, per channel

Here is the useful version of the question. Given realistic traffic in each place a picture can live, how many variants can you compare against control in **two weeks**, with Bonferroni, alpha 0.05 and 80% power?

All traffic and baselines are **illustrative**.

| Channel | Weekly traffic | Baseline | MDE | Variants you can afford |
|---|---|---|---|---|
| One PDP, add-to-cart | 50,000 visitors | 8% | +5% | 0 |
| One PDP, add-to-cart | 50,000 visitors | 8% | +10% | 2 |
| Email hero image | 300,000 openers | 2% | +10% | 4 |
| Listing tile, category page | 400,000 viewers | 3% | +10% | 8 |
| Marketplace search tile | 1,000,000 impressions | 2% | +10% | 12 |
| Paid social creative | 2,000,000 impressions | 1% | +10% | 12 |
| Paid social creative | 2,000,000 impressions | 1% | +20% | 42 |

Yes, the first row says zero. With 100,000 visitors in two weeks, you cannot even run one variant against control at a 5% MDE. That is not a failure of the page. It is what a single product page is: a precision instrument with a small aperture.

The last row is the interesting one. Upstream, where impressions are cheap and differences between pictures are often big (one first image can beat another by far more than 20% on click-through), you can compare dozens of pictures at once. That is where screening belongs.

### Ranking is cheaper than proving

The table above asks a strict question: "Which of these variants is *significantly* better than control?" For screening, you can ask a cheaper one: "Which 10 pictures are *probably* among the best?"

Ranking needs fewer views than proving, because you are not trying to certify each picture, only to avoid throwing out the good ones. Here is a small simulation. It draws 300 pictures with true click-through rates spread around 1% (an assumption you should replace with the spread you see in your own history), shows each one n times, keeps the observed top 10, and checks how many of the true top 5 survived.

```python
import numpy as np

def screening_odds(n_arms=300, n_per_arm=20_000, base=0.01, spread=0.15,
                   top_true=5, shortlist=10, sims=500, seed=7):
    """How often does the shortlist (observed top `shortlist`) contain
    at least one of the truly best `top_true` pictures?

    True CTRs are drawn around `base` with a relative spread (lognormal),
    which is an assumption you should replace with your own history.
    """
    rng = np.random.default_rng(seed)
    hits, caught = 0, 0.0
    for _ in range(sims):
        true = base * np.exp(rng.normal(0, spread, n_arms))
        clicks = rng.binomial(n_per_arm, true)
        observed = clicks / n_per_arm
        best_true = set(np.argsort(true)[-top_true:])
        picked = set(np.argsort(observed)[-shortlist:])
        overlap = len(best_true & picked)
        hits += overlap > 0
        caught += overlap / top_true
    return hits / sims, caught / sims

if __name__ == "__main__":
    for n in [2_000, 5_000, 20_000, 50_000, 100_000]:
        any_hit, share = screening_odds(n_per_arm=n)
        print(f"{n:>7} impressions/arm  total {300*n/1e6:5.1f}M  "
              f"P(any true top-5 in shortlist)={any_hit:.2f}  "
              f"share of top-5 caught={share:.2f}")
```

Output, with the illustrative assumptions above:

| Impressions per picture | Total impressions | Shortlist holds at least one true top-5 | Share of true top-5 caught |
|---|---|---|---|
| 2,000 | 0.6M | 89% | 35% |
| 5,000 | 1.5M | 97% | 53% |
| 20,000 | 6.0M | 100% | 83% |
| 50,000 | 15.0M | 100% | 93% |
| 100,000 | 30.0M | 100% | 98% |

With a tighter spread (pictures that differ less, `spread=0.05`), it gets much harder: at 20,000 impressions per picture the shortlist holds a true top-5 picture about 83% of the time and catches only about a third of them; you need around 400,000 per picture to catch most. **The spread of true effects is the hidden variable in all of this.** If your 300 pictures are 300 tiny tweaks of the same shot, no amount of cleverness will rank them on modest traffic. If they are 300 genuinely different ideas (light, setting, pose, crop, model, sequence), the differences are bigger and screening works.

This is a strong argument for making the concepts *different on purpose*. Sloosh can make near-duplicates all day. That is the least useful thing it can do for a test.

### Bandits for the screen

In paid social and on marketplaces, you rarely want to split impressions evenly for weeks. A **multi-armed bandit** shifts traffic towards pictures that look good as evidence arrives. **Thompson sampling** is the usual choice: keep a Beta distribution of each picture's click-through rate, draw one sample from each, show the picture with the biggest draw, update with the result. Good pictures get more impressions; bad ones fade out quickly; you spend less on losers.

The trade-off is that bandits are built to *earn* while they learn, not to give you clean effect sizes. Use them to shortlist. Do not report a bandit's final click-through rates as the lift you will get on the product page. The next post explains why those numbers are inflated.

One more caution for paid channels: ad platforms optimise delivery, so "picture A" and "picture B" may be shown to different kinds of people. Use the platform's split-test mode where it has one, keep budgets and audiences equal, and treat ad results as a ranking signal, not as a causal estimate for your site.

## The trick that changes the maths: test attributes, not pictures

So far each arm has been one picture on one product. That is the most expensive way to learn.

The way out is to notice that most picture decisions are really **attribute** decisions. Warm light or cool light. Outdoor or studio. Model moving or standing. Close crop or full length. On-model or flat lay. If you test the attribute across 400 outerwear products at once, every product's traffic contributes to the same comparison.

Illustrative: 400 outerwear PDPs, each with 2,000 visitors a week. That is 800,000 visitors a week on the same question. Our one-PDP problem, where we could not afford a single variant at a 5% MDE, becomes a one-week test.

You do have to account for the fact that products differ. Randomise by visitor, stratify or include product as a fixed effect in the analysis, and check that the effect is not driven by three bestsellers. But the gain in power is enormous, and the answer is more useful: "warm light lifts outerwear add-to-cart" is a rule you can apply to the next 2,000 products. "Picture 147 beat picture 3 on SKU 88231" is trivia.

### Factorial designs

Go one step further. Suppose you have five attributes with two levels each: light (warm/cool), setting (outdoor/studio), motion (moving/still), crop (close/full) and model (one/two). That is 2⁵ = 32 combinations. In a **full factorial design**, every visitor sees one of the 32, and every visitor's data helps estimate *every* attribute's main effect, because each attribute is split 50/50 across all traffic.

That means you can estimate five main effects with roughly the sample size of a single two-arm test per effect, instead of 32 separate tests. With a **fractional factorial** (for example 16 of the 32 combinations, chosen so main effects stay clean), you halve the number of pictures you need to make and QC. The cost is that some interactions get tangled with each other. For a first pass that is usually fine: main effects first, interactions later, on the shortlist.

This is where making pictures at factory speed stops being a party trick. A factorial design needs every combination made, consistently, with the product kept exact. Hand-made shoots struggle with that. Sloosh makes all 32 from one brief, the two AI QC layers catch drift in colour, fit and detail, and a person signs off before anything reaches a shopper.

:::loop What The Warehouse does with this
Each result is stored at the attribute level, with the product category, channel, season and metric. The next brief starts from what already won, so the next 300 concepts are a sharper guess, and the spread of true effects you need for screening goes up instead of down.
:::

## So how many pictures can you test?

Putting it together, here is the funnel that the maths allows. All volumes are illustrative.

| Stage | Where | How many pictures | Metric | Method |
|---|---|---|---|---|
| Generate | Sloosh | 200 to 300 concepts, different on purpose | none yet | Brief by attribute |
| QC | Two AI layers plus a human | Drops off-product or off-brand ones | Pass/fail | Checklists, colour and detail checks |
| Screen | Paid social, marketplace tiles, email, listing tiles | 50 to 300 | Click-through | Bandit or even split, ranking not proving |
| Shortlist | Same channels, fresh traffic | 10 to 20 | Click-through, add-to-cart | Fixed-horizon tests, false discovery rate control |
| Validate | PDP and PLP, pooled across many products | 2 to 5 | Add-to-cart, revenue per visitor, returns | A/B or factorial against the control, pre-registered, CUPED |
| Remember | The Warehouse | All of them | Attribute-level effects | Store results and priors |

So the honest answer is: you can *make* 300, *screen* 300, *validate* a handful, and *learn* from all of them. What you cannot do is pretend the product page is a screening channel.

## Failure modes we have learned to look for

**Underpowered nulls read as "pictures don't matter".** A test with a 15% MDE that finds nothing has not shown pictures don't matter. It has shown that any effect is probably under 15%. Always report the MDE alongside the result.

**Choosing the MDE after the test.** If you set the MDE once you see the lift, you are not sizing, you are story-telling. Write it down first.

**Wrong unit of randomisation.** Randomising by page view while analysing by visitor (or the reverse) makes the variance wrong. Same visitor, same picture, every time they come back.

**Sample ratio mismatch.** If a 50/50 test ends at 52/48, something is broken: a picture that loads slower, a caching layer serving one arm more, a bot filter hitting one side. Run a chi-squared test on the arm counts every day. If it fails, stop and fix; do not analyse.

**Novelty effects.** A strikingly different first image can win for a week because it is new, then fade. For returning-heavy audiences, run at least two full weeks and compare week one with week two.

**Seasonality and mix shifts.** A two-week test across a sale weekend is a test of the sale. Avoid big calendar events or make sure every arm sees them equally.

**Metric that wins the wrong game.** A picture that flatters the fit can lift add-to-cart and then lift returns. For the final validation, track return rate per order alongside revenue per visitor. A trustworthy picture is a picture that sells the product the shopper actually receives.

**Platform results treated as site results.** Ad click-through is a great screening signal and a poor estimate of PDP lift. Different people, different context, different intent. Re-test on the site.

**Near-duplicate concepts.** Three hundred pictures that differ by a few degrees of colour temperature have a tiny spread of true effects and are close to untestable. Make them different on purpose.

## A note on our own numbers

Every traffic number and rate in this post is illustrative, not client data. Our real numbers are about the factory, not test design: SHEIN runs 5,000+ SKUs a month through us with five images each, going live 50% faster with 88% fewer attempts. That throughput is exactly why sample size becomes the bottleneck. Once you can make pictures at that pace, the scarce resource is no longer pictures. It is traffic, and the discipline to spend it well.

## What we'd do on Monday

1. **Pull your baselines.** Run the SQL above for your top three PDP templates, your main listing pages and your email programme. Record visitors per week, rates, and revenue per visitor CV.
2. **Pick an MDE per channel, in writing.** For example: 20% for paid social screening, 10% for listing tiles, 5% to 10% for PDP validation. Ask "what lift would change what we do?"
3. **Run the calculator.** For each channel, compute visitors per arm and the number of variants you can afford in two weeks. Put the table on a wall.
4. **Stop planning PDP tests with more than three arms** unless you pool across many products.
5. **Choose five attributes** that matter for your top category (light, setting, motion, crop, model is a fine start) and brief a factorial set, not 300 one-off pictures.
6. **Screen upstream.** Use paid social, marketplace or listing tiles with Thompson sampling or an even split to cut 300 to 10–20.
7. **Validate on the page, pooled.** Run the shortlist against the control across the whole category, randomised by visitor, with CUPED and a pre-registered metric ladder: add-to-cart, then revenue per visitor, then returns.
8. **Add a daily sample ratio check** to every test. Automate it.
9. **Store attribute-level results** so the next round starts smarter. In our world that is The Warehouse; in yours, at minimum, a shared table with the brief, the attributes, the channel, the metric, the MDE and the result.
10. **Read the next post** before you look at a leaderboard of 300 pictures and pick the top one. The best of 300 is always flattered by luck, and there is a simple way to measure by how much.
