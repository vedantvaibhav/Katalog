---
title: "Learning across SKUs: so the next 300 pictures start smarter"
dek: "Most SKUs never get enough traffic to prove anything alone. Partial pooling lets every test lend a little evidence to every other, so a new product's pictures start from what the whole catalog has already learned."
slug: learning-across-skus
emotion: "Trust"
order: 30
cover: ""
readMinutes: 19
series: "Under the hood"
---

> **TL;DR**
>
> - One SKU almost never has enough traffic to say which picture wins, let alone which *attribute* of a picture wins. Hundreds of SKUs together usually do.
> - There are three ways to combine them: treat every SKU alone (no pooling, noisy), treat them all as the same (complete pooling, wrong), or let each borrow from the others in proportion to how alike they turn out to be (partial pooling). Partial pooling wins almost every time.
> - The simplest version is empirical Bayes shrinkage: fit a Beta prior to all your arms, then pull each arm's rate toward it. Ten lines of numpy.
> - The grown-up version is a hierarchical model: shared attribute effects, plus category-level deviations whose size the data chooses. Still numpy, still under a page.
> - The model's output seeds new tests as capped priors, gives brand-new SKUs a sensible starting guess (cold start), and has to forget on purpose, because what sold parkas last winter may not sell them this one.
> - All data in this post is simulated and every number is illustrative. The code is real and runs top to bottom.

Here is the problem in one sentence. We can make three hundred pictures for a goal in a day, and the average SKU gets nowhere near enough visitors to test three hundred pictures.

Even four is a stretch. A parka with 2,000 mobile visitors a week converting at 5% (illustrative) gives each of four arms about 25 add-to-carts a week. Seeing 5.0% versus 5.5% reliably takes, roughly, tens of thousands of visitors per arm. The parka will be on clearance first.

But the parka is not alone. It is one of hundreds of outerwear SKUs across many tests, and their pictures share attributes: warm or cool light, outdoor or studio, moving or still. If warm light helps one parka, it probably helps the next a bit too. Not certainly, not by the same amount, but probably.

"Probably, a bit, not by the same amount" is what a hierarchical model is for. This post builds one from scratch and shows how it feeds the next batch out of Sloosh. It is how our conversion rate optimisation (CRO) gets smarter between rounds: every test of variations against a control lends something to the next. Its companion, [Inside The Warehouse](#/inside-the-warehouse), covers how the data is stored.

## Three ways to average

Before any code, the idea. Suppose you have add-to-cart rates for hundreds of arms (an arm is one picture shown to a random slice of one SKU's visitors). You want the best estimate of each arm's true rate.

| Approach | Estimate for each arm | What goes wrong |
|---|---|---|
| No pooling | its own rate, `k / n` | small arms are noise; the "best" arm is usually just the luckiest |
| Complete pooling | the overall rate, for everyone | every arm is the same; you have learned nothing about any of them |
| Partial pooling | a weighted blend of its own rate and the overall one | you need to choose the weights; the rest of this post is how |

An arm with lots of data should mostly trust itself; one with little should mostly trust the group. How much the group is worth depends on how much arms truly differ, and the data tells you: observed spread is real spread plus coin-flip noise, and the noise you can calculate. Subtract it, and what is left is real. That is the core of empirical Bayes.

## Some data to play with

Simulated data, so we can check estimates against a truth: 120 past tests, one SKU each, six categories, four hero pictures per test, five binary attributes. The true effects are small, as in real life.

```python
import numpy as np

rng = np.random.default_rng(7)

ATTRS = ["warm_light", "outdoor", "in_motion", "full_length", "close_crop"]
CATS = ["parkas", "rain_shells", "puffers", "blazers", "knitwear", "denim"]
J, C = len(ATTRS), len(CATS)

# The truth, which in real life nobody hands you. Lifts are in log-odds.
# All of it is illustrative.
beta_true = np.array([0.15, 0.08, 0.12, 0.00, -0.05])   # shared effects
delta_true = rng.normal(0, 0.08, size=(C, J))            # category quirks
base_cat = rng.normal(-2.9, 0.25, size=C)                # about 5% add-to-cart

rows = []
for test in range(120):                  # 120 past tests, one SKU each
    c = rng.integers(C)
    sku_base = base_cat[c] + rng.normal(0, 0.3)   # this SKU's own appeal
    for arm in range(4):                 # four pictures per test
        x = rng.integers(0, 2, size=J)   # which attributes the hero image has
        logit = sku_base + x @ (beta_true + delta_true[c])
        p = 1 / (1 + np.exp(-logit))
        n = rng.integers(300, 1500)      # mobile visitors who saw this arm
        k = rng.binomial(n, p)           # how many added to cart
        rows.append((test, c, *x, n, k, p))

data = np.array(rows)
test_id = data[:, 0].astype(int)
cat = data[:, 1].astype(int)
X = data[:, 2:2 + J]
n, k, p_true = data[:, -3], data[:, -2], data[:, -1]
print(len(data), "arms;", int(n.sum()), "visitors;", int(k.sum()), "add-to-carts")
```

Output:

```
480 arms; 432563 visitors; 23793 add-to-carts
```

Two notes. Effects live in **log-odds**: 0.15 takes 5% to about 5.8% and 20% to about 22.4%, so one number can mean "the same effect" across very different baselines. And `sku_base` is each SKU's own appeal: a beautiful picture of a slow-selling jacket still sells less than a simple picture of a bestseller. An honest model separates the two.

## Step one: empirical Bayes shrinkage

The simplest partial pooling: treat every arm's true rate as a draw from one Beta distribution, estimate that Beta from the data, then combine it with each arm's own counts.

Why Beta? Because it is the conjugate prior for a binomial rate. A Beta(a, b) prior plus `k` successes in `n` trials gives a Beta(a + k, b + n - k) posterior. Its mean is:

`posterior rate = (k + a) / (n + a + b)`

Read that formula slowly: it is the arm's own data plus `a` imaginary add-to-carts out of `a + b` imaginary visitors. `a + b` is how many visitors' worth of evidence the prior is worth. The arm's own weight in the blend is `n / (n + a + b)`.

To pick `a` and `b`, use the method of moments:

- mean of the observed rates: `m`
- variance of the observed rates: `s²`
- expected variance from binomial noise alone: average of `p(1 - p) / n`
- real variance: `s² - noise`
- prior strength: `a + b = m(1 - m) / real variance - 1`

```python
p_raw = k / n                                   # no pooling
p_all = np.full_like(p_raw, k.sum() / n.sum())  # complete pooling

# Empirical Bayes: fit a Beta(a, b) to the spread of the raw rates.
m = p_raw.mean()
spread = p_raw.var()
noise = np.mean(p_raw * (1 - p_raw) / n)        # spread that is just coin-flip noise
signal = max(spread - noise, 1e-8)              # spread that is real
strength = m * (1 - m) / signal - 1             # a + b: the prior's "visitors"
a, b = m * strength, (1 - m) * strength
p_eb = (k + a) / (n + a + b)                    # partial pooling

def rmse(est):
    return np.sqrt(np.mean((est - p_true) ** 2)) * 100

print(f"prior: Beta({a:.1f}, {b:.1f}), worth {strength:.0f} visitors")
for name, est in [("no pooling", p_raw), ("complete pooling", p_all), ("empirical Bayes", p_eb)]:
    print(f"{name:>17}: error {rmse(est):.2f} points")
```

Output:

```
prior: Beta(6.9, 118.1), worth 125 visitors
       no pooling: error 0.91 points
 complete pooling: error 2.08 points
  empirical Bayes: error 0.84 points
```

The prior is worth about 125 visitors. An arm with 300 visitors keeps about 70% of its own rate; one with 1,500 keeps over 90%. Error drops from 0.91 to 0.84 points, modest because our simulated arms are large; with smaller arms the gain grows. Complete pooling is terrible, which is reassuring: SKUs really do differ.

The bigger effect is on your leaderboard. Ranked by raw rate, the top is small arms that got lucky; shrunk, they fall back and big, genuinely good arms rise. That is the treatment for the winner's curse, where a declared winner disappoints at rollout because part of its win was luck.

## Step two: from arms to attributes

Shrinkage does not say *why* an arm won. For that we need attribute effects, and whether they differ by category. The model in words:

- Every test has its own baseline (that SKU's appeal, on that week, in that test).
- Every attribute has a **shared** effect, the same across all categories.
- Every attribute also has a **category deviation**: parkas may like warm light a little more than average, blazers a little less.
- Category deviations are small, and how small is learned from the data.

In formulas, for arm *i* in test *t*, category *c*:

`logit(p_i) = baseline_t + sum over attributes j of x_ij × (beta_j + delta_cj)`

with priors `beta_j ~ Normal(0, 0.5²)` (weak: attributes probably do not change odds by a factor of three) and `delta_cj ~ Normal(0, tau_cat²)`.

`tau_cat` is the dial: at zero every category shares one effect, at infinity each stands alone. The data picks.

### Fitting it with nothing but numpy

In production you would reach for a probabilistic programming library and a sampler (Markov chain Monte Carlo). But the idea fits in plain linear algebra with one approximation: replace each arm's count with its **empirical logit** `log((k + 0.5) / (n - k + 0.5))`, roughly normal with variance `1/(k + 0.5) + 1/(n - k + 0.5)`. Good at hundreds of visitors per arm.

Then the posterior is exact: a weighted ridge regression with one penalty per block of coefficients. `tau_cat` is chosen by maximising the marginal likelihood (the evidence, or type-II maximum likelihood): how probable the data are under each width, coefficients integrated out.

```python
# Each arm as an empirical logit with a known noise variance.
y = np.log((k + 0.5) / (n - k + 0.5))
v = 1 / (k + 0.5) + 1 / (n - k + 0.5)

T = test_id.max() + 1
Z_test = np.eye(T)[test_id]                          # one intercept per test
Z_attr = X                                           # shared attribute effects
Z_cat = (np.eye(C)[cat][:, :, None] * X[:, None, :]).reshape(len(y), C * J)
Z = np.hstack([Z_test, Z_attr, Z_cat])

def prior_var(tau_global, tau_cat):
    return np.concatenate([np.full(T, 10.0**2),      # intercepts: barely constrained
                           np.full(J, tau_global**2),
                           np.full(C * J, tau_cat**2)])

def fit(tau_global, tau_cat):
    """Posterior mean and covariance of every coefficient (Gaussian, exact)."""
    precision = Z.T @ (Z / v[:, None]) + np.diag(1 / prior_var(tau_global, tau_cat))
    cov = np.linalg.inv(precision)
    mean = cov @ (Z.T @ (y / v))
    return mean, cov

def log_evidence(tau_global, tau_cat):
    """How likely the data are under these prior widths (type-II likelihood)."""
    S = (Z * prior_var(tau_global, tau_cat)) @ Z.T + np.diag(v)
    _, logdet = np.linalg.slogdet(S)
    return -0.5 * (logdet + y @ np.linalg.solve(S, y))

# Let the data choose how much categories are allowed to differ.
grid = [0.01, 0.02, 0.05, 0.08, 0.12, 0.2, 0.3]
scores = [log_evidence(0.5, t) for t in grid]
tau_cat = grid[int(np.argmax(scores))]
print("chosen tau_cat:", tau_cat)

mean, cov = fit(0.5, tau_cat)
se = np.sqrt(np.diag(cov))
beta, beta_se = mean[T:T + J], se[T:T + J]
delta = mean[T + J:].reshape(C, J)

print(f"{'attribute':>12} {'truth':>6} {'est':>6} {'se':>5}")
truth_avg = beta_true + delta_true.mean(axis=0)   # the average over our six categories
for j, name in enumerate(ATTRS):
    print(f"{name:>12} {truth_avg[j]:6.2f} {beta[j]:6.2f} {beta_se[j]:5.2f}")

# Parkas: the pooled estimate against parkas analysed on their own.
c = CATS.index("parkas")
rows_c = cat == c
tests_c = np.unique(test_id[rows_c])
Zc = np.hstack([np.eye(T)[test_id[rows_c]][:, tests_c], X[rows_c]])
w = 1 / v[rows_c]
alone = np.linalg.solve(Zc.T @ (Zc * w[:, None]), Zc.T @ (y[rows_c] * w))[-J:]
print(f"\n{'parkas':>12} {'truth':>6} {'alone':>6} {'pooled':>6}")
for j, name in enumerate(ATTRS):
    print(f"{name:>12} {beta_true[j] + delta_true[c, j]:6.2f} {alone[j]:6.2f} "
          f"{beta[j] + delta[c, j]:6.2f}")
```

Output:

```
chosen tau_cat: 0.05
   attribute  truth    est    se
  warm_light   0.13   0.09  0.03
     outdoor   0.03   0.02  0.03
   in_motion   0.11   0.10  0.03
 full_length  -0.05  -0.00  0.03
  close_crop  -0.08  -0.06  0.03

      parkas  truth  alone pooled
  warm_light   0.15   0.12   0.10
     outdoor   0.10   0.10   0.06
   in_motion   0.10  -0.02   0.04
 full_length  -0.07  -0.11  -0.05
  close_crop  -0.09  -0.05  -0.07
```

Three things worth noticing.

**Shared effects land near the truth** (here, the average across six categories). Warm light and moving models come out positive, close crops negative, with honest standard errors. Nobody told the model which attributes matter.

**The data chose modest category differences**: 0.05 against a true 0.08. A little conservative, the right direction to err with this little data.

**Pooling rescued parkas from a bad draw.** Alone, parkas say a moving model *hurts* (-0.02); the truth is +0.10. Pooled, it is pulled toward what other categories learned (+0.04), and across all five attributes the pooled column's total error is smaller. Each category may differ, but has to bring evidence.

A separate model per category fails exactly where you need help: the new category, the small brand. One model ignoring categories tells a knitwear brand that parka lessons apply to cardigans, with full confidence. Partial pooling says it with the right confidence.

## Step three: seeding new tests

A new brief: a parka, eight tagged hero pictures out of Sloosh. The model can guess how each will do before any shopper sees them. The trick is using the guess without letting it overrule the shopper: turn each prediction into a Beta prior with a **capped** strength, and start a multi-armed bandit from it.

The bandit is Thompson sampling: per visitor, draw a plausible rate from each arm's Beta, show the highest, update with what happened. Good arms get more traffic; uncertain ones still get some. The prior makes the first few hundred visitors less wasted. The cap stops a wrong prior doing much harm.

```python
def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def seeded_prior(x_arm, c, baseline_logit, max_visitors=150):
    """Turn the Warehouse's belief about one arm into a Beta prior."""
    idx = np.r_[T:T + J, T + J + c * J:T + J + (c + 1) * J]   # beta and parkas' deltas
    w = np.r_[x_arm, x_arm]
    mu = baseline_logit + w @ mean[idx]
    var = w @ cov[np.ix_(idx, idx)] @ w + 0.3**2   # + this SKU's unknown appeal
    p = sigmoid(mu)
    var_p = (p * (1 - p)) ** 2 * var               # delta method, log-odds to rate
    strength = min(p * (1 - p) / var_p - 1, max_visitors)
    return p * strength, (1 - p) * strength

def thompson(true_p, prior_a, prior_b, days=21, per_day=400, rng=None):
    """Bernoulli Thompson sampling. Returns add-to-carts lost against always-best."""
    a, b = prior_a.copy(), prior_b.copy()
    lost = 0.0
    for _ in range(days * per_day // 50):          # update in batches of 50 visitors
        draws = rng.beta(a, b, size=(50, len(a)))
        pick = draws.argmax(axis=1)
        hits = rng.random(50) < true_p[pick]
        np.add.at(a, pick, hits)
        np.add.at(b, pick, ~hits)
        lost += (true_p.max() - true_p[pick]).sum()
    return lost

# A new parka SKU, eight candidate hero images.
c = CATS.index("parkas")
arms = rng.integers(0, 2, size=(8, J))
baseline = base_cat[c]                             # the category's recent average
sku_appeal = rng.normal(0, 0.3)                    # unknown to us
true_p = sigmoid(baseline + sku_appeal + arms @ (beta_true + delta_true[c]))

flat_a, flat_b = np.ones(8), np.ones(8)
seed_a, seed_b = map(np.array, zip(*[seeded_prior(x, c, baseline) for x in arms]))
# A deliberately wrong prior: same strength, effects flipped.
wrong_mu = sigmoid(baseline - arms @ (beta + delta[c]))
wrong_a, wrong_b = wrong_mu * (seed_a + seed_b), (1 - wrong_mu) * (seed_a + seed_b)

sim = np.random.default_rng(1)
for name, pa, pb in [("flat", flat_a, flat_b), ("seeded", seed_a, seed_b),
                     ("wrong", wrong_a, wrong_b)]:
    lost = [thompson(true_p, pa, pb, rng=sim) for _ in range(200)]
    print(f"{name:>7} prior: {np.mean(lost):5.1f} add-to-carts lost over 3 weeks")
```

Output:

```
   flat prior:  36.2 add-to-carts lost over 3 weeks
 seeded prior:  30.6 add-to-carts lost over 3 weeks
  wrong prior:  37.7 add-to-carts lost over 3 weeks
```

"Lost" here is regret: add-to-carts you would have had by showing the truly best picture to everyone, minus the ones you actually got. Lower is better, and zero is impossible because you have to learn somehow.

The seeded prior cuts regret by about 15% in this example. More interesting is the third line: a prior that is confidently *backwards*, every effect flipped, costs only about 4% more than starting flat. That is the cap at work. At 150 pseudo-visitors, a prior can steer the first few days but is drowned out by real data within a week. In this run the cap sits only a little below what the model itself would have asked for (about 220 visitors), so it mostly matters as insurance: it binds hardest when the model is overconfident, which is precisely the case you cannot see from inside the model.

Two honest caveats about `seeded_prior`:

- **The baseline is the weak link.** The model knows attribute effects well, but this particular parka's own appeal is unknown before it runs. We add that uncertainty (`0.3²`, the spread of SKU appeal we estimated from past tests) to every prediction. In practice this term usually dominates, which is why the cap often binds.
- **A better design puts the prior on the differences, not the rates.** You can parameterise the bandit as a logistic model with a shared intercept per SKU and attribute coefficients with the Warehouse's posterior as their prior. That avoids the baseline problem entirely. It needs a sampler or a Laplace approximation inside the bandit loop, which is more machinery than a blog post wants. The capped-Beta version gets most of the benefit with none of the plumbing.

**Picking the cap:** backtest. For each past test, fit on everything before it, replay its real outcomes with caps of 0, 50, 150, 500, and compare average and worst-case regret. Prefer slightly timid to occasionally catastrophic. (Statisticians call discounted old evidence a power prior; a cap in pseudo-visitors is one in units people understand.)

## Step four: cold start for SKUs and categories nobody has tested

A new SKU in a known category is easy: shared effect plus that category's deviation. A new **category**, say gilets, needs no special case either: its deviation is unknown but drawn from `Normal(0, tau_cat²)`, so predict the shared effect with the uncertainty widened.

```python
def predict_lift(x_arm, c=None):
    """Lift in log-odds for an arm, with its uncertainty, for a known or unknown category."""
    if c is not None:                              # a category we have tested
        idx = np.r_[T:T + J, T + J + c * J:T + J + (c + 1) * J]
        w = np.r_[x_arm, x_arm]
        return w @ mean[idx], np.sqrt(w @ cov[np.ix_(idx, idx)] @ w)
    idx = np.arange(T, T + J)                      # a brand-new category
    mu = x_arm @ mean[idx]
    var = x_arm @ cov[np.ix_(idx, idx)] @ x_arm + tau_cat**2 * x_arm.sum()
    return mu, np.sqrt(var)

hero = np.array([1, 1, 1, 0, 0])                   # warm, outdoor, in motion
for label, c in [("parkas", CATS.index("parkas")), ("gilets (never tested)", None)]:
    mu, sd = predict_lift(hero, c)
    print(f"{label:>22}: lift {mu:+.2f} log-odds, sd {sd:.2f}")
```

Output:

```
                parkas: lift +0.20 log-odds, sd 0.07
 gilets (never tested): lift +0.21 log-odds, sd 0.10
```

Same guess, wider uncertainty, so a weaker prior, so the gilet test leans on its own shoppers from day one. No `if new_category:` rule needed. With the Warehouse's category tree you can add a level per branch, so a gilet borrows from outerwear first and apparel second: one more block, one more `tau`.

Two cheap extras: screening results from cheap surfaces enter as another, noisier source with its own variance; and visually similar SKUs across categories (a quilted overshirt, a light puffer) can lend through an embedding of the product photo. Capped, like everything else.

## Step five: drift, and forgetting on purpose

Effects are not fixed facts. A look fresh in March is everywhere by October, and a memory that never forgets recommends last year's winners with growing confidence. So the Warehouse forgets on purpose, two ways.

**Exponential decay.** Weight every observation by `0.5 ^ (age / half_life)`. Recent weeks count fully, a week one half-life ago counts half, two half-lives a quarter. In Beta terms, you multiply the pseudo-counts by a constant just under 1 every week before adding the new data. This is sometimes called a discounted or forgetting-factor estimator.

**Drift alarms.** Every week, compare that week's estimate alone against the long-run belief. If they disagree by more than three combined standard errors, raise a flag for a person to look at, and queue a fresh test.

Here is both, on a simulated attribute whose lift holds at +0.20 for fifteen weeks and then slides to -0.15:

```python
# One attribute, one category, 30 weeks. The lift holds, then fades and flips.
weeks = 30
true_lift = np.interp(np.arange(weeks), [0, 14, 29], [0.20, 0.20, -0.15])
drift = np.random.default_rng(3)
n_week = 4000                                      # visitors per side per week
base = -2.9
k_with = drift.binomial(n_week, sigmoid(base + true_lift))
k_without = drift.binomial(n_week, sigmoid(base), size=weeks)

def lift_and_se(a1, a0, n_eff):
    """Log-odds lift of 'with' over 'without', and its standard error."""
    lift = np.log((a1 + .5) / (n_eff - a1 + .5)) - np.log((a0 + .5) / (n_eff - a0 + .5))
    se = np.sqrt(1 / (a1 + .5) + 1 / (n_eff - a1 + .5) + 1 / (a0 + .5) + 1 / (n_eff - a0 + .5))
    return lift, se

def belief(t, half_life=None):
    """Lift estimate at week t. With a half-life, older weeks count less."""
    age = t - np.arange(t + 1)
    w = 0.5 ** (age / half_life) if half_life else np.ones(t + 1)
    return lift_and_se((w * k_with[:t + 1]).sum(), (w * k_without[:t + 1]).sum(),
                       (w * n_week).sum())

print("week  truth  remember-all  half-life-6w  alarm")
for t in range(1, weeks):
    old, old_se = belief(t - 1)                    # everything up to last week
    now, now_se = lift_and_se(k_with[t], k_without[t], n_week)   # this week alone
    z = (now - old) / np.hypot(old_se, now_se)
    if t % 3 == 0 or abs(z) > 3 or t == weeks - 1:
        print(f"{t:4d}  {true_lift[t]:+.2f}     {belief(t)[0]:+.2f}         "
              f"{belief(t, 6)[0]:+.2f}       {'z=%.1f' % z if abs(z) > 3 else ''}")
```

Output:

```
week  truth  remember-all  half-life-6w  alarm
   3  +0.20     +0.22         +0.23
   6  +0.20     +0.19         +0.18
   9  +0.20     +0.19         +0.19
  12  +0.20     +0.18         +0.17
  15  +0.18     +0.19         +0.18
  18  +0.11     +0.17         +0.14
  21  +0.04     +0.16         +0.13
  24  -0.03     +0.14         +0.09
  26  -0.08     +0.12         +0.05       z=-3.8
  27  -0.10     +0.11         +0.01       z=-4.4
  29  -0.15     +0.10         +0.01
```

By week 29 the attribute hurts (-0.15) and remember-everything still says +0.10, averaging over fifteen good weeks. The six-week half-life lags less (+0.01). The alarm fires at week 26, and that is when a person should look: a real shift, a site change, a tagging bug, or a seasonal swing. Decay tracks slow change; alarms catch fast change but need a human.

Pick the half-life by the same backtest, scoring out-of-sample log-likelihood, and expect it to differ by dimension: lighting moves with the season, "a full-length crop shows fit" may hold for years. And seasonality is not drift: an effect strong every winter will alarm twice a year forever. With a year of history, model season as an interaction. Forgetting is for things that do not come back.

## Failure modes

**Unearned exchangeability.** Pooling outerwear with fragrance is borrowing confusion, not strength. Let the hierarchy encode sensible groups.

**Correlated attributes.** If every outdoor picture is also warm, the model cannot split the credit. Fix it upstream: generate some cool outdoor and warm studio pictures on purpose. Making pictures at loop speed means making the combinations the analysis needs, a little factorial design a shoot day never allowed.

**Learning from your own exploitation.** Model says warm wins, routine makes only warm, model never sees cool start winning. Reserve an exploration slice in every batch (ten to twenty percent, illustrative; backtest yours).

**Double dipping.** Building a test's prior from its own data looks brilliant in backtests and does nothing live. Fit only on data from before each test.

**Tag noise.** A tag wrong 20% of the time drags its effect toward zero (measurement-error attenuation). Learn from trusted tags.

**Mixing metrics.** Marketplace tile clicks are not product-page add-to-carts. Pool within one metric and surface.

**Forgetting records.** Decay applies to beliefs, never to raw exposures and outcomes. Keep those forever for the better model you will write next year.

## Where this sits in the loop

Put together, one cycle looks like this:

| Step | Where | What the model does |
|---|---|---|
| Brief | The Warehouse | reads current beliefs for the category, surface, device |
| Generate | Sloosh | spends most concepts where beliefs are good, a fixed slice where they are uncertain, designs in some contrast |
| QC | two AI layers + a human | nothing new; failures are logged, not learned from as outcomes |
| Screen | cheap surfaces | adds a noisy signal per concept |
| Validate | product page, bandit or A/B | tests variations against the control from capped priors, decides on live shoppers |
| Learn | The Warehouse | refits the hierarchy, updates beliefs with decay, checks drift alarms |

Production compounds the same way: our SHEIN work needs 88% fewer attempts to reach a usable image than a year ago, largely by remembering what failed, by recipe and category. The conversion side has far less data per SKU, which is exactly why it needs pooling.

## What we'd do on Monday

- [ ] Pull every past picture test you have, even messy ones, into one table: test, SKU, category, arm, visitors, conversions.
- [ ] Run the empirical Bayes block on it. Look at how much the prior is "worth" in visitors. If it is large compared to your typical arm, your past arms carried more noise than signal, and shrinkage will change your leaderboard a lot.
- [ ] Re-rank your past winners with shrunk rates. Note which ones drop. Those are your likely winner's-curse cases.
- [ ] Tag the hero picture of every arm with five to ten attributes. Human-confirm the tags for anything you plan to learn from.
- [ ] Fit the hierarchical model. Check which attributes have standard errors small enough to act on. Expect few at first.
- [ ] Next batch of concepts: deliberately include contrast (attributes that usually go together, split apart) and a fixed exploration slice.
- [ ] Seed the next test's priors from the model with a cap. Start at 100 to 150 pseudo-visitors (illustrative) and backtest before raising it.
- [ ] Pick a half-life per attribute dimension by backtest, and set a weekly drift alarm that pages a person, not a pipeline.
- [ ] Keep the raw data forever. Let only the beliefs forget.

One parka will never have the traffic to teach you much. The catalog does. The maths above lets every test lend a little of what it learned to every other, honestly weighted, so the three hundredth picture is a better guess than the first.
