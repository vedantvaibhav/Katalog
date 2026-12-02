---
title: "Bandits for pictures: screening hundreds with Thompson sampling"
dek: "How to push 200 creatives through cheap traffic, let the good ones earn their impressions, and walk out with a shortlist worth testing against the control."
slug: bandits-for-pictures
emotion: "Trust"
order: 25
cover: ""
readMinutes: 22
series: "Under the hood"
---

> **TL;DR**
>
> - When you have 200 pictures and limited traffic, a classic A/B/n test spreads impressions evenly and wastes most of them on losers. A multi-armed bandit moves traffic towards the pictures that are doing well, while still checking the others.
> - For click-through, the workhorse is **Beta-Bernoulli Thompson sampling**: keep a Beta(clicks + 1, misses + 1) belief per picture, draw one random number from each belief, show the picture with the biggest draw. That is roughly 15 lines of Python.
> - Plain Thompson sampling is great at *earning clicks while learning*. It is less good at *naming the single best picture*, because it stops checking the runner-up too early. **Top-two Thompson sampling** fixes that and, in our illustrative simulation, settles a 10-picture shortlist in about 40% fewer impressions.
> - Bandits are the wrong tool for revenue per visitor, for outcomes that arrive days later, and for the final "should this ship on the product page" decision. Use them to **screen**, then test the shortlist against the control with a proper A/B test.
> - In real life feedback arrives in batches, late, and traffic changes by the hour. We show how to batch, how to stop, and how not to fool yourself with the numbers a bandit leaves behind.

There is a moment in every image test where somebody says, "Can we just test all of them?"

Usually that is a joke. There are 200 candidate pictures on the board: the same jacket in warm light and cold light, on a model and on a hanger, cropped tight and cropped wide, in a street and in a studio. A normal A/B test with 200 arms is a cry for help. You would need months of traffic, and for most of those months you would be showing your customers pictures that everyone in the room already suspects are worse.

For us it is not a joke. Sloosh makes pictures at loop speed, so 200 variants of one product is a Tuesday, not a quarter. The bottleneck moved from "can we make the pictures?" to "which ones work, without burning a year of traffic?"

This post is about the first step of that answer, **screening**: using Thompson sampling to go from hundreds of pictures to a shortlist of five or ten variations that deserve a real test against the control: the picture the brand already runs. We will write the code, run a simulation, show where it breaks, and be honest about where not to use it.

## The problem, stated like an engineer

You have *K* pictures (we will use K = 200). Each picture *i* has an unknown true click-through rate, call it *p_i*: the chance that a person who sees it clicks. You get to show pictures, one impression at a time (or, more realistically, a batch at a time), and you observe click or no click.

You have two goals that pull against each other:

1. **Earn.** Every impression spent on a bad picture is a click you did not get. In bandit language the clicks you gave up are called **regret**: the gap between what you earned and what you would have earned if you had shown the best picture every time.
2. **Learn.** You want to know which pictures are best, with enough confidence to take a decision: move five of them to the product-page test, store the result in The Warehouse, retire the rest.

This is the **explore/exploit trade-off**. Exploit too early and you lock onto a picture that got lucky in its first 300 impressions. Explore too long and you keep paying for pictures you already know are weak.

A classic A/B/n test is pure exploration: equal traffic to everyone until the end, then exploit. A bandit blends the two continuously.

### Why pictures are a good fit for bandits

Picture screening on cheap traffic is very bandit-shaped:

| Property | Picture screening on paid social, marketplace tiles or email | Why it matters |
|---|---|---|
| Many arms | 50 to 300 variants of one product | Even split wastes the most traffic when K is big |
| Fast outcome | A click happens seconds after the impression | Feedback loop is short, the bandit can learn within a day |
| Binary outcome | Click or no click | Fits the Beta-Bernoulli model exactly |
| Cheap impressions | Paid social or tiles cost little per impression | You can afford to explore |
| Low cost of a wrong call | The loser is retired, not shipped to the product page | Screening errors get caught at the validation stage |

And not a good fit for the last mile, which we come back to later.

## Thompson sampling in one picture

Here is the whole idea, before any maths.

For every picture, keep a **belief** about its click-through rate. Not one number, a whole distribution: "it is probably around 1.8%, could be 1.2%, could be 2.5%". A picture that has been shown 40 times has a wide, flat belief. A picture shown 40,000 times has a narrow, confident one.

Each time you need to show a picture:

1. From each picture's belief, draw one random plausible click-through rate.
2. Show the picture whose draw came out highest.
3. Record click or no click. Update that picture's belief.

The magic is in step 1. A picture we know is weak almost never draws high, so it rarely gets shown. A picture we know is strong draws high most of the time. A picture we know little about has a wide belief, so now and then it draws high and gets a chance. Exploration happens automatically, in proportion to how much we do not know.

Put formally: **each picture is shown with probability equal to the chance it is the best, given the evidence.** That is *probability matching*.

### The Beta-Bernoulli model

For clicks we use the most boring and most useful pair in Bayesian statistics.

- Each impression is a **Bernoulli** trial: click (1) with probability *p*, no click (0) otherwise.
- The belief about *p* is a **Beta distribution**, written Beta(a, b). Its mean is a / (a + b).
- The Beta is the **conjugate prior** for the Bernoulli. That is a fancy way of saying the update is trivially easy.

The update, written plainly:

```
start:            a = 1, b = 1                 (Beta(1,1): every rate from 0 to 1 equally likely)
after a click:    a = a + 1
after a no-click: b = b + 1
belief mean:      a / (a + b)
```

So after 1,000 impressions and 18 clicks, the belief is Beta(19, 983), mean 19 / 1002, about 1.9%.

That is the whole model: two integers per picture.

### A tiny worked example

Three pictures of the same knit, after a morning of traffic. Numbers are **illustrative**.

| Picture | Impressions | Clicks | Belief | Mean | Rough 90% range |
|---|---|---|---|---|---|
| A: studio, white | 4,000 | 60 | Beta(61, 3941) | 1.52% | 1.2% to 1.9% |
| B: street, warm light | 4,000 | 76 | Beta(77, 3925) | 1.92% | 1.6% to 2.3% |
| C: close-up of the weave | 300 | 7 | Beta(8, 294) | 2.65% | 1.3% to 4.3% |

A human looking at this table wants to show B, because B has the most solid evidence. A greedy algorithm would show C every time, because its mean is highest, which is reckless: seven clicks is nothing. Thompson sampling does something more useful. Run it and C wins the draw about three times in four, B most of the rest, and A almost never. So the next batch goes mostly to C, which is exactly where the uncertainty is. One of two things happens: C keeps clicking and earns its place, or its belief collapses towards 1.5% within a few thousand impressions and B takes over. Either way, A gets quietly retired, and nobody had to hold a meeting about it. That is the behaviour you want from a picture screener.

You can check this yourself:

```python
import numpy as np

rng = np.random.default_rng(0)
a = np.array([61, 77, 8])
b = np.array([3941, 3925, 294])
draws = rng.beta(a, b, size=(100_000, 3))
share = np.bincount(draws.argmax(axis=1), minlength=3) / len(draws)
print(dict(zip("ABC", share.round(3))))
# roughly {'A': 0.01, 'B': 0.22, 'C': 0.77}  -- illustrative
```

## The code: a batched Thompson sampler for 200 creatives

In production you never get to update after every single impression. Ad platforms, marketplaces and email tools hand you numbers in batches: every hour, every day, every send. So the code below is batched from the start. Each round it decides how to split a batch of impressions across 200 pictures, then waits for the clicks to come back, then updates.

The trick for batching Thompson sampling is simple. Instead of drawing once and showing one picture, draw many times (say 400), count how often each picture wins, and use those win shares as the traffic split for the next batch. That is exactly probability matching, estimated by **Monte Carlo**.

```python
import numpy as np

def make_creatives(k=200, seed=0):
    """Illustrative true click-through rates for k creatives.
    Most sit near 1.5%; about 1 in 20 is genuinely better."""
    rng = np.random.default_rng(seed)
    ctr = rng.beta(30, 1970, size=k)                 # mean 1.5%
    better = rng.random(k) < 0.05
    ctr[better] *= rng.uniform(1.2, 1.6, size=better.sum())
    return ctr

def p_best(a, b, rng, draws=2000):
    """Monte Carlo estimate of P(arm is best) under Beta(a, b) posteriors."""
    s = rng.beta(a, b, size=(draws, len(a)))
    return np.bincount(s.argmax(1), minlength=len(a)) / draws

def uniform(a, b, n, rng):
    k = len(a)
    return np.full(k, n // k) + (np.arange(k) < n % k)

def thompson(a, b, n, rng):
    """Batched Thompson sampling: share of the batch = P(arm is best)."""
    return rng.multinomial(n, p_best(a, b, rng, draws=400))

def top_two(a, b, n, rng, beta=0.5, draws=400):
    """Top-two Thompson: half the batch to the sampled leader,
    half to the best *other* arm in a fresh sample (the challenger)."""
    k = len(a)
    s1 = rng.beta(a, b, size=(draws, k)); lead = s1.argmax(1)
    s2 = rng.beta(a, b, size=(draws, k))
    s2[np.arange(draws), lead] = -1.0
    chal = s2.argmax(1)
    w = beta * np.bincount(lead, minlength=k) + (1 - beta) * np.bincount(chal, minlength=k)
    return rng.multinomial(n, w / w.sum())

def run(policy, ctr, budget, batch, seed, stop_at=None):
    """Serve `budget` impressions in batches. Clicks only come back at
    the end of each batch (that is the delayed feedback). Optional stop
    rule: halt when some arm has P(best) >= stop_at."""
    rng = np.random.default_rng(seed)
    k = len(ctr)
    a, b = np.ones(k), np.ones(k)                    # Beta(1, 1) prior
    shows = np.zeros(k, dtype=np.int64)
    spent = 0
    while spent < budget:
        n = min(batch, budget - spent)
        alloc = policy(a, b, n, rng)
        clicks = rng.binomial(alloc, ctr)
        a += clicks; b += alloc - clicks; shows += alloc; spent += n
        if stop_at and p_best(a, b, rng).max() >= stop_at:
            break
    pb = p_best(a, b, rng, draws=4000)
    return dict(spent=spent, pick=int(pb.argmax()), p_pick=float(pb.max()),
                clicks=int((a - 1).sum()), shows=shows)

if __name__ == "__main__":
    policies = {"uniform": uniform, "thompson": thompson, "top_two": top_two}

    print("Stage 1: screen 200 creatives, fixed budget of 400,000 impressions")
    trials = 40
    for name, pol in policies.items():
        best = top5 = clicks = 0
        for t in range(trials):
            ctr = make_creatives(seed=t)
            r = run(pol, ctr, budget=400_000, batch=20_000, seed=100 + t)
            best += r["pick"] == ctr.argmax()
            top5 += r["pick"] in set(np.argsort(-ctr)[:5])
            clicks += r["clicks"]
        print(f"  {name:9s} picked best {best/trials:.0%}  picked a top-5 {top5/trials:.0%}"
              f"  clicks earned {clicks/trials:,.0f}")

    print("Stage 2: duel on a shortlist of 10, stop at P(best) >= 0.95")
    for name, pol in policies.items():
        spent, right = [], 0
        for t in range(trials):
            r_ = np.random.default_rng(1000 + t)
            ctr = np.r_[0.020, r_.uniform(0.015, 0.018, 9)]
            r = run(pol, ctr, budget=3_000_000, batch=10_000, seed=t, stop_at=0.95)
            spent.append(r["spent"]); right += r["pick"] == 0
        spent = np.array(spent)
        print(f"  {name:9s} median impressions {np.median(spent):,.0f}"
              f"  hit the cap {np.mean(spent >= 3_000_000):.0%}  correct {right/trials:.0%}")
```

NumPy only; about 15 seconds on a laptop.

### What the simulation says

Everything in this table is **illustrative**: simulated pictures with made-up true click-through rates, 40 repeated runs. It is here to show the shape of the trade-offs, not to promise a number.

**Stage 1: screening 200 pictures, 400,000 impressions, batches of 20,000 (20 batches).**

| Policy | Picked the true best | Picked one of the true top 5 | Clicks earned during the test |
|---|---|---|---|
| Even split (A/B/n) | 38% | 78% | about 6,100 |
| Thompson sampling | 75% | 98% | about 7,800 |
| Top-two Thompson | 65% | 90% | about 7,600 |

First, Thompson sampling earns about 28% more clicks *during* the test than the even split. It stops paying for bad pictures early, and on paid social those impressions cost money.

Second, Thompson sampling also *finds* the winner more often. With 200 arms and 400,000 impressions, an even split gives each picture 2,000 impressions. At a 1.5% click-through rate that is about 30 clicks each, which is far too few to tell a 1.5% picture from a 2.0% one. Thompson sampling concentrates impressions on the plausible winners, so the top few get tens of thousands of impressions and the comparison among them becomes sharp.

**Stage 2: a duel among a shortlist of 10, stop when one picture has P(best) of at least 0.95.**

| Policy | Median impressions to stop | Correct winner |
|---|---|---|
| Even split | about 330,000 | 100% |
| Thompson sampling | about 330,000 | 100% |
| Top-two Thompson | about 200,000 | 100% |

Here the roles flip. When the job is "name the best one, with confidence", top-two Thompson gets there with roughly 40% fewer impressions. The next section explains why.

## Top-two Thompson: when you want a winner, not a pile of clicks

Plain Thompson sampling optimises for clicks earned. That is the right goal while you are screening on cheap traffic. But towards the end of a test, it has an annoying habit.

Say picture B leads with P(best) = 0.85. Thompson sends 85% of traffic to B, whose belief gets narrow fast, while the runner-up C gets maybe 10% and stays fuzzy. But "is B really better than C?" needs *both* beliefs narrow. You are pouring water into the bucket that is already full.

This is the difference between two problems that look the same:

- **Regret minimisation**: earn as many clicks as possible while testing.
- **Best-arm identification**: find the best arm with as few impressions as possible, at a chosen confidence.

**Top-two Thompson sampling** is a small change to the algorithm that targets best-arm identification:

1. Draw from every belief. The picture with the highest draw is the **leader**.
2. With probability *beta* (usually 0.5), show the leader.
3. Otherwise, keep drawing until a *different* picture wins. That one is the **challenger**. Show the challenger.

The effect is that the top two contenders share traffic roughly evenly, which is exactly where the information is. The leader no longer hogs the impressions it does not need.

The batched code does step 3 by taking a fresh draw, knocking out the leader and keeping the best of the rest: close to "redraw until different", and much faster. Note it did slightly *worse* in stage 1: with 200 arms, splitting traffic with a challenger is a distraction. It earns its keep in the end-game.

### Which one should you use?

| Stage | Goal | Use |
|---|---|---|
| Screening 50 to 300 pictures on paid traffic | Lose as little money as possible while culling | Plain Thompson sampling |
| Picking the one best picture among 5 to 10 | Confident winner, fewest impressions | Top-two Thompson sampling |
| Deciding whether a variation beats the control on the product page | Unbiased effect on conversion and revenue | A proper A/B test, not a bandit | In our factory the first two usually run as one job: plain Thompson first, top-two once a handful of contenders is left.

## Batching and delayed feedback, honestly

The textbook bandit sees each click instantly. Real life is uglier.

**Batches.** You set the split for the next batch, the platform serves it over an hour or a day, then you get totals. Inside a batch, the bandit is blind. This costs you some efficiency, but not much, as long as each batch is small compared with the whole test. A useful rule of thumb: **aim for 15 to 30 batches across the whole test**. Fewer than about 10 and the bandit barely gets to adapt. More than about 50 and you are mostly adding noise and operational work.

**Floors.** A batched bandit can starve a picture to zero impressions after one unlucky batch. That is fine for a picture with 5,000 impressions and 40 clicks, which really is weak. It is not fine for a picture that had 50 impressions because it was added late. Add a floor: every live picture gets at least some minimum share per batch (say 0.2% of the batch) until it has at least, say, 1,500 impressions. Here is the change:

```python
def thompson_with_floor(a, b, n, rng, min_imps=1_500, floor_share=0.002):
    shows = (a + b - 2)                        # impressions seen so far per arm
    needs_floor = shows < min_imps
    floor = np.where(needs_floor, int(n * floor_share), 0)
    rest = n - floor.sum()
    return floor + rng.multinomial(max(rest, 0), p_best(a, b, rng, draws=400))
```

**Delayed feedback.** Clicks are fast. But some platforms report late, and some outcomes you might care about (add-to-cart, purchase) land hours or days after the impression. If you update a belief with impressions that have not yet had time to "mature" into clicks, those impressions look like misses, and the bandit unfairly punishes whichever picture got the most recent traffic, which is usually the current leader. Ouch.

The fix is to **only count impressions that are old enough to have finished**:

```
mature impressions for picture i = impressions served more than W hours ago
belief = Beta(1 + clicks from mature impressions, 1 + mature impressions - those clicks)
```

where *W* is a window that covers almost all clicks (for picture clicks, a few hours is usually plenty; check your own data for the 95th or 99th percentile of time-to-click). Impressions younger than *W* simply wait.

**Non-stationarity.** Click-through rates move. Weekend traffic behaves differently from Tuesday traffic. A new audience starts seeing the ads. The pictures themselves wear out (that is creative fatigue, and it is real). A Beta belief built on three weeks of data assumes the world stood still. Two standard fixes:

- **Discounting**: before each update, shrink old counts. `a = 1 + gamma * (a - 1)`, `b = 1 + gamma * (b - 1)` with gamma around 0.95 to 0.99 per batch. Old evidence slowly fades.
- **Sliding window**: only use the last N batches.

For a one- or two-week screen we do neither and keep the test short. For always-on loops that run for months, discounting is essential.

## Stopping rules

A bandit does not end by itself. You have to decide when it is done, and you have to decide that *before* you start, or you will stop the day the chart looks nice.

There are three sensible families of stopping rules for picture screening.

### 1. Fixed budget

"We will spend 400,000 impressions, then look." Simple, predictable, easy to plan and to explain to the brand. This is the right default for stage 1. Size the budget up front with a quick simulation like the one above, using a realistic base click-through rate.

### 2. Probability of being best

"Stop when one picture has P(best) of at least 0.95." This is what our stage 2 uses. It is natural and easy to compute (it is the same Monte Carlo we already run every batch).

The catch: checking this every batch and stopping at the first crossing does not give you a 5% error rate in the frequentist sense. How often you are wrong depends on how close the top two are and how often you peek, so simulate it with your own numbers. In our illustrative shortlist the gap was meaningful and the rule was always right. With two near-identical pictures it can be fooled; combine it with rule 3.

### 3. Expected loss, a.k.a. "good enough"

This is our favourite, because it answers the question the brand actually asks: "If we pick this picture now, how much are we likely to be leaving on the table?"

```
expected loss of picking i = average over posterior draws of ( max_j draw_j  -  draw_i )
stop when the leader's expected loss < a threshold you can live with
```

For example, "stop when the leader's expected loss is below 0.02 percentage points of click-through". If two pictures are genuinely tied, P(best) will hover around 0.5 forever, but expected loss will fall to nearly zero, because picking either one costs you almost nothing. This rule stops tied races, which the P(best) rule never does.

```python
def expected_loss(a, b, rng, draws=4000):
    s = rng.beta(a, b, size=(draws, len(a)))
    return (s.max(axis=1, keepdims=True) - s).mean(axis=0)   # one value per picture

# stop when expected_loss(a, b, rng).min() < 0.0002   (0.02 points of CTR)
```

In practice we combine them: **stop at the fixed budget, or earlier if the leader's expected loss drops below the threshold**. And always respect a minimum duration of a full week, so the result has seen a weekend.

## When bandits are the wrong tool

This section matters more than all the code above.

### Revenue per visitor

The Beta-Bernoulli model assumes a yes/no outcome. Revenue is not yes/no. It is mostly zeros with a long, lumpy tail: one shopper buys three coats, a hundred buy nothing. You can build bandits for this (for example by modelling purchase probability and order value separately, or using a bootstrap version of Thompson sampling), but the variance is so large that a bandit on revenue tends to chase whichever picture had one big order last Tuesday. For revenue, you want a well-powered fixed-horizon A/B test or a properly designed sequential test with variance reduction. Not a bandit.

### Long delays

If the outcome takes days (a purchase after research, a return two weeks later), the bandit steers with a map that is a week old. The maturity window helps, but soon you are running a fixed test with extra steps. Use the bandit on the fast signal (clicks, in-session add-to-cart) and measure slow ones in the validation test.

### Clicks are not the goal

A picture can win the click and lose the sale. A dramatic crop can earn curiosity clicks from people who then bounce, or worse, buy, receive a product that does not look like the picture, and return it. This is why our QC is two AI layers plus a human check before a single picture goes live: every picture in the bandit must be an honest picture of the product (true colour, true fit, product exact). A bandit will happily optimise for anything you let it. Do not let it optimise for misleading.

### Unbiased effect sizes

A bandit gives you a good *ranking*. It gives you a biased *estimate*. Two reasons:

- **The winner's curse.** Among 200 pictures, the one that ends up on top is, partly, the one that got lucky. Its measured click-through rate is inflated. The more arms, the bigger the inflation.
- **Adaptive sampling.** Because traffic was moved based on early results, the naive "clicks divided by impressions" per picture is not an unbiased estimate of the true rate, and comparisons between arms can be skewed, especially when traffic mix changed over the test.

If you need "picture B lifts add-to-cart by X%" with a straight face, you need a fixed-allocation A/B test, powered on conversion or revenue per visitor, with the logging hygiene in our companion post on logging image experiments. That is why the bandit is stage 1 and the A/B test against the control is stage 2: the product page is where the money is, and that decision deserves the boring tool.

## Failure modes we have learnt to look for

| Failure | What it looks like | Fix |
|---|---|---|
| Early lock-in | One picture gets 90% of traffic after batch 2 | Floors, more batches, check the prior isn't too confident |
| Starved late arrivals | New pictures added mid-test never get traffic | Per-picture floor until a minimum number of impressions |
| Fake misses | Leader's click-through rate sags in the newest batch | Only count matured impressions |
| Simpson's paradox | Picture A beats B in every day's data but loses overall | Traffic mix changed while allocation changed; compare within batches or use stratified estimates |
| Platform fights you | Ad platform's own delivery optimiser reallocates within your batch | Use separate ad sets with fixed budgets per arm, or use the platform's even-split mode and do the allocation yourself |
| Clickbait winner | Highest click-through, lowest add-to-cart | Validate on the page; track a guardrail metric |
| Peeking at P(best) | Stop the first time the chart looks good | Pre-register the stopping rule; use expected loss plus a minimum duration |

## How this fits in the factory

Here is the whole pipeline of conversion rate optimisation (CRO) for pictures, with the bandit in its place.

1. **Generate.** From one goal (say, "more clicks from the listing tile for outerwear"), Sloosh makes 200 to 300 pictures that vary light, setting, pose, model, crop, colour grade and the first image of the sequence. The product stays exact.
2. **QC.** Two AI QC layers check the product is right and the picture is honest. A human checks before anything goes live. Pictures that fail never reach a shopper, so they never reach the bandit.
3. **Screen.** A batched Thompson sampler runs on cheap traffic: paid social, marketplace tiles, email. One to two weeks, 15 to 30 batches, floors on, matured impressions only. Stop at budget or at a low expected loss.
4. **Duel.** Switch to top-two Thompson when the field is down to 5 to 10. Stop at P(best) of 0.95 or a low expected loss.
5. **Validate.** The shortlist goes to a proper A/B test against the control on the product or listing page, measured on conversion and revenue per visitor. A variation ships only if it beats the control; if the control wins, it stays.
6. **Remember.** Every result, at the picture level and at the *attribute* level, goes into The Warehouse. Which brings us to the most useful trick of all.

### The Warehouse as a prior

We started every picture at Beta(1, 1): "no idea". But after enough tests, we are not clueless. We know, for a given brand and category, roughly what a typical picture does, and we know some attributes tend to help.

That knowledge can go straight into the prior. If past tests say a typical listing tile for this category earns about 1.5%, start each new picture at something like Beta(3, 197): mean 1.5%, but weak, worth only about 200 impressions of evidence. If a picture has attributes that have done well before (say warm light and the model in motion), nudge its prior mean up a little.

```
prior strength  = how many impressions the prior is "worth"  (keep it small, e.g. 100 to 300)
prior mean      = what The Warehouse predicts for this picture's attributes
a0 = prior mean * prior strength
b0 = (1 - prior mean) * prior strength
```

This is an **empirical Bayes** prior. Its effect is that the bandit spends its first batches exploring the pictures that history says are promising, rather than exploring everything blindly. Keep the prior weak so the data can overrule it within a day. A prior that is too strong turns your memory into a bias, and the bandit will never discover the surprises, which are the best part of testing.

### What scale actually means

One of our case studies runs 5,000+ SKUs a month at five images each: tens of thousands of new pictures a month for one brand. Nobody A/B tests those one at a time. The only workable shape is a funnel: generate, QC, screen with a bandit, validate a few properly, remember everything.

## What we'd do on Monday

- [ ] Pick one product with 50+ pictures that passed QC (two AI layers plus a human). Cluster near-duplicates.
- [ ] Pick the cheapest channel you control well: paid social (one ad set per picture), marketplace tiles or email.
- [ ] Before launch, write down the metric (click-through), the guardrail (add-to-cart), budget, batches and stopping rule.
- [ ] Run the simulation above with your own base click-through rate to size the budget.
- [ ] Start every picture at a weak prior; use past results for its mean.
- [ ] Run batched Thompson sampling with floors and a maturity window. Log every batch's allocation and results, not just the totals.
- [ ] When 5 to 10 contenders are left, switch to top-two Thompson.
- [ ] Stop at budget or low expected loss, never before seven days.
- [ ] Send the shortlist to a fixed-allocation A/B test against the control on the page; measure conversion and revenue per visitor.
- [ ] Store every picture's result and attributes in your memory layer, so the next 200 start smarter.
- [ ] Do not report the bandit's winning click-through rate as "the lift". Report the lift over the control from the A/B test.

Bandits are not magic. They are a polite way of not wasting traffic on pictures you suspect are worse, while giving underdogs a fair hearing. For screening hundreds of honest pictures on cheap traffic, they are the best tool we know. For the last decision, use the boring tool. Boring is how you get to trust the answer.
