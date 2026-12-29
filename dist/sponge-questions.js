// 바닷속 달리기 수학 문제 (2026-12-29 사용자 "스테이지별로 난이도 조절, 고등학교 과정 전체로 훨씬 많이, 제한 시간 10초")
// 문제를 하나씩 적지 않고 "유형"을 적는다. 숫자는 낼 때마다 바뀌고 정답은 식으로 계산한다.
// T(바다, "과목 · 단원", 이름, () => [문제, 정답, [헷갈리는 오답들], [검사용 숫자]])
//   바다 0 = 공통수학1·2,  1 = 대수·미적분Ⅰ·확률과 통계 기본,  2 = 미적분Ⅱ·기하·앞 과목 심화. 제한 시간(바다마다 20·25·30초) 안에 풀 만한 숫자만 쓴다.
//   정답이 정수나 분수 Q(분자,분모)면 모자란 오답은 저절로 채워진다.
// 식 쓰는 법: x^{2} 위첨자, a_{n} 아래첨자, @f{1}{2} 분수, @r{3} 루트, @v{a} 벡터, @m{1,2;3,4} 행렬
// 유형을 더하면 tests/sponge-questions.test.cjs의 검산식도 같이 더한다.
(() => {
"use strict";
const types = [], T = (stage, topic, id, make) => types.push({ stage, topic, id, make });
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)];
const Z = (a, b) => { let n; do n = R(a, b); while (!n); return n; };                     // 0이 아닌 정수
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), fact = n => n < 2 ? 1 : n * fact(n - 1), nPr = (n, r) => fact(n) / fact(n - r), nCr = (n, r) => nPr(n, r) / fact(r);
const N = n => n < 0 ? "−" + N(-n) : String(n), S = n => n ? (n < 0 ? "−" : "+") + Math.abs(n) : "";   // S: 뒤에 붙는 +3, −2
const Q = (n, d) => ({ n, d });
const fmt = v => {
  if (typeof v === "string") return v; if (typeof v === "number") return N(v);
  let { n, d } = v; const g = gcd(n, d) * (d < 0 ? -1 : 1); n /= g; d /= g; return d === 1 ? N(n) : (n < 0 ? "−" : "") + `@f{${Math.abs(n)}}{${d}}`;
};
const C = (c, v) => c === 1 ? v : c === -1 ? "−" + v : N(c) + v;                           // 계수 붙이기
const P = (cs, x = "x") => { let s = ""; cs.forEach((c, i) => { const e = cs.length - 1 - i; if (!c) return; const t = e ? C(Math.abs(c), x + (e > 1 ? `^{${e}}` : "")) : String(Math.abs(c)); s += (c < 0 ? "−" : s ? "+" : "") + t; }); return s || "0"; };
const root = n => { let k = 1; for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) { n /= i * i; k *= i; } return n === 1 ? String(k) : (k > 1 ? k : "") + `@r{${n}}`; };
const pi = (n, d = 1) => { const g = gcd(n, d); n /= g; d /= g; const t = n === 1 ? "π" : n + "π"; return d === 1 ? t : `@f{${t}}{${d}}`; };
const pt = (...a) => "(" + a.map(fmt).join(", ") + ")", cx = (a, b) => (a ? N(a) : "") + (b ? (b < 0 ? "−" : a ? "+" : "") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "i" : a ? "" : "0");
const TRI = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [6, 8, 10]];
const deg = a => a + "°";
// 조사: 마지막 숫자를 읽는 소리에 맞춘다. J(3,"을")="3을", J(4,"을")="4를", J(1,"로")="1로", J(3,"로")="3으로"
const J = (v, j) => { const t = fmt(v), c = (t.replace(/@f\{([^{}]*)\}\{[^{}]*\}/g, "$1").match(/[0-9a-z](?=[^0-9a-z]*$)/) || ["0"])[0], b = "013678".includes(c); return t + { 을: b ? "을" : "를", 이: b ? "이" : "가", 로: "036".includes(c) ? "으로" : "로" }[j]; };

// ───────── 얕은 바다: 공통수학1·2 ─────────
const A1 = "공통수학1 · 다항식", A2 = "공통수학1 · 방정식과 부등식", A3 = "공통수학1 · 경우의 수", A4 = "공통수학1 · 행렬";
const B1 = "공통수학2 · 도형의 방정식", B2 = "공통수학2 · 집합과 명제", B3 = "공통수학2 · 함수와 그래프";
T(0, A1, "sq", () => { const a = Z(-9, 9); return [`(x${S(a)})^{2}을 전개하면?`, P([1, 2 * a, a * a]), [P([1, 0, a * a]), P([1, -2 * a, a * a]), P([1, a, a * a]), P([1, 2 * a, -a * a])], [a]]; });
T(0, A1, "cube2", () => { const a = Z(-4, 5); return [`(x${S(a)})^{3}의 전개식에서 x^{2}의 계수는?`, 3 * a, [a, 3 * a * a, 2 * a, -3 * a], [a]]; });
T(0, A1, "mul", () => { const a = Z(-4, 4), b = Z(-4, 4), c = Z(-5, 5); return [`(x${S(a)})(${P([1, b, c])})의 전개식에서 x의 계수는?`, c + a * b, [a * b, c, a * c, a + b, c - a * b], [a, b, c]]; });
T(0, A1, "rem", () => { const k = pick([-2, -1, 1, 2]), a = Z(-4, 4), b = Z(-5, 5); return [`${J(P([1, 0, a, b]), "을")} ${J("x" + S(-k), "로")} 나눈 나머지는?`, k ** 3 + a * k + b, [-(k ** 3) - a * k + b, b, k ** 3 + a * k], [k, a, b]]; });
T(0, A1, "fac", () => { const a = Z(-7, 7); let b; do b = Z(-7, 7); while (b === a || b === -a); const f = (p, q) => `(x${S(Math.min(p, q))})(x${S(Math.max(p, q))})`; return [`${J(P([1, a + b, a * b]), "을")} 인수분해하면?`, f(a, b), [f(-a, -b), f(a, -b), f(-a, b)], [a, b]]; });
T(0, A1, "facK", () => { const k = pick([-3, -2, -1, 1, 2, 3]), a = Z(-5, 5); return [`x^{2}${a < 0 ? "−" : "+"}${C(Math.abs(a), "x")}+k가 ${J("x" + S(-k), "로")} 나누어떨어질 때, 상수 k의 값은?`, -k * k - a * k, [k * k + a * k, a * k - k * k, -k * k], [k, a]]; });
T(0, A1, "sumsq", () => { const s = R(2, 8), p = Z(-6, 8); return [`a+b=${s}, ab=${N(p)}일 때, a^{2}+b^{2}의 값은?`, s * s - 2 * p, [s * s, s * s + 2 * p, s * s - p, s * s - 4 * p], [s, p]]; });
T(0, A1, "sumcube", () => { const s = R(2, 4), p = R(1, 3); return [`a+b=${s}, ab=${p}일 때, a^{3}+b^{3}의 값은?`, s ** 3 - 3 * p * s, [s ** 3, s ** 3 + 3 * p * s, s ** 3 - 3 * p, s ** 3 - p * s], [s, p]]; });
T(0, A1, "cubefac", () => { const a = R(2, 5), m = pick([1, -1]) * a, g = (p, q, r) => `(x${S(p)})(${P([1, q, r])})`; return [`${J("x^{3}" + S(m ** 3), "을")} 인수분해하면?`, g(m, -m, a * a), [g(m, m, a * a), g(m, -2 * m, a * a), g(-m, m, a * a), g(m, -m, -a * a)], [m]]; });
T(0, A1, "ident", () => { const m = R(2, 9), n = Z(-8, 8); return [`모든 실수 x에 대하여 (a−${m})x+b${S(-n)}=0일 때, a+b의 값은?`, m + n, [m - n, n - m, m * n, m], [m, n]]; });
T(0, A2, "cmul", () => { const a = R(1, 4), b = Z(-3, 3), c = R(1, 4), d = Z(-3, 3), x = a * c - b * d, y = a * d + b * c; return [`(${cx(a, b)})(${cx(c, d)})를 계산하면?`, cx(x, y), [cx(a * c + b * d, y), cx(x, -y), cx(a * c, b * d), cx(x, a * d - b * c), cx(x + 1, y), cx(x, y + 2)], [a, b, c, d]]; });
T(0, A2, "conj", () => { const a = R(1, 6), b = R(1, 6); return [`(${cx(a, b)})(${cx(a, -b)})의 값은?`, a * a + b * b, [a * a - b * b, 2 * a * b, a + b, (a + b) ** 2], [a, b]]; });
T(0, A2, "ipow", () => { const n = R(5, 30); return [`i^{${n}}의 값은? (i=@r{−1})`, ["1", "i", "−1", "−i"][n % 4], ["1", "i", "−1", "−i"], [n]]; });
T(0, A2, "omega", () => { const c = R(2, 9); return [`x^{3}=1의 한 허근을 ω라 할 때, ω^{2}+ω+${c}의 값은?`, c - 1, [c, c + 1, 0, 1], [c]]; });
T(0, A2, "disc", () => { const a = Z(-7, 7) * 2; return [`이차방정식 ${P([1, a, 0])}+k=0이 중근을 가질 때, k의 값은?`, a * a / 4, [a * a, a / 2, -a * a / 4, a * a / 2], [a]]; });
T(0, A2, "vsum", () => { const a = R(1, 3), s = Z(-5, 5), p = Z(-6, 6); return [`${P([a, -a * s, p])}=0의 두 근의 합은?`, s, [-s, Q(p, a), a * s, -a * s], [a, s, p]]; });
T(0, A2, "vsq", () => { const s = R(1, 7), p = Z(-5, 5); return [`${P([1, -s, p])}=0의 두 근이 α, β일 때, α^{2}+β^{2}의 값은?`, s * s - 2 * p, [s * s, s * s + 2 * p, s * s - p, s * s - 4 * p], [s, p]]; });
T(0, A2, "vinv", () => { const s = Z(-7, 7), p = Z(-7, 7); return [`${P([1, -s, p])}=0의 두 근이 α, β일 때, @f{1}{α}+@f{1}{β}의 값은?`, Q(s, p), [Q(-s, p), Q(p, s), Q(1, p), s], [s, p]]; });
T(0, A2, "qmin", () => { const h = Z(-5, 5), b = R(-6, 9); return [`이차함수 y=${P([1, -2 * h, b])}의 최솟값은?`, b - h * h, [b, b + h * h, h, -h * h], [h, b]]; });
T(0, A2, "qineq", () => { const a = R(-5, 3), b = a + R(1, 5); return [`${P([1, -a - b, a * b])}<0의 해는?`, `${N(a)}<x<${N(b)}`, [`x<${N(a)} 또는 x>${N(b)}`, `${N(-b)}<x<${N(-a)}`, `x<${N(b)}`, `x>${N(a)}`], [a, b]]; });
T(0, A2, "absn", () => { const a = Z(-6, 6), b = R(2, 6); return [`|x${S(-a)}|<${J(b, "을")} 만족시키는 정수 x의 개수는?`, 2 * b - 1, [2 * b, 2 * b + 1, b, b - 1], [a, b]]; });
T(0, A2, "sys", () => { const x = R(1, 7), y = R(1, 7); return [`x+y=${x + y}, x−y=${N(x - y)}일 때, xy의 값은?`, x * y, [x + y, (x + y) * Math.abs(x - y), x * y + x, x * y - y], [x, y]]; });
T(0, A3, "perm", () => { const n = R(4, 8), r = R(2, 3); return [`_{${n}}P_{${r}}의 값은?`, nPr(n, r), [nCr(n, r), n ** r, n * r, nPr(n, r) - n], [n, r]]; });
T(0, A3, "comb", () => { const n = R(4, 9), r = R(2, 3); return [`_{${n}}C_{${r}}의 값은?`, nCr(n, r), [nPr(n, r), n * r, nCr(n, r) + n, nCr(n, r) - 1], [n, r]]; });
T(0, A3, "line", () => { const n = R(3, 5); return [`학생 ${n + 1}명을 일렬로 세울 때, 특정한 한 명을 맨 앞에 세우는 경우의 수는?`, fact(n), [fact(n + 1), n + 1, fact(n) * 2, n * n], [n]]; });
T(0, A3, "rep2", () => { const n = R(5, 12), k = pick([0, 1]); return k ? [`${n}명 중에서 반장 1명, 부반장 1명을 뽑는 경우의 수는?`, n * (n - 1), [n * (n - 1) / 2, n * n, 2 * n, 2 * n - 1], [n, k]] : [`${n}명 중에서 대표 2명을 뽑는 경우의 수는?`, n * (n - 1) / 2, [n * (n - 1), n * n, 2 * n, n * (n + 1) / 2], [n, k]]; });
T(0, A3, "ndiv", () => { const a = R(1, 4), b = R(1, 3), p = pick([[2, 3], [2, 5], [3, 5]]), e = n => n > 1 ? `^{${n}}` : ""; return [`${p[0]}${e(a)}×${p[1]}${e(b)}의 양의 약수의 개수는?`, (a + 1) * (b + 1), [a * b, a + b, (a + 1) * (b + 1) - 1, a + b + 2], [p[0] ** a * p[1] ** b]]; });
T(0, A4, "mat", () => { const [a, b, c, d, e, f, g, h] = Array.from({ length: 8 }, () => R(-2, 4)); return [`A=@m{${N(a)},${N(b)};${N(c)},${N(d)}}, B=@m{${N(e)},${N(f)};${N(g)},${N(h)}}일 때, AB의 (1, 2) 성분은?`, a * f + b * h, [a * e + b * g, b * f, c * f + d * h, e * b + f * d], [a, b, f, h]]; });
T(0, A4, "matadd", () => { const [a, b, c, d] = Array.from({ length: 4 }, () => R(-3, 5)), k = R(2, 3), s = a + b + c + d; return [`A=@m{${N(a)},${N(b)};${N(c)},${N(d)}}일 때, ${k}A의 모든 성분의 합은?`, k * s, [s, s + k, s + 4 * k, k * (a + d)], [a, b, c, d, k]]; });
T(0, B1, "dist", () => { const [p, q, r] = pick(TRI), a = R(-3, 3), b = R(-3, 3), s = pick([1, -1]); return [`두 점 ${pt(a, b)}, ${pt(a + p, b + s * q)} 사이의 거리는?`, r, [p + q, Math.abs(p - q), r + 1, r * 2], [p, q]]; });
T(0, B1, "distr", () => { const p = R(1, 5), q = R(1, 5); return [`원점과 점 ${pt(p, -q)} 사이의 거리는?`, root(p * p + q * q), [String(p + q), root(p + q), root(2 * p * p + q * q), root(p * p + q * q + 1), String(p * p + q * q), root(p * p + q * q + 3)], [p, q]]; });
T(0, B1, "div", () => { const m = R(1, 3), n = pick([1, 2, 3].filter(v => v !== m)), a = R(-4, 4), k = Z(-3, 3), b = a + k * (m + n); return [`A(${N(a)}), B(${N(b)})일 때, 선분 AB를 ${m} : ${J(n, "로")} 내분하는 점의 좌표는?`, a + k * m, [a + k * n, b + k * m, a - k * m, Q(a + b, 2)], [a, b, m, n]]; });
T(0, B1, "pld", () => { const [p, q, r] = pick(TRI.slice(0, 4)), k = R(1, 5); return [`원점과 직선 ${p}x+${q}y−${k * r}=0 사이의 거리는?`, k, [k * r, r, k + r, k + 1], [p, q, k * r]]; });
T(0, B1, "perp", () => { const m = pick([-5, -4, -3, -2, 2, 3, 4, 5]), n = Z(-5, 5); return [`직선 y=${P([m, n])}에 수직인 직선의 기울기는?`, Q(-1, m), [Q(1, m), -m, m, Q(-2, m)], [m]]; });
T(0, B1, "circR", () => { const a = Z(-4, 4), b = Z(-4, 4), r = R(2, 6), c = a * a + b * b - r * r; return [`원 x^{2}+y^{2}${S(-2 * a)}x${S(-2 * b)}y${S(c)}=0의 반지름의 길이는?`, r, [r * r, r + 1, Math.abs(a) + Math.abs(b), 2 * r], [a, b, c]]; });
T(0, B1, "circC", () => { const a = Z(-6, 6), b = Z(-6, 6), r = R(2, 7); return [`원 (x${S(a)})^{2}+(y${S(b)})^{2}=${r * r}의 중심의 좌표는?`, pt(-a, -b), [pt(a, b), pt(-a, b), pt(a, -b), pt(-b, -a)], [a, b]]; });
T(0, B1, "trans", () => { const a = R(-5, 5), b = R(-5, 5), m = Z(-5, 5), n = Z(-5, 5); return [`점 ${J(pt(a, b), "을")} x축 방향으로 ${N(m)}만큼, y축 방향으로 ${N(n)}만큼 평행이동한 점은?`, pt(a + m, b + n), [pt(a - m, b - n), pt(a + n, b + m), pt(a - m, b + n), pt(a + m, b - n), pt(m, n)], [a, b, m, n]]; });
T(0, B1, "sym", () => { const a = R(1, 6), b = -pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => v !== a)), k = R(0, 3), z = [pt(a, -b), pt(-a, b), pt(-a, -b), pt(b, a)]; return [`점 ${J(pt(a, b), "을")} ${["x축", "y축", "원점", "직선 y=x"][k]}에 대하여 대칭이동한 점은?`, z[k], z, [a, b, k]]; });
T(0, B2, "subset", () => { const n = R(3, 6), k = R(0, 1); return [`원소가 ${n}개인 집합의 ${k ? "진부분집합" : "부분집합"}의 개수는?`, 2 ** n - k, [2 * n, n * n, 2 ** n - 1 + k, 2 ** (n - 1)], [n, k]]; });
T(0, B2, "nU", () => { const z = R(2, 7), a = z + R(2, 12), b = z + R(2, 12); return [`n(A)=${a}, n(B)=${b}, n(A∩B)=${z}일 때, n(A∪B)의 값은?`, a + b - z, [a + b, a + b - 2 * z, a + b + z, Math.max(a, b)], [a, b, z]]; });
T(0, B2, "demo", () => { const k = R(0, 1), z = ["A^{C}∩B^{C}", "A^{C}∪B^{C}"]; return [`(A${k ? "∩" : "∪"}B)^{C}와 항상 같은 집합은?`, z[k], [...z, "A∩B", "A∪B", "A−B"], [k]]; });
T(0, B2, "contra", () => { const a = R(2, 9), b = a * a; return [`명제 ‘x=${a}이면 x^{2}=${b}이다.’의 대우는?`, `x^{2}≠${b}이면 x≠${a}이다.`, [`x^{2}=${b}이면 x=${a}이다.`, `x≠${a}이면 x^{2}≠${b}이다.`, `x=${a}이면 x^{2}≠${b}이다.`], [a]]; });
T(0, B2, "amgm", () => { const k = R(1, 9); return [`x>0일 때, x+@f{${k * k}}{x}의 최솟값은?`, 2 * k, [k, k * k, k * k + 1, 4 * k], [k]]; });
T(0, B3, "comp", () => { const a = R(2, 4), b = Z(-5, 5), c = Z(-4, 4), k = R(-2, 3), g = k * k + c; return [`f(x)=${P([a, b])}, g(x)=${P([1, 0, c])}일 때, (f∘g)(${N(k)})의 값은?`, a * g + b, [(a * k + b) ** 2 + c, g, a * k + b, (a * k + b) * g], [a, b, c, k]]; });
T(0, B3, "inv", () => { const a = pick([-3, -2, 2, 3, 4]), b = Z(-6, 6), x = R(-4, 5), k = a * x + b; return [`f(x)=${P([a, b])}일 때, f^{−1}(${N(k)})의 값은?`, x, [a * k + b, -x, x + b, Q(1, k || 2)], [a, b, k]]; });
T(0, B3, "asym", () => { const p = Z(-6, 6), q = Z(-6, 6), k = R(1, 5); return [`함수 y=@f{${k}}{x${S(-p)}}${S(q)}의 그래프의 두 점근선의 교점은?`, pt(p, q), [pt(-p, q), pt(p, -q), pt(q, p), pt(-p, -q)], [p, q, k]]; });
T(0, B3, "dom", () => { const a = Z(-7, 7), b = Z(-5, 5); return [`함수 y=@r{x${S(-a)}}${S(b)}의 정의역은?`, `{x|x≥${N(a)}}`, [`{x|x≤${N(a)}}`, `{x|x≥${N(-a)}}`, `{x|x≥${N(b === a ? b + 1 : b)}}`, "실수 전체"], [a]]; });
T(0, B3, "nfun", () => { const m = R(2, 4), n = R(2, 4); return [`원소가 ${m}개인 집합 X에서 원소가 ${n}개인 집합 Y로의 함수의 개수는?`, n ** m, [m ** n, m * n, m + n, n ** m - 1], [m, n]]; });

// ───────── 중층 바다: 대수, 미적분Ⅰ, 확률과 통계 ─────────
const C1 = "대수 · 지수와 로그", C2 = "대수 · 삼각함수", C3 = "대수 · 수열", D1 = "미적분Ⅰ · 극한과 연속", D2 = "미적분Ⅰ · 미분", D3 = "미적분Ⅰ · 적분", E1 = "확률과 통계 · 경우의 수", E2 = "확률과 통계 · 확률", E3 = "확률과 통계 · 통계";
const h1 = "@f{1}{2}", h2 = "@f{@r{2}}{2}", h3 = "@f{@r{3}}{2}", t3 = "@f{@r{3}}{3}", r3 = "@r{3}";
const trigName = v => { const s = v < -1e-9 ? "−" : "", a = Math.abs(v); return a < 1e-9 ? "0" : s + [["1", 1], [h1, .5], [h2, Math.SQRT1_2], [h3, Math.sqrt(3) / 2], [t3, 1 / Math.sqrt(3)], [r3, Math.sqrt(3)]].find(p => Math.abs(p[1] - a) < 1e-9)[0]; };
const minus = s => s === "0" ? s : s[0] === "−" ? s.slice(1) : "−" + s;
T(1, C1, "ratexp", () => { const [b, q] = pick([[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [5, 2], [5, 3], [4, 3]]), p = pick([1, 2, 3].filter(v => v !== q)); return [`${b ** q}^{@f{${p}}{${q}}}의 값은?`, b ** p, [b * p, b ** q * p, b ** (p + 1), p === 1 ? b + 1 : b], [b ** q, p, q]]; });
T(1, C1, "negexp", () => { const b = R(2, 5), n = R(1, b < 4 ? 3 : 2), k = R(0, 1); return k ? [`(@f{1}{${b}})^{−${n}}의 값은?`, b ** n, [Q(1, b ** n), -(b ** n), b * n === b ** n ? b ** n + 1 : b * n], [b, n, k]] : [`${b}^{−${n}}의 값은?`, Q(1, b ** n), [-(b ** n), Q(-1, b ** n), Q(1, b * n), b ** n], [b, n, k]]; });
T(1, C1, "expmul", () => { const a = R(2, 9), b = R(2, 9), c = R(2, Math.min(6, a + b - 2)), e = a + b - c; return [`a^{${a}}×a^{${b}}÷a^{${c}}을 간단히 하면? (a>0)`, C(1, `a^{${e}}`), [`a^{${a * b - c}}`, `a^{${a + b + c}}`, `a^{${e + 1}}`, `a^{${e - 1}}`], [a, b, c]]; });
T(1, C1, "log", () => { const b = pick([2, 3, 5, 10]), n = R(2, b === 2 ? 6 : b === 3 ? 4 : 3), k = R(0, 2); return k ? [`log_{${b}}${b ** n}의 값은?`, n, [n + 1, n - 1, b ** (n - 1), b * n], [b, b ** n]] : [`log_{${b}}@f{1}{${b ** n}}의 값은?`, -n, [n, Q(1, n), Q(-1, n), 1 - n], [b, 1 / b ** n]]; });
T(1, C1, "logsum", () => { const [b, x, y, v, op] = pick([[6, 4, 9, 2, 1], [6, 2, 18, 2, 1], [6, 3, 12, 2, 1], [10, 4, 25, 2, 1], [10, 2, 50, 2, 1], [10, 5, 200, 3, 1], [12, 3, 48, 2, 1], [2, 24, 3, 3, 0], [2, 48, 3, 4, 0], [2, 20, 5, 2, 0], [3, 18, 2, 2, 0], [3, 54, 2, 3, 0], [3, 45, 5, 2, 0], [5, 50, 2, 2, 0], [2, 80, 5, 4, 0]]); return [`log_{${b}}${x}${op ? "+" : "−"}log_{${b}}${y}의 값은?`, v, [v + 1, v - 1, op ? x + y : x - y, b], [b, x, y, op]]; });
T(1, C1, "logchain", () => { const [a, n] = pick([[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [5, 2], [5, 3]]), m = pick([3, 5, 7, 11].filter(v => v !== a)); return [`log_{${a}}${m}×log_{${m}}${a ** n}의 값은?`, n, [n + 1, a ** n, m, Q(1, n)], [a, m, a ** n]]; });
T(1, C1, "logfrac", () => { const b = pick([2, 3]), [p, q] = pick([[2, 3], [2, 5], [3, 2], [3, 4], [3, 5], [2, 1], [3, 1], [4, 3]].filter(v => b ** v[1] < 250)); return [`log_{${b ** p}}${b ** q}의 값은?`, Q(q, p), [Q(p, q), q, p, q - p, Q(1, p + 1)], [b ** p, b ** q]]; });
T(1, C1, "expeq", () => { const b = R(2, 3), n = R(2, 4), a = Z(-4, 4); return [`방정식 ${b}^{x${S(a)}}=${b ** n}의 해는?`, n - a, [n + a, n, a, a - n], [b, a, b ** n]]; });
T(1, C1, "logeq", () => { const b = R(2, 3), n = R(2, b === 2 ? 5 : 3), a = Z(-6, 6); return [`방정식 log_{${b}}(x${S(a)})=${n}의 해는?`, b ** n - a, [b ** n + a, b * n - a, n - a, b ** n], [b, a, n]]; });
T(1, C1, "expineq", () => { const b = R(2, 5), n = R(2, 3), k = R(0, 1); return k ? [`부등식 (@f{1}{${b}})^{x}>@f{1}{${b ** n}}의 해는?`, `x<${n}`, [`x>${n}`, `x<−${n}`, `x>−${n}`], [b, n, k]] : [`부등식 ${b}^{x}>${b ** n}의 해는?`, `x>${n}`, [`x<${n}`, `x>−${n}`, `x<−${n}`], [b, n, k]]; });
T(1, C2, "rad", () => { const [d, n, m] = pick([[30, 1, 6], [45, 1, 4], [60, 1, 3], [120, 2, 3], [135, 3, 4], [150, 5, 6], [210, 7, 6], [225, 5, 4], [240, 4, 3], [270, 3, 2], [300, 5, 3], [330, 11, 6]]); return [`${d}°를 호도법으로 나타내면?`, pi(n, m), [pi(n + 1, m), pi(n, 2 * m), pi(2 * n, m), pi(n + 2, m + 1)], [d]]; });
T(1, C2, "trig", () => { const [d, n, m] = pick([[30, 1, 6], [45, 1, 4], [60, 1, 3], [120, 2, 3], [135, 3, 4], [150, 5, 6], [180, 1, 1], [210, 7, 6], [225, 5, 4], [240, 4, 3], [300, 5, 3], [315, 7, 4], [330, 11, 6]]), f = pick(["sin", "cos", "tan"]), v = trigName(Math[f](d * Math.PI / 180)); return [`${f} ${R(0, 1) ? deg(d) : pi(n, m)}의 값은?`, v, [minus(v), ...shuffle(f === "tan" ? ["1", "−1", r3, t3, "−" + r3, "−" + t3] : [h1, h2, h3, "−" + h1, "−" + h2, "−" + h3])], [f, d]]; });
T(1, C2, "tri", () => { const [a, b, c] = pick(TRI.slice(0, 5)), k = R(0, 1); return [`0<θ<@f{π}{2}이고 sin θ=@f{${a}}{${c}}일 때, ${k ? "tan" : "cos"} θ의 값은?`, k ? Q(a, b) : Q(b, c), [Q(b, a), Q(c, a), Q(k ? b : a, c), Q(c, b), Q(c - a, c)], [a, c, k]]; });
T(1, C2, "period", () => { const f = pick(["sin", "cos", "tan"]), a = R(2, 6), k = R(2, 4); return [`함수 y=${k} ${f} ${a}x의 주기는?`, pi(f === "tan" ? 1 : 2, a), [pi(f === "tan" ? 2 : 1, a), pi(2 * a), pi(a), pi(2, k + a), pi(2)], [f, a]]; });
T(1, C2, "tmax", () => { const a = R(2, 6), b = Z(-5, 5), k = R(0, 1); return [`함수 y=${a} sin x${S(b)}의 ${k ? "최솟값" : "최댓값"}은?`, k ? b - a : a + b, [k ? a + b : b - a, a - b, a, b], [a, b, k]]; });
T(1, C2, "arc", () => { const [n, m] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 6]]), r = m * R(1, 3), k = R(0, 1); return k ? [`반지름의 길이가 ${r}, 중심각의 크기가 ${pi(n, m)}인 부채꼴의 넓이는?`, pi(r * r * n, 2 * m), [pi(r * r * n, m), pi(r * n, m), pi(r * n, 2 * m), pi(r * r)], [r, n, m, k]] : [`반지름의 길이가 ${r}, 중심각의 크기가 ${pi(n, m)}인 부채꼴의 호의 길이는?`, pi(r * n, m), [pi(2 * r * n, m), pi(r * n, 2 * m), pi(r * r * n, m), pi(2 * r)], [r, n, m, k]]; });
T(1, C2, "area", () => { const [d, s] = pick([[30, 1], [150, 1], [90, 2]]), a = R(1, 5) * 2, b = R(1, 4) * 2; return [`두 변의 길이가 ${a}, ${b}이고 그 끼인각의 크기가 ${d}°인 삼각형의 넓이는?`, a * b * s / 4, [a * b, a * b * s / 2, a * b * (3 - s) / 4, a + b], [a, b, d]]; });
T(1, C2, "sinrule", () => { const d = pick([30, 150, 90]), a = R(1, 6) * 2; return [`삼각형 ABC에서 @l{BC}=${a}, A=${d}°일 때, 외접원의 반지름의 길이는?`, d === 90 ? a / 2 : a, [2 * a, d === 90 ? a : a / 2, a + 1, a / 2 + 1], [a, d]]; });
T(1, C3, "arith", () => { const a = R(-5, 8), d = pick([-3, -2, 2, 3, 4, 5]), k = R(5, 11); return [`첫째항이 ${N(a)}, 공차가 ${N(d)}인 등차수열의 제${k}항은?`, a + (k - 1) * d, [a + k * d, a + (k - 2) * d, a - (k - 1) * d, k * d], [a, d, k]]; });
T(1, C3, "asum", () => { const a = R(1, 5), d = R(1, 4), n = pick([4, 5, 6, 10]), s = n * (2 * a + (n - 1) * d) / 2; return [`첫째항이 ${a}, 공차가 ${d}인 등차수열의 첫째항부터 제${n}항까지의 합은?`, s, [s * 2, s + n * d, s - d, n * (a + (n - 1) * d)], [a, d, n]]; });
T(1, C3, "geo", () => { const a = R(1, 4), r = pick([-3, -2, 2, 3]), k = R(3, Math.abs(r) === 2 ? 6 : 4); return [`첫째항이 ${a}, 공비가 ${N(r)}인 등비수열의 제${k}항은?`, a * r ** (k - 1), [a * r ** k, a * r ** (k - 2), -a * r ** (k - 1), a + (k - 1) * r], [a, r, k]]; });
T(1, C3, "gsum", () => { const a = R(1, 3), r = R(2, 3), n = R(3, r === 2 ? 6 : 4), s = a * (r ** n - 1) / (r - 1); return [`첫째항이 ${a}, 공비가 ${r}인 등비수열의 첫째항부터 제${n}항까지의 합은?`, s, [s + a, a * r ** n, a * r ** (n - 1), s - a], [a, r, n]]; });
T(1, C3, "mean", () => { const k = R(0, 1); if (k) { const a = R(1, 5), r = R(2, 4); return [`세 양수 ${a}, x, ${J(a * r * r, "이")} 이 순서대로 등비수열을 이룰 때, x의 값은?`, a * r, [a * r * r / 2 + a / 2, a * a * r, a * r + 1, a * r + a].filter(Number.isInteger), [a, a * r * r, k]]; } const a = R(-4, 6), d = R(1, 6); return [`세 수 ${N(a)}, x, ${J(a + 2 * d, "이")} 이 순서대로 등차수열을 이룰 때, x의 값은?`, a + d, [2 * a + 2 * d, d, a + d + 1, a + d - 1], [a, a + 2 * d, k]]; });
T(1, C3, "sigma", () => { const n = pick([4, 5, 6, 10]), a = R(1, 4), b = Z(-3, 3), s = a * n * (n + 1) / 2; return [`Σ_{k=1}^{${n}}(${P([a, b], "k")})의 값은?`, s + b * n, [s + b, s, a * n + b, s - b * n], [n, a, b]]; });
T(1, C3, "sigsq", () => { const n = R(3, 6), s = n * (n + 1) * (2 * n + 1) / 6; return [`Σ_{k=1}^{${n}}k^{2}의 값은?`, s, [(n * (n + 1) / 2) ** 2, n * (n + 1) / 2, n * n, s - n], [n]]; });
T(1, C3, "recur", () => { const a = R(1, 4), p = R(2, 3), q = Z(-2, 4), x = p * a + q; return [`a_{1}=${a}, a_{n+1}=${p}a_{n}${S(q)}일 때, a_{3}의 값은?`, p * x + q, [x, p * p * a + q, p * x, p * (p * x + q) + q], [a, p, q]]; });
T(1, D1, "limfac", () => { const a = R(-4, 5); let b; do b = R(-5, 5); while (a === b || !(a + b)); return [`lim_{x→${N(a)}}@f{${P([1, -a - b, a * b])}}{${P([1, -a])}}의 값은?`, a - b, [0, a + b, b - a, a], [a, b]]; });
T(1, D1, "liminf", () => { const a = R(1, 7), b = R(2, 6), c = Z(-5, 5), d = Z(-5, 5); return [`lim_{x→∞}@f{${P([a, c, 0])}}{${P([b, 0, d])}}의 값은?`, Q(a, b), [Q(b, a), Q(c, b), 0, Q(c, d), "∞"], [a, b]]; });
T(1, D1, "cont", () => { const a = R(1, 7); return [`f(x)=@f{x^{2}−${a * a}}{x−${a}} (x≠${a}), f(${a})=k가 x=${a}에서 연속일 때, k의 값은?`, 2 * a, [a, 0, a * a, a + 1], [a]]; });
T(1, D2, "deriv", () => { const a = Z(-3, 3), b = Z(-5, 5), k = pick([-1, 1, 2]); return [`f(x)=${P([1, a, b, 0])}일 때, f′(${N(k)})의 값은?`, 3 * k * k + 2 * a * k + b, [k ** 3 + a * k * k + b * k, 3 * k * k + 2 * a * k, 3 * k * k + a * k + b, k * k + a * k + b], [a, b, k]]; });
T(1, D2, "avg", () => { const a = Z(-4, 4), p = R(-1, 2), q = p + R(2, 4); return [`f(x)=${P([1, a, 0])}에서 x의 값이 ${N(p)}에서 ${q}까지 변할 때의 평균변화율은?`, p + q + a, [2 * p + a, 2 * q + a, (p + q + a) * (q - p), p + q], [a, p, q]]; });
T(1, D2, "slope", () => { const a = Z(-4, 4), c = Z(-5, 5), k = pick([-2, -1, 1, 2, 3]); return [`곡선 y=${P([1, a, c])} 위의 x=${N(k)}인 점에서의 접선의 기울기는?`, 2 * k + a, [k * k + a * k + c, k + a, 2 * k, 2 * k + a + c], [a, c, k]]; });
T(1, D2, "prod", () => { const a = Z(-3, 3), b = Z(-4, 4), k = pick([-1, 1]); return [`f(x)=(x${S(a)})(x^{2}${S(b)})일 때, f′(${N(k)})의 값은?`, k * k + b + (k + a) * 2 * k, [2 * k, (k + a) * (k * k + b), k * k + b, (k + a) * 2 * k], [a, b, k]]; });
T(1, D2, "vel", () => { const a = Z(-3, 3), k = R(1, 3); return [`수직선 위를 움직이는 점 P의 위치가 x=${P([1, a, 0, 0], "t")}일 때, t=${k}에서의 속도는?`, 3 * k * k + 2 * a * k, [k ** 3 + a * k * k, 6 * k + 2 * a, 3 * k * k, 3 * k * k + a * k], [a, k]]; });
T(1, D3, "anti", () => { const a = R(1, 3), b = Z(-4, 4); return [`∫(${P([3 * a, 2 * b, 0])})dx를 구하면? (C는 적분상수)`, P([a, b, 0, 0]) + "+C", [P([6 * a, 2 * b]) + "+C", P([3 * a, 2 * b, 0, 0]) + "+C", P([a, 2 * b, 0, 0]) + "+C", P([a, -b, 0, 0]) + "+C"], [a, b]]; });
T(1, D3, "defi", () => { const b = Z(-3, 4), k = R(1, 3); return [`∫_{0}^{${k}}(${P([3, 2 * b, 0])})dx의 값은?`, k ** 3 + b * k * k, [3 * k * k + 2 * b * k, k ** 3, 6 * k + 2 * b, k ** 3 + 2 * b * k], [b, k]]; });
T(1, D3, "symi", () => { const k = R(1, 2), a = R(1, 4), b = Z(-3, 3), c = Z(-5, 5); return [`∫_{−${k}}^{${k}}(${P([a, 3 * b, c, 0])})dx의 값은?`, 2 * b * k ** 3, [0, b * k ** 3, 2 * c * k, 6 * b * k * k], [a, b, c, k]]; });
T(1, E1, "repp", () => { const n = R(2, 5), r = R(2, n > 3 ? 3 : 4); return [`숫자 ${Array.from({ length: n }, (_, i) => i + 1).join(", ")} 중에서 중복을 허락하여 만들 수 있는 ${r}자리 자연수의 개수는?`, n ** r, [r ** n, n * r, n >= r ? nPr(n, r) : n + r, n ** r - 1], [n, r]]; });
T(1, E1, "same", () => { const cs = pick([[2, 1, 1], [2, 2], [3, 1], [2, 2, 1], [3, 1, 1], [3, 2], [4, 1], [2, 1, 1, 1], [4, 2]]), l = cs.map((c, i) => Array(c).fill("abcd"[i]).join(", ")).join(", "), n = cs.reduce((x, y) => x + y), v = cs.reduce((x, c) => x / fact(c), fact(n)); return [`${l}를 모두 일렬로 나열하는 경우의 수는?`, v, [fact(n), v * 2, fact(n) / fact(cs[0]), v + n], [cs]]; });
T(1, E1, "binom", () => { const n = R(3, 5), a = R(1, 3), r = R(1, n - 1); return [`(x+${a})^{${n}}의 전개식에서 ${r > 1 ? `x^{${r}}` : "x"}의 계수는?`, nCr(n, r) * a ** (n - r), [nCr(n, r), nCr(n, r) * a ** r, a ** (n - r), nCr(n, r) * a], [n, a, r]]; });
T(1, E2, "dice", () => { const k = R(3, 11), c = 6 - Math.abs(7 - k); return [`서로 다른 주사위 두 개를 던질 때, 나온 눈의 수의 합이 ${k}일 확률은?`, Q(c, 36), [Q(c + 1, 36), Q(1, 11), Q(Math.max(1, c - 1), 36), Q(1, 6), Q(c, 12)], [k]]; });
T(1, E2, "indep", () => { const a = R(2, 5), b = R(2, 5), c = R(1, b - 1); return [`두 사건 A, B가 서로 독립이고 P(A)=@f{1}{${a}}, P(B)=${fmt(Q(c, b))}일 때, P(A∩B)의 값은?`, Q(c, a * b), [Q(b + a * c, a * b), Q(1 + c, a + b), Q(a * c, b), Q(c + 1, a * b)], [a, b, c]]; });
T(1, E2, "cond", () => { const n = R(6, 10), a = R(3, n - 1), z = R(1, a - 1); return [`P(A)=${fmt(Q(a, n))}, P(A∩B)=${fmt(Q(z, n))}일 때, P(B|A)의 값은?`, Q(z, a), [Q(a * z, n * n), Q(z, n), Q(a - z, n), Q(a - z, a)], [a / n, z / n]]; });
T(1, E2, "pU", () => { const n = R(7, 12), z = R(1, 2), a = z + R(1, 3), b = z + R(1, n - a - 1 > 3 ? 3 : 1); return [`P(A)=@f{${a}}{${n}}, P(B)=@f{${b}}{${n}}, P(A∩B)=@f{${z}}{${n}}일 때, P(A∪B)의 값은?`.replace(/@f\{(\d+)\}\{(\d+)\}/g, (_, x, y) => fmt(Q(+x, +y))), Q(a + b - z, n), [Q(a + b, n), Q(a + b - 2 * z, n), Q(a * b, n * n), Q(a + b + z, n)], [a / n, b / n, z / n]]; });
T(1, E2, "coin", () => { const n = R(2, 5); return [`동전 ${n}개를 동시에 던질 때, 앞면이 적어도 한 개 나올 확률은?`, Q(2 ** n - 1, 2 ** n), [Q(1, 2 ** n), Q(1, 2), Q(n, 2 ** n), Q(2 ** n - 2, 2 ** n)], [n]]; });
T(1, E2, "ball", () => { const r = R(2, 4), w = R(1, 4), n = r + w; return [`흰 공 ${r}개, 검은 공 ${w}개가 든 주머니에서 2개를 동시에 꺼낼 때, 모두 흰 공일 확률은?`, Q(r * (r - 1), n * (n - 1)), [Q(r * r, n * n), Q(r, n), Q(2, n), Q(r, nCr(n, 2))], [r, w]]; });
T(1, E3, "ex", () => { const a = R(1, 4), b = R(1, 4), d = 2 * (a + b); return [`P(X=0)=@f{1}{2}, P(X=1)=${fmt(Q(a, d))}, P(X=2)=${fmt(Q(b, d))}일 때, E(X)의 값은?`, Q(a + 2 * b, d), [1, Q(a + b, d), Q(a + 4 * b, d), Q(2 * a + b, d)], [a / d, b / d]]; });
T(1, E3, "elin", () => { const m = R(2, 9), a = R(2, 5), b = Z(-6, 6); return [`E(X)=${m}일 때, E(${P([a, b], "X")})의 값은?`, a * m + b, [a * m, m + b, a * a * m, a * (m + b)], [m, a, b]]; });

// ───────── 심해: 미적분Ⅱ, 기하, 앞 과목 심화 ─────────
const G1 = "미적분Ⅱ · 수열의 극한", G2 = "미적분Ⅱ · 미분법", G3 = "미적분Ⅱ · 적분법", H1 = "기하 · 이차곡선", H2 = "기하 · 공간도형과 공간좌표", H3 = "기하 · 벡터";
T(2, G1, "seqlim", () => { const a = R(1, 8), b = R(2, 7), c = Z(-5, 5), d = Z(-5, 5); return [`lim_{n→∞}@f{${P([a, 0, c], "n")}}{${P([b, d, 0], "n")}}의 값은?`, Q(a, b), [Q(b, a), Q(c, d), 0, Q(a, b + 1), "∞"], [a, b]]; });
T(2, G1, "sqrtlim", () => { const a = R(1, 9); return [`lim_{n→∞}(@r{n^{2}+${C(a, "n")}}−n)의 값은?`, Q(a, 2), [0, a, 2 * a, Q(1, 2 * a), "∞"], [a]]; });
T(2, G1, "series", () => { const r = R(2, 5), a = R(1, 6), k = R(0, 1); return k ? [`Σ_{n=1}^{∞}${a > 1 ? a : ""}(@f{1}{${r}})^{n}의 값은?`, Q(a, r - 1), [Q(a * r, r - 1), Q(a, r), Q(a, r + 1), a], [a, r, k]] : [`첫째항이 ${a}, 공비가 @f{1}{${r}}인 등비급수의 합은?`, Q(a * r, r - 1), [Q(a, r - 1), Q(a * r, r + 1), a * r, a], [a, r, k]]; });
T(2, G2, "elim", () => { const a = R(2, 7); return [`lim_{x→0}(1+${a}x)^{@f{1}{x}}의 값은?`, `e^{${a}}`, ["e", "1", `e^{@f{1}{${a}}}`, `${a}e`], [a]]; });
T(2, G2, "sinlim", () => { const a = R(1, 7), b = R(2, 6), f = pick(["sin", "tan"]); return [`lim_{x→0}@f{${f} ${C(a, "x")}}{${b}x}의 값은?`, Q(a, b), [Q(b, a), 1, 0, Q(1, b), a], [a, b]]; });
T(2, G2, "explim", () => { const a = R(2, 7), b = R(1, 5), k = R(0, 1); return [k ? `lim_{x→0}@f{ln (1+${a}x)}{${C(b, "x")}}의 값은?` : `lim_{x→0}@f{e^{${a}x}−1}{${C(b, "x")}}의 값은?`, Q(a, b), [Q(b, a), 1, 0, Q(1, b), "e"], [a, b, k]]; });
T(2, G2, "dexp", () => { const a = pick([-3, -2, 2, 3, 4, 5]), e = `e^{${N(a)}x}`; return [`y=${e}의 도함수는?`, N(a) + e, [e, `${N(a)}xe^{${N(a)}x−1}`, fmt(Q(1, a)) + e, N(-a) + e], [a]]; });
T(2, G2, "xlnx", () => { const k = R(1, 6); return [`f(x)=x ln x일 때, f′(${k > 1 ? `e^{${k}}` : "e"})의 값은?`, k + 1, [k, 1, k + 2, `e^{−${k}}`], [k]]; });
T(2, G2, "dtrig", () => { const a = R(2, 6), k = R(0, 1), f = ["sin", "cos"][k], g = ["cos", "sin"][k], s = k ? "−" : "", m = k ? "" : "−"; return [`y=${f} ${a}x의 도함수는?`, `${s}${a} ${g} ${a}x`, [`${m}${a} ${g} ${a}x`, `${s}${g} ${a}x`, `${a} ${f} ${a}x`], [a, k]]; });
T(2, G2, "dtan", () => { const a = R(1, 5) * 3, k = R(0, 2), v = [Q(4, 3), 2, 4][k]; return [`f(x)=${a} tan x일 때, f′(${pi(1, [6, 4, 3][k])})의 값은?`, k ? a * v : a * 4 / 3, [a, 2 * a, 4 * a, a * 4 / 3, a / 3], [a, k]]; });
T(2, G2, "dquot", () => { const b = Z(-3, 3), k = pick([-2, -1, 1, 2].map(v => v - b)); let a; do a = R(-4, 4); while (a === b); return [`f(x)=@f{${P([1, a])}}{${P([1, b])}}일 때, f′(${N(k)})의 값은?`, Q(b - a, (k + b) ** 2), [Q(a - b, (k + b) ** 2), 1, Q(k + a, k + b), Q(b - a, k + b)], [a, b, k]]; });
T(2, G2, "chain", () => { const a = R(2, 4), n = R(3, 5), k = R(0, 1), v = pick([-1, 1, 2]), b = v - a * k; return b ? [`f(x)=(${P([a, b])})^{${n}}일 때, f′(${k})의 값은?`, n * a * v ** (n - 1), [n * v ** (n - 1), v ** n, a * v ** (n - 1), -n * a * v ** (n - 1)], [a, b, n, k]] : null; });
T(2, G2, "param", () => { const k = R(1, 2), a = Z(-1, 4), b = Z(-2, 4), d = 2 * k + a, n = 3 * k * k + b; return [`x=${P([1, a, 0], "t")}, y=${P([1, 0, b, 0], "t")}일 때, t=${k}에서의 @f{dy}{dx}의 값은?`, Q(n, d), [Q(d, n), n, d, n * d], [a, b, k]]; });
T(2, G2, "impl", () => { const [p, q, r] = pick(TRI.slice(0, 5)), s = pick([1, -1]); return [`원 x^{2}+y^{2}=${r * r} 위의 점 ${pt(p, s * q)}에서의 접선의 기울기는?`, Q(-p, s * q), [Q(p, s * q), Q(q, p), Q(-q, p), Q(-s, r)], [p, s * q]]; });
T(2, G2, "invd", () => { const a = R(1, 5), k = R(1, 2), v = k ** 3 + a * k; return [`f(x)=x^{3}+${C(a, "x")}의 역함수를 g(x)라 할 때, g′(${v})의 값은?`, Q(1, 3 * k * k + a), [3 * k * k + a, Q(1, 3 * v * v + a), Q(1, v), Q(-1, 3 * k * k + a)], [a, k, v]]; });
T(2, G2, "d2", () => { const a = R(2, 5), b = R(1, 5); return [`f(x)=e^{${a}x}+${C(b, "x^{2}")}일 때, f″(0)의 값은?`, a * a + 2 * b, [a + 2 * b, a * a, a * a + b, 1 + 2 * b], [a, b]]; });
T(2, G2, "sin2", () => { const [a, b, c] = pick(TRI.slice(0, 4)), k = R(0, 1); return [`0<θ<@f{π}{2}이고 sin θ=@f{${a}}{${c}}일 때, ${k ? "cos" : "sin"} 2θ의 값은?`, k ? Q(c * c - 2 * a * a, c * c) : Q(2 * a * b, c * c), [Q(2 * a, c), Q(a * b, c * c), Q(b, c), Q(k ? 2 * a * a - c * c : c * c - 2 * a * a, c * c), Q(2 * b, c)], [a, c, k]]; });
T(2, G2, "addf", () => { const s = pick([30, 45, 60]), b = R(1, 4) * 5, a = s - b, k = R(0, 1), v = trigName(k ? Math.cos(s * Math.PI / 180) : Math.sin(s * Math.PI / 180)); return [k ? `cos ${a}° cos ${b}°−sin ${a}° sin ${b}°의 값은?` : `sin ${a}° cos ${b}°+cos ${a}° sin ${b}°의 값은?`, v, [h1, h2, h3, "1", t3], [a, b, k]]; });
T(2, G2, "rmax", () => { const [a, b, c] = pick(TRI); return [`함수 y=${a} sin x+${b} cos x의 최댓값은?`, c, [a + b, Math.max(a, b), c * c, a * b], [a, b]]; });
T(2, G2, "sec", () => { const a = R(2, 7); return [`tan θ=${a}일 때, sec^{2} θ의 값은?`, a * a + 1, [a * a, a * a - 1, Q(1, a * a + 1), a + 1], [a]]; });
T(2, G3, "intinv", () => { const k = R(1, 5), a = R(1, 6); return [`∫_{1}^{${k > 1 ? `e^{${k}}` : "e"}}@f{${a}}{x}dx의 값은?`, a * k, [a, `e^{${a * k + 1}}`, a * k + 1, a * k - a, C(a, "e")], [a, k]]; });
T(2, G3, "intexp", () => { const a = R(2, 7), b = R(1, 5); return [`∫_{0}^{ln ${a}}${C(b, "e^{x}")}dx의 값은?`, b * (a - 1), [a * b, b * a + b, `${b > 1 ? b : ""}e^{${a}}`, a - 1], [a, b]]; });
T(2, G3, "intsin", () => { const a = R(1, 4), b = R(1, 6); return [`∫_{0}^{${pi(1, a)}}${C(b, "")} sin ${C(a, "x")} dx의 값은?`, Q(2 * b, a), [0, Q(b, a), 2 * a * b, Q(-2 * b, a), b], [a, b]]; });
T(2, G3, "parts", () => { const a = R(1, 9); return [`∫_{0}^{1}${C(a, "xe^{x}")}dx의 값은?`, a, [`${a > 1 ? a : ""}e`, a > 1 ? `${a}(e−1)` : "e−1", 2 * a, 0], [a]]; });
T(2, G3, "subst", () => { const n = R(2, 3), m = R(1, 4); return [`∫_{0}^{1}${2 * m}x(x^{2}+1)^{${n}}dx의 값은?`, Q(m * (2 ** (n + 1) - 1), n + 1), [Q(m * 2 ** (n + 1), n + 1), Q(m, n + 1), m * (2 ** (n + 1) - 1), Q(m * (2 ** n - 1), n)], [n, m]]; });
T(2, G3, "riem", () => { const p = R(1, 5), a = R(1, 6); return [`lim_{n→∞}@f{${a}}{n}Σ_{k=1}^{n}(@f{k}{n})${p > 1 ? `^{${p}}` : ""}의 값은?`, Q(a, p + 1), [a, Q(a, p), 0, Q(a, p + 2)], [a, p]]; });
T(2, H1, "parab", () => { const p = Z(-6, 6), k = R(0, 1); return k ? [`포물선 y^{2}=${4 * p < 0 ? N(4 * p) : 4 * p}x의 초점의 좌표는?`, pt(p, 0), [pt(4 * p, 0), pt(0, p), pt(-p, 0), pt(2 * p, 0)], [p, k]] : [`포물선 x^{2}=${N(4 * p)}y의 준선의 방정식은?`, `y=${N(-p)}`, [`y=${N(p)}`, `x=${N(-p)}`, `x=${N(p)}`, `y=${N(-4 * p)}`], [p, k]]; });
const EL = [[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [13, 5, 12], [13, 12, 5]];
T(2, H1, "ellF", () => { const [a, b, c] = pick(EL); return [`타원 @f{x^{2}}{${a * a}}+@f{y^{2}}{${b * b}}=1의 두 초점 사이의 거리는?`, 2 * c, [c, 2 * a, 2 * b, a + b], [a, b]]; });
T(2, H1, "ellS", () => { const a = R(3, 9), b = R(2, a - 1); return [`타원 @f{x^{2}}{${a * a}}+@f{y^{2}}{${b * b}}=1 위의 한 점에서 두 초점까지의 거리의 합은?`, 2 * a, [a, 2 * b, a * a, a + b], [a, b]]; });
T(2, H1, "hypA", () => { const a = R(1, 6); let b; do b = R(1, 6); while (b === a); const f = (p, v) => p === 1 ? `${v}^{2}` : `@f{${v}^{2}}{${p * p}}`; return [`쌍곡선 ${f(a, "x")}−${f(b, "y")}=1의 점근선 중 기울기가 양수인 것의 기울기는?`, Q(b, a), [Q(a, b), Q(b * b, a * a), Q(a * a, b * b), a * b], [a, b]]; });
T(2, H1, "hypF", () => { const [p, q, r] = pick(TRI); return [`쌍곡선 @f{x^{2}}{${p * p}}−@f{y^{2}}{${q * q}}=1의 두 초점 사이의 거리는?`, 2 * r, [r, 2 * p, 2 * q, 2 * (p + q)], [p, q]]; });
T(2, H1, "ptan", () => { const m = R(1, 4), p = R(1, 5); return [`포물선 y^{2}=${4 * p}x에 접하고 기울기가 ${m}인 직선의 y절편은?`, Q(p, m), [Q(4 * p, m), Q(m, p), p * m, Q(-p, m)], [p, m]]; });
T(2, H3, "vadd", () => { const [a, b, c, d] = Array.from({ length: 4 }, () => Z(-4, 5)), k = R(2, 3); return [`@v{a}=${pt(a, b)}, @v{b}=${pt(c, d)}일 때, ${k}@v{a}−@v{b}는?`, pt(k * a - c, k * b - d), [pt(k * a + c, k * b + d), pt(a - c, b - d), pt(k * (a - c), k * (b - d)), pt(c - k * a, d - k * b)], [a, b, c, d, k]]; });
T(2, H3, "vdot", () => { const [a, b, c, d] = Array.from({ length: 4 }, () => Z(-4, 5)); return [`@v{a}=${pt(a, b)}, @v{b}=${pt(c, d)}일 때, @v{a}·@v{b}의 값은?`, a * c + b * d, [a * c - b * d, a * d + b * c, a + b + c + d, a * b + c * d], [a, b, c, d]]; });
T(2, H3, "vmag", () => { const [p, q, r] = pick(TRI), a = R(-3, 3), b = R(-3, 3); return [`A${pt(a, b)}, B${pt(a - p, b + q)}일 때, |@v{AB}|의 값은?`, r, [p + q, r * r, Math.abs(p - q), r + 2], [p, q]]; });
T(2, H3, "vperp", () => { const a = R(1, 3), k = Z(-4, 4), b = pick([1, 2, 3].filter(v => a * k % v === 0)), d = -a * k / b; return [`@v{a}=${pt(a, b)}, @v{b}=${J(`(k, ${N(d)})`, "이")} 서로 수직일 때, k의 값은?`, k, [-k, Q(a * d, b), k + 1, a * b + d], [a, b, d]]; });
T(2, H3, "vang", () => { const a = R(1, 6) * 2, b = R(1, 5), k = R(0, 1); return [`|@v{a}|=${a}, |@v{b}|=${b}이고 두 벡터가 이루는 각의 크기가 ${k ? 120 : 60}°일 때, @v{a}·@v{b}의 값은?`, (k ? -1 : 1) * a * b / 2, [a * b, -a * b, (k ? 1 : -1) * a * b / 2, a + b], [a, b, k]]; });
T(2, H3, "vlen2", () => { const a = R(1, 5), b = R(1, 5), d = R(1 - a * b, a * b - 1) || 0; return [`|@v{a}|=${a}, |@v{b}|=${b}, @v{a}·@v{b}=${N(d)}일 때, |@v{a}+@v{b}|^{2}의 값은?`, a * a + b * b + 2 * d, [a * a + b * b + d, (a + b) ** 2, a * a + b * b, a * a + b * b - 2 * d], [a, b, d]]; });
T(2, H2, "d3", () => { const [p, q, s, r] = pick([[1, 2, 2, 3], [2, 1, 2, 3], [2, 3, 6, 7], [6, 2, 3, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 4, 4, 6]]), a = R(-2, 3), b = R(-2, 3), c = R(-2, 3); return [`두 점 A${pt(a, b, c)}, B${pt(a + p, b - q, c + s)} 사이의 거리는?`, r, [p + q + s, r + 1, r - 1, r * r], [p, q, s]]; });
T(2, H2, "sphere", () => { const a = Z(-3, 3), b = Z(-3, 3), c = Z(-3, 3), r = R(2, 6), k = a * a + b * b + c * c - r * r, t = (n, v) => (n < 0 ? "−" : "+") + Math.abs(n) + v; return k ? [`구 x^{2}+y^{2}+z^{2}${t(-2 * a, "x")}${t(-2 * b, "y")}${t(-2 * c, "z")}${S(k)}=0의 반지름의 길이는?`, r, [r * r, r + 1, 2 * r, r - 1], [a, b, c, k]] : null; });
T(2, H2, "proj", () => { const [d, f] = pick([[60, s => Q(s, 2)], [45, s => `${s / 2 === 1 ? "" : s / 2}@r{2}`], [30, s => `${s / 2 === 1 ? "" : s / 2}@r{3}`]]), s = R(1, 9) * 2; return [`넓이가 ${s}인 도형이 평면 α와 이루는 각의 크기가 ${d}°일 때, 이 도형의 α 위로의 정사영의 넓이는?`, f(s), [Q(s, 2), `${s / 2 === 1 ? "" : s / 2}@r{2}`, `${s / 2 === 1 ? "" : s / 2}@r{3}`, 2 * s, s], [s, d]]; });
T(2, H2, "symm3", () => { const a = Z(-5, 5), b = Z(-5, 5), c = Z(-5, 5), k = R(0, 3), z = [pt(a, b, -c), pt(-a, b, c), pt(a, -b, -c), pt(-a, -b, -c), pt(a, -b, c)]; return [`점 ${J(pt(a, b, c), "을")} ${["xy평면", "yz평면", "x축", "원점"][k]}에 대하여 대칭이동한 점은?`, z[k], z, [a, b, c, k]]; });
T(2, E1 + " 심화", "nH", () => { const n = R(2, 4), r = R(2, 6), k = R(0, 1), v = nCr(n + r - 1, r); return [k ? `방정식 ${["x+y", "x+y+z", "x+y+z+w"][n - 2]}=${r}의 음이 아닌 정수해의 개수는?` : `_{${n}}H_{${r}}의 값은?`, v, [n >= r ? nCr(n, r) : v + 2, n ** r, nCr(n + r, r), nCr(r + 1, 2)], [n, r]]; });
T(2, E3 + " 심화", "bino", () => { const [d, u] = pick([[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 1], [6, 1]]), n = d * d * R(1, d < 4 ? 8 : 4), e = n * u / d, v = e * (d - u) / d, k = R(0, 1); return [`확률변수 X가 이항분포 ${J(`B(${n}, @f{${u}}{${d}})`, "을")} 따를 때, ${k ? "V" : "E"}(X)의 값은?`, k ? v : e, [k ? e : v, Q(n, 2 * d + 1), e + 1, n - e, e * e], [n, u / d, k]]; });
T(2, E3 + " 심화", "ex2", () => { const m = R(2, 7), v = R(1, 9); return [`E(X)=${m}, V(X)=${v}일 때, E(X^{2})의 값은?`, m * m + v, [m * m, m * m - v, m + v, m * v], [m, v]]; });
T(2, E3 + " 심화", "vlin", () => { const v = R(1, 6), a = pick([-3, -2, 2, 3, 4]), b = Z(-7, 7); return [`V(X)=${v}일 때, V(${P([a, b], "X")})의 값은?`, a * a * v, [a * v, a * a * v + b, a * v + b, Math.abs(a) * v], [v, a, b]]; });
T(2, E3 + " 심화", "norm", () => { const m = R(4, 12) * 5, s = R(2, 6), z = pick([-2, -1, 1, 2, 3]); return [`X가 정규분포 N(${m}, ${s}^{2})을 따를 때, X=${J(m + z * s, "을")} 표준화한 Z의 값은?`, z, [-z, z * s, Q(z, s), z + 1], [m, s, m + z * s]]; });
T(2, E3 + " 심화", "xbar", () => { const n = pick([4, 9, 16, 25, 36]), q = Math.sqrt(n), s = q * R(1, 5); return [`모표준편차가 ${s}인 모집단에서 크기가 ${n}인 표본을 임의추출할 때, 표본평균의 표준편차는?`, s / q, [s, Q(s, n), s * q, s / q + 1], [s, n]]; });
T(2, D2 + " 심화", "extr", () => { const a = R(1, 3), b = Z(-6, 6), k = R(0, 1); return [`함수 f(x)=${P([1, 0, -3 * a * a, b])}의 ${k ? "극솟값" : "극댓값"}은?`, (k ? -2 : 2) * a ** 3 + b, [(k ? 2 : -2) * a ** 3 + b, b, a, 2 * a ** 3 - b], [a, b, k]]; });
T(2, D2 + " 심화", "roots", () => { const k = R(-4, 4); return [`방정식 x^{3}−3x=${N(k)}의 서로 다른 실근의 개수는?`, Math.abs(k) < 2 ? 3 : Math.abs(k) === 2 ? 2 : 1, [0, 1, 2, 3], [k]]; });
T(2, D2 + " 심화", "ytan", () => { const c = Z(-5, 5), k = pick([-3, -2, -1, 1, 2, 3]); return [`곡선 y=x^{2}${S(c)} 위의 x=${N(k)}인 점에서의 접선의 y절편은?`, c - k * k, [c, 2 * k, k * k + c, c - 2 * k], [c, k]]; });
T(2, D3 + " 심화", "area2", () => { const a = R(1, 6); return [`곡선 y=${P([1, -a, 0])}와 x축으로 둘러싸인 도형의 넓이는?`, Q(a ** 3, 6), [Q(a ** 3, 3), Q(a ** 3, 2), Q(a * a, 6), Q(-(a ** 3), 6)], [a]]; });
T(2, D3 + " 심화", "dint", () => { const a = Z(-4, 4), k = R(1, 4); return [`f(x)=∫_{1}^{x}(${P([1, a, 0], "t")})dt일 때, f′(${k})의 값은?`, k * k + a * k, [2 * k + a, 0, k * k + a * k - 1 - a, k * k], [a, k]]; });
T(2, D3 + " 심화", "absi", () => { const a = R(1, 6); return [`∫_{0}^{${2 * a}}|x−${a}|dx의 값은?`, a * a, [0, 2 * a * a, Q(a * a, 2), 2 * a], [a]]; });
T(2, C3 + " 심화", "tele", () => { const n = R(4, 20); return [`Σ_{k=1}^{${n}}@f{1}{k(k+1)}의 값은?`, Q(n, n + 1), [Q(1, n + 1), Q(n + 1, n), Q(n - 1, n), Q(n, n + 2)], [n]]; });
T(2, C3 + " 심화", "sn", () => { const c = Z(-3, 6), k = R(3, 9); return [`수열 {a_{n}}의 첫째항부터 제n항까지의 합이 S_{n}=${P([1, c, 0], "n")}일 때, a_{${k}}의 값은?`, 2 * k - 1 + c, [k * k + c * k, 2 * k + c, 2 * k + 1 + c, 2 * k - 1], [c, k]]; });
T(2, C2 + " 심화", "cosr", () => { const b = R(2, 7), c = R(2, 7), k = R(0, 1), v = b * b + c * c; return [`삼각형 ABC에서 b=${b}, c=${c}, A=${k ? 120 : 60}°일 때, a^{2}의 값은?`, v + (k ? 1 : -1) * b * c, [v, v - (k ? 1 : -1) * b * c, v + (k ? 2 : -2) * b * c, b * c], [b, c, k]]; });
T(2, C2 + " 심화", "sc", () => { const a = R(2, 5), s = pick([1, -1]); return [`sin θ+cos θ=${fmt(Q(s, a))}일 때, sin θ cos θ의 값은?`, Q(1 - a * a, 2 * a * a), [Q(a * a - 1, 2 * a * a), Q(1 - a * a, a * a), Q(1, 2 * a * a), Q(1, a * a)], [s, a]]; });
T(2, C1 + " 심화", "abc", () => { const [x, y] = pick([[2, 3], [3, 7], [3, 5], [2, 7]]), p = R(1, 3), q = R(1, 3), e = (n, v) => n === 1 ? v : n + v; return [`log ${x}=a, log ${y}=b일 때, log ${J(x ** p * y ** q, "을")} a, b로 나타내면?`, `${e(p, "a")}+${e(q, "b")}`, [`${e(q, "a")}+${e(p, "b")}`, `${e(p * q, "ab")}`, `${e(p + 1, "a")}+${e(q, "b")}`, `${e(p, "a")}+${e(q + 1, "b")}`], [x, y, p, q]]; });

// ───────── 문제 고르기 ─────────
const near = a => typeof a === "number" ? (a > 0 ? [a + 1, a + 2, a > 1 ? a - 1 : a + 3, 2 * a, a + 4] : a < 0 ? [a - 1, -a, a - 2, a + 1, 2 * a] : [1, 2, -1, -2])
  : a && a.d ? a.n % a.d === 0 ? near(a.n / a.d) : [Q(a.n + (a.n > 0 ? 1 : -1), a.d), Q(a.n, a.d + 1), Q(2 * a.n, a.d), Q(-a.n, a.d), Q(a.d, a.n), Q(a.n, a.d + 2)] : [];
function build(t) {
  let m; do m = t.make(); while (!m);
  const chance = t.topic.endsWith("· 확률");      // 확률 문제의 보기는 0보다 크고 1 이하인 것만
  const [q, a, wrong, p] = m, right = fmt(a), list = [right];
  for (const w of [...shuffle(wrong), ...shuffle(near(a))]) { if (list.length > 3) break; if (typeof w === "object" && !(w.d && w.n) || chance && !(w.n / w.d > 0 && w.n / w.d <= 1)) continue; const s = fmt(w); if (!list.includes(s)) list.push(s); }
  const mixed = shuffle(list); return { id: t.id, stage: t.stage, topic: t.topic, q, a: mixed, correct: mixed.indexOf(right), p };
}
// 한 바다의 유형을 섞어 한 바퀴 다 낸 뒤에 다시 섞는다. 새 판을 시작해도 이어지므로 같은 유형이 금방 또 나오지 않는다.
const bags = {};
function next(stage) {
  if (!bags[stage]?.length) bags[stage] = shuffle(types.filter(t => t.stage === stage));
  return build(bags[stage].pop());
}

// 깊은 수심(2026-12-29 사용자 "난이도 쉬움부터 어려움까지 랜덤으로"): 세 난이도를 두 번씩 섞어 꺼내서 한쪽만 이어지지 않게 한다
let levels = [];
function mixed() { if (!levels.length) levels = shuffle([0, 0, 1, 1, 2, 2]); return next(levels.pop()); }

// ───────── 식 그리기 (인터넷이 끊겨도 되게 수식 라이브러리 없이) ─────────
const box = (cls, ...kids) => { const e = document.createElement("span"); e.className = cls; e.append(...kids); return e; };
function parse(s) {
  const out = [], arg = i => { let d = 0, j = i; do { if (s[j] === "{") d++; if (s[j] === "}") d--; j++; } while (d); return [s.slice(i + 1, j - 1), j]; };
  let i = 0;
  while (i < s.length) {
    const two = s.slice(i, i + 2);
    if (s[i] === "@") {
      const [x, j] = arg(i + 2); i = j;
      if (two === "@f") { const [y, k] = arg(i); i = k; out.push(box("m-frac", box("m-num", ...parse(x)), box("m-den", ...parse(y)))); }
      else if (two === "@m") out.push(box("m-mat", ...x.split(";").flatMap(r => r.split(",").map(c => box("m-cell", ...parse(c))))));
      else out.push(box({ "@r": "m-root", "@v": "m-vec", "@l": "m-line" }[two], ...parse(x)));
    } else if (two === "_{" || two === "^{") {
      const [x, j] = arg(i + 1); i = j; const last = out.at(-1);
      if (two === "_{" && last === "lim") out.push(box("m-lim", "lim", box("m-under", ...parse(x)))), out.splice(-2, 1);
      else if (two === "_{" && s.slice(i, i + 2) === "^{") { const [y, k] = arg(i + 1); i = k; out.push(box("m-both", box("m-up", ...parse(y)), box("m-down", ...parse(x)))); }
      else out.push(box(two === "_{" ? "m-sub" : "m-sup", ...parse(x)));
    } else {
      const m = /^(sin|cos|tan|sec|log|ln|lim)|^[a-z]′*″*|^[∫Σ]|^[^@_^a-z∫Σ]+|^./.exec(s.slice(i))[0]; i += m.length;
      out.push(/^[∫Σ]$/.test(m) ? box(m === "∫" ? "m-op m-int" : "m-op", m) : /^[a-z]′*″*$/.test(m) ? box(/[′″]/.test(m) ? "m-var m-prime" : "m-var", m) : m);
    }
  }
  return out;
}
const plain = s => { let t; do { t = s; s = s.replace(/@f\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)").replace(/@r\{([^{}]*)\}/g, "루트($1)").replace(/@[vlm]\{([^{}]*)\}/g, "$1").replace(/\^\{([^{}]*)\}/g, "^($1)").replace(/_\{([^{}]*)\}/g, "_$1"); } while (t !== s); return s; };
// 괄호 안(좌표 등)은 줄 끝에서 갈라지지 않게 붙는 빈칸으로 바꾼다
const show = (el, s, before = "") => { el.replaceChildren(); el.append(before, ...parse(s.replace(/\([^()가-힣]*\)/g, m => m.replace(/ /g, "\u00a0")))); };
window.spongeMath = { types, build, next, mixed, show, plain };
})();
