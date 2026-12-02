---
title: "How AI changes A/B testing (and what it doesn't)"
dek: "AI can suggest the test, build the variants in minutes and read the results while they run. It still can't tell you what's worth learning, or what your brand would never do."
slug: how-ai-changes-ab-testing
emotion: Surprise
order: 13
cover: ""
readMinutes: 10
series: "The CRO loop"
---

There are two stories going round about AI and testing.

The first says AI will do it all. Point it at your store, go to lunch, come back to a higher conversion rate. Nobody needs to think any more.

The second says it's all hype. Testing is about statistics and patience, and no clever model changes the maths.

Both are wrong, and in an interesting way. AI changes almost every step of an A/B test, sometimes by a factor of a hundred. And the bits it doesn't change turn out to be the bits that mattered most all along.

Here's the honest version: what moves, what stays, and the slightly awkward new problem of measuring anything at all when the old tracking is gone.

## What a test used to cost

A quick reminder of the old shape. Someone has an idea. A designer draws it. A developer builds it. Someone checks it works. Traffic is split fifty-fifty between the control and the variation. Everyone waits. Someone reads the result. Repeat.

The expensive parts were the drawing and the building. Weeks, usually. The waiting was expensive too, but in a different way: you couldn't speed up shoppers.

AI hits the expensive parts first. Let's go step by step.

## Change one: AI suggests the tests

Give a model your analytics, your session recordings, your reviews and your support tickets, and it will hand you a list of test ideas. Good ones, often. It's tireless at spotting patterns: "people who zoom on image three are twice as likely to buy", "half your return reasons mention colour", "mobile shoppers bounce at the size chart".

That's genuinely useful. A person reading a thousand reviews gets bored around review forty. A model doesn't.

What it gives you, though, is candidates. Not decisions. A model can tell you that zooming on image three correlates with buying. It can't tell you whether that's because image three is persuasive or because serious buyers zoom on everything. That still needs someone to think.

> AI is brilliant at finding the question. It's less good at knowing which question is worth a month of your traffic.

## Change two: variants in minutes, not weeks

This is the big one, and for pictures it's bigger still.

A page variant used to need design and code. Now a lot of page changes can be drafted, built and checked in an afternoon. Useful. But pictures are where the change is wildest. In the old world, a new product image meant a shoot. In a loop, it means a prompt, a check and a few minutes.

So the number of variants you can make stops being the limit. You could make a thousand. That's a lovely problem, and also a trap, because a thousand variants doesn't mean a thousand tests. Traffic is still traffic. We'll come back to that.

:::stat 50% | faster from new style to live for SHEIN
:::stat 40% | lower content costs for Derby

What matters for testing is not just speed. It's control. A good variant changes one thing and keeps everything else exact. If you're testing warm light against cool light, the product, the pose, the crop and the setting must stay put. Sloosh holds the product exact on purpose, and two AI QC layers and a person check that nothing drifted. Without that, a fast variant is just a fast mess.

## Change three: smarter splits

The classic test splits traffic evenly and waits. That's fair, and it's wasteful. If version D is clearly behind after two days, why keep showing it to a quarter of your visitors for three more weeks?

Smarter splits fix this. The idea is simple: start even, then keep shifting traffic towards whatever is doing better, while still giving the others a little, just in case they're late bloomers. People call these bandits, after slot machines: you keep pulling the arms that pay out, and test the others now and then.

Bandits are great when:

- You have lots of variants and want to find the good ones fast.
- The cost of showing a loser is real, like paid impressions.
- You care more about earning during the test than about a perfectly clean answer.

They're less great when you need a precise, trustworthy number at the end, like "this new gallery lifts revenue per visitor by this much". For that, the old even split is still your friend.

So in the CRO loop, our conversion rate optimisation (CRO) for pictures, you use both. Bandits up front, to screen hundreds of image variations in cheap places like ads and marketplace tiles. Classic tests at the end, on the product page, to prove the finalists against the control.

AI also helps reading the results while they run. It can flag a test that's been skewed by a sale, a holiday, or a bot swarm. It can split results by device or traffic source without someone building a dashboard first. It can warn you that the "winner" is winning only on Tuesdays. All handy. None of it replaces deciding.

## Change four: testing the AI itself

Here's the surprise most teams don't see coming. Once AI is making things for your store, the AI becomes something you need to test too.

Say a model writes product descriptions. Is its version better than your team's? Test it. Say it picks which image goes first for each visitor. Does that beat a simple fixed order? Test it. Say a recommendation widget decides what to show next. Is it actually lifting order value, or just moving clicks around?

Treat every AI-driven feature like a variant, not a law of nature. Some will win. Some will lose quietly while looking very clever. The only way to know is the same way you know anything else here: hold some traffic back and compare.

For imagery we go one step further. We test the generator's own choices. If a loop tends to favour certain light or poses, we check whether those habits are winning with shoppers or just winning with the loop. The Warehouse keeps both: what was made, and what worked. When those two lists drift apart, the loop is retrained towards the second.

:::loop Testing the tester
The loop makes concepts in Sloosh and records every choice it made: light, setting, pose, crop, grade. The Warehouse matches those choices to results. When the loop's favourite moves stop winning with real shoppers, it notices, holds back a slice of traffic for its old habits as a control, and makes the next batch towards what people actually chose. Two AI QC layers and a person still check every frame before anything runs.
:::

## What doesn't change: the hypothesis

Now the other half. The things that stay human.

First, the hypothesis. A test is a question. "Does this new image beat the control?" is a narrow question, because when it does win you've learned exactly one thing about one image. "Does showing the product in use lower returns for our homeware?" is a strong question, because the answer applies to products you haven't made yet.

A model can propose a hundred hypotheses. Choosing the one that matters for your brand right now, this season, given what you're trying to grow? That's a judgement. It depends on things that aren't in your analytics: where the business is heading, what you're launching next, what you're willing to become.

> AI makes a thousand answers cheap. The question is still yours.

## What doesn't change: taste

Second, taste. Some variants win and you shouldn't ship them.

A test can tell you that a loud, cluttered hero image with a giant discount badge earns more clicks this week. It can't tell you what it does to your brand over the next two years. Some pictures win fast and cost slowly. They teach shoppers to wait for sales. They make you look like everyone else in the category.

Someone has to look at a winning variant and say "yes, and it's us" or "it wins, but it's not us". That's not anti-data. It's knowing what the data can see and what it can't. Tests measure the next few weeks. Brands live for decades.

This is why every loop we run has a person in the check, not just two AI layers. The AI layers catch errors: a wrong colour, a drifted seam. The person catches the other thing: a picture that's correct and still wrong.

## What doesn't change: the brand

Third, the brand itself. AI can match a style. It can't decide one.

The light your brand uses, the kind of places it shows up in, the people it shows, the things it would never do: those are choices. Once made, a loop can keep them beautifully, across thousands of SKUs. But they have to be made by someone, written down, and held. The fastest way to look like nobody is to let a model choose your look by averaging everyone else's.

## What doesn't change: significance

Fourth, and least glamorous: the maths of being sure.

You can make variants faster. You can split traffic smarter. You cannot make a small difference look certain on a small number of visitors. If two versions convert at nearly the same rate, it takes a lot of people to tell them apart. That's not a software limit. That's arithmetic.

So the old rules hold. Decide what you're measuring before you start. Decide how long you'll run. Don't peek and stop the moment your favourite is ahead. Don't test 300 things on one page and celebrate whichever came top by luck. Count revenue, not just clicks.

AI helps you respect these rules. It doesn't let you skip them.

## The awkward bit: measuring without third-party cookies

Here's a change that isn't about AI at all, but lands at the same time. The old way of tracking people across sites is going away. Browsers block it. Laws restrict it. Shoppers decline it. And they're right to.

A lot of testing quietly relied on that tracking. Who saw which version, where they went, whether they came back and bought. Take it away and some tests go blurry.

The good news: A/B testing on your own site never really needed it. Here's what a privacy-first setup looks like, in plain words.

**First-party data.** What happens on your own site, with your own customers, is yours to measure, with their consent. Which variant someone saw, whether they added to cart, whether they bought, whether they returned it. That's all first-party. Build your tests on it.

**Assignment you control.** Decide which version a visitor sees on your side, and remember it with your own first-party identifier. No outside tracker needed. A visitor sees the same version next time, and you know which one they saw when they buy.

**Server-side measurement.** Send the important events (variant shown, add-to-cart, purchase, return) from your own server, not just from scripts in the browser. Browser scripts get blocked, slowed or lost. Your server knows when an order happened. Tie the order to the variant there and your numbers get steadier.

**Consent, done properly.** Ask clearly. Respect the answer. For people who say no, you can still count anonymous totals (how many saw A, how many orders came from A) without following anyone around. Your tests get slightly less detail and a lot more honesty.

**Lean on the metrics you own.** Revenue per visitor, conversion rate and return rate all live in your own records. They don't need anyone else's cookie.

For image tests in places you don't own, like ad platforms and marketplaces, use what those platforms report about their own placements, and don't try to stitch individuals across them. That's the screening layer anyway. The proof happens on your own pages, with your own data.

> The tests that matter most were always on your own site. They never needed someone else's cookie.

## So what's the new shape?

Put it together and an AI-era test loop looks like this.

AI reads everything and proposes questions. People choose the few worth asking. A loop makes the variants, many of them, with the product exact and the brand held. Cheap placements and smart splits screen the field. Classic tests on your own pages prove the finalists against the control, with first-party, consented, server-side measurement. A person looks at the winner and says "yes, that's us". The result is remembered in attributes, so the next round starts smarter. And the AI's own choices get tested too.

Faster everywhere it can be. Careful everywhere it must be.

:::stat 114% | better ROAS for Derby, with a shoot calendar replaced by AI production

## What to test next

- **Let AI find questions, you pick one.** Feed a month of reviews and support tickets to a model. Ask for twenty test ideas. Choose the one whose answer would change what you make next season.
- **Run a bandit, then a proper test.** Screen ten hero images as ad creative with traffic shifting to winners. Take the top two to your product page and test them against the current hero, the control, in an even split.
- **Hold out against your AI.** Wherever an AI picks or writes something on your site, keep a small slice of visitors on the simple version and compare.
- **Move one event server-side.** Start with "order placed, with variant". Check that your test numbers get steadier.
- **Write your no-list.** Three things your brand will never show, however well they test. Give it to whoever runs the loop.
- **Track returns per variant.** The cheapest proof that a winning picture is an honest one.

Want a factory where AI does the heavy lifting and people keep the taste? See the [CRO loop](/loop), or start with the free [audit](/audit).
