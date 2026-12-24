import numpy as np, pytest
from petfinder.donors import BASELINES, ExpectedGift
from petfinder.evaluate import compare, raised
from petfinder.synth import donors


def test_model_beats_random_on_unseen_synthetic_donors():
    m = ExpectedGift().fit(*donors(seed=0)); d, g = donors(seed=1)
    assert compare(m.score(d), BASELINES["random"](d), g, .2)["accept"]


def test_probabilities_are_calibrated():
    m = ExpectedGift().fit(*donors(seed=2)); d, g = donors(seed=3); p = m.prob(d)
    for b in np.array_split(np.argsort(p), 5):
        assert abs(p[b].mean() - (g[b] > 0).mean()) < .02


def test_expected_total_is_close_to_actual():
    m = ExpectedGift().fit(*donors(seed=4)); d, g = donors(seed=5)
    assert m.score(d).sum() == pytest.approx(g.sum(), rel=.15)


def test_rejects_bad_fields():
    d, g = donors(100); d["last_gift"][0] = -1
    with pytest.raises(ValueError):
        ExpectedGift().fit(d, g)
