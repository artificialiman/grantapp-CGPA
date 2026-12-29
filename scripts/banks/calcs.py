"""Engineering calculations. Every answer is computed. Each wrong option is a named slip, so a wrong choice says what went wrong."""
import math


def g(x, sf=3):
    if x == 0:
        return '0'
    r = round(x, sf - 1 - math.floor(math.log10(abs(x))))
    s = f'{r:.10f}'.rstrip('0').rstrip('.')
    return s.replace('-', '−')


OUT = {}


def q(course, prompt, right, wrong, why, diff, unit='', tags='M M'):
    f = (lambda x: x if isinstance(x, str) else g(x) + (f' {unit}' if unit else ''))
    opts = [f(right)] + [f(w) for w in wrong]
    assert len(set(opts)) == 4, (prompt, opts)
    OUT.setdefault(course, []).append((prompt, opts, why, tags, diff))


S, T, M1, M2 = 'mechanics-of-solids', 'thermodynamics', 'engineering-mathematics-i', 'engineering-mathematics-ii'

for F, d in ((40, 20), (75, 25)):
    A = math.pi * d * d / 4
    q(S, f'A steel rod of diameter {d} mm carries an axial tensile load of {F} kN. Find the stress.', F * 1e3 / A, [F * 1e3 / (math.pi * d * d), F * 1e3 / (d * d), F * 1e3 / (math.pi * d)],
      f'Area = πd²/4 = {g(A)} mm². Stress = {F} 000 / {g(A)} = {g(F*1e3/A)} N/mm², which is the same as MPa. The slip πd² uses the diameter as if it were the radius.', 2, 'MPa')
for s, E in ((120, 200), (84, 70)):
    q(S, f"A bar is under a stress of {s} MPa. Young's modulus is {E} GPa. Find the strain.", s / E / 1e3, [s / E, s * E / 1e6, E / s / 1e3],
      f'Strain = stress / E = {s} × 10⁶ / ({E} × 10⁹) = {g(s/E/1e3)}. Leaving GPa and MPa unconverted gives a value 1000 times too large.', 2)
for F, L, A, E in ((30, 2, 150, 200), (18, 3, 200, 100)):
    x = F * 1e3 * L * 1e3 / (A * E * 1e3)
    q(S, f'A bar {L} m long with a cross-section of {A} mm² carries a tensile load of {F} kN. With E = {E} GPa, find its extension.', x, [x / L, x * 10, x * 2],
      f'Extension = FL/(AE) = ({F} 000 × {L*1000}) / ({A} × {E} 000) = {g(x)} mm.', 3, 'mm')
for W, L in ((20, 6), (36, 5)):
    q(S, f'A simply supported beam of span {L} m carries a point load of {W} kN at its centre. Find the greatest bending moment.', W * L / 4, [W * L / 2, W * L / 8, W * L],
      f'M = WL/4 = {W} × {L} / 4 = {g(W*L/4)} kN m at the centre. WL/8 is for a total load spread evenly, and WL is for a cantilever with an end load.', 2, 'kN m')
for w, L in ((5, 8), (12, 4)):
    q(S, f'A simply supported beam of span {L} m carries a uniformly distributed load of {w} kN/m. Find the greatest bending moment.', w * L * L / 8, [w * L * L / 2, w * L / 8, w * L * L / 4],
      f'M = wL²/8 = {w} × {L}² / 8 = {g(w*L*L/8)} kN m. The value wL²/2 is for a cantilever.', 2, 'kN m')
q(S, 'A bar 400 mm long is stretched by 0.5 mm. Its width of 40 mm falls by 0.015 mm. Find Poisson’s ratio.', (0.015 / 40) / (0.5 / 400), [0.015 / 0.5, (0.5 / 400) / (0.015 / 40), 0.015 / 40 * 100],
  'Lateral strain = 0.015/40 = 0.000375. Longitudinal strain = 0.5/400 = 0.00125. The ratio is 0.3.', 3)
q(S, 'A rectangular section is 50 mm wide and 120 mm deep. Find its second moment of area about the horizontal axis through its centre.', 7.2, [1.25, 28.8, 0.72],
  'I = bd³/12 = 50 × 120³ / 12 = 7.2 × 10⁶ mm⁴. Exchanging b and d gives 1.25 × 10⁶ mm⁴.', 3, '× 10⁶ mm⁴')
q(S, 'A steel rail is fixed so that it cannot expand. Find the stress when it warms by 30 °C. Take E = 200 GPa and coefficient of expansion 12 × 10⁻⁶ per °C.', 72, [2.4, 360, 7.2],
  'Stress = EαΔT = 200 000 × 12 × 10⁻⁶ × 30 = 72 MPa, in compression. The length does not matter.', 3, 'MPa')

for a, b in ((800, 300), (600, 290)):
    q(T, f'A heat engine works between {a} K and {b} K. Find its greatest possible efficiency.', (1 - b / a) * 100, [b / a * 100, (a / b - 1) * 10, (a - b) / 10],
      f'Carnot efficiency = 1 − Tc/Th = 1 − {b}/{a} = {g((1-b/a)*100)} percent. Tc/Th alone is the share that must be rejected.', 2, 'percent')
q(T, 'A heat engine works between 327 °C and 27 °C. Find its greatest possible efficiency.', 50, [91.7, 8.26, 30],
  'Change to kelvin: 600 K and 300 K. Efficiency = 1 − 300/600 = 50 percent. Using degrees Celsius gives 91.7 percent, which is wrong.', 2, 'percent')
for Q, W in ((500, 180), (240, 310)):
    q(T, f'A closed system receives {Q} kJ of heat and does {W} kJ of work on its surroundings. Find the change in internal energy.', f'{"+" if Q>W else "−"}{abs(Q-W)} kJ', [f'+{Q+W} kJ', f'{"−" if Q>W else "+"}{abs(Q-W)} kJ', f'−{Q+W} kJ'],
      f'ΔU = Q − W = {Q} − {W} = {Q-W} kJ. '.replace('= -', '= −') + 'Work done by the system leaves it, so it is subtracted.', 2)
for p, v1, v2 in ((200, 0.1, 0.4), (150, 0.2, 0.5)):
    q(T, f'A gas expands at a constant pressure of {p} kPa from {v1} m³ to {v2} m³. Find the work done.', p * (v2 - v1), [p * v2, p * (v2 + v1), p * (v2 - v1) / 10],
      f'W = p(V₂ − V₁) = {p} × ({v2} − {v1}) = {g(p*(v2-v1))} kJ.', 1, 'kJ')
for p1, v1, v2 in ((100, 0.6, 0.2), (120, 0.5, 0.15)):
    q(T, f'Air at {p1} kPa and {v1} m³ is compressed at constant temperature to {v2} m³. Find the final pressure.', p1 * v1 / v2, [p1 * v2 / v1, p1 * v1 * v2, p1 * (v1 / v2) ** 1.4],
      f'At constant temperature p₁V₁ = p₂V₂, so p₂ = {p1} × {v1} / {v2} = {g(p1*v1/v2)} kPa. Using the power 1.4 is for adiabatic compression.', 2, 'kPa')
q(T, 'A gas in a rigid tank is at 300 kPa and 27 °C. It is heated to 127 °C. Find the new pressure.', 400, [1411, 225, 300 + 100 + 73],
  'Volume is constant, so p/T is constant: p₂ = 300 × 400/300 = 400 kPa. Temperatures must be in kelvin.', 2, 'kPa')
q(T, 'Find the heat needed to warm 5 kg of water from 20 °C to 80 °C. Take the specific heat as 4.2 kJ/(kg K).', 1260, [1680, 252, 420],
  'Q = mcΔT = 5 × 4.2 × 60 = 1260 kJ. A temperature change has the same size in °C and K.', 1, 'kJ')
q(T, 'A refrigerator removes 6 kW of heat while its compressor uses 2 kW. Find its coefficient of performance.', 3, [4, 0.333, 12],
  'COP = heat removed / work = 6/2 = 3. As a heat pump the same machine delivers 8 kW, with a COP of 4.', 2)
q(T, 'Find the entropy change when 600 kJ of heat is added reversibly to a system at 27 °C.', 2, [22.2, 0.5, 180],
  'ΔS = Q/T = 600/300 = 2 kJ/K. The temperature is 27 + 273 = 300 K.', 2, 'kJ/K')

for a, n in ((3, 4), (5, 3)):
    q(M1, f'Differentiate {a}x{"²³⁴⁵"[n-2]} with respect to x.', f'{a*n}x{"²³⁴"[n-3]}', [f'{a*n}x{"²³⁴⁵"[n-2]}', f'{a}x{"²³⁴"[n-3]}', f'{a+n}x{"²³⁴"[n-3]}'], f'Multiply by the power and reduce the power by one: {a} × {n} = {a*n}.', 1)
q(M1, 'Differentiate sin 3x with respect to x.', '3 cos 3x', ['cos 3x', '−3 cos 3x', '(1/3) cos 3x'], 'By the chain rule, multiply cos 3x by the derivative of 3x.', 2)
q(M1, 'Differentiate x² eˣ with respect to x.', '(x² + 2x) eˣ', ['2x eˣ', 'x² eˣ', '(x² − 2x) eˣ'], 'Product rule: x² eˣ + 2x eˣ. The slip 2x eˣ multiplies the two derivatives.', 2)
for a, b in ((0, 3), (1, 4)):
    v = b**3 - a**3
    q(M1, f'Evaluate the integral of 3x² from x = {a} to x = {b}.', v, [3 * v, b**2 - a**2 + 0.5, v / 3], f'The integral is x³, so the value is {b}³ − {a}³ = {v}.', 1)
q(M1, 'Find the integral of 1/x with respect to x, for x > 0.', 'ln x + C', ['−1/x² + C', 'x⁰ + C', '1/x² + C'], 'The power rule fails at n = −1. The derivative of ln x is 1/x.', 1)
q(M1, 'Find the limit of (sin x)/x as x approaches 0, with x in radians.', 1, [0, 'infinity', 0.5], 'This standard limit is 1. For small angles sin x is nearly equal to x.', 2)
q(M1, 'Find the limit of (x² − 9)/(x − 3) as x approaches 3.', 6, [0, 3, 'no limit'], 'Factorise: (x − 3)(x + 3)/(x − 3) = x + 3, which approaches 6.', 2)
q(M1, 'Find the value of x at which y = x² − 6x + 5 has its minimum.', 3, [6, 5, -4], 'dy/dx = 2x − 6 = 0 gives x = 3. The least value of y is −4.', 2)
q(M1, 'Find the modulus of the complex number 3 + 4j.', 5, [7, 25, 1], 'Modulus = √(3² + 4²) = 5. The value 25 leaves out the square root.', 1)
q(M1, 'Simplify j³, where j is the square root of −1.', '−j', ['j', '−1', '1'], 'j² is −1, so j³ = j² × j = −j. The value −1 is j².', 1)
q(M1, 'Find the sum to infinity of 8 + 4 + 2 + 1 + …', 16, [15, 15.5, 'no finite sum'], 'S = a/(1 − r) = 8/(1 − 0.5) = 16.', 2)
q(M1, 'A sphere has radius 5 cm, measured with an error of 0.01 cm. Estimate the greatest error in its volume.', 3.14, [0.0314, 1.05, 31.4], 'dV = 4πr² dr = 4π × 25 × 0.01 = 3.14 cm³.', 3, 'cm³')
q(M1, 'Convert 150° to radians.', '5π/6', ['6π/5', '3π/4', '2π/3'], 'Multiply by π/180: 150 × π/180 = 5π/6.', 1)

for a, b, c, d in ((3, 2, 1, 4), (5, -2, 3, 1)):
    D = a * d - b * c
    q(M2, f'Find the determinant of the 2 × 2 matrix with rows ({a}, {b}) and ({c}, {d}).'.replace('-', '−'), D, [a * d + b * c, b * c - a * d, a * c - b * d], f'ad − bc = ({a})({d}) − ({b})({c}) = {D}.'.replace('-', '−'), 1)
q(M2, 'Find the eigenvalues of the 2 × 2 matrix with rows (2, 1) and (1, 2).', '1 and 3', ['2 and 2', '−1 and 3', '1 and 2'], '(2 − λ)² − 1 = 0 gives λ = 1 and λ = 3. Check: they add to the trace, 4, and multiply to the determinant, 3.', 3)
q(M2, 'If z = x²y + y³, find ∂z/∂x.', '2xy', ['x² + 3y²', '2xy + 3y²', '2x + y'], 'Hold y constant: the derivative of x²y is 2xy and that of y³ is 0.', 1)
q(M2, 'If z = x²y + y³, find ∂²z/∂x∂y.', '2x', ['2y', '6y', '2xy'], '∂z/∂y = x² + 3y², and its derivative with respect to x is 2x.', 2)
q(M2, 'Solve dy/dx = 2y, given that y = 3 when x = 0.', 'y = 3e^(2x)', ['y = e^(2x) + 2', 'y = 2e^(3x)', 'y = 3 + x²'], 'Separate: dy/y = 2 dx, so ln y = 2x + c and y = Ae^(2x). The condition gives A = 3.', 2)
q(M2, 'Find the general solution of y″ − 5y′ + 6y = 0.', 'Ae^(2x) + Be^(3x)', ['Ae^(−2x) + Be^(−3x)', '(A + Bx)e^(5x)', 'A cos 2x + B sin 3x'], 'm² − 5m + 6 = 0 has roots 2 and 3, which are real and different.', 2)
q(M2, 'Find the general solution of y″ − 4y′ + 4y = 0.', '(A + Bx)e^(2x)', ['Ae^(2x) + Be^(2x)', 'Ae^(2x) + Be^(−2x)', 'A cos 2x + B sin 2x'], 'm² − 4m + 4 = 0 has the repeated root 2. A repeated root needs the extra factor x, or the two terms are the same.', 3)
q(M2, 'Find the integrating factor of dy/dx + 3y = x.', 'e^(3x)', ['e^x', '3x', 'e^(−3x)'], 'The integrating factor is e to the integral of 3 dx.', 2)
q(M2, 'Find the Laplace transform of e^(−4t).', '1/(s + 4)', ['1/(s − 4)', '4/(s + 4)', '1/s⁴'], 'L{e^(at)} = 1/(s − a), and here a = −4.', 2)
q(M2, 'Find the Laplace transform of sin 5t.', '5/(s² + 25)', ['s/(s² + 25)', '5/(s² − 25)', '1/(s² + 25)'], 'L{sin ωt} = ω/(s² + ω²). The form with s on top is for cosine.', 2)
q(M2, 'Find the dot product of (2, −1, 3) and (4, 5, 1).', 6, [16, 0, 8], '8 − 5 + 3 = 6. A dot product is a number, not a vector.', 1)
q(M2, 'Find the magnitude of the cross product of two vectors of size 6 and 5 at 30° to each other.', 15, [26, 30, 7.5], '|a × b| = ab sin θ = 30 × 0.5 = 15. Using cosine gives 26, the dot product.', 2)
q(M2, 'Evaluate the double integral of xy over 0 ≤ x ≤ 2, 0 ≤ y ≤ 3.', 9, [36, 6, 18], 'The integral of x from 0 to 2 is 2, and of y from 0 to 3 is 4.5. Their product is 9.', 3)
q(M2, 'Find the gradient of f = x² + 3y at the point (2, 1).', '(4, 3)', ['(4, 1)', '(2, 3)', '7'], '∂f/∂x = 2x = 4 and ∂f/∂y = 3. The gradient is a vector; 7 is the value of f.', 2)
q(M2, 'One step of Newton’s method for x² − 2 = 0 from x = 1 gives', 1.5, [1.41, 0.5, 2], 'x₁ = x₀ − f/f′ = 1 − (−1)/2 = 1.5. The root itself is 1.414.', 2)
