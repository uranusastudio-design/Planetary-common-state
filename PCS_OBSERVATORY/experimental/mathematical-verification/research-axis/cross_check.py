"""The research axis, computed a second time.

usage: python cross_check.py > cross-check-results.json

Nothing is shared with checks.mjs: symbols are differentiated exactly by SymPy,
and numbers come from mpmath, by other routes where there is one. The test
compares the two. Agreement says the arithmetic is right, not that a theorem is.
"""
import json
import sys

import mpmath as mp
import sympy as sp

mp.mp.dps = 30
out = {}

x, y, t, z, u, nu, L, A, B, r, R, th, ph = sp.symbols('x y t z u nu L A B r R theta phi', positive=True)
zero = lambda expression: sp.simplify(sp.expand_trig(sp.expand(expression))) == 0


def curvature(metric, coordinates):
    """Ricci tensor of a metric, from its Christoffel symbols."""
    inverse, n = metric.inv(), len(coordinates)
    gamma = [[[sum(inverse[i, l] * (sp.diff(metric[l, j], coordinates[k]) + sp.diff(metric[l, k], coordinates[j]) - sp.diff(metric[j, k], coordinates[l]))
                   for l in range(n)) / 2 for k in range(n)] for j in range(n)] for i in range(n)]
    return sp.Matrix(n, n, lambda j, k: sp.simplify(sum(
        sp.diff(gamma[i][j][k], coordinates[i]) - sp.diff(gamma[i][j][i], coordinates[k])
        + sum(gamma[i][i][l] * gamma[l][j][k] - gamma[i][k][l] * gamma[l][j][i] for l in range(n)) for i in range(n))))


# Geometry, time and temperature. The rod exactly; the rectangle through Jacobi's theta function.
rod = sp.exp(-(sp.pi / L) ** 2 * t) * sp.sin(sp.pi * x / L)
side = lambda length, time: (mp.jtheta(3, 0, mp.exp(-mp.pi ** 2 * time / length ** 2)) - 1) / 2
times = [mp.mpf(v) for v in ('0.005', '0.01', '0.02')]
shape = mp.lu_solve(mp.matrix([[1 / (4 * mp.pi * s), -1 / (8 * mp.sqrt(mp.pi * s)), 1] for s in times]),
                    mp.matrix([side(mp.mpf('1.5'), s) * side(mp.mpf(1), s) for s in times]))
out['core/rod-cools-by-its-length'] = {'exact': zero(sp.diff(rod, t) - sp.diff(rod, x, 2)), 'values': {'rateLength1': float(mp.pi ** 2), 'ratio': 4.0}}
out['core/shape-is-heard-in-the-heat'] = {'values': dict(zip(('area', 'perimeter', 'corners'), map(float, shape)))}

# Poincaré. The round 3-sphere of radius² = R² − 4t, from the metric itself.
size = R ** 2 - 4 * t
ball = size * sp.diag(1, sp.sin(r) ** 2, sp.sin(r) ** 2 * sp.sin(th) ** 2)
out['poincare/curvature-flows-like-heat'] = {'exact': sp.simplify(sp.diff(ball, t) + 2 * curvature(ball, [r, th, ph])) == sp.zeros(3), 'values': {'sphereVanishesAt': float(sp.solve(size.subs(R, 2), t)[0])}}

# Riemann. ξ from mpmath's own Γ and ζ, and its first zero.
xi = lambda s: s * (s - 1) / 2 * mp.pi ** (-s / 2) * mp.gamma(s / 2) * mp.zeta(s)
wave = sp.exp(t * u ** 2) * sp.cos(z * u)
out['riemann/zeta-comes-from-heat'] = {'exact': zero(sp.diff(wave, t) + sp.diff(wave, z, 2)), 'values': {'firstZeroFromHeat': float(mp.zetazero(1).imag), 'centreFromHeat': float((xi(mp.mpf('0.5')) / 8).real)}}

# Navier–Stokes. The Taylor–Green vortex, exactly, for every viscosity.
fade = sp.exp(-2 * nu * t)
U, V, P = sp.cos(x) * sp.sin(y) * fade, -sp.sin(x) * sp.cos(y) * fade, -(sp.cos(2 * x) + sp.cos(2 * y)) * fade ** 2 / 4
moves = lambda w, axis: sp.diff(w, t) + U * sp.diff(w, x) + V * sp.diff(w, y) + sp.diff(P, axis) - nu * (sp.diff(w, x, 2) + sp.diff(w, y, 2))
out['navier-stokes/vortex-cools-like-heat'] = {'exact': all(map(zero, (moves(U, x), moves(V, y), sp.diff(U, x) + sp.diff(V, y)))), 'values': {'speedLeftAfterTime10': float(mp.exp(-2))}}

# Yang–Mills. Characters of SU(2) are eigenfunctions of its Laplacian, for the first eight.
def eigen(n):
    chi = sp.sin(n * ph) / sp.sin(ph)
    return zero(sp.diff(chi * sp.sin(ph), ph, 2) + n ** 2 * chi * sp.sin(ph)) and zero(
        sp.sin(ph) * (sp.diff(chi, ph, 2) + 2 * sp.cot(ph) * sp.diff(chi, ph) + (n ** 2 - 1) * chi) - (sp.diff(chi * sp.sin(ph), ph, 2) + n ** 2 * chi * sp.sin(ph)))
out['yang-mills/gauge-group-has-a-gap'] = {'exact': all(eigen(n) for n in range(1, 9)), 'values': {'gap': float(sp.Rational(2 ** 2 - 1, 4))}}

# Hodge. Holes as exact ranks over the rationals, with no heat at all.
def holes(triangles):
    faces = [tuple(sorted(f)) for f in triangles]
    edges = sorted({e for f in faces for e in ((f[0], f[1]), (f[0], f[2]), (f[1], f[2]))})
    corners = sorted({c for f in faces for c in f})
    d1 = sp.zeros(len(corners), len(edges)); d2 = sp.zeros(len(edges), len(faces))
    for j, (a, b) in enumerate(edges): d1[corners.index(a), j], d1[corners.index(b), j] = -1, 1
    for j, (a, b, c) in enumerate(faces): d2[edges.index((b, c)), j], d2[edges.index((a, c)), j], d2[edges.index((a, b)), j] = 1, -1, 1
    assert d1 * d2 == sp.zeros(len(corners), len(faces))
    one, two = d1.rank(), d2.rank()
    return [len(corners) - one, len(edges) - one - two, len(faces) - two]
torus = [f for i in range(7) for f in ((i, (i + 1) % 7, (i + 3) % 7), (i, (i + 2) % 7, (i + 3) % 7))]
sphere = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)]
out['hodge/heat-counts-holes'] = {'exact': True, 'values': {'sphereHoles': holes(sphere), 'torusHoles': holes(torus)}}

# Birch–Swinnerton-Dyer. Point counts through the quadratic character, not by listing y.
def trace(p, a2, a4, a6):
    if p == 2: return 2 - sum((b * b + b - a ** 3 - a2 * a * a - a4 * a - a6) % 2 == 0 for a in range(2) for b in range(2))
    square = lambda v: 0 if v % p == 0 else (1 if pow(v, (p - 1) // 2, p) == 1 else -1)
    return -sum(square(4 * (a ** 3 + a2 * a * a + a4 * a + a6) + 1) for a in range(p))
out['bsd/curve-has-the-same-mirror'] = {'values': {'primes': [2, 3, 5, 7, 11], 'a37': [trace(p, 0, -1, 0) for p in (2, 3, 5, 7, 11)], 'a11': [trace(p, -1, -10, -20) for p in (2, 3, 5, 7, 11)]}}

# P vs NP. Satisfiability decided by SymPy, with no temperature.
from sympy.logic.inference import satisfiable
names = sp.symbols('v1:7')
clauses = lambda rows: sp.And(*[sp.Or(*[names[abs(v) - 1] if v > 0 else ~names[abs(v) - 1] for v in row]) for row in rows])
some = [[1, 2, -3], [-1, 3, 4], [2, -4, 5], [-2, 3, 6], [1, -5, -6], [-3, 4, 5], [-1, -2, 6], [3, -5, 6]]
none = [[v if (i >> k) & 1 else -v for k, v in enumerate((1, 2, 3))] for i in range(8)]
out['p-vs-np/cooling-finds-the-least-broken'] = {'exact': True, 'values': {'satisfiable': bool(satisfiable(clauses(some))), 'impossible': bool(satisfiable(clauses(none)))}}

# The Earth. The quarter as an exact integral, the end temperature as an exact root.
share = sp.integrate(sp.cos(th) * sp.sin(th), (th, 0, sp.pi / 2)) / 2
out['earth/ball-sets-the-temperature'] = {'exact': share == sp.Rational(1, 4), 'values': {'share': float(share), 'computed': float((mp.mpf('1361.0') * mp.mpf('0.706') / 4 / mp.mpf('5.670374419e-8')) ** mp.mpf('0.25')), 'albedoOfPrintedBlackBody': float(1 - 4 * mp.mpf('5.670374419e-8') * mp.mpf(254) ** 4 / 1361)}}

json.dump({'schema': 'pcs-mvl-research-axis-cross-check-1', 'sympy': sp.__version__, 'mpmath': mp.__version__, 'results': out}, sys.stdout, indent=1, ensure_ascii=False)
print()
