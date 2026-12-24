import numpy as np, pytest
from petfinder.evaluate import chosen, raised, compare


def test_perfect_ranking_and_contact_everyone():
    g = np.array([0, 10, 0, 30.])
    assert raised(g, g, .25) == 7500
    assert raised(g, g, 1, cost=1) == raised(-g, g, 1, cost=1) == 9000


def test_ties_do_not_leak_row_order():
    g = np.r_[np.ones(500), np.zeros(500)]  # givers listed first
    got = [raised(np.zeros(1000), g, .1, seed=s) for s in range(50)]
    assert abs(np.mean(got) - 50) < 4


def test_noise_is_rarely_accepted_and_real_gain_is():
    hits = 0
    for s in range(60):
        r = np.random.default_rng(s)
        g = np.where(r.random(3000) < .05, 15., 0)
        hits += compare(r.random(3000), r.random(3000), g, .2, boots=300, seed=s)["accept"]
    assert hits <= 6
    assert compare(g + r.random(3000), r.random(3000), g, .2)["accept"]


def test_interval_width_matches_theory():
    r = np.random.default_rng(1); n = 5000
    g = np.where(r.random(n) < .05, r.lognormal(2.7, .5, n), 0)
    a, b = r.random(n), r.random(n)
    d = g * (chosen(a, .2).astype(float) - chosen(b, .2))
    c = compare(a, b, g, .2, boots=3000)
    assert (c["hi"] - c["lo"]) == pytest.approx(2 * 1.96 * 1000 * d.std() / n ** .5, rel=.08)


@pytest.mark.parametrize("bad", [([1.], [1., 2.]), ([np.nan], [1.]), ([], [])])
def test_bad_input(bad):
    with pytest.raises(ValueError):
        raised(*bad, .5)
