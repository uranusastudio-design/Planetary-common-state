/** PCS-MVL · Research axis · geometry, time t, temperature T.
 *
 * Alvin's research direction is 《千禧年七題不是孤島》: look at the seven Millennium
 * problems through one common ground. This file writes that down so a tool can test
 * it, support it or refute it. Whether the seven share an origin is a question
 * here, never a premise.
 *
 * t is time and T is temperature, always written apart, as in the paper "Number and
 * Shulv" (doi 10.5281/zenodo.25589194). There too: a numerical value is computed,
 * data is observed.
 */
export const AXIS_VERSION = 'pcs-mvl-research-axis-0.1.0';

export const AXES = Object.freeze({
  geometry: { zh: '幾何', en: 'Geometry', symbol: null },
  time: { zh: '時間', en: 'Time', symbol: 't' },
  temperature: { zh: '溫度', en: 'Temperature', symbol: 'T' },
});

/** How firmly something is there. An order of kinds, never a score. */
export const LEVEL = Object.freeze({
  IN_STATEMENT: { zh: '題目本身就有', en: 'In the problem itself', established: true },
  IN_PROOF: { zh: '在已被接受的證明裡', en: 'In the accepted proof', established: true },
  IN_EQUIVALENT: { zh: '在等價的說法裡', en: 'In an equivalent form', established: true },
  NEARBY_THEOREM: { zh: '在旁邊的定理裡', en: 'In a theorem next to it', established: true },
  SAME_SHAPE: { zh: '只有長得像', en: 'Same shape only', established: false },
  NOT_FOUND: { zh: '沒找到', en: 'Not found', established: false },
});

export const SOURCES = Object.freeze({
  CLAY_POINCARE: { short: 'Clay · Milnor', text: 'J. Milnor, The Poincaré Conjecture, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/06/poincare.pdf' },
  CLAY_HODGE: { short: 'Clay · Deligne', text: 'P. Deligne, The Hodge Conjecture, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/06/hodge.pdf' },
  CLAY_RIEMANN: { short: 'Clay · Bombieri', text: 'E. Bombieri, The Riemann Hypothesis, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/05/riemann.pdf' },
  CLAY_BSD: { short: 'Clay · Wiles', text: 'A. Wiles, The Birch and Swinnerton-Dyer Conjecture, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf' },
  CLAY_YANG_MILLS: { short: 'Clay · Jaffe–Witten', text: 'A. Jaffe and E. Witten, Quantum Yang–Mills Theory, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/06/yangmills.pdf' },
  CLAY_NAVIER_STOKES: { short: 'Clay · Fefferman', text: 'C. L. Fefferman, Existence and Smoothness of the Navier–Stokes Equation, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf' },
  CLAY_P_VS_NP: { short: 'Clay · Cook', text: 'S. Cook, The P versus NP Problem, Clay Mathematics Institute', url: 'https://www.claymath.org/wp-content/uploads/2022/06/pvsnp.pdf' },
  CLAY_STATUS: { short: 'Clay, 2026-12-23', text: 'Clay Mathematics Institute, The Millennium Prize Problems (page) and update of 23 December 2026', url: 'https://www.claymath.org/news/millennium-prize-problems-update-2/' },
  PERELMAN: { short: 'Perelman 2002', text: 'G. Perelman, The entropy formula for the Ricci flow and its geometric applications, 2002, §1 and §5', url: 'https://arxiv.org/abs/math/0211159' },
  PERELMAN_SURGERY: { short: 'Perelman 2003a', text: 'G. Perelman, Ricci flow with surgery on three-manifolds, 2003', url: 'https://arxiv.org/abs/math/0303109' },
  PERELMAN_EXTINCTION: { short: 'Perelman 2003b', text: 'G. Perelman, Finite extinction time for the solutions to the Ricci flow on certain three-manifolds, 2003', url: 'https://arxiv.org/abs/math/0307245' },
  HAMILTON: { short: 'Hamilton 1982', text: 'R. S. Hamilton, Three-manifolds with positive Ricci curvature, J. Differential Geom. 17, 1982', url: 'https://doi.org/10.4310/jdg/1214436922' },
  MORGAN_TIAN: { short: 'Morgan–Tian 2006', text: 'J. Morgan and G. Tian, Ricci Flow and the Poincaré Conjecture, 2006, a detailed proof written out by others', url: 'https://arxiv.org/abs/math/0607607' },
  THETA: { short: 'Biane–Pitman–Yor 2001', text: 'P. Biane, J. Pitman and M. Yor, Probability laws related to the Jacobi theta and Riemann zeta functions, and Brownian excursions, Bull. Amer. Math. Soc. 38, 2001, §2.1', url: 'https://doi.org/10.1090/S0273-0979-01-00912-0' },
  RODGERS_TAO: { short: 'Rodgers–Tao 2020', text: 'B. Rodgers and T. Tao, The de Bruijn–Newman constant is non-negative, Forum Math. Pi 8, 2020', url: 'https://arxiv.org/abs/1801.05914' },
  PLATT_TRUDGIAN: { short: 'Platt–Trudgian 2021', text: 'D. Platt and T. Trudgian, The Riemann hypothesis is true up to 3·10¹², Bull. London Math. Soc. 53, 2021, Corollary 2', url: 'https://arxiv.org/abs/2004.09765' },
  BOST_CONNES: { short: 'Bost–Connes 1995', text: 'J.-B. Bost and A. Connes, Hecke algebras, type III factors and phase transitions…, Selecta Math. 1, 1995', url: 'https://doi.org/10.1007/BF01589495' },
  MILGRAM_ROSENBLOOM: { short: 'Milgram–Rosenbloom 1951', text: 'A. N. Milgram and P. C. Rosenbloom, Harmonic forms and heat conduction, PNAS 37, 1951', url: 'https://doi.org/10.1073/pnas.37.3.180' },
  MCKEAN_SINGER: { short: 'McKean–Singer 1967', text: 'H. P. McKean and I. M. Singer, Curvature and the eigenvalues of the Laplacian, J. Differential Geom. 1, 1967', url: 'https://doi.org/10.4310/jdg/1214427880' },
  KAC: { short: 'Kac 1966', text: 'M. Kac, Can one hear the shape of a drum?, Amer. Math. Monthly 73, 1966', url: 'https://doi.org/10.2307/2313748' },
  GORDON_WEBB_WOLPERT: { short: 'Gordon–Webb–Wolpert 1992', text: 'C. Gordon, D. L. Webb and S. Wolpert, One cannot hear the shape of a drum, Bull. Amer. Math. Soc. 27, 1992', url: 'https://doi.org/10.1090/S0273-0979-1992-00289-6' },
  WITTEN: { short: 'Witten 1991', text: 'E. Witten, On quantum gauge theories in two dimensions, Comm. Math. Phys. 141, 1991', url: 'https://doi.org/10.1007/BF02100009' },
  MODULARITY: { short: 'Breuil–Conrad–Diamond–Taylor 2001', text: 'C. Breuil, B. Conrad, F. Diamond and R. Taylor, On the modularity of elliptic curves over Q, J. Amer. Math. Soc. 14, 2001', url: 'https://doi.org/10.1090/S0894-0347-01-00370-8' },
  ATKIN_LEHNER: { short: 'Atkin–Lehner 1970', text: 'A. O. L. Atkin and J. Lehner, Hecke operators on Γ₀(m), Math. Ann. 185, 1970', url: 'https://doi.org/10.1007/BF01359701' },
  ANNEALING: { short: 'Kirkpatrick–Gelatt–Vecchi 1983', text: 'S. Kirkpatrick, C. D. Gelatt and M. P. Vecchi, Optimization by simulated annealing, Science 220, 1983', url: 'https://doi.org/10.1126/science.220.4598.671' },
  NASA_EARTH: { short: 'NASA Earth Fact Sheet', text: 'NASA, Earth Fact Sheet, last updated 15 November 2024', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html' },
});

const cell = (level, zh, en, sources) => ({ level, zh, en, sources });

/** `heat` is the one kind of mechanism asked about in all seven: something spreading out as time passes.
 *  What spreads differs from problem to problem, so it is a kind, not one and the same thing. */
export const PROBLEMS = Object.freeze([
  {
    id: 'POINCARE', zh: '龐加萊', en: 'Poincaré', clay: 'SOLVED', check: 'poincare/curvature-flows-like-heat',
    heat: cell('IN_PROOF', '證明靠的是 Ricci 流：讓曲率像熱一樣擴散、抹平。漢米爾頓開的路，佩雷爾曼用三篇論文走完，再由別的數學家把細節寫全。克雷的官方文件自己就拿「加熱一根冷棒」來解釋。', 'The proof runs on the Ricci flow, which spreads curvature the way heat spreads. Hamilton opened the way, Perelman finished it in three papers, and other mathematicians then wrote out the details. Clay’s own description explains it with a cold rod heated at one end.', ['CLAY_POINCARE', 'HAMILTON', 'PERELMAN', 'PERELMAN_SURGERY', 'PERELMAN_EXTINCTION', 'MORGAN_TIAN']),
    geometry: cell('IN_STATEMENT', '題目問的就是三維空間的形狀。', 'The question is about the shape of a three-dimensional space.', ['CLAY_POINCARE']),
    time: cell('IN_PROOF', '形狀隨流動的時間 t 演化。這是數學上的時間，不是時鐘。', 'The shape evolves with the flow’s time t. It is a mathematical time, not a clock.', ['HAMILTON', 'PERELMAN']),
    temperature: cell('SAME_SHAPE', '佩雷爾曼論文第 5 節把流動的參數 τ 叫做溫度，並算出熵。但那一節的標題就叫「統計上的類比」，所以這裡只算長得像。', 'Section 5 of Perelman’s paper calls the flow’s parameter τ the temperature and computes an entropy. The section is titled “A statistical analogy”, so here it counts only as the same shape.', ['PERELMAN']),
    refute: { zh: '找到一段不經過 Ricci 流的完整證明，「一定要靠熱流」就不成立。', en: 'A complete proof that never uses the Ricci flow would show that heat is not necessary.' },
  },
  {
    id: 'RIEMANN', zh: '黎曼', en: 'Riemann', clay: 'ACTIVE', check: 'riemann/zeta-comes-from-heat',
    heat: cell('IN_EQUIVALENT', '黎曼猜想可以改寫成熱方程的問題：讓函數沿熱方程倒著演化，有一個臨界時刻 Λ。猜想成立，等於 Λ ≤ 0。已經發表的結果是 0 ≤ Λ ≤ 0.2。', 'The hypothesis can be restated through the heat equation: evolve a function by the backward heat equation and there is a critical moment Λ. The hypothesis is the same as Λ ≤ 0. The published result is 0 ≤ Λ ≤ 0.2.', ['RODGERS_TAO', 'PLATT_TRUDGIAN']),
    geometry: cell('NEARBY_THEOREM', 'ζ 的對稱性可以從圓上的熱推出來。另外，換成有限體上的曲線，同樣的猜想已經由韋伊證明。題目本身講的是零點的位置。', 'The symmetry of ζ can be derived from heat on a circle. And for curves over finite fields the same statement is a theorem, proved by Weil. The problem itself is about where zeros lie.', ['THETA', 'CLAY_RIEMANN']),
    time: cell('IN_EQUIVALENT', 't 是熱方程的時間。題目本身沒有時間。', 't is the time in the heat equation. The problem itself has no time in it.', ['RODGERS_TAO']),
    temperature: cell('NEARBY_THEOREM', '有一個量子統計系統，它的配分函數剛好就是 ζ，變數是溫度的倒數。這個定理沒有談到零點。', 'There is a quantum statistical system whose partition function is exactly ζ, with inverse temperature as the variable. That theorem says nothing about the zeros.', ['BOST_CONNES']),
    refute: { zh: '算出 Λ > 0，黎曼猜想就被推翻。', en: 'Showing Λ > 0 would refute the Riemann hypothesis.' },
  },
  {
    id: 'NAVIER_STOKES', zh: '納維—斯托克斯', en: 'Navier–Stokes', clay: 'ACTIVE', check: 'navier-stokes/vortex-cools-like-heat',
    heat: cell('IN_STATEMENT', '方程式裡的黏滯項 νΔu，就是熱傳導用的那個算子。難的是另外那一項：流體自己推自己。', 'The viscosity term νΔu in the equation is the very operator of heat conduction. The hard part is the other term, the fluid pushing itself.', ['CLAY_NAVIER_STOKES']),
    geometry: cell('IN_STATEMENT', '流體充滿三維空間，或週期性的三維空間。', 'A fluid filling three-dimensional space, or a periodic one.', ['CLAY_NAVIER_STOKES']),
    time: cell('IN_STATEMENT', '題目問的就是解能不能在所有時間 t ≥ 0 都保持光滑。', 'The question is whether solutions stay smooth for all time t ≥ 0.', ['CLAY_NAVIER_STOKES']),
    temperature: cell('NOT_FOUND', '官方題目裡沒有溫度。真實的大氣和海洋有，但加進去就是另一組方程式，不是這一題。', 'There is no temperature in the official problem. Real air and sea have one, but adding it gives a different set of equations, not this problem.', ['CLAY_NAVIER_STOKES']),
    refute: { zh: '在官方題目的假設裡找到溫度，這一格就要改。', en: 'Finding temperature among the official hypotheses would change this entry.' },
  },
  {
    id: 'BSD', zh: 'BSD', en: 'Birch–Swinnerton-Dyer', clay: 'ACTIVE', check: 'bsd/curve-has-the-same-mirror',
    heat: cell('SAME_SHAPE', '橢圓曲線的函數有一面「y 變 1/y」的鏡子，跟黎曼那邊熱函數的鏡子長得一樣。但它不是熱方程的解，我們沒找到把這一題變成熱流問題的定理。', 'An elliptic curve’s function has a “y to 1/y” mirror of the same shape as the heat function behind ζ. It does not solve the heat equation, and we found no theorem turning this problem into one about heat.', ['MODULARITY', 'ATKIN_LEHNER']),
    geometry: cell('IN_STATEMENT', '題目講的是橢圓曲線這種幾何物件上的有理點。', 'The problem is about rational points on elliptic curves.', ['CLAY_BSD']),
    time: cell('NOT_FOUND', '官方文件裡一次都沒有出現「時間」。', 'The word “time” does not occur once in the official description.', ['CLAY_BSD']),
    temperature: cell('NOT_FOUND', '官方文件裡沒有溫度，也沒有熱。', 'Neither temperature nor heat occurs in the official description.', ['CLAY_BSD']),
    refute: { zh: '一條把這一題等價改寫成熱流的定理，會把「長得像」升級。', en: 'A theorem restating this problem through heat flow would lift it above “same shape”.' },
  },
  {
    id: 'HODGE', zh: '霍奇', en: 'Hodge', clay: 'UNSOLVED', check: 'hodge/heat-counts-holes',
    heat: cell('NEARBY_THEOREM', '霍奇「定理」可以用熱流證明：讓熱散到不再變化，剩下的數目就等於形狀的洞數（數學上叫貝蒂數）。霍奇「猜想」問的是另一件事：其中特別的一種，叫霍奇類，能不能由代數圖形拼出來。熱流沒有回答。', 'Hodge’s theorem can be proved with heat: let it spread until nothing changes, and the number of things that remain equals the number of holes in the shape (its Betti numbers). Hodge’s conjecture asks something else: whether one special kind, the Hodge classes, can be built from algebraic pieces. Heat does not answer that.', ['MILGRAM_ROSENBLOOM', 'MCKEAN_SINGER']),
    geometry: cell('IN_STATEMENT', '題目講的是代數簇，也就是多項式方程式畫出的形狀。', 'The problem is about algebraic varieties, shapes cut out by polynomial equations.', ['CLAY_HODGE']),
    time: cell('NEARBY_THEOREM', '只在熱流的證明裡有。官方文件裡一次都沒有出現「時間」。', 'Only in the heat-flow proof of the theorem. The word “time” does not occur in the official description.', ['MILGRAM_ROSENBLOOM', 'CLAY_HODGE']),
    temperature: cell('SAME_SHAPE', '散開的量跟溫度走同一種方程，所以只算長得像：它是數學上的「微分形式」，不是哪個東西的溫度。官方文件裡沒有溫度。', 'What spreads obeys the same kind of equation a temperature does, so it counts only as the same shape: it is a differential form, not the temperature of anything. The official description has none.', ['MILGRAM_ROSENBLOOM', 'CLAY_HODGE']),
    refute: { zh: '找到一個霍奇類是代數圖形拼不出來的，霍奇猜想就被推翻。熱流的部分是定理，不受影響。', en: 'One Hodge class that no algebraic pieces can build would refute the conjecture. The heat part is a theorem and would stand.' },
  },
  {
    id: 'YANG_MILLS', zh: '楊—米爾斯', en: 'Yang–Mills', clay: 'UNSOLVED', check: 'yang-mills/gauge-group-has-a-gap',
    heat: cell('NEARBY_THEOREM', '二維的楊—米爾斯可以完全算出來，答案就是對稱群上的熱。官方題目要的是四維，還沒有人做出來。', 'In two dimensions the theory can be solved, and the answer is heat on the symmetry group. The official problem is four-dimensional, and nobody has done that.', ['WITTEN', 'CLAY_YANG_MILLS']),
    geometry: cell('IN_STATEMENT', '題目講的是四維空間上的場和它的曲率。', 'The problem is about fields on four-dimensional space and their curvature.', ['CLAY_YANG_MILLS']),
    time: cell('IN_STATEMENT', '質量間隙是能量的間隙，而能量就是推動時間的那個量。', 'The mass gap is a gap in energy, and energy is what moves the theory through time.', ['CLAY_YANG_MILLS']),
    temperature: cell('NOT_FOUND', '官方題目裡沒有溫度，這個字只在一筆參考文獻的標題裡出現過。', 'There is no temperature in the official problem. The word occurs only in the title of one reference.', ['CLAY_YANG_MILLS']),
    refute: { zh: '證明四維理論不存在，或沒有間隙，這一題的期待就被推翻。', en: 'Showing that the four-dimensional theory does not exist, or has no gap, would refute the expectation.' },
  },
  {
    id: 'P_VS_NP', zh: 'P vs NP', en: 'P vs NP', clay: 'UNSOLVED', check: 'p-vs-np/cooling-finds-the-least-broken',
    heat: cell('NOT_FOUND', '沒找到熱流。', 'No heat flow found.', ['CLAY_P_VS_NP']),
    geometry: cell('NOT_FOUND', '官方文件裡一次都沒有出現「幾何」，題目講的是字串和計算步驟。', 'The word “geometry” does not occur once in the official description. The problem is about strings and steps.', ['CLAY_P_VS_NP']),
    time: cell('IN_STATEMENT', '有「時間」，但它數的是計算步驟，不是物理時間。', 'There is a time, but it counts computing steps. It is not physical time.', ['CLAY_P_VS_NP']),
    temperature: cell('SAME_SHAPE', '可以把找答案比作降溫：越冷越靠近錯最少的解。這是好用的演算法，不是這一題的定理。我們的檢查仍然要把每一種可能都列出來。', 'Searching can be compared to cooling: the colder, the closer to the fewest mistakes. It is a useful algorithm, not a theorem about this problem. Our check still has to list every case.', ['ANNEALING']),
    refute: { zh: '一條把 P vs NP 等價改寫成幾何或溫度問題的定理，會改變這一列。', en: 'A theorem restating P vs NP through geometry or temperature would change this row.' },
  },
]);

/** Clay's three groups, as its page showed them on the day named. */
export const CLAY_STATUS = Object.freeze({
  readOn: '2026-12-24', source: 'CLAY_STATUS',
  SOLVED: { zh: '已解開', en: 'Solved' }, ACTIVE: { zh: '進行中', en: 'Active' }, UNSOLVED: { zh: '還沒解', en: 'Unsolved' },
});

export const VERDICT = Object.freeze({
  SUPPORTED: { zh: '支持', en: 'Supported' },
  SUPPORTED_IN_PART: { zh: '部分支持', en: 'Supported in part' },
  REFUTED: { zh: '推翻', en: 'Refuted' },
  NOT_ESTABLISHED: { zh: '還不能說', en: 'Not established' },
});

export const heatEstablished = () => PROBLEMS.filter((p) => LEVEL[p.heat.level].established).map((p) => p.id);

/**
 * The research questions, judged from the table above, from the words counted in
 * Clay's documents, and from the checks. Nothing is typed in as a verdict: change
 * the evidence and the verdict changes.
 */
export function judge({ census, passed }) {
  const ok = (id) => passed(id) === true;
  const documents = Object.entries(census.documents);
  const without = documents.filter(([, x]) => x.body.temperature === 0).map(([id]) => id);
  const bare = documents.filter(([, x]) => x.body.temperature + x.body.heat + x.body.time === 0).map(([id]) => id);
  const heat = heatEstablished();
  const heatChecked = heat.filter((id) => ok(PROBLEMS.find((p) => p.id === id).check));
  const linked = ok('core/rod-cools-by-its-length') && ok('core/shape-is-heard-in-the-heat');
  return Object.freeze([
    {
      id: 'Q1', verdict: linked ? 'SUPPORTED' : 'NOT_ESTABLISHED',
      ask: { zh: '幾何、時間、溫度，三者本身是連在一起的嗎？', en: 'Are geometry, time and temperature tied to each other?' },
      because: { zh: '是，這是定理。在形狀的每一點放一點熱，過一會兒看還有多少留在原處，全部加起來。只看這個數字怎麼隨時間下降，就能讀回面積、周長和角。但不能讀回全部：有兩個不同的形狀，這個數字在每一刻都一樣。', en: 'Yes, by theorem. Put a little heat at every point of a shape, wait, and add up how much is still where it was put. From how that one number falls with time you can read back the area, the perimeter and the corners. Not everything, though: there are two different shapes for which the number is the same at every moment.' },
      sources: ['KAC', 'MCKEAN_SINGER', 'GORDON_WEBB_WOLPERT'],
    },
    {
      id: 'Q2', verdict: heatChecked.length >= 2 ? (heatChecked.length === PROBLEMS.length ? 'SUPPORTED' : 'SUPPORTED_IN_PART') : 'NOT_ESTABLISHED', count: heatChecked.length,
      ask: { zh: '有沒有同一類數學機制，出現在七題的好幾題裡？', en: 'Does one kind of mathematical mechanism appear in several of the seven?' },
      because: { zh: `有。「熱流」這一類方程，在 ${heatChecked.length} 題裡有定理或題目本身作依據。但每一題散開的東西不一樣，方程也不完全一樣，所以是同一類，不是同一個。BSD 只是長得像，P vs NP 沒找到。`, en: `Yes. Equations of the heat-flow kind are there by theorem, or in the problem itself, for ${heatChecked.length} of the seven. What spreads differs each time and so, in part, does the equation: it is one kind, not one and the same thing. For BSD it only looks alike, and for P vs NP none was found.` },
      sources: ['PERELMAN', 'RODGERS_TAO', 'CLAY_NAVIER_STOKES', 'MILGRAM_ROSENBLOOM', 'WITTEN'],
    },
    {
      id: 'Q3', verdict: without.length ? 'REFUTED' : 'SUPPORTED', count: without.length,
      ask: { zh: '七題的官方題目，是不是每一題都講到溫度？', en: 'Does every one of the seven official descriptions speak of temperature?' },
      because: { zh: `不是。七份官方文件裡，${without.length} 份的正文從頭到尾沒有「溫度」；其中霍奇和 BSD 連「熱」和「時間」都沒有。這不是 Alvin 的主張，放在這裡是要測試工具敢不敢說「不」。`, en: `No. In ${without.length} of the seven documents the main text never says “temperature”, and Hodge and BSD have neither “heat” nor “time”. This is not Alvin’s claim. It is here to test whether the tool will say no.` },
      evidence: { without, bare }, sources: ['CLAY_HODGE', 'CLAY_BSD'],
    },
    {
      id: 'Q4', verdict: 'NOT_ESTABLISHED',
      ask: { zh: '七題有共同的數學或物理起源嗎？', en: 'Do the seven share one mathematical or physical origin?' },
      because: { zh: '還不能說。好幾題用到同一類工具，不等於來自同一個源頭。要支持它，需要一條定理從同一個原理推出其中兩題以上。目前沒有找到。', en: 'It cannot be said. Several problems using one kind of tool is not the same as sharing a source. Support would take a theorem deriving two or more of them from one principle. We found none.' },
      sources: [],
    },
  ]);
}

/** What each check does, what was made wrong on purpose, and what it does not show. */
export const CHECK_TEXT = Object.freeze({
  'core/rod-cools-by-its-length': {
    name: { zh: '熱棒加長一倍，冷卻慢四倍', en: 'A rod twice as long cools four times as slowly' },
    does: { zh: '用 PCS 的 5D 幾何引擎讓兩根熱棒冷卻，再從輸出讀回速度。', en: 'Cools two rods in PCS’s 5D geometry engine and reads the speed off its output.' },
    wrong: { zh: '把時間調快一成。', en: 'Time run ten percent fast.' },
    limit: { zh: '一種理想的棒子。', en: 'One ideal rod.' },
  },
  'core/shape-is-heard-in-the-heat': {
    name: { zh: '從散熱讀回一塊板子的形狀', en: 'Reading the shape of a plate from its heat' },
    does: { zh: '只看三個時刻留在原處的熱，解出面積、周長和角。', en: 'Uses the heat still in place at three moments and solves for area, perimeter and corners.' },
    wrong: { zh: '換成面積一樣、周長不同的板子。', en: 'A plate with the same area and a different perimeter.' },
    limit: { zh: '只試了長方形。', en: 'Rectangles only.' },
  },
  'poincare/curvature-flows-like-heat': {
    name: { zh: '曲率像熱一樣被抹平', en: 'Curvature evens out like heat' },
    does: { zh: '讓三維球面沿 Ricci 流縮小；再讓一個凹凸不平的環面自己變平。', en: 'Shrinks a round 3-sphere by the Ricci flow, then lets an uneven torus flatten itself.' },
    wrong: { zh: '換錯縮小的速度；讓時間倒著走。', en: 'The wrong shrinking speed, and time run backwards.' },
    limit: { zh: '這是兩個例子，不是龐加萊猜想的證明。', en: 'Two examples, not a proof of the Poincaré conjecture.' },
  },
  'riemann/zeta-comes-from-heat': {
    name: { zh: '從熱函數算出 ζ 的第一個零點', en: 'The first zero of ζ, from a heat function' },
    does: { zh: '只用熱函數算出第一個零點，再跟已知的值比。', en: 'Computes the first zero from heat functions alone and compares it with the known value.' },
    wrong: { zh: '改掉鏡子的次方；把倒著走的熱方程改成順著走。', en: 'The wrong power in the mirror, and the heat equation run forwards instead of backwards.' },
    limit: { zh: '一個零點，不是全部。', en: 'One zero, not all of them.' },
  },
  'navier-stokes/vortex-cools-like-heat': {
    name: { zh: '漩渦用熱的速度停下來', en: 'A vortex dies down at the speed of heat' },
    does: { zh: '把 Taylor–Green 漩渦代回納維—斯托克斯方程，看兩邊是否相等。', en: 'Puts the Taylor–Green vortex back into the Navier–Stokes equations and checks both sides.' },
    wrong: { zh: '讓漩渦只用一半的速度停下來。', en: 'A vortex that dies down at half the speed.' },
    limit: { zh: '一個已知的二維解。官方題目問的是所有三維的情況。', en: 'One known solution in two dimensions. The official problem asks about every case in three.' },
  },
  'yang-mills/gauge-group-has-a-gap': {
    name: { zh: '對稱群上的熱有一個間隙', en: 'Heat on the symmetry group has a gap' },
    does: { zh: '算出 SU(2) 上的熱，讀出最低的兩個能階差多少。', en: 'Computes heat on SU(2) and reads off the distance between the two lowest levels.' },
    wrong: { zh: '換成錯的能階。', en: 'The wrong energy levels.' },
    limit: { zh: '這是對稱群自己的間隙，不是四維理論的質量間隙。', en: 'The gap of the symmetry group itself, not the mass gap of the four-dimensional theory.' },
  },
  'hodge/heat-counts-holes': {
    name: { zh: '熱散完之後，剩下的數目等於洞數', en: 'When the heat has spread, what remains counts the holes' },
    does: { zh: '讓熱在三角形拼成的球面和甜甜圈上散開，數剩下的。', en: 'Lets heat spread on a sphere and a doughnut made of triangles, and counts what remains.' },
    wrong: { zh: '從球面剪掉一個三角形。', en: 'A sphere with one triangle cut out.' },
    limit: { zh: '這是霍奇定理的情況，不是霍奇猜想。', en: 'This is Hodge’s theorem, not Hodge’s conjecture.' },
  },
  'bsd/curve-has-the-same-mirror': {
    name: { zh: '橢圓曲線也有那面鏡子', en: 'Elliptic curves have the same mirror' },
    does: { zh: '在兩條曲線上一點一點數，組成函數，再檢查 y 變 1/y 的對稱。', en: 'Counts points on two curves, builds their functions, and checks the y to 1/y symmetry.' },
    wrong: { zh: '改掉一個數出來的數字；改掉正負號。', en: 'One counted number changed, and the sign flipped.' },
    limit: { zh: '兩條曲線的對稱性，不是 BSD 猜想。', en: 'A symmetry of two curves, not the conjecture.' },
  },
  'p-vs-np/cooling-finds-the-least-broken': {
    name: { zh: '越冷，越靠近錯最少的答案', en: 'The colder, the closer to the fewest mistakes' },
    does: { zh: '一題有解、一題無解，把所有可能列出來，再降溫。', en: 'Takes one puzzle with a solution and one without, lists every case, then cools.' },
    wrong: { zh: '不降溫。', en: 'No cooling at all.' },
    limit: { zh: '64 種可能，全部列出來才算得出。這對 P vs NP 沒有說任何事。', en: 'Sixty-four cases, all of them listed. It says nothing about P versus NP.' },
  },
  'earth/ball-sets-the-temperature': {
    name: { zh: '一顆球，決定地球該有多冷', en: 'A ball decides how cold the Earth should be' },
    does: { zh: '算出球面平均分到四分之一的陽光，讓地球從兩個不同的溫度開始，看它們最後停在哪裡。', en: 'Finds that a ball receives a quarter of the sunlight on average, starts the Earth from two temperatures, and sees where both end.' },
    wrong: { zh: '把地球換成一片永遠面向太陽的平板。', en: 'The Earth as a flat disc always facing the Sun.' },
    limit: { zh: '這個算式沒有大氣，所以跟觀測差一截。', en: 'The formula has no atmosphere, so it misses the observation.' },
  },
});
