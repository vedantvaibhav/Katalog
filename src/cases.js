// The case studies: a row each on the Work page, and a page each of their own (#/work/shein).
//
// The facts and numbers are from the case studies on shopos.ai/casestudy; the words are ours.
// Each has:
//   slug, name, image (in public/work/), alt
//   pos:   where the picture is held when a frame crops it, as an object-position: the face, the product
//   stat:  the one number under the name on the Work page
//   title: the line under the name on its own page
//   intro: two sentences, on the Work page and at the top of its own page
//   tags:  what the work was
//   facts: [label, value] pairs, a row under the heading on its own page
//   stats: [number, what it counts], up to four
//   challenge, did ([name, line] pairs), result: the three parts of its own page

export const CASES = [
    {
        slug: 'shein',
        pos: '50% 18%',
        name: 'SHEIN',
        image: 'work/shein.jpg',
        alt: 'A model in an orange tee and white headphones, in a red-to-orange studio',
        stat: '5,000+ SKUs a month',
        title: '5,000+ SKUs catalogued a month, without a studio day.',
        intro: 'New styles land on SHEIN every week, not every season. We catalogue more than 5,000 SKUs a month to keep up, five images each, and not one of them is a template.',
        tags: ['Catalog'],
        facts: [['Category', 'Fast fashion'], ['Engagement', 'Catalog, at volume'], ['Images', 'Five per SKU'], ['Shoot days', 'None']],
        stats: [['5,000+', 'SKUs catalogued a month'], ['5', 'images for every SKU, none reused'], ['88%', 'fewer attempts to reach a usable image than a year ago'], ['50%', 'faster from new style to live']],
        challenge: 'At SHEIN\'s pace the trouble is volume, sameness and surprise all at once. Every SKU needs five pictures of its own, a studio needs more people and more days for every new style, and the number of styles can jump in a month.',
        did: [
            ['Studio in, catalog out', 'Every SKU that comes in gets five images of its own, to SHEIN\'s website standard.'],
            ['A real place, not a backdrop', 'Plain studio shots become real settings, with natural poses and styling to match the place.'],
            ['The garment stays exact', 'The fabric, the fit and the model\'s face are kept exactly, in every one of the five.'],
            ['Never the same twice', 'The setting changes from SKU to SKU, so a page of products never blurs together.']
        ],
        result: 'The catalog keeps pace with the drops: more than 5,000 SKUs a month, live in half the time, with no shoot calendar to wait on.'
    },
    {
        slug: 'celio',
        pos: '50% 10%',
        name: 'Celio',
        image: 'work/celio.jpg',
        alt: 'The Celio campaign: six women in denim and grey against a black wall with an orange glow',
        stat: 'India and Europe',
        title: 'Catalog, marketplace, social and 3D films, from one team.',
        intro: 'Celio, the French men\'s fashion label, needed to move faster in India without losing its look. We took over the whole chain: catalog, marketplace pages, social, campaigns and 3D film.',
        tags: ['Catalog', 'Social', '3D film'],
        facts: [['Category', 'Men\'s fashion'], ['Markets', 'India and Europe'], ['Engagement', 'Catalog and marketing'], ['Channels', 'Seven']],
        stats: [['7', 'kinds of work, from catalog to anamorphic film'], ['1', 'team, in place of a string of vendors'], ['2', 'markets: India and Europe']],
        challenge: 'A French label selling in India needs pictures that carry its heritage and still feel local. Shoots spread across many vendors meant weeks of delay, a high cost for every picture and slow rounds of feedback.',
        did: [
            ['Catalog', 'Product photos with the same light, framing and finish across the range.'],
            ['Marketplace pages', 'Lifestyle pictures made for how people shop on Amazon and Flipkart.'],
            ['Social', 'Creatives cut for each channel, so the feed holds together.'],
            ['3D and anamorphic film', '3D product films and anamorphic pieces for screens in and out of store, at a fraction of the usual cost.']
        ],
        result: 'Faster production, a more consistent brand, and campaigns made to be measured, all from one pipeline.'
    },
    {
        slug: 'van-heusen',
        pos: '50% 54%',
        name: 'Van Heusen',
        image: 'work/van-heusen.jpg',
        alt: 'Van Heusen Innerwear: boxers on a line against a blue sky',
        stat: '10,000 retailers',
        title: 'Three shoot days became 10,000 retailer ads.',
        intro: 'Van Heusen Innerwear sells through thousands of local shops that can\'t make ads of their own. We gave every one a festive film, poster and voice call in its own name, town and language.',
        tags: ['Personalisation', 'Film'],
        facts: [['Category', 'Innerwear, retail'], ['Festivals', 'Onam, Durga Puja, Diwali'], ['Languages', 'Three'], ['Shoot days', 'Three']],
        stats: [['10,000', 'shops, each with ads in its own name'], ['50,000', 'assets, five a shop, none the same'], ['3', 'shoot days, one a festival'], ['2.9–7.9M', 'impressions expected across three festivals']],
        challenge: 'Festive marketing usually means one brand film, extra margin and paid media. Across 10,000 shops and three languages, that leaves the voice people trust most, their own shopkeeper, saying nothing.',
        did: [
            ['One film a festival', 'One master film for each of Onam, Durga Puja and Diwali, shot once.'],
            ['Every shop by name', 'The shop\'s own name, spoken in the actor\'s own voice, in a natural pause.'],
            ['Their town, their language', 'The retailer\'s real town and language in place of a generic one.'],
            ['Five pieces a shop', 'A film, a poster and a voice call, ready to share on WhatsApp and with regulars.']
        ],
        result: 'Every shop sent its customers a festive greeting from itself, not an ad from a brand, and the brand kept the relationship.'
    },
    {
        slug: 'derby',
        pos: '50% 6%',
        name: 'Derby Jeans',
        image: 'work/derby.jpg',
        alt: 'Derby Jeans: wide vintage denim and a suede jacket in a red-to-orange studio',
        stat: '114% better ROAS',
        title: 'Two studio shoots a month, replaced.',
        intro: 'Derby Jeans Community was growing faster than its shoots could keep up with. We replaced the shoot calendar with AI production and built their AI search presence alongside it.',
        tags: ['Catalog', 'Film', 'AI search'],
        facts: [['Category', 'Menswear, D2C'], ['Region', 'India'], ['Output', '2,000+ images, 30 films'], ['Cycle', '10 days, from 14']],
        stats: [['114%', 'better return on ad spend'], ['40%', 'lower content costs'], ['2,000+', 'images and 30 launch films'], ['#1', 'of nine rivals in AI search']],
        challenge: 'Derby ran two studio shoots a month with two vendors and still fell behind. A shoot took two weeks from brief to post, creatives aged before they ran, and the brand did not appear in AI search at all.',
        did: [
            ['No more shoot calendar', 'Over 2,000 images and 30 collection films, with no studio booked.'],
            ['Six steps become four', 'Brief, generate, approve, publish: booking and shooting are gone.'],
            ['One garment, many scenes', 'The same SKU in as many settings as a campaign needs.'],
            ['Found by AI', 'Derby is now cited on ChatGPT, Perplexity and Google AI.']
        ],
        result: 'Better ads for less: 114% better return on ad spend, 40% lower content costs, and first place among nine rivals in AI search.'
    },
    {
        slug: 'ethnic-wear',
        pos: '50% 12%',
        name: 'Ethnic wear',
        image: 'work/ethnic-wear.jpg',
        alt: 'Two men in festive ethnic wear in a deep red room, a basket of marigolds at their feet',
        stat: '17 of 18 prompts',
        title: '17 of 18 AI buyer prompts won in 90 days.',
        intro: 'A 12-year-old Bengaluru label for men\'s ethnic wear ranked well on Google, yet AI engines never mentioned it. In three months it became the answer they give.',
        tags: ['AI search'],
        facts: [['Category', 'Men\'s ethnic wear'], ['City', 'Bengaluru'], ['Age', '12 years'], ['Engagement', 'Three months']],
        stats: [['17/18', 'buyer prompts that name the brand, from 0'], ['6/6', 'rival prompts won back'], ['104 → 67', 'gaps left to close'], ['1 → 14', 'prompts answered on Perplexity']],
        challenge: 'The brand had 140,000 Instagram followers and strong SEO. When shoppers asked an AI about men\'s ethnic wear, it did not appear once, and a younger rival answered six of the eight top questions.',
        did: [
            ['Month one: the groundwork', '18 buyer questions tested across four AI engines; schema and sitemap fixed. 7 of 18 by the end.'],
            ['Month two: taking ground', '18 new articles and community posts. 13 of 18, with four rival prompts won back.'],
            ['Month three: the leader', '19 more articles and guides, and citations from niche authorities. 17 of 18.']
        ],
        result: 'From invisible to the category\'s default answer in 90 days, on Perplexity, Claude, ChatGPT and Gemini.'
    },
    {
        slug: 'sneakers',
        pos: '50% 58%',
        name: 'Sneakers',
        image: 'work/sneakers.jpg',
        alt: 'A runner\'s black and orange shoe landing on a wet night street, throwing up an orange splash',
        stat: '19 of 20 prompts',
        title: '19 of 20 AI buyer prompts won in three months.',
        intro: 'A Mumbai performance sneaker brand had press in Mint and the Economic Times, and one AI citation. Three months later it answers 19 of 20 buyer questions.',
        tags: ['AI search'],
        facts: [['Category', 'Performance sneakers'], ['City', 'Mumbai'], ['Press', '40+ mentions'], ['Engagement', 'Three months']],
        stats: [['19/20', 'buyer prompts that name the brand, from 1'], ['12/12', 'rival prompts won back'], ['87 → 52', 'gaps left to close'], ['0 → 16', 'prompts answered on Perplexity']],
        challenge: 'Backlinks from big publications help on Google; AI engines want specific answers on the brand\'s own site. A rival with weaker SEO owned 12 of the 20 questions shoppers ask.',
        did: [
            ['Month one: the groundwork', '20 buyer questions tested across four engines, three rivals scored. 9 of 20.'],
            ['Month two: taking ground', '22 new articles and sneaker community posts. 15 of 20, nine rival prompts won back.'],
            ['Month three: the leader', '22 more articles and guides, three niche citations. 19 of 20.']
        ],
        result: 'Near-total coverage of the category in 90 days, and every one of the rival\'s 12 prompts now names this brand too.'
    },
    {
        slug: 'crafeed',
        pos: '50% 45%',
        name: 'Crafeed',
        image: 'work/crafeed.jpg',
        alt: 'Consumer products on orange plinths beside phones showing their ads, in a red-to-orange studio',
        stat: '5.2 average ROAS',
        title: 'The creative behind a 120-brand performance studio.',
        intro: 'Crafeed runs paid media for more than 120 brands, from oral care to coffee. We make the creative its campaigns test and scale.',
        tags: ['Performance creative'],
        facts: [['Category', 'Performance marketing'], ['Clients', '120+ brands'], ['Ad spend', '30M+'], ['Channels', 'Social, search, marketplaces']],
        stats: [['120+', 'brands on its books'], ['30M+', 'in ad spend handled'], ['5.2', 'average return on ad spend'], ['35x', 'average campaign scale-up']],
        challenge: 'A studio scaling campaigns 35 times over needs creative at the same pace: new concepts every week, cut for every placement, replaced before they wear out.',
        did: [
            ['Cosmix', 'A plant protein launch: 43% lower cost per acquisition.'],
            ['Perfora', 'A flosser sold to past toothbrush buyers: 37% better ROAS, 14% lower acquisition cost.'],
            ['Sleepy Owl', 'Coffee gift kits: 41% higher order value, 23% more orders.']
        ],
        result: 'Creative that keeps up with the media plan, across 120 brands and 30M in spend, at a 5.2 average return.'
    }
];

export const bySlug = (slug) => CASES.find(c => c.slug === slug);
