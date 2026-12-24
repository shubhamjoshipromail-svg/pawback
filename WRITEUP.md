# PawBack: bring past donors back

*Draft write-up for the PetFinder.my AI Fur Good hackathon.*

## The problem

Animal shelters and independent rescuers already know people who care: everyone who gave before. But the list is often a spreadsheet, or a chat history, and the person who would write to them is also feeding forty cats. So past donors hear nothing, or everyone gets the same message.

PawBack answers one question: **if you can write to only ten people this week, which ten?**

## What it does

A rescuer opens a web page and adds a list of past gifts with a name, date and amount. PawBack then:

1. **Puts people in order** and says why in plain words: "Usually gives RM100, last gave 7 months ago."
2. **Drafts a personal message** in English or Malay about one animal that needs help. The rescuer edits it and sends it from their own WhatsApp.
3. **Protects goodwill.** People who asked us to stop are never suggested. People who gave or were contacted recently are left to rest. The suggested amount is what the person usually gives, never a push for more.
4. **Says thank you.** Everyone who gave in the last 60 days is listed for a message with news and no request, plus a picture to share that shows no donor details.
5. **Replays your own past.** It hides the last six months of your list, ranks on what came before, and shows what each ranking's top people went on to give. If a simple spreadsheet sort does better for you, it says so.
6. **Checks itself.** The next gift file is matched to earlier lists, so the shelter sees what came back without typing anything in.

The gift list never leaves the device. The page blocks its own network access, so there is no server that could leak it.

## The data science

**Real donors, not invented ones.** We did not want to train on made-up gifts. We used the KDD Cup 1998 data: 191,779 past donors to a US charity who were all sent a letter in June 1997, with what each one gave. Because everybody was asked, we know what any chosen group gave.

**Only facts a shelter has.** The file has 481 columns. We use six that come from a plain gift list: time since the last and first gift, number of gifts, and the last, average and largest amount.

**Method.** One small model estimates the chance of a gift, another the likely amount, and we rank by the two multiplied. We chose between this and boosted trees on 95,412 donors. The trees looked slightly better, but not by more than chance, so we kept the simpler model. We then tested it once on 96,367 donors kept aside.

| Share written to | Random | Simple ranking* | PawBack | Gain over simple ranking (95% interval) |
|---|---|---|---|---|
| 10% | $76 | $131 | $149 | +$18 (5 to 30) |
| **20% (main test)** | $161 | $223 | $238 | **+$15 (3 to 28)** |
| 30% | $234 | $302 | $318 | +$16 (1 to 30) |

*Money given per 1,000 donors on file. \*By how recently, how often and how much people gave.*

That is about 7% more than the simple ranking, and likely between 1% and 12%. As a check that we read the data correctly, writing to everyone nets $10,560, the published figure.

**Where it falls short.** We looked for failures, and found ones that matter:

- The gain comes from **larger gifts, not more givers**. In cross-validation, 4.8% of our top fifth gave, against 6.0% for the simple ranking.
- With gifts capped at $20, the simple ranking wins. A shelter whose donors all give similar amounts may see no benefit.
- People who give small amounts are rarely picked. That is one reason the thank-you list includes everyone who gave recently.
- Writing to everyone still raises the most. PawBack helps when time is short.

**What we cannot claim.** Letters in 1997 are not WhatsApp in Malaysia, and 96% of these donors had not given for a year or more. Some gifts would have come without a letter. This data cannot test the amount suggested, the wording, the choice of animal, or whether thanks bring people back.

**Which animal?** We also tested the popular idea of predicting which pets wait over 100 days, on PetFinder's own 14,993 listings. Across all pets our models beat "oldest first" (AUC 0.71 to 0.73 against 0.64). But a rescuer chooses among their own animals, and there neither was clearly better (0.69 to 0.71 against 0.68; both intervals include zero). So we left that choice to the person who knows the animals.

## How PetFinder could prove it

We built the test into the product. A shelter can let PawBack choose 1 in 5 people at random. They are not marked, so everyone gets the same care. After 30 days the page compares what the two groups gave.

One shelter is too small to learn from. In simulations with the 1998 donors, 300 messages would show a gain over random choice about 37% of the time, 1,000 about 75%, and 2,500 about 95%. At ten messages a week, one shelter would need almost five years. **Two hundred and fifty shelters would need one week**, plus the 30-day wait.

Shelters can export totals holding only counts and amounts. PetFinder combines them on the same page. It gives no verdict before 2,500 people, so nobody celebrates early noise. Few organisations reach enough shelters to run this. PetFinder does.

## Cost to run

The ranking is a few numbers in a web page, so it runs on the visitor's own device. There is no server, database or AI service to pay for.

| For 1,000 active shelter users a month | |
|---|---|
| Page size, compressed | about 22 KB |
| Data served at 20 visits each | about 0.4 GB |
| Free hosting allowance | 100 GB a month (GitHub Pages, soft limit); static files are free and unlimited on Cloudflare Pages |
| **Hosting and AI cost** | **RM0** |

Against funds raised, *as an illustration only*: ten messages a week each is about 43,000 a month. Assume an average gift of RM30 and a bank transfer fee of RM1.35.

| If this share gives | Raised | Transfer fees | Reaches rescuers |
|---|---|---|---|
| 1% | RM13,000 | RM585 | RM12,415 |
| 3% | RM39,000 | RM1,755 | RM37,245 |
| 5% | RM65,000 | RM2,925 | RM62,075 |

Some of these people would have given anyway; the random group is how to find out how many.

## Who pays, and how money reaches rescuers

Donors pay. The shelter's message would carry the shelter's own payment link, so money goes to its account and PawBack never holds it. PawBack is free for shelters because it costs nothing to host.

**Simulated in this demo:** all animals, donors and payments. The giving page moves no money. The fee is an assumption based on a published Malaysian bank transfer price of RM1.25 plus 8% tax.

## What comes next

1. Run the built-in test with volunteer shelters.
2. Refit the model on Malaysian gifts, if donors agree.
3. Connect to PetFinder's own donor records, so shelters need no file at all.

## Links and credits

- [Live demo](https://shubhamjoshipromail-svg.github.io/pawback/). [Code](https://github.com/shubhamjoshipromail-svg/pawback). Notebook and video: to follow.
- Data: Parsa, I. and Howes, K. (1998). KDD Cup 1998 Data. UCI KDD Archive, doi 10.24432/C5401H, listed CC BY 4.0.
- Hosting limits: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Cloudflare Pages](https://developers.cloudflare.com/pages/functions/pricing/). Transfer fee: [Billplz blog, December 2026](https://main.billplz.com/blog/insights/billplz-vs-hitpay-malaysia).
- AI tools helped write the code and this text.
