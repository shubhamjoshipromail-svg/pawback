import pandas as pd
from petfinder.kdd98 import fields, months


def test_dates_and_missing_first_gift():
    t = pd.DataFrame(dict(LASTDATE=[9512, 9601, 9606], FISTDATE=[8911, 0, 9701], NGIFTALL=2, LASTGIFT=5., AVGGIFT=5., MAXRAMNT=5.))
    d = fields(t)
    assert list(d["months_since_last"]) == [18, 17, 12]
    assert list(d["months_since_first"]) == [91, 17, 12]  # missing or later than last -> last
    assert months(pd.Series([9706]))[0] == 1170
