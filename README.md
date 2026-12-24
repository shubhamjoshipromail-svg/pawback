# PawBack

![An evening city where the lit windows are the past donors to write to first](media/cover.png)

Helps animal shelters decide which past donors to write to first when there is only time for a few.

**Demo data is made up.** No real donor, animal or payment appears in the demo.

## Try it
[Open the live demo](https://shubhamjoshi.dev/pawback/), or run it yourself: open `web/index.html` through any static web server, for example:

    python3 -m http.server 8791 --bind 127.0.0.1 --directory web

Drag the slider and the windows of the donors to start with light up. Click one to read their message.

![The list of who to write to](media/2-write.png)

Your gift list stays in your browser. The page blocks its own network access.

## What is here
- `web/`: the whole app, in plain JavaScript with no server and no libraries
- `petfinder/`: the ranking, the donor data loader and the scoring, in Python
- `notebook/`: the analysis, built from the same source files
- `run_*.py`: model choice, final check, error analysis, test size and pet waiting times
- `tests/`, `webtests/`: `python -m pytest tests` and `node --test webtests/*.test.js`

## Result
On 96,367 held-out donors to a US charity, the top fifth of our ranking gave about 7% more than a simple ranking's (95% interval 1% to 12%). The gain is larger gifts, not more givers. The letters were sent in 1997, so this is not proof for WhatsApp in Malaysia.

## Data
Not included. Donor records: KDD Cup 1998, UCI KDD Archive, doi 10.24432/C5401H. Pet listings: PetFinder.my starter data, from the Kaggle competition page. Put them in `data/petfinder/kdd98` and `data/petfinder/starter`, two folders above this one, or set `KDD98_DIR` and `STARTER_DIR` when building the notebook.

Code: MIT licence. Font: Bricolage Grotesque, SIL Open Font License (`web/font-license.txt`). The animals and the city are drawings made in code for this project. AI tools helped write the code and text.
