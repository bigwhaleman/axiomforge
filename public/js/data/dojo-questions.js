// 数理经纬 · AxiomForge — 推演道场题库
// 严格遵循 _spec/V3_CONTRACT.md：48 个专题 × 4 题 = 192 题，0 孤儿题，覆盖四大题型
import { QUESTIONS_V3 } from './dojo-ext-v3.js';

export const QUESTION_TYPES = {
  intuition: '直觉判别',
  derivation: '推导计算',
  modeling: '建模选型',
  pitfall: '反例陷阱'
};

const QUESTIONS_BASE = [
  // ==================== 1. fnd-logic (foundations, level 1) ====================
  {
    id: 'q-fnd-logic-1',
    topicId: 'fnd-logic',
    pillarId: 'foundations',
    level: 1,
    type: 'intuition',
    stem: '在命题逻辑中，蕴含命题“若 $P$ 则 $Q$”（记为 $P \\to Q$）与下列哪一个命题在真值表上严格逻辑等价？',
    options: [
      '逆命题：$Q \\to P$',
      '否命题：$\\neg P \\to \\neg Q$',
      '逆否命题：$\\neg Q \\to \\neg P$',
      '合取命题：$P \\land Q$'
    ],
    answer: 2,
    hint: '原命题与逆否命题同真同假，这就是反证法与逆否证法的逻辑根基。',
    explanation: '由真值表可知 $P \\to Q \\equiv \\neg P \\lor Q$，而 $\\neg Q \\to \\neg P \\equiv \\neg(\\neg Q) \\lor \\neg P \\equiv Q \\lor \\neg P$，二者完全等价。逆命题 $Q \\to P$ 与否命题 $\\neg P \\to \\neg Q$ 互为逆否，但与原命题并不等价。',
    formulaLatex: '(P \\to Q) \\iff (\\neg Q \\to \\neg P)'
  },
  {
    id: 'q-fnd-logic-2',
    topicId: 'fnd-logic',
    pillarId: 'foundations',
    level: 1,
    type: 'derivation',
    stem: '对含嵌套量词的命题 $\\forall \\varepsilon > 0,\\; \\exists \\delta > 0,\\; P(\\varepsilon, \\delta)$ 取逻辑否定，其等价形式应为？',
    options: [
      '$\\forall \\varepsilon > 0,\\; \\exists \\delta > 0,\\; \\neg P(\\varepsilon, \\delta)$',
      '$\\exists \\varepsilon > 0,\\; \\forall \\delta > 0,\\; \\neg P(\\varepsilon, \\delta)$',
      '$\\exists \\varepsilon > 0,\\; \\exists \\delta > 0,\\; \\neg P(\\varepsilon, \\delta)$',
      '$\\forall \\varepsilon > 0,\\; \\forall \\delta > 0,\\; \\neg P(\\varepsilon, \\delta)$'
    ],
    answer: 1,
    hint: '否定号穿过量词时，“任意 $\\forall$”与“存在 $\\exists$”逐层翻转。',
    explanation: '根据德·摩根量词规则：$\\neg(\\forall x, A(x)) \\equiv \\exists x, \\neg A(x)$ 且 $\\neg(\\exists y, B(y)) \\equiv \\forall y, \\neg B(y)$。逐层向内推进否定号即得 $\\exists \\varepsilon > 0,\\; \\forall \\delta > 0,\\; \\neg P(\\varepsilon, \\delta)$，这也是证明函数不连续的标准写法。',
    formulaLatex: '\\neg(\\forall \\varepsilon \\,\\exists \\delta \\, P) \\iff \\exists \\varepsilon \\,\\forall \\delta \\, (\\neg P)'
  },
  {
    id: 'q-fnd-logic-3',
    topicId: 'fnd-logic',
    pillarId: 'foundations',
    level: 1,
    type: 'modeling',
    stem: '若要证明某离散递推算法在任意步数 $n \\ge 1$ 后都保持循环不变量 $I(n)$ 成立，且第 $n+1$ 步的正确性依赖于此前所有步 $1, 2, \\dots, n$ 的结果，最契合的证明工具是？',
    options: [
      '强数学归纳法（第二数学归纳法）',
      '仅检验前 $10^6$ 项的数值穷举法',
      '微积分中值定理',
      '抽屉原理（鸽巢原理）'
    ],
    answer: 0,
    hint: '当下一步依赖前面“全部历史”而非仅依赖上一步时，采用强归纳。',
    explanation: '强数学归纳法在归纳假设中假定 $I(1), I(2), \\dots, I(k)$ 全部成立，据此推出 $I(k+1)$ 成立，非常适合证明分治算法、树结构归约以及算术基本定理（素数分解存在性）。',
    formulaLatex: '\\bigl[\\forall k, (\\forall m < k, P(m)) \\to P(k)\\bigr] \\implies \\forall n, P(n)'
  },
  {
    id: 'q-fnd-logic-4',
    topicId: 'fnd-logic',
    pillarId: 'foundations',
    level: 1,
    type: 'pitfall',
    stem: '著名的伪证明“所有马都是同一颜色”用归纳法论证：假设任意 $k$ 匹马同色，则对 $k+1$ 匹马，前 $k$ 匹同色、后 $k$ 匹同色，因两者有公共马匹故全同色。该证明真正的逻辑断裂点在？',
    options: [
      '基础情形 $n=1$ 时“1 匹马与自己同色”本身不成立',
      '归纳法不能用于有限生物集合',
      '从 $k=2$ 推向 $k=3$ 时两集合不重合',
      '从 $k=1$ 推向 $k=2$ 时，前 1 匹与后 1 匹的交集为空，传递链断裂'
    ],
    answer: 3,
    hint: '把 $k=1$ 代入归纳步，看看“前 $k$ 匹”和“后 $k$ 匹”有没有重叠元素！',
    explanation: '当 $k=1$（即 $k+1=2$ 匹马 $\\{A, B\\}$）时，前 1 匹是 $\\{A\\}$，后 1 匹是 $\\{B\\}$，二者交集为空集 $\\emptyset$，无法通过中间马匹传递同色性质。归纳步必须对所有 $k \\ge n_0$ 无一例外成立！',
    formulaLatex: '\\{a_1\\} \\cap \\{a_2\\} = \\emptyset \\quad (k=1 \\not\\Rightarrow k=2)'
  },

  // ==================== 2. fnd-number (foundations, level 1) ====================
  {
    id: 'q-fnd-number-1',
    topicId: 'fnd-number',
    pillarId: 'foundations',
    level: 1,
    type: 'intuition',
    stem: '欧几里得辗转相除法能在极少步数内求得 $\\gcd(a,b)$，其核心数学不变量是？',
    options: [
      '两数之积在迭代中保持不变',
      '对 $a = qb + r$，$(a,b)$ 与 $(b,r)$ 拥有完全相同的公约数集合',
      '每一步余数必然是素数',
      '商 $q$ 在迭代过程中单调递减'
    ],
    answer: 1,
    hint: '任何同时整除 $a$ 和 $b$ 的数，必然整除它们的线性组合 $r = a - qb$。',
    explanation: '若 $d \\mid a$ 且 $d \\mid b$，则 $d \\mid (a - qb) = r$；反之若 $d \\mid b$ 且 $d \\mid r$，则 $d \\mid (qb + r) = a$。因此公约数集合完全守恒，最大公约数不变，而数值以斐波那契速率指数级缩小。',
    formulaLatex: '\\gcd(a, b) = \\gcd(b, a \\bmod b)'
  },
  {
    id: 'q-fnd-number-2',
    topicId: 'fnd-number',
    pillarId: 'foundations',
    level: 1,
    type: 'derivation',
    stem: '求解模 11 下的线性同余方程 $3x \\equiv 1 \\pmod{11}$，即求 $3$ 模 $11$ 的乘法逆元 $x \\in \\{0,1,\\dots,10\\}$，结果是？',
    options: [
      '$x = 3$',
      '$x = 7$',
      '$x = 4$',
      '$x = 8$'
    ],
    answer: 2,
    hint: '寻找使 $3x - 1$ 能被 $11$ 整除的最小正整数 $x$。',
    explanation: '直接验证：$3 \\times 4 = 12 = 11 \\times 1 + 1 \\equiv 1 \\pmod{11}$。也可用扩展欧几里得算法：$11 = 3\\times 3 + 2$，$3 = 1\\times 2 + 1 \\implies 1 = 3 - (11 - 3\\times 3) = 4\\times 3 - 11$，得 $3^{-1} \\equiv 4 \\pmod{11}$。',
    formulaLatex: '3 \\cdot 4 = 12 \\equiv 1 \\pmod{11}'
  },
  {
    id: 'q-fnd-number-3',
    topicId: 'fnd-number',
    pillarId: 'foundations',
    level: 1,
    type: 'modeling',
    stem: '在 RSA 密码密钥生成阶段，已知公钥指数 $e$ 与 $\\varphi(N)$ 互素（$\\gcd(e, \\varphi(N)) = 1$），需要快速求解满足 $ed + k\\varphi(N) = 1$ 的私钥 $d$。应选用哪种算法？',
    options: [
      '扩展欧几里得算法（复杂度 $O(\\log \\varphi(N))$）',
      '暴力试除法遍历 $d = 1, 2, \\dots, \\varphi(N)-1$',
      '高斯消元法求解实数线性方程组',
      '埃拉托斯特尼筛法'
    ],
    answer: 0,
    hint: '贝祖等式 $ax+by=\\gcd(a,b)$ 的构造性高效求解器就是扩展欧几里得算法。',
    explanation: '贝祖定理保证当 $\\gcd(e, \\varphi(N))=1$ 时存在整数解 $ed + k\\varphi(N)=1$，扩展欧几里得算法在辗转相除同时回代线性系数，对 2048 位大整数仅需数千次位运算即可求出模逆元 $d$。',
    formulaLatex: 'ed + k\\varphi(N) = \\gcd(e, \\varphi(N)) = 1'
  },
  {
    id: 'q-fnd-number-4',
    topicId: 'fnd-number',
    pillarId: 'foundations',
    level: 1,
    type: 'pitfall',
    stem: '在同余算术中，若已知 $ac \\equiv bc \\pmod{m}$ 且 $c \\not\\equiv 0 \\pmod{m}$，能否直接两边消去 $c$ 得到 $a \\equiv b \\pmod{m}$？',
    options: [
      '可以，只要 $c \\ne 0$ 就能像实数方程一样消去',
      '可以，只要 $m$ 是偶数即可消去',
      '永远不可以，同余式不存在消去律',
      '不一定；仅当 $\\gcd(c, m) = 1$ 时才可直接消去，一般只能推出 $a \\equiv b \\pmod{m/\\gcd(c,m)}$'
    ],
    answer: 3,
    hint: '试试反例：$2 \\times 3 \\equiv 2 \\times 0 \\pmod 6$，能推出 $3 \\equiv 0 \\pmod 6$ 吗？',
    explanation: '模合数 $m$ 的剩余类环 $\\mathbb{Z}/m\\mathbb{Z}$ 存在零因子！例如 $2\\cdot 3 \\equiv 2\\cdot 0 \\pmod 6$，但 $3 \\not\\equiv 0 \\pmod 6$，只能推出 $3 \\equiv 0 \\pmod{6/\\gcd(2,6)=3}$。只有当 $\\gcd(c,m)=1$（$c$ 有模逆元）时，才能无损消去 $c$。',
    formulaLatex: 'ac \\equiv bc \\pmod{m} \\iff a \\equiv b \\pmod{\\frac{m}{\\gcd(c,m)}}'
  },

  // ==================== 3. fnd-primes (foundations, level 2) ====================
  {
    id: 'q-fnd-primes-1',
    topicId: 'fnd-primes',
    pillarId: 'foundations',
    level: 2,
    type: 'intuition',
    stem: '素数定理指出不超过 $x$ 的素数个数 $\\pi(x) \\sim \\frac{x}{\\ln x}$。这赋予我们在大数 $x$ 附近随机抽样时怎样的直觉？',
    options: [
      '在 $x$ 附近随机挑一个整数，它是素数的概率大约为 $1/\\ln x$，随规模增大对数级变稀但永不枯竭',
      '素数在数轴上按固定常数密度均匀分布',
      '当 $x$ 超过 $10^{100}$ 后几乎不可能再找到新素数',
      '相邻两个素数的差值恒等于 $\\ln x$'
    ],
    answer: 0,
    hint: '把 $\\pi(x) \\approx \\int_2^x \\frac{dt}{\\ln t}$ 对 $x$ 求导，就看到局域密度 $1/\\ln x$。',
    explanation: '对 1024 位大数（$x \\approx 2^{1024}$），$\\ln x \\approx 710$，意味着随机抽取几百个奇数就大概率能撞到一个大素数！正是这种“既稀疏又足够充沛”的对数密度，让 RSA 密钥生成能在毫秒内找到大素数。',
    formulaLatex: '\\pi(x) \\sim \\frac{x}{\\ln x}, \\quad \\mathbb{P}(n\\text{ is prime}) \\approx \\frac{1}{\\ln n}'
  },
  {
    id: 'q-fnd-primes-2',
    topicId: 'fnd-primes',
    pillarId: 'foundations',
    level: 2,
    type: 'derivation',
    stem: '利用费马小定理计算 $2^{100} \\bmod 13$ 的余数（已知 $13$ 为素数）：',
    options: [
      '$1$',
      '$2$',
      '$3$',
      '$9$'
    ],
    answer: 2,
    hint: '先用 $2^{12} \\equiv 1 \\pmod{13}$ 把指数 $100$ 对 $12$ 取余。',
    explanation: '因 $13$ 是素数且 $\\gcd(2,13)=1$，由费马小定理得 $2^{12} \\equiv 1 \\pmod{13}$。又 $100 = 12 \\times 8 + 4$，故 $2^{100} = (2^{12})^8 \\cdot 2^4 \\equiv 1^8 \\cdot 16 \\equiv 3 \\pmod{13}$。',
    formulaLatex: '2^{100} = (2^{12})^8 \\cdot 2^4 \\equiv 1 \\cdot 16 \\equiv 3 \\pmod{13}'
  },
  {
    id: 'q-fnd-primes-3',
    topicId: 'fnd-primes',
    pillarId: 'foundations',
    level: 2,
    type: 'modeling',
    stem: '密码库需要快速验证一个随机生成的 2048 位大奇数是否为素数，同时必须规避卡迈克尔数（Carmichael numbers）的伪素数干扰。工程上最标准的判定算法是？',
    options: [
      '从 $2$ 到 $\\sqrt{n}$ 逐一试除',
      'Miller-Rabin 概率素性检验（结合二次探测定理反复选取多组底数）',
      '仅测试单个底数 $a=2$ 的费马检验 $2^{n-1} \\equiv 1 \\pmod n$',
      '计算 $n$ 的阶乘并检验威尔逊定理 $(n-1)! \\equiv -1 \\pmod n$'
    ],
    answer: 1,
    hint: '试除与威尔逊定理是指数复杂度，纯费马检验会被卡迈克尔数骗过。',
    explanation: 'Miller-Rabin 利用模素数时方程 $x^2 \\equiv 1 \\pmod p$ 仅有平凡解 $\\pm 1$ 的性质（二次探测定理），对任何奇合数（含卡迈克尔数），单轮误判概率不超过 $1/4$；独立测 $k=40$ 轮误判率低于 $4^{-40} < 10^{-24}$，且仅需多项式时间。',
    formulaLatex: 'x^2 \\equiv 1 \\pmod{p} \\implies x \\equiv \\pm 1 \\pmod{p}'
  },
  {
    id: 'q-fnd-primes-4',
    topicId: 'fnd-primes',
    pillarId: 'foundations',
    level: 2,
    type: 'pitfall',
    stem: '关于费马小定理的逆命题：“若合数 $n$ 对所有满足 $\\gcd(a,n)=1$ 的底数 $a$ 都成立 $a^{n-1} \\equiv 1 \\pmod n$，那么这种合数不存在”。这一说法是否正确？',
    options: [
      '正确，只要检验全部与 $n$ 互素的底数就万无一失',
      '正确，仅对偶数存在反例，奇数不存在反例',
      '错误，但反例数量有限，最大的反例是 $341$',
      '错误，存在无穷多个卡迈克尔数（最小者为 $561 = 3 \\times 11 \\times 17$）能骗过所有互素底数'
    ],
    answer: 3,
    hint: '想想著名数字 $561 = 3\\times 11\\times 17$：$p-1$ 分别是 $2, 10, 16$，恰好全都整除 $560$！',
    explanation: '卡迈克尔数是指满足 $a^{n-1} \\equiv 1 \\pmod n$ 对一切 $\\gcd(a,n)=1$ 均成立的合数。对 $561=3\\times 11\\times 17$，$2, 10, 16$ 均整除 $560$，由中国剩余定理即知 $a^{560}\\equiv 1 \\pmod{561}$ 对一切互素 $a$ 成立。1994 年已证明卡迈克尔数有无穷多个。',
    formulaLatex: '561 = 3 \\cdot 11 \\cdot 17, \\quad (p_i - 1) \\mid (561 - 1)'
  },

  // ==================== 4. fnd-godel (foundations, level 4) ====================
  {
    id: 'q-fnd-godel-1',
    topicId: 'fnd-godel',
    pillarId: 'foundations',
    level: 4,
    type: 'intuition',
    stem: '康托尔对角线论证揭示实数集 $\\mathbb{R}$ 不可数，其核心构造思想与哥德尔不完备定理、图灵停机问题之间的深层共性是？',
    options: [
      '都依赖微积分的极限逼近',
      '都依赖选择公理将集合良序化',
      '都通过“自指 + 对角线翻转”构造出一个逃逸出任何预设枚举/形式系统边界的反例对象',
      '都只适用于有限状态机'
    ],
    answer: 2,
    hint: '把列表的“第 $n$ 个对象的第 $n$ 位”刻意取反，就造出了列表里绝不可能存在的新对象。',
    explanation: '康托尔翻转第 $n$ 个实数的第 $n$ 位小数；图灵构造“若停机判定器说我停机我就死循环”的悖论机器；哥德尔利用哥德尔配数构造出“本命题在系统内不可证”的自指句子。三者一脉相承，均是对角线自指范式的巅峰。',
    formulaLatex: 'd_n \\neq a_{n,n} \\implies d \\notin \\{a_1, a_2, \\dots\\}'
  },
  {
    id: 'q-fnd-godel-2',
    topicId: 'fnd-godel',
    pillarId: 'foundations',
    level: 4,
    type: 'derivation',
    stem: '在下列无穷集合中，哪一个集合的基数（势）严格等于自然数集的可数无穷 $\\aleph_0$，而非不可数连续统 $\\mathfrak{c} = 2^{\\aleph_0}$？',
    options: [
      '全体有理数集合 $\\mathbb{Q}$',
      '区间 $[0, 1]$ 中的全体实数',
      '自然数集的幂集 $\\mathcal{P}(\\mathbb{N})$',
      '全体二进制无穷序列集合 $\\{0, 1\\}^{\\mathbb{N}}$'
    ],
    answer: 0,
    hint: '能否按分子分母之和把所有分数排成一列逐一编号？',
    explanation: '有理数可写成 $p/q$，按 $|p|+q$ 从小到大沿二维网格“蛇形”枚举并跳过约分重复项，即可建立与 $\\mathbb{N}$ 的一一对应，故 $|\\mathbb{Q}| = \\aleph_0$。而 $[0,1]$、$\\mathcal{P}(\\mathbb{N})$、$\\{0,1\\}^{\\mathbb{N}}$ 基数均为不可数的 $2^{\\aleph_0}$。',
    formulaLatex: '|\\mathbb{Q}| = |\\mathbb{N}| = \\aleph_0 < 2^{\\aleph_0} = |\\mathcal{P}(\\mathbb{N})| = |\\mathbb{R}|'
  },
  {
    id: 'q-fnd-godel-3',
    topicId: 'fnd-godel',
    pillarId: 'foundations',
    level: 4,
    type: 'modeling',
    stem: '软件工程团队希望开发一款“全能静态代码分析器”，对任意输入的图灵完备程序都能在有限时间内 100% 精确判定“是否会死循环或触发空指针异常”（既无误报也无漏报）。从可计算性理论看，这为什么注定不可能？',
    options: [
      '因为计算机内存受限于冯·诺依曼瓶颈',
      '因为编译器的语法树解析是指数复杂度的',
      '因为哥德尔第二定理禁止程序读取自身源码',
      '由莱斯定理（Rice’s Theorem）与停机问题不可判定性，任何非平凡的程序语义性质都不存在通用精确判定算法'
    ],
    answer: 3,
    hint: '凡是涉及任意图灵完备程序“运行时非平凡行为”的通用精确判定，都可以归约到停机问题。',
    explanation: '莱斯定理表明：关于图灵机所计算函数的任何非平凡性质（如是否停机、是否会触发特定异常、两段代码是否等价）都是不可判定的。因此工业界静态分析器只能采取保守近似（允许误报）或限制语言为非图灵完备子集。',
    formulaLatex: 'HALT = \\{\\langle M, w\\rangle \\mid M\\text{ halts on }w\\} \\notin \\mathbf{R}'
  },
  {
    id: 'q-fnd-godel-4',
    topicId: 'fnd-godel',
    pillarId: 'foundations',
    level: 4,
    type: 'pitfall',
    stem: '关于哥德尔第一不完备定理的适用边界，以下哪一种常见解读是【错误】的陷阱？',
    options: [
      '任何包含初等算术（加与乘）的一致、递归可公理化形式系统，都存在既不能证明也不能证伪的命题',
      '“所有数学公理系统都是不完备的，哪怕只保留加法或初等欧氏几何也不例外”',
      '若把不可判定命题作为新公理加入系统，新系统依然会产生新的不可判定命题',
      '定理并不意味着人类无法在更强的元系统中判定该命题的真伪'
    ],
    answer: 1,
    hint: '没有乘法的 Presburger 算术，以及 Tarski 的实闭域一阶几何，其实都是完备且可判定的！',
    explanation: '哥德尔定理有严格前提：系统必须足够强以编码自然数的加法与乘法（如皮亚诺算术 PA）。仅含加法的 Presburger 算术以及一阶实数几何（Tarski 定理）既是完备的又是可判定的！不可将哥德尔定理泛化为“一切公理体系皆不完备”。',
    formulaLatex: '\\mathrm{Con}(T) \\implies \\exists G,\\; (T \\nvdash G) \\land (T \\nvdash \\neg G)'
  },

  // ==================== 5. alg-linalg (algebra, level 1) ====================
  {
    id: 'q-alg-linalg-1',
    topicId: 'alg-linalg',
    pillarId: 'algebra',
    level: 1,
    type: 'intuition',
    stem: '对任意实矩阵 $A \\in \\mathbb{R}^{m\\times n}$ 做奇异值分解 $A = U\\Sigma V^\\top$，它在几何上把线性变换拆解为哪三步动作？',
    options: [
      '先做错切变换，再做非线性投影，最后做平移',
      '在输入空间正交旋转/反射（$V^\\top$）→ 沿主轴按非负奇异值拉伸/压缩（$\\Sigma$）→ 在输出空间正交旋转/反射（$U$）',
      '把矩阵拆成上三角与下三角矩阵的乘积',
      '仅适用于方阵的特征方向伸缩变换'
    ],
    answer: 1,
    hint: '正交矩阵保长度保夹角（刚体旋转/反射），对角阵只沿坐标轴独立伸缩。',
    explanation: 'SVD 是线性代数最普适的几何分解：无论 $A$ 是长方形还是奇异阵，都能把输入空间的一组正交单位球精确映射为输出空间中的超椭球，奇异值 $\\sigma_i$ 正是超椭球各主半轴的长度。',
    formulaLatex: 'A = U \\Sigma V^\\top = \\sum_{i=1}^{r} \\sigma_i u_i v_i^\\top'
  },
  {
    id: 'q-alg-linalg-2',
    topicId: 'alg-linalg',
    pillarId: 'algebra',
    level: 1,
    type: 'derivation',
    stem: '求实对称矩阵 $A = \\begin{pmatrix} 3 & 1 \\\\ 1 & 3 \\end{pmatrix}$ 的两个特征值以及特征向量之间的几何关系：',
    options: [
      '特征值为 $4$ 与 $2$，对应特征向量相互正交',
      '特征值为 $3$ 与 $1$，对应特征向量夹角为 $45^\\circ$',
      '特征值为 $4$ 与 $-2$，对应特征向量线性相关',
      '无实特征值，特征值为 $3 \\pm i$'
    ],
    answer: 0,
    hint: '迹等于特征值之和（$6$），行列式等于特征值之积（$8$）；实对称阵不同特征值的特征向量必正交。',
    explanation: '特征多项式 $\\det(A-\\lambda I) = (3-\\lambda)^2 - 1 = 0 \\implies \\lambda_1 = 4, \\lambda_2 = 2$。对应特征向量分别为 $(1,1)^\\top$ 与 $(1,-1)^\\top$，内积为 $1\\cdot 1 + 1\\cdot(-1) = 0$，印证了实对称矩阵谱定理。',
    formulaLatex: '\\det(A - \\lambda I) = (3-\\lambda)^2 - 1 = 0 \\implies \\lambda \\in \\{4, 2\\}'
  },
  {
    id: 'q-alg-linalg-3',
    topicId: 'alg-linalg',
    pillarId: 'algebra',
    level: 1,
    type: 'modeling',
    stem: '在推荐系统与大模型权重压缩中，需要为大型稠密矩阵 $A \\in \\mathbb{R}^{m\\times n}$ 寻找一个秩不超过 $k$ 的矩阵 $A_k$，使逼近误差 $\\|A - A_k\\|_F$（Frobenius 范数）达到全局最小。理论最优解是？',
    options: [
      '随机保留 $A$ 中绝对值最大的 $k$ 列',
      '对 $A$ 做 QR 分解并截断前 $k$ 行',
      '截断 SVD：仅保留前 $k$ 个最大奇异值对应的外积和 $\\sum_{i=1}^k \\sigma_i u_i v_i^\\top$',
      '对 $A^\\top A$ 做 Cholesky 分解'
    ],
    answer: 2,
    hint: 'Eckart-Young-Mirsky 定理给出了任意低秩矩阵最佳逼近的唯一标准答案。',
    explanation: 'Eckart-Young-Mirsky 定理证明，截断前 $k$ 项 SVD 既是谱范数也是 Frobenius 范数下的全局最佳秩-$k$ 逼近，其最小平方误差精确等于被丢弃奇异值的平方和 $\\sum_{i=k+1}^r \\sigma_i^2$。',
    formulaLatex: '\\min_{\\operatorname{rank}(B)\\le k} \\|A - B\\|_F^2 = \\sum_{i=k+1}^{r} \\sigma_i^2'
  },
  {
    id: 'q-alg-linalg-4',
    topicId: 'alg-linalg',
    pillarId: 'algebra',
    level: 1,
    type: 'pitfall',
    stem: '关于方阵可逆性与可对角化之间的关系，以下哪一论断是正确的？',
    options: [
      '只要 $\\det(A) \\ne 0$，矩阵 $A$ 就一定可以对角化',
      '只要矩阵 $A$ 可以对角化，它就一定可逆',
      '不可逆的矩阵一定没有特征值',
      '可逆性与可对角化互不蕴含：如剪切矩阵 $\\begin{pmatrix}1 & 1 \\\\ 0 & 1\\end{pmatrix}$ 可逆却不可对角化，零矩阵可对角化却不可逆'
    ],
    answer: 3,
    hint: '可逆看“有没有零特征值”，可对角化看“特征向量够不够张成全空间”。',
    explanation: '可逆等价于所有特征值非零；可对角化等价于存在 $n$ 个线性无关特征向量（每个特征值的几何重数等于代数重数）。剪切矩阵 $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$ 的特征值全为 $1$（可逆），但只有一维特征空间（不可对角化）；零矩阵已是纯对角阵却不可逆。',
    formulaLatex: 'A = \\begin{pmatrix}1 & 1 \\\\ 0 & 1\\end{pmatrix}: \\det(A)=1 \\text{ 但 } \\dim\\ker(A-I)=1 < 2'
  },

  // ==================== 6. alg-group (algebra, level 2) ====================
  {
    id: 'q-alg-group-1',
    topicId: 'alg-group',
    pillarId: 'algebra',
    level: 2,
    type: 'intuition',
    stem: '拉格朗日定理（Lagrange’s Theorem）指出：有限群 $G$ 的任意子群 $H$ 的阶 $|H|$ 必整除 $|G|$。该定理之所以成立，最直观的几何/集合原因是？',
    options: [
      '$H$ 的所有左陪集 $gH$ 大小完全相等，且互不相交地无缝铺满整个群 $G$',
      '任意有限群都是循环群',
      '群中每个元素都与单位元交换',
      '子群 $H$ 必然是 $G$ 的正规子群'
    ],
    answer: 0,
    hint: '想象用大小完全一样的瓷砖（左陪集 $gH$）把集合 $G$ 严丝合缝地划分开。',
    explanation: '左乘 $g$ 是群 $G$ 上的双射，故每个左陪集 $gH$ 都与 $H$ 等势（大小为 $|H|$）；而不同左陪集要么完全重合要么完全不相交，构成 $G$ 的等价类划分，所以 $|G| = [G:H]\\cdot|H|$。',
    formulaLatex: '|G| = [G : H] \\cdot |H| \\implies |H| \\mid |G|'
  },
  {
    id: 'q-alg-group-2',
    topicId: 'alg-group',
    pillarId: 'algebra',
    level: 2,
    type: 'derivation',
    stem: '在模 $12$ 加法循环群 $(\\mathbb{Z}_{12}, +)$ 中，元素 $\\bar{4}$ 的阶（即满足 $k\\cdot \\bar{4} = \\bar{0}$ 的最小正整数 $k$）是多少？',
    options: [
      '$2$',
      '$4$',
      '$3$',
      '$12$'
    ],
    answer: 2,
    hint: '算一下 $\\bar{4}$ 自己加几次第一次回到 $12$ 的倍数，或者用公式 $n/\\gcd(n, a)$。',
    explanation: '$1\\cdot 4=4$，$2\\cdot 4=8$，$3\\cdot 4=12 \\equiv 0 \\pmod{12}$。一般地，在循环群 $\\mathbb{Z}_n$ 中元素 $\\bar{a}$ 的阶为 $n/\\gcd(n,a) = 12/\\gcd(12,4) = 12/4 = 3$。',
    formulaLatex: '\\operatorname{ord}_{\\mathbb{Z}_{12}}(4) = \\frac{12}{\\gcd(12, 4)} = 3'
  },
  {
    id: 'q-alg-group-3',
    topicId: 'alg-group',
    pillarId: 'algebra',
    level: 2,
    type: 'modeling',
    stem: '化学家要统计苯环或正四面体分子在接上不同官能团后，排除三维旋转等价构型后的真正异构体数目。最直接且不易重复漏计的群论工具是？',
    options: [
      '高斯消元法',
      'Burnside 引理（轨道-稳定子定理在对称群作用下的不动点平均公式）',
      '拉格朗日中值定理',
      '斯特林渐近公式'
    ],
    answer: 1,
    hint: '等价构型的个数就是群作用下的“轨道数”，等于所有群元不动点个数的平均值。',
    explanation: '将分子旋转对称性抽象为有限群 $G$ 作用在染色集合 $X$ 上，本质不同的异构体即轨道集合 $X/G$。Burnside 引理给出精确计数 $|X/G| = \\frac{1}{|G|}\\sum_{g\\in G}|X^g|$，无需手工逐个去重。',
    formulaLatex: '|X/G| = \\frac{1}{|G|} \\sum_{g \\in G} |X^g|'
  },
  {
    id: 'q-alg-group-4',
    topicId: 'alg-group',
    pillarId: 'algebra',
    level: 2,
    type: 'pitfall',
    stem: '拉格朗日定理的逆命题——“若正整数 $d$ 整除有限群 $G$ 的阶 $|G|$，则 $G$ 必存在阶为 $d$ 的子群”——是否普遍成立？',
    options: [
      '普遍成立，所有有限群都满足该逆命题',
      '仅在 $|G|$ 为偶数时成立',
      '仅在非阿贝尔群中成立',
      '不普遍成立！最小反例是 $12$ 阶交错群 $A_4$：$6 \\mid 12$，但 $A_4$ 不存在任何 $6$ 阶子群'
    ],
    answer: 3,
    hint: '想想正四面体旋转群 $A_4$（阶为 $12$）：它包含 $8$ 个 $3$-轮换，任何 $6$ 阶子群都会引发矛盾。',
    explanation: '若 $A_4$ 有 $6$ 阶子群 $H$，则 $H$ 指数为 $2$ 必为正规子群，商群 $A_4/H \\cong \\mathbb{Z}_2$，于是任意元素平方都在 $H$ 中。但 $A_4$ 有 $8$ 个 $3$-轮换，每个 $3$-轮换的平方仍是 $3$-轮换，从而 $H$ 至少包含 $8$ 个元素，与 $|H|=6$ 矛盾！（局部逆命题为 Sylow 定理，仅保证素数幂 $p^k$ 阶子群存在。）',
    formulaLatex: '|A_4| = 12,\\; 6 \\mid 12, \\quad \\text{但 } \\nexists H \\le A_4 \\text{ 使 } |H|=6'
  },

  // ==================== 7. alg-galois (algebra, level 3) ====================
  {
    id: 'q-alg-galois-1',
    topicId: 'alg-galois',
    pillarId: 'algebra',
    level: 3,
    type: 'intuition',
    stem: '伽罗瓦理论之所以能一举解决困扰人类三百年的“高次方程根式可解性”难题，其最核心的桥梁思想是？',
    options: [
      '用牛顿迭代法把多项式根逼近到任意精度',
      '将多项式系数改写成连分数展开',
      '直接构造所有五次方程的显式三角函数解',
      '建立域扩张中间域与根置换对称群（伽罗瓦群）子群之间的反序一一对应，把“能否开方求解”转化为“群是否可解”'
    ],
    answer: 3,
    hint: '每开一次 $n$ 次方根对应域扩张迈一步，而在伽罗瓦群一侧恰好对应剥离一个阿贝尔商群！',
    explanation: '伽罗瓦基本定理把难以直接操作的域扩张塔，精准翻译为有限群的正规子群列。方程能用加减乘除与开方求解，当且仅当其伽罗瓦群是可解群（存在商群均为阿贝尔群的次正规列）。',
    formulaLatex: 'E \\longleftrightarrow \\operatorname{Gal}(K/E), \\quad [K:E] = |\\operatorname{Gal}(K/E)|'
  },
  {
    id: 'q-alg-galois-2',
    topicId: 'alg-galois',
    pillarId: 'algebra',
    level: 3,
    type: 'derivation',
    stem: '根据有限域分类定理，下列四个正整数中，哪一个【可以】作为某个有限域 $\\mathbb{F}_q$ 的元素个数 $q$？',
    options: [
      '$6$',
      '$8$',
      '$10$',
      '$12$'
    ],
    answer: 1,
    hint: '任何有限域都是其素域 $\\mathbb{F}_p$ 上的有限维向量空间，所以元素个数必为素数幂 $p^n$！',
    explanation: '有限域 $\\mathbb{F}_q$ 的特征必为素数 $p$，它构成 $\\mathbb{F}_p$ 上的 $n$ 维线性空间，因此 $|\\mathbb{F}_q| = p^n$。$6=2\\cdot 3, 10=2\\cdot 5, 12=2^2\\cdot 3$ 都含两个不同素因子，无法构成域；唯独 $8 = 2^3$ 对应有限域 $\\mathbb{F}_8 \\cong \\mathbb{F}_2[x]/(x^3+x+1)$。',
    formulaLatex: '|\\mathbb{F}_q| = p^n \\quad (p\\text{ 为素数},\\; n \\ge 1)'
  },
  {
    id: 'q-alg-galois-3',
    topicId: 'alg-galois',
    pillarId: 'algebra',
    level: 3,
    type: 'modeling',
    stem: '二维码、蓝光光盘与深空探测器的 Reed-Solomon 纠错码需要对单字节（8 bit）符号执行无舍入误差的加减乘除运算与多项式插值。最合适的代数结构是？',
    options: [
      '有限域 $\\mathbb{F}_{2^8} = \\mathbb{F}_2[x]/(p(x))$（其中 $p(x)$ 为 8 次不可约多项式）',
      '模 $256$ 整数剩余类环 $\\mathbb{Z}/256\\mathbb{Z}$',
      'IEEE 754 单精度浮点数',
      '整系数多项式环 $\\mathbb{Z}[x]$'
    ],
    answer: 0,
    hint: '模 $256$ 中所有偶数都没有乘法逆元，无法做多项式插值与线性方程组求解！',
    explanation: '因为 $256 = 2^8$ 不是素数，$\\mathbb{Z}/256\\mathbb{Z}$ 存在大量零因子（所有偶数不可逆），无法构造范德蒙德矩阵求逆；而有限域 $\\mathbb{F}_{2^8}$ 同样恰好占 8 bit，却保证每个非零字节都存在唯一乘法逆元，完美支持纠错插值。',
    formulaLatex: '\\mathbb{F}_{2^8} \\cong \\mathbb{F}_2[x] / (x^8 + x^4 + x^3 + x^2 + 1)'
  },
  {
    id: 'q-alg-galois-4',
    topicId: 'alg-galois',
    pillarId: 'algebra',
    level: 3,
    type: 'pitfall',
    stem: '关于阿贝尔-鲁菲尼定理与五次方程，下列哪一句表述是严谨无误的？',
    options: [
      '“没有任何五次代数方程能用根式求解”',
      '“五次方程连复数根都不存在”',
      '“不存在仅用四则运算与开方表示一般五次方程根的通用公式，因为对称群 $S_5$ 不可解；但部分特殊五次方程（如 $x^5-2=0$）仍可用根式求解”',
      '“五次方程无根式解是因为其导数次数为 4”'
    ],
    answer: 2,
    hint: '区分“没有通用根式公式”与“没有任何特例可解”：$x^5 - 2 = 0$ 的解明摆着就是 $\\sqrt[5]{2}$！',
    explanation: '对称群 $S_5$ 包含 $60$ 阶非阿贝尔单群 $A_5$，故 $S_5$ 不可解，导致一般五次方程（及如 $x^5-4x+2=0$ 等伽罗瓦群为 $S_5$ 的方程）无根式解。但若特定五次方程的伽罗瓦群退化为可解子群（如 $x^5-2=0$），它依然完全可用根式解出。',
    formulaLatex: 'A_5 \\triangleleft S_5 \\text{ 为非阿贝尔单群} \\implies S_5 \\text{ 不可解}'
  },

  // ==================== 8. alg-tensor (algebra, level 4) ====================
  {
    id: 'q-alg-tensor-1',
    topicId: 'alg-tensor',
    pillarId: 'algebra',
    level: 4,
    type: 'intuition',
    stem: '在微分几何与现代物理中，为何强调“张量不是简单的多维数组”？张量的本质定义特征是？',
    options: [
      '张量的每个分量必须大于零',
      '张量只能在三维欧氏空间中定义',
      '张量是与坐标系无关的多重线性映射，更换基底时其分量必须遵循严格的协变/逆变坐标变换法则',
      '张量必须是完全对称的方阵'
    ],
    answer: 2,
    hint: '物理定律不随观察者的坐标系旋转而改变，能保证这一点的变换规则才是张量身份的试金石。',
    explanation: '你可以把气温、湿度和人口塞进一个 3 维数组，但它不是向量/张量。真正 $(r,s)$ 型张量在基底变换矩阵 $J$ 下，逆变指标按 $J^{-1}$ 变换、协变指标按 $J$ 变换，确保张量等式 $T=0$ 在一切坐标系下同时成立。',
    formulaLatex: "T'^{i}_{j} = \\frac{\\partial x'^i}{\\partial x^a}\\frac{\\partial x^b}{\\partial x'^j} T^a_b"
  },
  {
    id: 'q-alg-tensor-2',
    topicId: 'alg-tensor',
    pillarId: 'algebra',
    level: 4,
    type: 'derivation',
    stem: '三维空间旋转李群 $SO(3)$ 对应的李代数 $\\mathfrak{so}(3)$ 由全体 $3\\times 3$ 实反对称矩阵（$A^\\top = -A$）构成。请问李代数 $\\mathfrak{so}(3)$ 作为实向量空间的维数是？',
    options: [
      '$2$',
      '$3$',
      '$6$',
      '$9$'
    ],
    answer: 1,
    hint: '反对称矩阵主对角线必为 $0$，上三角元素一旦选定，下三角就自动取负号确定了。',
    explanation: '对 $n\\times n$ 实反对称矩阵，对角元全为 $0$，独立自由度等于严格上三角元个数 $\\frac{n(n-1)}{2}$。当 $n=3$ 时维数为 $\\frac{3\\times 2}{2} = 3$，物理上正好对应绕 $x, y, z$ 三轴的无穷小角速度向量 $\\omega \\in \\mathbb{R}^3$。',
    formulaLatex: '\\dim \\mathfrak{so}(n) = \\frac{n(n-1)}{2} \\implies \\dim \\mathfrak{so}(3) = 3'
  },
  {
    id: 'q-alg-tensor-3',
    topicId: 'alg-tensor',
    pillarId: 'algebra',
    level: 4,
    type: 'modeling',
    stem: '在无人机姿态估计与视觉 SLAM 优化中，若直接用欧拉角（滚转/俯仰/偏航）做梯度下降会遭遇“万向锁奇点”，而直接对 $3\\times 3$ 旋转矩阵加减增量会破坏正交约束 $R^\\top R = I$。现代工程的标准解法是？',
    options: [
      '在李群 $SO(3)$ 的切空间李代数 $\\mathfrak{so}(3)$ 上做无约束微扰优化，再经指数映射 $\\exp(\\hat{\\xi})$ 精确映射回 $SO(3)$',
      '每步更新后简单把矩阵元素截断到 $[-1, 1]$',
      '改用二维极坐标近似三维旋转',
      '提高欧拉角的浮点精度到 128 位以消除万向锁'
    ],
    answer: 0,
    hint: '李代数是平直的线性切空间，指数映射（罗德里格斯公式）保证每一步更新都精准落在弯曲的旋转群流形上。',
    explanation: '李群 $SO(3)$ 是光滑流形但对加法不封闭；其单位元处切空间 $\\mathfrak{so}(3)\\cong \\mathbb{R}^3$ 是平直向量空间。通过左/右扰动模型 $R \\leftarrow \\exp(\\delta\\phi^\\wedge) R$，借助 Rodrigues 闭式指数公式，既无奇点又严格保持正交与行列式为 $+1$。',
    formulaLatex: 'R_{\\mathrm{new}} = \\exp(\\delta\\phi^\\wedge)\\, R \\in SO(3)'
  },
  {
    id: 'q-alg-tensor-4',
    topicId: 'alg-tensor',
    pillarId: 'algebra',
    level: 4,
    type: 'pitfall',
    stem: '在李群与矩阵指数运算中，对于任意两个同阶方阵 $A, B$，等式 $e^A e^B = e^{A+B}$ 是否恒成立？',
    options: [
      '恒成立，这是指数函数最基本的代数定律',
      '只要 $A, B$ 都是实对称矩阵就恒成立',
      '只要 $\\det(A) = \\det(B) = 1$ 就恒成立',
      '不恒成立！仅当 $A, B$ 可交换（$[A,B]=AB-BA=0$）时成立；非交换时需按 BCH 公式引入李括号修正项'
    ],
    answer: 3,
    hint: '把 $e^A e^B$ 泰勒展开到二阶项：$\\frac{1}{2}A^2 + AB + \\frac{1}{2}B^2$ 对比 $\\frac{1}{2}(A+B)^2$，差了什么？',
    explanation: '矩阵乘法一般不可交换！二阶项差值恰好为 $\\frac{1}{2}(AB - BA) = \\frac{1}{2}[A,B]$。Baker-Campbell-Hausdorff（BCH）公式给出 $\\ln(e^A e^B) = A + B + \\frac{1}{2}[A,B] + \\frac{1}{12}[A,[A,B]] - \\cdots$，这正是三维旋转顺序不可互换与量子力学对易关系的代数根源。',
    formulaLatex: 'e^A e^B = \\exp\\!\\left(A + B + \\tfrac{1}{2}[A,B] + \\cdots\\right)'
  },

  // ==================== 9. ana-calculus (analysis, level 1) ====================
  {
    id: 'q-ana-calculus-1',
    topicId: 'ana-calculus',
    pillarId: 'analysis',
    level: 1,
    type: 'intuition',
    stem: '牛顿-莱布尼茨微积分基本定理 $\\int_a^b f\'(x)\\,dx = f(b) - f(a)$ 揭示了微分与积分之间最深刻的联系，其本质直觉是？',
    options: [
      '任何函数的积分都等于它在端点处的导数之差',
      '将区间细分为无数微元后，相邻局部变化量 $f(x_i)-f(x_{i-1})$ 首尾相消，全部内部变化累积恰好只由两端的边界值决定',
      '求导只是求面积的近似数值算法',
      '只有多项式函数才满足该恒等式'
    ],
    answer: 1,
    hint: '想象把整条路的爬升高度拆成一千步微小高差相加——中间海拔全部抵消，只剩“终点海拔减起点海拔”。',
    explanation: '微分研究“瞬时局部变化率”，积分研究“宏观总量累积”。微积分基本定理正是高维 Stokes 定理的一维原型：把局部导数在整个区域内部积分，内部微增量像望远镜级数一样两两抵消，最终只取决于边界 $\\{a, b\\}$ 上的原函数取值。',
    formulaLatex: '\\int_a^b f\'(x)\\,dx = f(b) - f(a)'
  },
  {
    id: 'q-ana-calculus-2',
    topicId: 'ana-calculus',
    pillarId: 'analysis',
    level: 1,
    type: 'derivation',
    stem: '计算极限 $\\displaystyle\\lim_{x \\to 0} \\frac{\\sin(3x)}{x}$ 的精确值：',
    options: [
      '$0$',
      '$1$',
      '$3$',
      '$\\frac{1}{3}$'
    ],
    answer: 2,
    hint: '凑出重要极限 $\\lim_{u\\to 0}\\frac{\\sin u}{u} = 1$，或用洛必达法则/泰勒展开 $\\sin(3x) \\approx 3x$。',
    explanation: '令 $u = 3x$，当 $x\\to 0$ 时 $u\\to 0$，于是 $\\lim_{x\\to 0}\\frac{\\sin(3x)}{x} = 3\\lim_{u\\to 0}\\frac{\\sin u}{u} = 3 \\times 1 = 3$。若用洛必达法则求导也可得 $\\lim_{x\\to 0}\\frac{3\\cos(3x)}{1} = 3$。',
    formulaLatex: '\\lim_{x \\to 0} \\frac{\\sin(3x)}{x} = 3 \\lim_{u \\to 0}\\frac{\\sin u}{u} = 3'
  },
  {
    id: 'q-ana-calculus-3',
    topicId: 'ana-calculus',
    pillarId: 'analysis',
    level: 1,
    type: 'modeling',
    stem: '工业设计师需要制造一个容积固定为 $V$ 的封闭圆柱形易拉罐，若要使罐体表面积（耗材）最小，底面半径 $r$ 与罐高 $h$ 的最优比例应满足？',
    options: [
      '$h = 2r$（罐高恰好等于底面直径）',
      '$h = r$（罐高等于底面半径）',
      '$h = \\pi r$',
      '$h = 4r$'
    ],
    answer: 0,
    hint: '把 $h = V/(\\pi r^2)$ 代入总表面积 $S(r) = 2\\pi r^2 + 2\\pi rh$，令 $S\'(r) = 0$。',
    explanation: '由 $V = \\pi r^2 h$ 得 $h = \\frac{V}{\\pi r^2}$，代入表面积 $S(r) = 2\\pi r^2 + \\frac{2V}{r}$。求导令 $S\'(r) = 4\\pi r - \\frac{2V}{r^2} = 0 \\implies 2\\pi r^3 = V = \\pi r^2 h \\implies h = 2r$。且 $S\'\'(r) = 4\\pi + \\frac{4V}{r^3} > 0$，确为全局极小值。',
    formulaLatex: 'S(r) = 2\\pi r^2 + \\frac{2V}{r}, \\quad S\'(r)=0 \\implies h = 2r'
  },
  {
    id: 'q-ana-calculus-4',
    topicId: 'ana-calculus',
    pillarId: 'analysis',
    level: 1,
    type: 'pitfall',
    stem: '关于一元实函数连续性与可微性之间的关系，下列哪一判断是【错误】的？',
    options: [
      '若函数在点 $x_0$ 处可微，则它在该点必然连续',
      '函数 $f(x) = |x|$ 在 $x = 0$ 处连续，但不可微',
      '存在处处连续但处处不可微的函数（如魏尔斯特拉斯分形函数）',
      '若函数在闭区间 $[a, b]$ 上处处连续，则它至多在有限个尖点处不可微'
    ],
    answer: 3,
    hint: '1872 年魏尔斯特拉斯构造出“处处连续却处处不可微”的怪兽函数，震撼了整个 19 世纪分析界！',
    explanation: '可微必连续，但连续远不能保证“几乎处处可微”。魏尔斯特拉斯函数 $W(x) = \\sum_{n=0}^\\infty a^n \\cos(b^n \\pi x)$（$0<a<1, ab > 1 + \\frac{3\\pi}{2}$）在实数轴上每一点都连续，却在任何一点都不存在导数，这正是推动分析严密化与布朗运动研究的契机。',
    formulaLatex: 'W(x) = \\sum_{n=0}^{\\infty} a^n \\cos(b^n \\pi x) \\in C(\\mathbb{R}) \\setminus D(\\mathbb{R})'
  },

  // ==================== 10. ana-vector (analysis, level 2) ====================
  {
    id: 'q-ana-vector-1',
    topicId: 'ana-vector',
    pillarId: 'analysis',
    level: 2,
    type: 'intuition',
    stem: '在三维流场与电磁场中，向量场 $\\mathbf{F}$ 的散度 $\\nabla\\cdot\\mathbf{F}$ 与旋度 $\\nabla\\times\\mathbf{F}$ 分别刻画了什么物理直觉？',
    options: [
      '散度度量微元体积内的“净流出源/汇强度”，旋度度量微元内涡旋旋转的轴向与角速度强度',
      '散度是向量，旋度是标量',
      '散度度量场的大小，旋度度量场的梯度斜率',
      '二者都只在二维平面上有定义'
    ],
    answer: 0,
    hint: '在流体里放一个微型气球看它胀缩（散度），放一个微型叶轮看它转不转（旋度）。',
    explanation: '散度 $\\nabla\\cdot\\mathbf{F} = \\lim_{V\\to 0}\\frac{1}{V}\\iint_{\\partial V}\\mathbf{F}\\cdot d\\mathbf{S}$ 是标量场，正值代表“源”（如正电荷、流体涌出），负值代表“汇”；旋度 $\\nabla\\times\\mathbf{F}$ 是向量场，刻画单位面积环量最大值及其旋转右手轴。',
    formulaLatex: '\\nabla \\cdot \\mathbf{F} = \\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} + \\frac{\\partial F_z}{\\partial z}'
  },
  {
    id: 'q-ana-vector-2',
    topicId: 'ana-vector',
    pillarId: 'analysis',
    level: 2,
    type: 'derivation',
    stem: '已知二元标量场 $f(x, y) = x^2 + 3xy$，求它在点 $(1, 2)$ 处沿单位方向向量 $\\mathbf{u} = \\left(\\frac{3}{5}, \\frac{4}{5}\\right)$ 的方向导数 $D_{\\mathbf{u}} f(1, 2)$：',
    options: [
      '$\\frac{24}{5}$',
      '$11$',
      '$\\frac{36}{5}$',
      '$\\frac{18}{5}$'
    ],
    answer: 2,
    hint: '先算梯度 $\\nabla f(x,y) = (\\partial_x f, \\partial_y f)$ 在 $(1,2)$ 的值，再与单位向量 $\\mathbf{u}$ 做点积。',
    explanation: '计算偏导数得 $\\nabla f(x, y) = (2x + 3y,\\; 3x)$。代入 $(1, 2)$ 得 $\\nabla f(1, 2) = (2 + 6,\\; 3) = (8, 3)$。因 $\\|\\mathbf{u}\\| = \\sqrt{(3/5)^2+(4/5)^2} = 1$，方向导数为 $\\nabla f(1,2)\\cdot\\mathbf{u} = 8\\cdot\\frac{3}{5} + 3\\cdot\\frac{4}{5} = \\frac{36}{5}$。',
    formulaLatex: 'D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u} = (8, 3)\\cdot\\left(\\tfrac{3}{5},\\tfrac{4}{5}\\right) = \\tfrac{36}{5}'
  },
  {
    id: 'q-ana-vector-3',
    topicId: 'ana-vector',
    pillarId: 'analysis',
    level: 2,
    type: 'modeling',
    stem: '在计算流体力学（CFD）与静电学中，若要从“通过任意闭合曲面的总通量等于内部总源量”的积分守恒律，推导出局域连续性偏微分方程（如 $\\nabla\\cdot\\mathbf{E} = \\rho/\\varepsilon_0$），关键的数学转化桥梁是？',
    options: [
      '拉格朗日中值定理',
      '高斯散度定理（广义 Stokes 定理在三维体-面上的特例）',
      '中心极限定理',
      '柯西留数定理'
    ],
    answer: 1,
    hint: '把闭合曲面积分 $\\iint_{\\partial\\Omega}$ 瞬间变成区域内部三重积分 $\\iiint_\\Omega$ 的就是散度定理。',
    explanation: '高斯散度定理 $\\iint_{\\partial\\Omega}\\mathbf{F}\\cdot d\\mathbf{S} = \\iiint_\\Omega (\\nabla\\cdot\\mathbf{F})\\,dV$ 将边界宏观通量转化为内部散度积分。因区域 $\\Omega$ 可任意选取，被积函数必逐点相等，立刻导出微分形式守恒律。',
    formulaLatex: '\\iint_{\\partial\\Omega} \\mathbf{F}\\cdot d\\mathbf{S} = \\iiint_{\\Omega} (\\nabla \\cdot \\mathbf{F})\\,dV'
  },
  {
    id: 'q-ana-vector-4',
    topicId: 'ana-vector',
    pillarId: 'analysis',
    level: 2,
    type: 'pitfall',
    stem: '若二维向量场 $\\mathbf{F} = (P, Q)$ 在其定义域 $D$ 上处处满足无旋条件 $\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} = 0$，是否就能断言沿 $D$ 内任意闭合曲线的环路积分 $\\oint_C \\mathbf{F}\\cdot d\\mathbf{r} = 0$？',
    options: [
      '可以，无旋条件与保守场在任何区域上都完全等价',
      '可以，只要 $P, Q$ 无穷次可微即可',
      '只有当 $C$ 是圆周时才成立',
      '不可以！定义域 $D$ 必须单连通（无孔洞）；反例 $\\mathbf{F} = \\left(\\frac{-y}{x^2+y^2}, \\frac{x}{x^2+y^2}\\right)$ 在挖去原点的平面上处处无旋，但绕原点一周积分为 $2\\pi$'
    ],
    answer: 3,
    hint: '想想通电直导线周围的磁场，或极角梯度 $d\\theta$：原点被挖掉形成一个拓扑孔洞！',
    explanation: '格林公式要求闭曲线 $C$ 内部全部属于定义域 $D$。当 $D = \\mathbb{R}^2\\setminus\\{(0,0)\\}$ 有孔洞（非单连通）时，涡旋场 $\\mathbf{F} = \\nabla\\theta = (-y/r^2, x/r^2)$ 处处满足 $Q_x - P_y = 0$，却沿单位圆积分得 $\\int_0^{2\\pi} d\\theta = 2\\pi \\ne 0$（这正是德拉姆上同调 $H^1_{\\mathrm{dR}}(\\mathbb{R}^2\\setminus\\{0\\}) \\cong \\mathbb{R}$ 的体现）。',
    formulaLatex: '\\oint_{x^2+y^2=1} \\frac{-y\\,dx + x\\,dy}{x^2+y^2} = 2\\pi \\neq 0'
  },

  // ==================== 11. ana-complex (analysis, level 3) ====================
  {
    id: 'q-ana-complex-1',
    topicId: 'ana-complex',
    pillarId: 'analysis',
    level: 3,
    type: 'intuition',
    stem: '为什么复变函数在开区域内仅仅要求“一阶复可微（全纯/解析）”，就能自动获得无穷次可微、局部保角以及完全等于泰勒级数等极强的“刚性”性质？',
    options: [
      '因为复数比实数多了虚数单位 $i$，计算更简单',
      '因为复函数都是多项式',
      '因为复平面上 $\\Delta z \\to 0$ 可沿任意二维方向逼近，要求极限与方向无关会强制实部虚部满足柯西-黎曼方程（调和耦合）',
      '因为复平面上所有闭合路径的积分都等于 $2\\pi i$'
    ],
    answer: 2,
    hint: '实数轴上只能从左、右两个方向逼近，而复平面上有 $360^\\circ$ 无穷多个方向必须给出同一个极限！',
    explanation: '沿实轴与虚轴逼近导数相等，立刻锁死 $u_x = v_y, u_y = -v_x$（柯西-黎曼方程），从而 $u, v$ 均为调和函数且雅可比矩阵是“旋转+等比缩放”（保角性）；再经柯西积分公式立刻推出无穷次可微与解析展开。',
    formulaLatex: '\\frac{\\partial u}{\\partial x} = \\frac{\\partial v}{\\partial y}, \\quad \\frac{\\partial u}{\\partial y} = -\\frac{\\partial v}{\\partial x}'
  },
  {
    id: 'q-ana-complex-2',
    topicId: 'ana-complex',
    pillarId: 'analysis',
    level: 3,
    type: 'derivation',
    stem: '利用柯西积分公式或留数定理，计算沿逆时针圆周 $|z| = 2$ 的复围道积分 $\\displaystyle\\oint_{|z|=2} \\frac{e^z}{z - 1}\\,dz$：',
    options: [
      '$0$',
      '$2\\pi i e$',
      '$2\\pi i$',
      '$\\pi i e$'
    ],
    answer: 1,
    hint: '先检查极点 $z_0 = 1$ 是否落在圆 $|z|=2$ 内部，再直接套用 $\\oint \\frac{f(z)}{z-z_0}dz = 2\\pi i f(z_0)$。',
    explanation: '被积函数仅有一个一阶极点 $z_0 = 1$，满足 $|1| = 1 < 2$，位于围道 $|z|=2$ 内部，且分子 $f(z) = e^z$ 在整个复平面解析。由柯西积分公式（或留数定理 $\\operatorname{Res}_{z=1} = e^1$）立得积分值为 $2\\pi i e$。',
    formulaLatex: '\\oint_{|z|=2} \\frac{e^z}{z-1}\\,dz = 2\\pi i \\cdot e^1 = 2\\pi i e'
  },
  {
    id: 'q-ana-complex-3',
    topicId: 'ana-complex',
    pillarId: 'analysis',
    level: 3,
    type: 'modeling',
    stem: '在量子场论、信号处理与自动控制中，经常遇到没有初等原函数的实轴广义积分（如 $\\int_{-\\infty}^{\\infty} \\frac{\\cos x}{x^2+1}\\,dx$）或拉普拉斯逆变换。最经典且强大的解析求解策略是？',
    options: [
      '将实轴延拓为复平面上半/下半大圆弧闭合围道，结合若尔当引理与留数定理，将积分化为有限个极点留数之和',
      '在实轴上直接做无穷次分部积分',
      '用欧几里得算法做多项式约分',
      '将 $\\cos x$ 替换为分段常数阶梯函数'
    ],
    answer: 0,
    hint: '把一维实轴的无穷难题，升维绕道复平面，只需数清围道里包住了哪几个“奇点（极点）”。',
    explanation: '通过将 $\\cos x$ 视为 $\\operatorname{Re}(e^{iz})$ 并在上半复平面用半径 $R\\to\\infty$ 的半圆闭合路径，大圆弧积分由若尔当引理趋于 $0$，于是整条实轴积分瞬间坍缩为上半平面极点 $z=i$ 的留数计算，立得结果 $\\pi/e$。',
    formulaLatex: '\\oint_C f(z)\\,dz = 2\\pi i \\sum_{z_k \\in \\operatorname{int}(C)} \\operatorname{Res}(f, z_k)'
  },
  {
    id: 'q-ana-complex-4',
    topicId: 'ana-complex',
    pillarId: 'analysis',
    level: 3,
    type: 'pitfall',
    stem: '函数 $f(z) = |z|^2 = x^2 + y^2$ 看起来极其光滑，关于它的复可微性与解析性（全纯性），正确的结论是？',
    options: [
      '它在整个复平面上处处解析',
      '它在整个复平面上处处不可微',
      '它在原点 $z=0$ 处解析（全纯）',
      '它仅在单点 $z=0$ 处复可微，但在复平面上处处不解析（因为没有任何开邻域满足柯西-黎曼方程）'
    ],
    answer: 3,
    hint: '“在某点解析”要求在该点的某个“开圆盘邻域”内处处复可微，而不只是孤零零一个点！',
    explanation: '记 $u = x^2+y^2, v = 0$，柯西-黎曼方程 $u_x = v_y, u_y = -v_x$ 化为 $2x = 0, 2y = 0$，仅在单点 $(0,0)$ 满足。因此 $f(z)=|z|^2$ 仅在 $z=0$ 一点复可微（导数为 $0$），却在任何开邻域都不全纯，故处处不解析。',
    formulaLatex: 'u_x=2x=0,\\; u_y=2y=0 \\iff z=0 \\;\\text{（无解析开邻域）}'
  },

  // ==================== 12. ana-functional (analysis, level 4) ====================
  {
    id: 'q-ana-functional-1',
    topicId: 'ana-functional',
    pillarId: 'analysis',
    level: 4,
    type: 'intuition',
    stem: '同为完备无穷维赋范线性空间，希尔伯特空间（Hilbert Space）相比一般的巴拿赫空间（Banach Space）最核心的几何优势在于？',
    options: [
      '希尔伯特空间的维数必定有限',
      '希尔伯特空间配备了内积结构，从而具备“夹角、正交分解、最佳正交投影与自对偶（Riesz 表示）”等类欧氏几何性质',
      '巴拿赫空间中柯西列不一定收敛',
      '希尔伯特空间中的所有线性算子都是有界的'
    ],
    answer: 1,
    hint: '没有内积就谈不上“垂直（正交）”，也就做不了傅里叶正交展开和最小二乘投影。',
    explanation: '巴拿赫空间只有范数（长度）与完备性；希尔伯特空间的范数由内积诱导（满足平行四边形法则），从而把有限维欧氏空间的正交基展开（如 $L^2$ 傅里叶级数）、投影定理与量子力学态矢量叠加完美推广到无穷维。',
    formulaLatex: '\\|x+y\\|^2 + \\|x-y\\|^2 = 2(\\|x\\|^2 + \\|y\\|^2), \\quad x = \\sum_{n=1}^{\\infty} \\langle x, e_n\\rangle e_n'
  },
  {
    id: 'q-ana-functional-2',
    topicId: 'ana-functional',
    pillarId: 'analysis',
    level: 4,
    type: 'derivation',
    stem: '在希尔伯特空间 $L^2[-\\pi, \\pi]$（配备标准内积 $\\langle f,g\\rangle = \\int_{-\\pi}^{\\pi} f(x)g(x)\\,dx$）中，正弦基函数 $\\sin(nx)$（$n \\in \\mathbb{Z}^+$）的 $L^2$ 范数 $\\|\\sin(nx)\\|_{L^2}$ 等于？',
    options: [
      '$\\pi$',
      '$2\\pi$',
      '$\\sqrt{\\pi}$',
      '$1$'
    ],
    answer: 2,
    hint: '$\\sin^2(nx)$ 在一个或多个完整周期上的均值恒为 $\\frac{1}{2}$，别忘了范数最后要开平方！',
    explanation: '计算平方范数：$\\|\\sin(nx)\\|_{L^2}^2 = \\int_{-\\pi}^{\\pi} \\sin^2(nx)\\,dx = \\int_{-\\pi}^{\\pi} \\frac{1 - \\cos(2nx)}{2}\\,dx = \\frac{1}{2}\\cdot 2\\pi = \\pi$。开平方即得 $\\|\\sin(nx)\\|_{L^2} = \\sqrt{\\pi}$，这也是傅里叶标准正交基需除以 $\\sqrt{\\pi}$ 的由来。',
    formulaLatex: '\\|\\sin(nx)\\|_{L^2[-\\pi,\\pi]} = \\sqrt{\\int_{-\\pi}^{\\pi} \\sin^2(nx)\\,dx} = \\sqrt{\\pi}'
  },
  {
    id: 'q-ana-functional-3',
    topicId: 'ana-functional',
    pillarId: 'analysis',
    level: 4,
    type: 'modeling',
    stem: '在证明常微分方程解的局部存在唯一性（Picard 迭代）、强化学习 Bellman 最优值迭代收敛性以及积分方程可解性时，统一奏效的泛函分析核心引擎是？',
    options: [
      '巴拿赫压缩映射原理（在完备度量空间中，压缩算子必存在唯一不动点且任意初值迭代几何收敛）',
      '抽屉原理',
      '费马大定理',
      '高斯-博内定理'
    ],
    answer: 0,
    hint: '只要算子 $T$ 把任意两点的距离稳定按比例 $q < 1$ 收缩，反复迭代 $x_{k+1}=T(x_k)$ 就必定被吸入唯一不动点！',
    explanation: '压缩映射原理（Banach Fixed-Point Theorem）只要验证 $\\|Tx - Ty\\| \\le q\\|x - y\\|$（$0 \\le q < 1$）且空间完备，便一举给出存在性、唯一性与显式误差界 $\\|x_k - x^*\\| \\le \\frac{q^k}{1-q}\\|x_1 - x_0\\|$，在强化学习（折扣因子 $\\gamma<1$）与微分方程中无处不在。',
    formulaLatex: 'd(Tx, Ty) \\le q\\,d(x, y)\\;(q<1) \\implies \\exists!\\, x^* = T(x^*)'
  },
  {
    id: 'q-ana-functional-4',
    topicId: 'ana-functional',
    pillarId: 'analysis',
    level: 4,
    type: 'pitfall',
    stem: '在有限维欧氏空间 $\\mathbb{R}^n$ 中，“有界闭集等价于紧集”（Heine-Borel 定理）。若直接把这一直觉照搬到无穷维希尔伯特空间 $\\ell^2$ 的闭单位球 $B = \\{x \\in \\ell^2 : \\|x\\|_2 \\le 1\\}$ 上，会发生什么？',
    options: [
      '依然成立，无穷维闭单位球也是紧集',
      '闭单位球不再是闭集',
      '闭单位球不再有界',
      '不再紧致！标准正交基序列 $\\{e_n\\}$ 全在闭单位球内，但任意两项距离恒为 $\\sqrt{2}$，根本抽不出任何按范数收敛的子列'
    ],
    answer: 3,
    hint: '无穷维空间里有无穷多个互相垂直的方向，你可以永远沿新方向迈出距离 $\\sqrt{2}$ 却永远不挤在一起！',
    explanation: 'Riesz 引理指出：赋范空间的闭单位球紧致当且仅当它是有限维的！在无穷维 $\\ell^2$ 中，$\\|e_m - e_n\\|_2 = \\sqrt{2}$ 对所有 $m\\ne n$ 成立，故无强收敛子列。这也是无穷维变分法与 PDE 必须引入“弱收敛/弱紧性”的根本动因。',
    formulaLatex: '\\|e_m - e_n\\|_{\\ell^2} = \\sqrt{2}\\; (m \\neq n) \\implies B_{\\ell^2} \\text{ 非范数紧}'
  },

  // ==================== 13. geo-noneuclid (geometry, level 1) ====================
  {
    id: 'q-geo-noneuclid-1',
    topicId: 'geo-noneuclid',
    pillarId: 'geometry',
    level: 1,
    type: 'intuition',
    stem: '在常曲率二维空间中，一个测地三角形的内角和 $\\alpha + \\beta + \\gamma$ 与 $180^\\circ$ 的关系如何直观区分球面、欧氏与双曲三种几何？',
    options: [
      '球面几何 $> 180^\\circ$，欧氏几何 $= 180^\\circ$，双曲几何 $< 180^\\circ$',
      '球面几何 $< 180^\\circ$，欧氏几何 $= 180^\\circ$，双曲几何 $> 180^\\circ$',
      '三种几何的三角形内角和都等于 $180^\\circ$，只有周长不同',
      '只有双曲几何的三角形内角和随面积线性增大'
    ],
    answer: 0,
    hint: '球面像鼓起来的西瓜（角被撑胖 $>180^\\circ$），双曲面像马鞍（角被拉瘦 $<180^\\circ$）。',
    explanation: '在正曲率球面上，三角形“外凸鼓胀”，内角和超额 $\\alpha+\\beta+\\gamma - \\pi = K\\cdot\\mathrm{Area} > 0$；在负曲率双曲平面上，测地线向外发散，三角形“内凹瘦削”，内角和亏缺 $\\pi - (\\alpha+\\beta+\\gamma) = |K|\\cdot\\mathrm{Area} > 0$。',
    formulaLatex: '\\alpha + \\beta + \\gamma - \\pi = K \\cdot \\operatorname{Area}(\\triangle)'
  },
  {
    id: 'q-geo-noneuclid-2',
    topicId: 'geo-noneuclid',
    pillarId: 'geometry',
    level: 1,
    type: 'derivation',
    stem: '在半径 $R = 1$ 的单位球面 $S^2$ 上，由北极点与赤道上经度相差 $90^\\circ$ 的两点构成一个三内角均为 $90^\\circ$（即 $\\frac{\\pi}{2}$）的球面三角形。该球面三角形的面积是？',
    options: [
      '$\\frac{\\pi}{4}$',
      '$\\frac{\\pi}{2}$',
      '$\\pi$',
      '$\\frac{3\\pi}{2}$'
    ],
    answer: 1,
    hint: '套用球面角盈公式 $\\mathrm{Area} = (\\alpha+\\beta+\\gamma - \\pi)R^2$，或者直接想它占整个球面 $4\\pi$ 的几分之几！',
    explanation: '由 Girard 球面面积公式：$\\mathrm{Area} = (\\frac{\\pi}{2}+\\frac{\\pi}{2}+\\frac{\\pi}{2} - \\pi)\\cdot 1^2 = \\frac{\\pi}{2}$。几何核验：北半球占 $2\\pi$，赤道 $90^\\circ$ 恰好切出北半球的 $1/4$（即全球的 $1/8$），$4\\pi / 8 = \\frac{\\pi}{2}$，严丝合缝！',
    formulaLatex: '\\operatorname{Area} = \\left(\\frac{\\pi}{2}+\\frac{\\pi}{2}+\\frac{\\pi}{2}-\\pi\\right) R^2 = \\frac{\\pi}{2}'
  },
  {
    id: 'q-geo-noneuclid-3',
    topicId: 'geo-noneuclid',
    pillarId: 'geometry',
    level: 1,
    type: 'modeling',
    stem: '在表示大规模树状层级结构（如生物分类树、WordNet 语义层级、大型知识图谱）时，节点数随树深度呈指数级暴增。若要在极低维度（如 2–10 维）内低失真地嵌入整棵树，最契合的几何空间是？',
    options: [
      '平直欧氏空间 $\\mathbb{R}^2$（圆周长仅随半径线性增长）',
      '正曲率球面 $S^2$（面积有上界）',
      '负曲率双曲空间（如庞加莱圆盘/球模型，其边界周长与体积随半径呈指数级增长，天然匹配树结构）',
      '一维实数轴 $\\mathbb{R}$'
    ],
    answer: 2,
    hint: '欧氏空间里半径扩大体积只按多项式增长，装不下指数爆炸的树枝；哪种空间的“外围空间”也按指数膨胀？',
    explanation: '在欧氏平面半径 $r$ 的圆周长为 $2\\pi r$，很快就会让树的叶子节点严重拥挤失真；而在双曲平面中，半径 $r$ 的圆周长为 $2\\pi\\sinh r \\sim \\pi e^r$，与满二叉树节点数 $2^r$ 同为指数增长，故双曲嵌入（Poincaré Embeddings）仅用几维就能超越数百维欧氏嵌入。',
    formulaLatex: 'C_{\\mathbb{H}^2}(r) = 2\\pi \\sinh r \\sim \\pi e^r'
  },
  {
    id: 'q-geo-noneuclid-4',
    topicId: 'geo-noneuclid',
    pillarId: 'geometry',
    level: 1,
    type: 'pitfall',
    stem: '关于欧几里得《几何原本》第五公设（平行公设）与非欧几何的诞生，以下哪一理解是准确且避开了常见误区的？',
    options: [
      '非欧几何证明了欧几里得几何在逻辑上是自相矛盾的',
      '平行公设最终被高斯和罗巴切夫斯基由前四条公理成功推导出来了',
      '双曲几何只是一种没有模型的纯符号游戏，无法在欧氏空间内构建模型',
      '第五公设逻辑上独立于前四条公理；庞加莱圆盘与贝尔特拉米-克莱因模型证明：只要欧氏几何相容，双曲几何就同样严密相容'
    ],
    answer: 3,
    hint: '独立性意味着“保留它”和“替换它”都不会产生矛盾，二者都是同样合法的数学宇宙。',
    explanation: '人类苦寻两千年试图用前四公理证明第五公设而未果，最终发现它逻辑独立。通过在欧氏圆盘内部重定义“直线”与“距离”（庞加莱模型），证明了非欧几何相对欧氏几何的一致性——由此解放了人类对空间公理的认知。',
    formulaLatex: 'ds^2 = \\frac{4(dx^2 + dy^2)}{(1 - x^2 - y^2)^2} \\quad (\\text{Poincaré Disk } K = -1)'
  },

  // ==================== 14. geo-riemann (geometry, level 3) ====================
  {
    id: 'q-geo-riemann-1',
    topicId: 'geo-riemann',
    pillarId: 'geometry',
    level: 3,
    type: 'intuition',
    stem: '高斯“绝妙定理”（Theorema Egregium）指出曲面的高斯曲率 $K$ 是内蕴不变量。下列日常现象中，哪一个正是该定理最直接的体现？',
    options: [
      '一张平纸无法对折两次',
      '圆球在任何角度看起来都是圆的',
      '一张平纸（$K=0$）可以无拉伸地卷成圆柱面（$K=0$），但绝不可能在不撕裂、不拉伸起皱的情况下严密包裹住一个球面（$K=1/R^2>0$）',
      '任何弯曲的曲面其高斯曲率都必然大于零'
    ],
    answer: 2,
    hint: '拿披萨片时把它横向卷成拱形（保持 $K=0$）就能挺直不垂头——因为等距弯曲绝不改变高斯曲率！',
    explanation: '“绝妙定理”断言 $K$ 完全由曲面内部测量的度规 $g_{ij}$ 决定，与曲面如何嵌入三维空间无关。因此任何保持长度不变的等距形变必然保持 $K$ 不变——这既解释了为什么世界地图永远无法做到零面积零长度失真，也成为黎曼脱离外部空间、创立内蕴流形几何的起点。',
    formulaLatex: 'K = \\kappa_1 \\kappa_2 = f\\bigl(g_{ij},\\, \\partial g_{ij},\\, \\partial^2 g_{ij}\\bigr)'
  },
  {
    id: 'q-geo-riemann-2',
    topicId: 'geo-riemann',
    pillarId: 'geometry',
    level: 3,
    type: 'derivation',
    stem: '半径为 $R$ 的直圆柱面嵌入在三维欧氏空间 $\\mathbb{R}^3$ 中，其两个主曲率分别为 $\\kappa_1 = \\frac{1}{R}$ 与 $\\kappa_2 = 0$。则该圆柱面的高斯曲率 $K$ 与平均曲率 $H$ 分别是？',
    options: [
      '$K = 0$（内蕴平直），$H = \\frac{1}{2R}$（外蕴弯曲）',
      '$K = \\frac{1}{R^2}$，$H = \\frac{1}{R}$',
      '$K = \\frac{1}{R}$，$H = 0$',
      '$K = 0$，$H = 0$'
    ],
    answer: 0,
    hint: '高斯曲率是主曲率之积 $K=\\kappa_1\\kappa_2$，平均曲率是主曲率算术均值 $H=\\frac{1}{2}(\\kappa_1+\\kappa_2)$。',
    explanation: '直接代入：$K = \\kappa_1\\kappa_2 = \\frac{1}{R}\\cdot 0 = 0$，说明圆柱面在二维蚂蚁看来与平面完全一样（可展开）；而 $H = \\frac{1}{2}(\\frac{1}{R}+0) = \\frac{1}{2R} \\ne 0$，反映了它在三维外部空间中的弯曲程度。',
    formulaLatex: 'K = \\kappa_1\\kappa_2 = 0, \\quad H = \\frac{\\kappa_1 + \\kappa_2}{2} = \\frac{1}{2R}'
  },
  {
    id: 'q-geo-riemann-3',
    topicId: 'geo-riemann',
    pillarId: 'geometry',
    level: 3,
    type: 'modeling',
    stem: '在广义相对论中计算自由落体在弯曲时空中的轨迹，或在机器学习“信息几何”中沿概率分布流形寻找最短路径，需要把“加速度为零的直线”推广到弯曲流形上。所依赖的核心微分方程与工具是？',
    options: [
      '欧拉多面体公式 $V - E + F = 2$',
      'Levi-Civita 联络（克里斯托费尔符号 $\\Gamma^k_{ij}$）与测地线方程 $\\ddot{x}^k + \\Gamma^k_{ij}\\dot{x}^i\\dot{x}^j = 0$',
      '拉格朗日插值多项式',
      '快速傅里叶变换 FFT'
    ],
    answer: 1,
    hint: '弯曲流形上不同点的切空间不能直接相减，需要“联络”来定义平行移动和零协变加速度路径。',
    explanation: '在黎曼流形上，由度规唯一诱导出的无挠保度规联络（Levi-Civita 联络）通过 Christoffel 符号 $\\Gamma^k_{ij}$ 修正坐标系本身的弯曲，测地线方程 $\\nabla_{\\dot{\\gamma}}\\dot{\\gamma} = 0$ 刻画了既局部最短又无侧向加速度的自然轨道。',
    formulaLatex: '\\frac{d^2 x^k}{d\\tau^2} + \\Gamma^k_{ij} \\frac{dx^i}{d\\tau}\\frac{dx^j}{d\\tau} = 0'
  },
  {
    id: 'q-geo-riemann-4',
    topicId: 'geo-riemann',
    pillarId: 'geometry',
    level: 3,
    type: 'pitfall',
    stem: '在球面上把一支切向量箭头从北极点沿经线“平行移动”到赤道，再沿赤道走 $90^\\circ$，最后沿另一条经线平行移回北极点。当它回到起点时，指向会如何变化？',
    options: [
      '与出发时的指向完全一致，因为全程都在做平行移动',
      '指向反转 $180^\\circ$',
      '向量长度缩短为原来的一半',
      '向量长度不变，但方向会偏转 $90^\\circ$——偏转角恰好等于回路所包围的曲率积分（和乐效应）'
    ],
    answer: 3,
    hint: '这正是黎曼曲率张量最深刻的几何定义：绕闭合小圈平行移动一圈后，向量转过了多少角度！',
    explanation: '在弯曲流形上，平行移动依赖于路径！沿上述三直角球面三角形绕行一周，向量虽在每段都保持与测地线夹角不变，回到北极点却净偏转了 $\\Delta\\theta = \\iint_\\triangle K\\,dA = \\frac{\\pi}{2}$。只有当黎曼曲率张量 $R^l_{ijk} \\equiv 0$（平直空间）时，平行移动才与路径无关。',
    formulaLatex: '\\Delta\\theta = \\iint_{\\Omega} K\\,dA \\quad (\\text{Holonomy})'
  },

  // ==================== 15. geo-topology (geometry, level 3) ====================
  {
    id: 'q-geo-topology-1',
    topicId: 'geo-topology',
    pillarId: 'geometry',
    level: 3,
    type: 'intuition',
    stem: '拓扑学名言“拓扑学家分不清咖啡杯和甜甜圈”背后的严格数学等价关系是？',
    options: [
      '两者具有相同的三维体积与表面积',
      '两者同胚（Homeomorphic）：存在连续双射且逆映射也连续，在不撕裂、不粘合的前提下可连续形变，共享亏格 $g=1$ 的单个贯通孔洞',
      '两者具有完全相同的高斯曲率分布',
      '两者都是不可定向曲面'
    ],
    answer: 1,
    hint: '允许任意橡皮泥式揉捏拉伸，只禁止“撕开”与“粘死”，留下的就是同胚不变量。',
    explanation: '咖啡杯的杯体可以压扁回缩，唯有杯柄形成一个无法消除的贯通圆环（亏格 $g=1$），这与实心/空心甜甜圈（环面 $T^2$）在拓扑上存在双向连续双射（同胚），因而具有完全相同的基本群、同调群与欧拉示性数。',
    formulaLatex: 'X \\cong Y \\iff \\exists f: X \\to Y \\text{ 连续双射且 } f^{-1} \\text{ 连续}'
  },
  {
    id: 'q-geo-topology-2',
    topicId: 'geo-topology',
    pillarId: 'geometry',
    level: 3,
    type: 'derivation',
    stem: '闭可定向二维曲面的欧拉示性数公式为 $\\chi = 2 - 2g$（其中 $g$ 为亏格，即“环柄/洞”的个数）。已知球面 $g=0$ 有 $\\chi=2$，单环面 $g=1$ 有 $\\chi=0$，那么双孔环面（$g=2$）的欧拉示性数 $\\chi$ 为？',
    options: [
      '$0$',
      '$-1$',
      '$-2$',
      '$-4$'
    ],
    answer: 2,
    hint: '直接将亏格 $g = 2$ 代入 $\\chi = 2 - 2g$，每增加一个洞，欧拉示性数减 $2$。',
    explanation: '代入公式得 $\\chi(\\Sigma_2) = 2 - 2\\times 2 = -2$。结合高斯-博内定理 $\\iint_{\\Sigma_g} K\\,dA = 2\\pi\\chi = 4\\pi(1-g) < 0$，立即可知双孔环面必然自带负的总曲率，可赋予常负曲率双曲度规！',
    formulaLatex: '\\chi(\\Sigma_g) = 2 - 2g \\implies \\chi(\\Sigma_2) = 2 - 4 = -2'
  },
  {
    id: 'q-geo-topology-3',
    topicId: 'geo-topology',
    pillarId: 'geometry',
    level: 3,
    type: 'modeling',
    stem: '3D 打印与有限元网格生成软件在切片前，需要快速自动质检一个理论上应与球面同胚的封闭三角网格（顶点数 $V$、边数 $E$、三角面数 $F$）是否存在漏缝、破洞或多余穿孔。最快捷的拓扑检验不变量是？',
    options: [
      '计算欧拉示性数 $\\chi = V - E + F$，检验是否严格等于 $2$（若出现穿孔变为环面则会骤降为 $0$）',
      '检查所有三角形面积是否相等',
      '计算网格重心是否落在原点',
      '检验顶点数 $V$ 是否为偶数'
    ],
    answer: 0,
    hint: '不管三角形划分得多细密，只要拓扑上是个封闭球壳，$V-E+F$ 永远铁打不动等于 $2$。',
    explanation: '欧拉示性数 $\\chi = V - E + F$ 是网格剖分无关的拓扑不变量：任何无破洞、无自交的球面同胚封闭流形网格必满足 $V-E+F=2$（且闭合三角网格每条边恰被 2 个面共享，$2E = 3F$）。一旦出现孔洞或多余手柄，$\\chi$ 会立即偏离 $2$。',
    formulaLatex: '\\chi = V - E + F = 2 - 2g'
  },
  {
    id: 'q-geo-topology-4',
    topicId: 'geo-topology',
    pillarId: 'geometry',
    level: 3,
    type: 'pitfall',
    stem: '在点集拓扑中，“若映射 $f: X \\to Y$ 既是连续的又是双射（一一满射），则 $f$ 一定是同胚（即逆映射 $f^{-1}$ 自动连续）”。这一论断是否正确？',
    options: [
      '正确，连续加双射就已经定义完同胚了',
      '正确，只要 $X$ 和 $Y$ 都是欧氏空间的子集就一定成立',
      '仅在 $f$ 是线性映射时可能失败',
      '错误！经典反例 $f:[0, 2\\pi) \\to S^1,\\; t \\mapsto (\\cos t, \\sin t)$ 是连续双射，但逆映射在点 $(1,0)$ 处把圆剪断而不连续'
    ],
    answer: 3,
    hint: '把半开区间 $[0, 2\\pi)$ 首尾粘成圆周 $S^1$ 是连续双射，但反过来要“剪开”圆周就不连续了！',
    explanation: '连续双射并不保证逆映射连续！只有附加拓扑条件（最著名定理：若定义域 $X$ 是紧空间且值域 $Y$ 是 Hausdorff 空间，则任意连续双射必为同胚），才可省去对 $f^{-1}$ 连续性的直接验证。上例失败正因为 $[0, 2\\pi)$ 不是紧集。',
    formulaLatex: 'f: [0, 2\\pi) \\to S^1,\\; f(t) = e^{it} \\text{ 为连续双射但非同胚}'
  },

  // ==================== 16. geo-tda (geometry, level 4) ====================
  {
    id: 'q-geo-tda-1',
    topicId: 'geo-tda',
    pillarId: 'geometry',
    level: 4,
    type: 'intuition',
    stem: '在拓扑数据分析（TDA）的持续图（Persistence Diagram）中，每个点 $(b_i, d_i)$ 记录一个拓扑特征的诞生尺度与消亡尺度。如何一眼区分“真实的全局几何结构”与“采样噪声”？',
    options: [
      '诞生尺度 $b_i$ 越接近零就越一定是噪声',
      '所有落在对角线 $y = x$ 附近的点才代表真实结构',
      '持续图中点的总数就是数据集的真实维度',
      '远离对角线 $y = x$ 的点（寿命 $d_i - b_i$ 很长）代表跨尺度稳健的真实拓扑结构；紧贴对角线的短命点通常对应局部采样噪声'
    ],
    answer: 3,
    hint: '一个真正的大环洞在滤流半径放大很久之后才会被填平，因此“活得久”（$d_i - b_i$ 大）。',
    explanation: '持续同调通过连续增大邻接阈值 $\\epsilon$ 追踪同调类的生灭：由随机抖动偶然拼出的小空隙很快就会被后续单纯形填实（$d_i \\approx b_i$，紧贴对角线）；而真实的环路、空腔会在宽广的尺度区间内持续存在，远离对角线且受稳定性定理保护。',
    formulaLatex: '\\operatorname{pers}(i) = d_i - b_i, \\quad d_B(\\mathrm{Dgm}(X), \\mathrm{Dgm}(Y)) \\le d_{GH}(X, Y)'
  },
  {
    id: 'q-geo-tda-2',
    topicId: 'geo-tda',
    pillarId: 'geometry',
    level: 4,
    type: 'derivation',
    stem: '空心二维环面（甜甜圈表面 $T^2 = S^1 \\times S^1$）的零阶、一阶、二阶 Betti 数 $(\\beta_0, \\beta_1, \\beta_2)$ 分别是？',
    options: [
      '$(1, 1, 1)$',
      '$(1, 2, 1)$',
      '$(1, 0, 1)$',
      '$(2, 2, 0)$'
    ],
    answer: 1,
    hint: '数一数：几个连通块（$\\beta_0$）、几个独立不可缩回路（经圈+纬圈 $\\beta_1$）、几个封闭二维空腔（$\\beta_2$），最后用 $\\beta_0 - \\beta_1 + \\beta_2 = \\chi = 0$ 验算！',
    explanation: '环面 $T^2$ 整体连通故 $\\beta_0 = 1$；表面有经向和纬向两个互不可形变替代的独立环路故 $\\beta_1 = 2$；环面围住一个内部空腔故 $\\beta_2 = 1$。交错和核验：$\\chi(T^2) = \\beta_0 - \\beta_1 + \\beta_2 = 1 - 2 + 1 = 0$，与亏格公式完全吻合。',
    formulaLatex: '(\\beta_0, \\beta_1, \\beta_2)(T^2) = (1, 2, 1), \\quad \\chi = \\sum_k (-1)^k \\beta_k = 0'
  },
  {
    id: 'q-geo-tda-3',
    topicId: 'geo-tda',
    pillarId: 'geometry',
    level: 4,
    type: 'modeling',
    stem: '在药物发现与多孔金属有机框架（MOF）材料筛选中，需要从三维原子点云中提取对整体旋转、平移完全不变，且能直接刻画“分子空腔、孔道大小分布”的特征输入机器学习模型。最适合的数学工具是？',
    options: [
      '对原子点云构建 Alpha / Vietoris-Rips 滤流，计算持续同调条形码并向量化为持续图像（Persistence Images）或 Betti 曲线',
      '将所有原子的 $(x, y, z)$ 原始坐标直接拼成一个长向量输入线性回归',
      '仅计算分子总质量与原子个数',
      '对三维坐标做一维时间序列自回归'
    ],
    answer: 0,
    hint: '原始坐标随分子旋转全变了，而基于成对距离构建的滤流拓扑指纹天然满足 $SE(3)$ 刚体不变性且精准锁定孔道！',
    explanation: '持续同调只依赖点云内部的欧氏距离矩阵，天生对刚体旋转、平移和原子编号排列完全不变；$\\beta_1$ 精准捕捉配体结合通道，$\\beta_2$ 精准捕捉内部疏水空腔，转化为持续图像或持续景观（Persistence Landscapes）即可无缝接入神经网络。',
    formulaLatex: 'H_k(K_\\epsilon) = \\ker(\\partial_k) / \\operatorname{im}(\\partial_{k+1}), \\quad \\partial_{k-1}\\circ\\partial_k = 0'
  },
  {
    id: 'q-geo-tda-4',
    topicId: 'geo-tda',
    pillarId: 'geometry',
    level: 4,
    type: 'pitfall',
    stem: '在滤流 $K_{\\epsilon_1} \\subseteq K_{\\epsilon_2}$ 随半径 $\\epsilon$ 增大、不断往单纯复形里添加新边与新三角形（高维单纯形）的过程中，Betti 数 $\\beta_k$ 的变化规律是？',
    options: [
      '随着单纯形增多，所有阶的 Betti 数 $\\beta_k$ 必然单调递增',
      '随着单纯形增多，所有阶的 Betti 数 $\\beta_k$ 必然单调递减',
      '$\\beta_k$ 既可能增加也可能减少：添加 $k$-单纯形可能创造一个新 $k$ 维洞，而添加 $(k+1)$-单纯形可能把原有的 $k$ 维洞“封口填平”导致 $\\beta_k$ 减 $1$',
      '一旦形成 $1$ 维环洞，在后续滤流中就永远不会消失'
    ],
    answer: 2,
    hint: '三条边围成一个空心三角形时 $\\beta_1 = 1$；一旦把实心三角形面片（2-单纯形）填进去，这个洞瞬间就没了（$\\beta_1 = 0$）！',
    explanation: '在滤流增长中，每个新加入的 $k$-单纯形恰好只有两种命运：要么封闭出一个新 $k$-圈（使 $\\beta_k$ 加 $1$，即“正单纯形”），要么充当某个已有 $(k-1)$-圈的边界将其填死（使 $\\beta_{k-1}$ 减 $1$，即“负单纯形”）。正是这种有生有灭才产生了持续条形码！',
    formulaLatex: '\\text{加 } \\sigma^k \\implies (\\Delta\\beta_k = +1) \\;\\text{ 或 }\\; (\\Delta\\beta_{k-1} = -1)'
  },

  // ==================== 17. dyn-ode (dynamics, level 2) ====================
  {
    id: 'q-dyn-ode-1',
    topicId: 'dyn-ode',
    pillarId: 'dynamics',
    level: 2,
    type: 'intuition',
    stem: '李雅普诺夫直接法（第二方法）之所以成为非线性控制系统稳定性分析的镇山之宝，是因为它能在完全不求出微分方程解析解的情况下判定平衡点 $x^*$ 稳定。它的核心物理直觉是？',
    options: [
      '把所有非线性项直接删去再求解',
      '构造一个广义“能量函数” $V(x)$（在 $x^*$ 处取严格极小值 $0$、其余处为正），若沿系统轨线其时间导数 $\\dot{V}(x) = \\nabla V \\cdot f(x) < 0$，则系统能量持续耗散，轨线必滑落并收敛到平衡点',
      '只需检验初值时刻的速度方向指向原点即可',
      '只需证明系统存在周期轨道'
    ],
    answer: 1,
    hint: '想象碗底的一颗滚珠：只要你证明它在碗里任何位置都在不断损失机械能，就根本不用算轨迹方程也知道它必停在碗底！',
    explanation: '李雅普诺夫函数 $V(x)$ 把物理耗散能量抽象为正定标量函数。无需积分求解 $x(t)$，仅用链式法则直接检验 $\\dot{V}(x) = \\nabla V(x)\\cdot f(x)$ 的符号，就能严格证明局部乃至全局渐近稳定性。',
    formulaLatex: 'V(x^*) = 0,\\; V(x) > 0,\\; \\dot{V}(x) = \\nabla V(x)\\cdot f(x) < 0 \\implies x^* \\text{ 渐近稳定}'
  },
  {
    id: 'q-dyn-ode-2',
    topicId: 'dyn-ode',
    pillarId: 'dynamics',
    level: 2,
    type: 'derivation',
    stem: '判断二维线性自治微分方程组 $\\dot{\\mathbf{x}} = \\begin{pmatrix} -1 & 2 \\\\ -2 & -1 \\end{pmatrix}\\mathbf{x}$ 在原点 $(0, 0)$ 处平衡点的相图类型与稳定性：',
    options: [
      '稳定焦点（渐近稳定螺旋汇，轨线盘旋收敛至原点）',
      '不稳定焦点（轨线盘旋发散）',
      '鞍点（一维稳定、一维不稳定）',
      '中性中心（围绕原点的闭合椭圆轨道）'
    ],
    answer: 0,
    hint: '求特征值 $\\lambda$：实部正负定稳定/发散，非零虚部定旋转！',
    explanation: '特征方程为 $(-1-\\lambda)^2 + 4 = 0$，解得共轭复特征值 $\\lambda = -1 \\pm 2i$。实部 $\\operatorname{Re}(\\lambda) = -1 < 0$ 表明振幅按 $e^{-t}$ 指数衰减，虚部 $\\pm 2i \\ne 0$ 表明轨线绕原点旋转，故为渐近稳定的螺旋汇（稳定焦点）。',
    formulaLatex: '\\lambda = -1 \\pm 2i \\implies \\operatorname{Re}(\\lambda) < 0,\\; \\operatorname{Im}(\\lambda) \\neq 0'
  },
  {
    id: 'q-dyn-ode-3',
    topicId: 'dyn-ode',
    pillarId: 'dynamics',
    level: 2,
    type: 'modeling',
    stem: '在电力系统暂态稳定或机器人倒立摆平衡控制中，面对无法显式积分求解的强非线性 ODE，既要判断平衡点附近的局域动态形态，又要刻画系统能承受多大初始扰动而不失稳（吸引域）。标准分析组合是？',
    options: [
      '仅做欧拉折线法算 10 步外推',
      '将系统强行改写成线性代数方程组 $Ax=b$',
      '平衡点雅可比线性化（相平面局部定性分析）+ 李雅普诺夫能量函数估计全局吸引域',
      '用最小二乘法拟合一条直线'
    ],
    answer: 2,
    hint: '局部看雅可比矩阵特征值定“相貌”，全局靠李雅普诺夫能量等值面划定“安全边界”。',
    explanation: '雅可比线性化给出双曲平衡点附近的局部拓扑结构（汇、源、鞍、焦点），但无法给出抗扰动边界；配合李雅普诺夫函数的次水平集 $\\{x : V(x) \\le c\\}$，就能为工程系统划出有数学保证的安全吸引域（Region of Attraction）。',
    formulaLatex: '\\dot{x} = f(x) \\approx J(x^*)(x - x^*), \\quad \\Omega_c = \\{x : V(x) \\le c\\}'
  },
  {
    id: 'q-dyn-ode-4',
    topicId: 'dyn-ode',
    pillarId: 'dynamics',
    level: 2,
    type: 'pitfall',
    stem: '对非线性系统 $\\dot{x} = f(x)$ 在平衡点 $x^*$ 处做线性化，若雅可比矩阵 $J(x^*)$ 的特征值恰好是一对纯虚数 $\\pm i\\omega$（即线性化系统为中心点），能否断定原非线性系统在 $x^*$ 附近也一定是中性稳定中心？',
    options: [
      '可以，哈特曼-格罗布曼定理保证了所有平衡点都与线性化拓扑等价',
      '可以，高阶项 $o(\\|x\\|)$ 永远不影响稳定性',
      '只要系统是二维的就一定成立',
      '不可以！哈特曼-格罗布曼定理仅适用于双曲平衡点（$\\operatorname{Re}(\\lambda)\\ne 0$）；纯虚特征值属于临界非双曲情形，微小高阶非线性项（如 $\\dot{r} = \\pm r^3$）即可把中心变为稳定焦点或不稳定焦点'
    ],
    answer: 3,
    hint: '在极坐标下对比 $\\dot{r} = -r^3, \\dot{\\theta}=1$ 与 $\\dot{r} = +r^3, \\dot{\\theta}=1$：两者在原点的雅可比线性化完全一模一样，命运却截然相反！',
    explanation: '当特征值落在虚轴上时（$\\operatorname{Re}(\\lambda)=0$），线性项既不拉近也不推远，系统的最终归宿完全交由被忽略的高阶非线性项主宰：$-r^3$ 导致螺旋收敛，$+r^3$ 导致螺旋发散。此时必须改用李雅普诺夫函数或中心流形定理。',
    formulaLatex: '\\dot{r} = \\pm r^3,\\; \\dot{\\theta} = 1 \\implies J(0) = \\begin{pmatrix}0 & -1\\\\1 & 0\\end{pmatrix} \\text{ 相同但稳定性相反}'
  },

  // ==================== 18. dyn-pde (dynamics, level 2) ====================
  {
    id: 'q-dyn-pde-1',
    topicId: 'dyn-pde',
    pillarId: 'dynamics',
    level: 2,
    type: 'intuition',
    stem: '热传导方程（抛物型）、波动方程（双曲型）与拉普拉斯方程（椭圆型）被称为三大经典偏微分方程，它们在物理传播机制上的核心区别是？',
    options: [
      '三者都以有限波速传播扰动且不耗散',
      '热传导方程只适用于一维，波动方程只适用于三维',
      '热方程瞬间抹平尖锐初值且传播速度无限；波方程以有限波速 $c$ 沿特征线传播并保持间断锋面；拉普拉斯方程刻画稳态平衡，满足极值原理（极值必在边界）',
      '拉普拉斯方程的解随时间呈指数震荡'
    ],
    answer: 2,
    hint: '想象滴墨扩散（瞬间变模糊）、甩绳传波（定速前进保持波形）、绷紧的肥皂膜（内部光滑无凸峰，高低全由边界决定）。',
    explanation: '三类方程代表自然界三种截然不同的动力学原型：抛物型耗散平滑（不可逆时间箭头）；双曲型守恒传递（存在因果光锥与有限波速 $c$）；椭圆型全局耦合（改变边界上任意一点会瞬间影响整个内部稳态场）。',
    formulaLatex: 'u_t = \\alpha \\Delta u \\;(\\text{热}), \\quad u_{tt} = c^2 \\Delta u \\;(\\text{波}), \\quad \\Delta u = 0 \\;(\\text{稳态})'
  },
  {
    id: 'q-dyn-pde-2',
    topicId: 'dyn-pde',
    pillarId: 'dynamics',
    level: 2,
    type: 'derivation',
    stem: '判别二阶线性偏微分方程 $u_{xx} + 4u_{xy} + 4u_{yy} = 0$ 的类型（提示：对 $Au_{xx} + Bu_{xy} + Cu_{yy} = 0$，判别式为 $\\Delta = B^2 - 4AC$）：',
    options: [
      '椭圆型（$\\Delta < 0$）',
      '抛物型（$\\Delta = 0$）',
      '双曲型（$\\Delta > 0$）',
      '混合型（随 $(x,y)$ 位置变号）'
    ],
    answer: 1,
    hint: '代入 $A=1, B=4, C=4$ 计算 $B^2 - 4AC$，观察它正好是一个完全平方算子！',
    explanation: '计算判别式 $\\Delta = B^2 - 4AC = 4^2 - 4\\times 1\\times 4 = 16 - 16 = 0$，故该方程处处为抛物型 PDE。事实上微分算子可直接因式分解为 $(\\partial_x + 2\\partial_y)^2 u = 0$，仅有一族重特征线。',
    formulaLatex: '\\Delta = B^2 - 4AC = 4^2 - 4(1)(4) = 0 \\implies \\text{抛物型}'
  },
  {
    id: 'q-dyn-pde-3',
    topicId: 'dyn-pde',
    pillarId: 'dynamics',
    level: 2,
    type: 'modeling',
    stem: '一块无内部热源的均匀金属板，四周边界保持恒定分布温度 $u|_{\\partial\\Omega} = g$，经过充分长时间达到热平衡后的稳态温度场 $u(x,y)$ 应当用哪类边值问题建模？',
    options: [
      '拉普拉斯方程 $\\nabla^2 u = 0$ 配狄利克雷（Dirichlet）第一类边界条件，其解由极值原理保证唯一且内部最值不越出边界极值',
      '双曲波动方程 $u_{tt} = c^2\\nabla^2 u$ 配初始速度条件',
      '一阶常微分方程 $du/dx = 0$',
      '仅需指定单点温度的柯西初值问题'
    ],
    answer: 0,
    hint: '“稳态”意味着 $\\partial u/\\partial t = 0$，热方程瞬间退化为调和方程 $\\nabla^2 u = 0$，给定边界温度即 Dirichlet 边界。',
    explanation: '在热方程 $u_t = \\alpha\\nabla^2 u$ 中令 $u_t = 0$ 即得拉普拉斯方程 $\\nabla^2 u = 0$。物理上稳态无热源时，金属板内部绝不会凭空出现比边界最高温还热的热点（调和函数极值原理），这也直接保证了狄利克雷边值问题解的唯一性。',
    formulaLatex: '\\begin{cases} \\Delta u = 0 & \\text{in } \\Omega \\\\ u = g & \\text{on } \\partial\\Omega \\end{cases}'
  },
  {
    id: 'q-dyn-pde-4',
    topicId: 'dyn-pde',
    pillarId: 'dynamics',
    level: 2,
    type: 'pitfall',
    stem: '正向求解热传导方程（由过去温度推演未来）数值非常稳定，但若试图“倒放电影”求解逆向热方程 $u_t = -\\alpha u_{xx}$（由当前温度分布反推 10 秒前的初始温度），为何在哈达玛（Hadamard）意义下是严重不适定的？',
    options: [
      '因为逆向热方程没有数学上的解',
      '因为温度不能为负数',
      '因为傅里叶级数不能用于时间反向问题',
      '因为正向扩散把高频模态按 $e^{-\\alpha k^2 t}$ 指数衰减抹平；逆向求解会将当前测量中极微小的噪声按 $e^{+\\alpha k^2 t}$ 灾难性指数放大，破坏解对初值的连续依赖性'
    ],
    answer: 3,
    hint: '把墨水滴进水里变匀很容易，但想从一杯几乎均匀的灰水里精准反推出 10 分钟前墨滴的锯齿边缘，微小测量误差都会被指数引爆！',
    explanation: '哈达玛适定性要求解存在、唯一且连续依赖于初边值数据。正向热核对波数 $k$ 的放大因子是 $e^{-\\alpha k^2 t} \\ll 1$；反向则变为 $e^{+\\alpha k^2 t}$，只要 $k$ 略大，仪器 $10^{-6}$ 的测量误差会被放大亿万倍，必须引入 Tikhonov 正则化才能稳定反演。',
    formulaLatex: '\\hat{u}(k, 0) = e^{+\\alpha k^2 T} \\hat{u}(k, T) \\quad (\\text{高频噪声指数爆炸})'
  },

  // ==================== 19. dyn-fourier (dynamics, level 2) ====================
  {
    id: 'q-dyn-fourier-1',
    topicId: 'dyn-fourier',
    pillarId: 'dynamics',
    level: 2,
    type: 'intuition',
    stem: '傅里叶变换把信号拆解为永恒延展的正弦波，却丢失了“某个瞬态频率具体发生在何时”的时间定位信息；小波变换（Wavelet）如何克服这一局限并回应时频不确定性原理？',
    options: [
      '承认 $\\Delta t \\cdot \\Delta\\omega \\ge \\frac{1}{2}$ 的物理下限，改用可伸缩平移的紧支小波母函数：高频处用窄时间窗抓瞬态突变，低频处用宽时间窗辨精细频率',
      '小波变换彻底打破了海森堡-加博尔时频不确定性原理',
      '小波变换只能处理严格周期的无限长信号',
      '小波变换完全放弃了频域信息，只保留时域差分'
    ],
    answer: 0,
    hint: '高频尖峰需要极短时间窗才能定位发生时刻，低频慢波需要长窗才能看清周期——小波正是“多尺度变焦镜头”。',
    explanation: '不确定性原理 $\\Delta t\\cdot\\Delta\\omega \\ge \\frac{1}{2}$ 限制了时频窗的面积下界，但允许调整长宽比！短时傅里叶变换（STFT）窗宽固定，而小波变换按尺度自适应改变窗口形状，非常适合心电图、地震波与 JPEG2000 图像多尺度分析。',
    formulaLatex: '\\Delta t \\cdot \\Delta\\omega \\ge \\frac{1}{2}, \\quad \\psi_{a,b}(t) = \\frac{1}{\\sqrt{|a|}}\\psi\\!\\left(\\frac{t-b}{a}\\right)'
  },
  {
    id: 'q-dyn-fourier-2',
    topicId: 'dyn-fourier',
    pillarId: 'dynamics',
    level: 2,
    type: 'derivation',
    stem: '根据傅里叶变换的卷积定理，两个函数在时域中的卷积 $(f * g)(t) = \\int_{-\\infty}^{\\infty} f(\\tau)g(t-\\tau)\\,d\\tau$，变换到频域（采用 $\\hat{f}(\\omega) = \\int f(t)e^{-i\\omega t}dt$ 约定）后等价于什么运算？',
    options: [
      '频谱之和 $\\hat{f}(\\omega) + \\hat{g}(\\omega)$',
      '频谱的卷积 $(\\hat{f} * \\hat{g})(\\omega)$',
      '频谱的逐点乘积 $\\hat{f}(\\omega) \\cdot \\hat{g}(\\omega)$',
      '频谱的导数 $\\hat{f}\'(\\omega) + \\hat{g}\'(\\omega)$'
    ],
    answer: 2,
    hint: '“时域卷积等于频域相乘，时域相乘等于频域卷积”——这正是信号滤波与大数乘法提速的根本原因。',
    explanation: '利用积分换序与指数可分离性 $e^{-i\\omega t} = e^{-i\\omega\\tau}e^{-i\\omega(t-\\tau)}$，立得 $\\widehat{f*g}(\\omega) = \\hat{f}(\\omega)\\hat{g}(\\omega)$。线性时不变系统（LTI）的滤波响应在时域是复杂卷积，在频域只需逐频率乘上传递函数 $H(\\omega)$！',
    formulaLatex: '\\mathcal{F}\\{f * g\\}(\\omega) = \\hat{f}(\\omega) \\cdot \\hat{g}(\\omega)'
  },
  {
    id: 'q-dyn-fourier-3',
    topicId: 'dyn-fourier',
    pillarId: 'dynamics',
    level: 2,
    type: 'modeling',
    stem: '人耳可听声波的最高频率约为 $f_{\\max} = 20\\,\\mathrm{kHz}$。为了在模数转换（ADC）时不产生频谱混叠（Aliasing）且能无失真重构原始模拟音频，采样率 $f_s$ 的理论最低门槛应满足？（这也是 CD 采用 $44.1\\,\\mathrm{kHz}$ 的数学缘由）',
    options: [
      '$f_s > 20\\,\\mathrm{kHz}$（大于最高频率即可）',
      '$f_s > 40\\,\\mathrm{kHz}$（严格大于信号最高带宽的 $2$ 倍，即奈奎斯特采样定理 $f_s > 2f_{\\max}$）',
      '$f_s > 10\\,\\mathrm{kHz}$（最高频率的一半）',
      '$f_s$ 必须趋于无穷大才能无损重建'
    ],
    answer: 1,
    hint: '要准确刻画一个正弦波的波峰与波谷，每个周期至少要采超过 $2$ 个点！',
    explanation: '时域以间隔 $T_s = 1/f_s$ 采样，等价于频域以周期 $f_s$ 周期延拓频谱。若要延拓后的频谱副本互不重叠（不发生高频伪装成低频的混叠现象），必须满足 $f_s > 2f_{\\max} = 40\\,\\mathrm{kHz}$，工程上再留出抗混叠滤波过渡带即定为 $44.1\\,\\mathrm{kHz}$。',
    formulaLatex: 'f_s > 2 f_{\\max} \\quad (\\text{Nyquist-Shannon Sampling Theorem})'
  },
  {
    id: 'q-dyn-fourier-4',
    topicId: 'dyn-fourier',
    pillarId: 'dynamics',
    level: 2,
    type: 'pitfall',
    stem: '用前 $N$ 项傅里叶级数去逼近一个带有阶跃跳变的方波信号时，随着谐波项数 $N \\to \\infty$，跳变间断点附近会出现什么著名现象？',
    options: [
      '部分和在整条区间上一致收敛，跳变点附近的过冲误差逐渐衰减到 $0$',
      '傅里叶级数会在所有光滑点上全部发散',
      '只有当 $N$ 为偶数时才会出现过冲',
      '吉布斯现象（Gibbs Phenomenon）：虽然整体 $L^2$ 能量误差趋于 $0$，但跳变点两侧始终保留约跳变幅度 $9\\%$ 的顽固过冲尖峰，只是位置越来越贴近间断点'
    ],
    answer: 3,
    hint: '把无穷多光滑连续的正弦波叠加成悬崖峭壁，悬崖边缘永远会翘起一个压不下去的 $9\\%$“小耳朵”！',
    explanation: '一列连续函数若一致收敛，极限必连续；而方波不连续，故傅里叶部分和绝不可能一致收敛！积分极限精确给出过冲比例 $\\frac{1}{\\pi}\\int_0^\\pi \\frac{\\sin t}{t}dt - \\frac{1}{2} \\approx 8.95\\%$，无论 $N$ 多大都不会消失，工程上需借助汉宁窗等加窗平滑抑制振铃伪影。',
    formulaLatex: '\\lim_{N\\to\\infty} S_N\\!\\left(\\tfrac{\\pi}{N}\\right) - 1 \\approx 0.0895 \\times \\text{Jump}'
  },

  // ==================== 20. dyn-chaos (dynamics, level 3) ====================
  {
    id: 'q-dyn-chaos-1',
    topicId: 'dyn-chaos',
    pillarId: 'dynamics',
    level: 3,
    type: 'intuition',
    stem: '洛伦兹（Lorenz）大气对流模型揭示了“确定性混沌”的本质。下列哪一项准确刻画了数学意义上的混沌系统？',
    options: [
      '系统方程中必须显式加入高斯白噪声随机项',
      '混沌系统发散到无穷远，轨道没有边界',
      '混沌只是因为计算精度不够高导致的舍入错误',
      '系统方程完全确定无随机性，但轨道被限制在有界奇异吸引子内且对初值指数敏感（最大李雅普诺夫指数 $\\lambda_{\\max} > 0$），致使长期预测失效'
    ],
    answer: 3,
    hint: '“蝴蝶效应”的数学翻译是：完全确定的非线性方程 + 有界折叠空间 + 正李雅普诺夫指数拉伸！',
    explanation: '混沌源于相空间的“拉伸与折叠”机制：正李雅普诺夫指数使初始微小误差按 $|\\delta(t)| \\approx |\\delta_0| e^{\\lambda_{\\max} t}$ 指数放大（丧失长期可预报性），而耗散有界性又把轨道不断折叠回分形维数的奇异吸引子内，呈现永不重复的伪随机表象。',
    formulaLatex: '\\|\\delta x(t)\\| \\approx \\|\\delta x(0)\\|\\, e^{\\lambda_{\\max} t}, \\quad \\lambda_{\\max} > 0'
  },
  {
    id: 'q-dyn-chaos-2',
    topicId: 'dyn-chaos',
    pillarId: 'dynamics',
    level: 3,
    type: 'derivation',
    stem: '一维离散虫口模型（Logistic 映射）为 $x_{n+1} = f(x_n) = r x_n (1 - x_n)$（$r > 1$），其非零不动点为 $x^* = 1 - \\frac{1}{r}$。利用导数稳定性判据 $|f\'(x^*)| < 1$，求该不动点发生首次倍周期分岔失稳（$f\'(x^*) = -1$）时的临界参数 $r$：',
    options: [
      '$r = 2$',
      '$r = 3$',
      '$r = 3.57$',
      '$r = 4$'
    ],
    answer: 1,
    hint: '算出 $f\'(x) = r(1 - 2x)$，把 $x^* = 1 - 1/r$ 代进去化简成关于 $r$ 的一次式，再令它等于 $-1$！',
    explanation: '求导得 $f\'(x) = r(1 - 2x)$。代入不动点 $x^* = 1 - \\frac{1}{r}$ 得 $f\'(x^*) = r\\left(1 - 2 + \\frac{2}{r}\\right) = 2 - r$。当 $1 < r < 3$ 时 $|2-r|<1$，不动点稳定；当 $r = 3$ 时 $f\'(x^*) = -1$，不动点失稳并分岔出稳定的 $2$-周期震荡，开启通往混沌的倍周期级联之路！',
    formulaLatex: 'f\'(x^*) = 2 - r = -1 \\implies r_1 = 3'
  },
  {
    id: 'q-dyn-chaos-3',
    topicId: 'dyn-chaos',
    pillarId: 'dynamics',
    level: 3,
    type: 'modeling',
    stem: '气象或生理学实验往往只能连续观测到复杂系统的单个标量时间序列 $s(t)$（而非全部隐变量），若想重构其内在相空间吸引子并估算可预测时间视界 $T_{\\mathrm{pred}}$，最核心的非线性动力学方法论是？',
    options: [
      'Takens 延迟坐标嵌入定理重构高维相空间 + 估算最大李雅普诺夫指数 $\\lambda_{\\max}$（给出预测上限 $T_{\\mathrm{pred}} \\sim \\frac{1}{\\lambda_{\\max}}\\ln\\frac{\\Delta}{\\delta_0}$）',
      '对单变量时间序列做一阶线性最小二乘外推',
      '直接假设系统是高斯白噪声并取均值',
      '使用单纯形法求解线性规划'
    ],
    answer: 0,
    hint: '只测到一个变量也能用 $[s(t), s(t-\\tau), s(t-2\\tau), \\dots]$ 还原整个吸引子的微分同胚拓扑！',
    explanation: 'Takens 嵌入定理证明：只要嵌入维数 $m > 2d$（$d$ 为吸引子盒维数），时间延迟向量就能与原高维相空间吸引子保持微分同胚，从而直接从实验序列测算分形维数与 $\\lambda_{\\max}$，定量给出天气/湍流预报的物理时间墙。',
    formulaLatex: '\\mathbf{y}(t) = \\bigl(s(t),\\, s(t-\\tau),\\, \\dots,\\, s(t-(m-1)\\tau)\\bigr), \\quad T_{\\mathrm{pred}} \\sim \\frac{1}{\\lambda_{\\max}}\\ln\\frac{\\Delta}{\\delta_0}'
  },
  {
    id: 'q-dyn-chaos-4',
    topicId: 'dyn-chaos',
    pillarId: 'dynamics',
    level: 3,
    type: 'pitfall',
    stem: '一维离散 Logistic 映射就能产生混沌，那么对于光滑的**二维连续时间自治常微分方程组** $\\dot{x} = f(x,y),\\; \\dot{y} = g(x,y)$，它能否在有界区域内产生混沌吸引子？',
    options: [
      '能，只要 $f, g$ 包含三次以上非线性项就可以',
      '能，二维相平面比一维映射自由度更高，必然更容易混沌',
      '不能！由庞加莱-本迪克松定理（Poincaré-Bendixson Theorem），二维平面上自治 ODE 轨线互不相交，有界极限集只能是平衡点或极限环；连续自治系统产生混沌至少需要 $3$ 维相空间',
      '只有在极坐标系下才能产生二维自治混沌'
    ],
    answer: 2,
    hint: '二维平面上画一条不能自我交叉的连续曲线，你根本无法把相空间像揉面团一样折叠起来！',
    explanation: '连续时间自治 ODE 的解具有唯一性，故轨线在相空间中绝不可相交。在二维平面中，一条闭合曲线会把平面彻底隔成内外两半（约当曲线定理），阻断了混沌所需的拉伸折叠机制。因此连续自治混沌至少需要 $3$ 维（如洛伦兹方程），或 2 维系统加上周期外驱动（变为 $3$ 维扩展相空间）。',
    formulaLatex: '\\dim_{\\min}(\\text{连续自治混沌}) = 3 \\quad (\\text{Poincar\\\'e-Bendixson})'
  },

  // ==================== 21. prb-bayes (probability, level 1) ====================
  {
    id: 'q-prb-bayes-1',
    topicId: 'prb-bayes',
    pillarId: 'probability',
    level: 1,
    type: 'intuition',
    stem: '贝叶斯公式 $P(H \\mid E) = \\frac{P(E \\mid H) P(H)}{P(E)}$ 为科学推断提供的最核心认知框架是？',
    options: [
      '先验信念 $P(H)$ 乘以新证据的似然度 $P(E\\mid H)$ 再归一化，将观测证据持续融入并理性修正我们对假设成立的概率评估',
      '只要观测到一次正面证据，假设成立的后验概率就立刻变为 $100\\%$',
      '先验概率 $P(H)$ 与推断结果无关，可以直接忽略',
      '贝叶斯公式只适用于等可能古典概型'
    ],
    answer: 0,
    hint: '后验 $\\propto$ 似然 $\\times$ 先验——再强的检测证据，也必须与基础发生率（先验）相权衡！',
    explanation: '贝叶斯推断把不确定性量化为概率分布，提供了一种随数据到达而连贯更新知识的引擎：昨天的后验就是今天的先验。当数据量增大时，似然函数逐渐主导，不同合理先验也会收敛到一致结论。',
    formulaLatex: 'P(H \\mid E) = \\frac{P(E \\mid H)\\, P(H)}{P(E)}'
  },
  {
    id: 'q-prb-bayes-2',
    topicId: 'prb-bayes',
    pillarId: 'probability',
    level: 1,
    type: 'derivation',
    stem: '某种罕见病在人群中的患病率（先验）为 $P(D) = 1\\%$。某筛查试剂的灵敏度（真阳性率）为 $P(+\\mid D) = 99\\%$，误报率（假阳性率）为 $P(+\\mid \\neg D) = 5\\%$。若随机体检者测出阳性，他真正患病的后验概率 $P(D\\mid +)$ 精确等于？',
    options: [
      '$95\\%$',
      '$50\\%$',
      '$\\frac{1}{6} \\approx 16.7\\%$',
      '$99\\%$'
    ],
    answer: 2,
    hint: '想象 $10000$ 个人：真患病 $100$ 人中查出 $99$ 个阳性；健康 $9900$ 人中有 $5\\%$ 即 $495$ 个假阳性！',
    explanation: '由贝叶斯公式：$P(D\\cap +) = 0.01 \\times 0.99 = 0.0099$，$P(\\neg D\\cap +) = 0.99 \\times 0.05 = 0.0495$，总阳性率 $P(+) = 0.0099 + 0.0495 = 0.0594$。故 $P(D\\mid +) = \\frac{0.0099}{0.0594} = \\frac{99}{594} = \\frac{1}{6} \\approx 16.7\\%$！低基础率下假阳性基数远超真阳性。',
    formulaLatex: 'P(D\\mid +) = \\frac{0.01\\times 0.99}{0.01\\times 0.99 + 0.99\\times 0.05} = \\frac{99}{594} = \\frac{1}{6}'
  },
  {
    id: 'q-prb-bayes-3',
    topicId: 'prb-bayes',
    pillarId: 'probability',
    level: 1,
    type: 'modeling',
    stem: '在一艘无人潜水器持续接收含噪水声测距信号的过程中，需要每收到一条新观测就实时更新潜水器位置的概率分布，同时无需重新保存和遍历全部历史测量日志。最契合的概率建模范式是？',
    options: [
      '暴力蒙特卡洛重新从零采样全部历史数据',
      '递推贝叶斯滤波（将上一时刻的后验分布直接作为当前时刻的先验，与新观测似然相乘并归一化）',
      '仅保留最后一次传感器读数并丢弃物理运动模型',
      '对所有观测坐标直接求算术平均'
    ],
    answer: 1,
    hint: '马尔可夫性质 + 贝叶斯递推，让所有历史信息都无损压缩在当前后验分布里！',
    explanation: '递推贝叶斯滤波（卡尔曼滤波是其线性高斯特例，粒子滤波是其非线性非高斯实现）通过“动力学预测先验 → 观测似然乘积更新后验”两步循环，实现了 $O(1)$ 历史存储下的贝叶斯最优信息融合。',
    formulaLatex: 'p(x_k \\mid z_{1:k}) \\propto p(z_k \\mid x_k) \\int p(x_k \\mid x_{k-1}) p(x_{k-1} \\mid z_{1:k-1})\\,dx_{k-1}'
  },
  {
    id: 'q-prb-bayes-4',
    topicId: 'prb-bayes',
    pillarId: 'probability',
    level: 1,
    type: 'pitfall',
    stem: '在法庭科学中，DNA 检测的随机误匹配率为 $10^{-6}$（即已知嫌疑人无辜时，DNA 碰巧匹配的概率 $P(E \\mid \\text{无辜}) = 10^{-6}$）。控方声称：“因此嫌疑人无辜的概率只有百万分之一！” 这一著名的逻辑谬误（检察官谬误）错在哪里？',
    options: [
      'DNA 匹配率不能用科学计数法表示',
      '随机误匹配率应该乘以 $2$',
      '独立事件不能应用条件概率',
      '混淆了条件概率的方向：把 $P(E\\mid H_0)$ 当成了 $P(H_0\\mid E)$！若是在 $1000$ 万人口数据库盲筛所得匹配，全城预计有约 $10$ 个无辜者同样匹配，仅凭此证据无辜概率高达约 $10/11 \\approx 91\\%$'
    ],
    answer: 3,
    hint: '永远区分 $P(A\\mid B)$ 和 $P(B\\mid A)$：“如果你是人，你有两条腿”概率接近 $1$，不代表“有两条腿就一定是人”！',
    explanation: '逆条件概率混淆（检察官谬误）忽略了先验基数：在一千万人口中盲筛，期望出现 $10^7 \\times 10^{-6} = 10$ 个无辜匹配者和 $1$ 个真凶，因此在缺乏其他独立证据时，单凭数据库盲筛匹配，$P(\\text{无辜}\\mid E) \\approx \\frac{10}{11}$，绝非 $10^{-6}$！',
    formulaLatex: 'P(H_0 \\mid E) \\neq P(E \\mid H_0)'
  },

  // ==================== 22. prb-clt (probability, level 2) ====================
  {
    id: 'q-prb-clt-1',
    topicId: 'prb-clt',
    pillarId: 'probability',
    level: 2,
    type: 'intuition',
    stem: '为什么从测量误差、热噪声到大规模民意抽样均值，自然界与工程中千差万别的随机现象经累加平均后，最终都会神奇地呈现出同一条钟形正态曲线？',
    options: [
      '因为自然界所有单个微观变量本身都服从正态分布',
      '因为中心极限定理（CLT）保证：大量独立同分布（有限方差）随机变量之和经标准化后，无论原始个体分布形状如何，都会依分布收敛到标准正态分布 $\\mathcal{N}(0,1)$',
      '因为大数定律把方差变成了 $1$',
      '因为所有概率密度函数的积分都等于 $1$'
    ],
    answer: 1,
    hint: '正态分布是独立随机增量累加下的“概率空间不动点（吸引子）”！',
    explanation: '即使单个样本服从极偏态分布（如掷骰子、指数分布、伯努利 $0$-$1$ 分布），只要方差有限且独立相加，其高阶累积量在除以 $\\sqrt{n}$ 缩放后全部趋于零，只剩均值与方差主导，最终普适收敛到高斯钟形分布。',
    formulaLatex: '\\frac{\\bar{X}_n - \\mu}{\\sigma / \\sqrt{n}} \\xrightarrow{\\;d\\;} \\mathcal{N}(0, 1)'
  },
  {
    id: 'q-prb-clt-2',
    topicId: 'prb-clt',
    pillarId: 'probability',
    level: 2,
    type: 'derivation',
    stem: '从总体标准差为 $\\sigma = 20$ 的分布中独立抽样，若希望样本均值 $\\bar{X}_n$ 的标准误 $\\mathrm{SE}(\\bar{X}_n) = \\frac{\\sigma}{\\sqrt{n}}$ 从 $2$ 精确压低一半到 $1$，样本量 $n$ 需要如何变化？',
    options: [
      '扩大为原来的 $2$ 倍（从 $100$ 增至 $200$）',
      '扩大为原来的 $\\sqrt{2}$ 倍',
      '扩大为原来的 $4$ 倍（从 $100$ 增至 $400$）',
      '扩大为原来的 $10$ 倍'
    ],
    answer: 2,
    hint: '标准误按 $1/\\sqrt{n}$ 的“平方根律”衰减：想把误差砍半，样本成本必须翻 $2^2 = 4$ 倍！',
    explanation: '当 $\\mathrm{SE} = 20/\\sqrt{n_1} = 2$ 时得 $n_1 = 100$；要使 $\\mathrm{SE} = 20/\\sqrt{n_2} = 1$，需 $\\sqrt{n_2} = 20 \\implies n_2 = 400 = 4n_1$。这条“精度翻倍、样本四倍”的 $\\sqrt{n}$ 律是所有蒙特卡洛仿真与实验设计的核心成本规律。',
    formulaLatex: '\\mathrm{SE}(\\bar{X}_n) = \\frac{\\sigma}{\\sqrt{n}} \\implies n \\propto \\frac{1}{\\mathrm{SE}^2}'
  },
  {
    id: 'q-prb-clt-3',
    topicId: 'prb-clt',
    pillarId: 'probability',
    level: 2,
    type: 'modeling',
    stem: '互联网算法团队计划通过线上 A/B 实验验证新推荐策略能否带来 $+0.5\\%$ 的点击率提升。为同时控制假阳性率 $\\alpha = 0.05$ 并保证统计功效（检出力）$1-\\beta = 0.80$，实验启动前的规范统计学做法是？',
    options: [
      '依据最小可检测效应（MDE）、基线方差及 $(\\alpha, \\beta)$，用正态近似功效公式预先计算所需样本量 $n$ 并跑满周期，严禁中途反复偷看 $p$ 值提前截停',
      '实验上线后每小时看一次 $p$ 值，只要某一刻 $p < 0.05$ 就立刻宣布胜利并全量上线',
      '只要随机抽取 $30$ 个用户就足够代表千万级流量',
      '直接对比实验组与对照组历史不同月份的数据'
    ],
    answer: 0,
    hint: '边跑实验边偷看 $p$ 值并在小于 $0.05$ 时立刻叫停，会让真实假阳性率飙升至 $20\\%$ 以上！',
    explanation: '经典固定样本量检验（Fixed-Horizon Test）要求事前计算样本量 $n \\approx \\frac{2(z_{1-\\alpha/2}+z_{1-\\beta})^2\\sigma^2}{\\Delta^2}$。中途无校正偷看（Peeking）会触发多重检验膨胀，破坏第一类错误控制；若需随时早停，必须采用序贯检验（Sequential Testing / Alpha Spending）。',
    formulaLatex: 'n \\ge \\frac{2(z_{1-\\alpha/2} + z_{1-\\beta})^2 \\sigma^2}{\\Delta^2}'
  },
  {
    id: 'q-prb-clt-4',
    topicId: 'prb-clt',
    pillarId: 'probability',
    level: 2,
    type: 'pitfall',
    stem: '某科研实验在显著性水平 $\\alpha = 0.05$ 下做假设检验，算得 $p = 0.03$。关于 $p = 0.03$ 的严格统计学含义，下列哪一种理解是【正确】的（避开了科研论文中最常见的误区）？',
    options: [
      '“原假设 $H_0$ 为真的概率只有 $3\\%$”',
      '“新药物/新方法有效的概率高达 $97\\%$”',
      '“如果重复实验 $100$ 次，有 $97$ 次都会得到同样显著的结果”',
      '“假设原假设 $H_0$ 为真，仅凭随机抽样波动就观测到像当前数据一样极端或更极端结果的概率为 $3\\%$”'
    ],
    answer: 3,
    hint: '$p$ 值是在“假设 $H_0$ 成立”的条件下算出来的数据极端度，它绝对不是 $P(H_0 \\mid \\text{Data})$！',
    explanation: '美国统计学会（ASA）专门发布声明警示：$p = P(\\text{Data}_{\\ge \\mathrm{obs}} \\mid H_0)$ 是关于数据的条件概率，而不是原假设为真的后验概率 $P(H_0 \\mid \\text{Data})$；也不代表效应量大小或实验可重复率。要评估 $H_0$ 的后验概率必须结合先验做贝叶斯因子分析。',
    formulaLatex: 'p = P\\bigl(|T| \\ge |t_{\\mathrm{obs}}| \\;\\big|\\; H_0\\bigr) \\neq P(H_0 \\mid \\text{Data})'
  },

  // ==================== 23. prb-stochastic (probability, level 3) ====================
  {
    id: 'q-prb-stochastic-1',
    topicId: 'prb-stochastic',
    pillarId: 'probability',
    level: 3,
    type: 'intuition',
    stem: '在经典微积分中，复合函数微分只需展开到一阶项 $df(x) = f\'(x)dx$；但对于标准布朗运动 $W_t$，伊藤引理（Itô’s Lemma）却强制多出一个二阶项 $\\frac{1}{2}f\'\'(W_t)\\,dt$。其根本数学根源是？',
    options: [
      '布朗运动是二阶可微光滑函数',
      '布朗运动的均值随时间平方增长',
      '布朗运动路径剧烈锯齿抖动，增量尺度为 $|dW_t| \\sim \\sqrt{dt}$，使其二次变差 $(dW_t)^2 = dt$ 与一阶时间微元 $dt$ 同阶而不可忽略',
      '这只是金融学家为了提高期权价格人为加入的经验修正项'
    ],
    answer: 2,
    hint: '普通光滑曲线 $(dx)^2 = (v\\,dt)^2 = O(dt^2)$ 可以扔掉，但布朗运动方差 $\\mathrm{Var}(dW_t) = dt$，平方之后居然是 $dt$ 的同阶大项！',
    explanation: '把 $f(W_t + dW_t)$ 泰勒展开：$df = f\'(W_t)dW_t + \\frac{1}{2}f\'\'(W_t)(dW_t)^2 + \\cdots$。由于布朗运动在任意区间 $[0,T]$ 上的二次变差几乎必然等于 $T$（记作 $(dW_t)^2 = dt$），二阶项不再消失而是贡献了一个确定的漂移项 $\\frac{1}{2}f\'\'(W_t)dt$！',
    formulaLatex: 'df(W_t) = f\'(W_t)\\,dW_t + \\frac{1}{2}f\'\'(W_t)\\,dt, \\quad (dW_t)^2 = dt'
  },
  {
    id: 'q-prb-stochastic-2',
    topicId: 'prb-stochastic',
    pillarId: 'probability',
    level: 3,
    type: 'derivation',
    stem: '已知两状态离散时间马尔可夫链的状态转移概率矩阵为 $P = \\begin{pmatrix} 0.7 & 0.3 \\\\ 0.6 & 0.4 \\end{pmatrix}$（行和为 $1$），求其唯一平稳分布 $\\pi = (\\pi_1, \\pi_2)$（满足 $\\pi P = \\pi$ 且 $\\pi_1 + \\pi_2 = 1$）：',
    options: [
      '$\\left(\\frac{2}{3},\\; \\frac{1}{3}\\right)$',
      '$\\left(\\frac{1}{3},\\; \\frac{2}{3}\\right)$',
      '$\\left(\\frac{1}{2},\\; \\frac{1}{2}\\right)$',
      '$\\left(0.7,\\; 0.3\\right)$'
    ],
    answer: 0,
    hint: '两状态链直接用细致平衡条件“流出等于流入”：$0.3\\,\\pi_1 = 0.6\\,\\pi_2$，秒出比例！',
    explanation: '由细致平衡（等价于 $\\pi P = \\pi$）：状态 $1$ 跳到 $2$ 的流量等于状态 $2$ 跳回 $1$ 的流量，即 $0.3\\pi_1 = 0.6\\pi_2 \\implies \\pi_1 = 2\\pi_2$。结合归一化 $\\pi_1 + \\pi_2 = 1$，立刻解得 $\\pi_1 = \\frac{2}{3},\\; \\pi_2 = \\frac{1}{3}$。代入验算：$\\frac{2}{3}\\times 0.7 + \\frac{1}{3}\\times 0.6 = \\frac{2}{3}$，完全正确！',
    formulaLatex: '\\pi_1 P_{12} = \\pi_2 P_{21} \\implies 0.3\\pi_1 = 0.6\\pi_2 \\implies \\pi = \\left(\\tfrac{2}{3}, \\tfrac{1}{3}\\right)'
  },
  {
    id: 'q-prb-stochastic-3',
    topicId: 'prb-stochastic',
    pillarId: 'probability',
    level: 3,
    type: 'modeling',
    stem: '在贝叶斯统计物理与高维参数推断中，后验分布 $p(\\theta \\mid D) = \\frac{1}{Z}\\tilde{p}(\\theta)$ 的归一化积分常数 $Z = \\int \\tilde{p}(\\theta)\\,d\\theta$ 因维度高达上千维而彻底无法数值积分。此时如何从目标分布中抽取样本？',
    options: [
      '把上千维空间划分为网格并暴力计算归一化常数 $Z$',
      '采用马尔可夫链蒙特卡洛（MCMC / Metropolis-Hastings）：构造满足细致平衡的遍历马尔可夫链，接受率 $\\min\\left(1, \\frac{\\tilde{p}(\\theta\')}{\\tilde{p}(\\theta)}\\right)$ 自动消去未知常数 $Z$，其平稳分布恰好就是 $p(\\theta\\mid D)$',
      '用高斯分布直接替代任何高维多峰后验分布',
      '对 $\\tilde{p}(\\theta)$ 做离散傅里叶变换'
    ],
    answer: 1,
    hint: '两个概率密度一做比值 $\\tilde{p}(\\theta\')/\\tilde{p}(\\theta)$，讨厌的未知归一化常数 $Z$ 瞬间上下约分消失！',
    explanation: 'MCMC 是 20 世纪十大算法之一：它不需要计算高维积分 $Z$，只需能评估未归一化密度比值，便能构造出以目标后验为唯一平稳分布的随机游走链，在充分“预热（Burn-in）”后采样即服从真实后验。',
    formulaLatex: '\\alpha(\\theta \\to \\theta\') = \\min\\!\\left(1,\\; \\frac{\\tilde{p}(\\theta\')\\,q(\\theta\\mid\\theta\')}{\\tilde{p}(\\theta)\\,q(\\theta\'\\mid\\theta)}\\right)'
  },
  {
    id: 'q-prb-stochastic-4',
    topicId: 'prb-stochastic',
    pillarId: 'probability',
    level: 3,
    type: 'pitfall',
    stem: '某资产价格服从几何布朗运动 $dS_t = \\mu S_t\\,dt + \\sigma S_t\\,dW_t$。若误用普通微积分链式法则，会错以为 $\\ln(S_t/S_0) = \\mu t + \\sigma W_t$。经伊藤引理严格修正后的真实对数收益率方程应为？',
    options: [
      '$d(\\ln S_t) = \\mu\\,dt + \\sigma\\,dW_t$',
      '$d(\\ln S_t) = \\left(\\mu + \\frac{1}{2}\\sigma^2\\right)dt + \\sigma\\,dW_t$',
      '$d(\\ln S_t) = \\mu\\,dt + \\sigma^2\\,dW_t$',
      '$d(\\ln S_t) = \\left(\\mu - \\frac{1}{2}\\sigma^2\\right)dt + \\sigma\\,dW_t$（存在显著的 $-\\frac{1}{2}\\sigma^2$ 波动率拖累效应！）'
    ],
    answer: 3,
    hint: '对凹函数 $f(S) = \\ln S$ 求二阶导得 $f\'\'(S) = -1/S^2 < 0$，代入伊藤二阶项 $\\frac{1}{2}f\'\'(S)(\\sigma S)^2 dt$ 看看符号！',
    explanation: '对 $f(S) = \\ln S$ 应用伊藤引理：$f\'(S)=\\frac{1}{S},\\; f\'\'(S)=-\\frac{1}{S^2}$，故 $d(\\ln S_t) = \\frac{1}{S_t}(\\mu S_t dt + \\sigma S_t dW_t) + \\frac{1}{2}(-\\frac{1}{S_t^2})(\\sigma^2 S_t^2 dt) = (\\mu - \\frac{1}{2}\\sigma^2)dt + \\sigma dW_t$。这解释了金融中著名的“波动率损耗（Volatility Drag）”：即便算术期望收益率 $\\mu > 0$，过大波动率 $\\sigma$ 仍会导致长期复利财富趋近于零！',
    formulaLatex: 'S_t = S_0 \\exp\\!\\left[\\left(\\mu - \\tfrac{1}{2}\\sigma^2\\right)t + \\sigma W_t\\right]'
  },

  // ==================== 24. prb-info (probability, level 3) ====================
  {
    id: 'q-prb-info-1',
    topicId: 'prb-info',
    pillarId: 'probability',
    level: 3,
    type: 'intuition',
    stem: '在香农信源编码定理中，离散信源 $X$ 的香农熵 $H(X) = -\\sum_i p_i \\log_2 p_i$ 具有怎样坚不可摧的工程操作意义？',
    options: [
      '它是任何无损压缩编码（如霍夫曼编码、算术编码）所能达到的平均每符号比特长度的绝对理论下界',
      '它等于信源符号集合的字符总数',
      '它度量的是信息内容的语义重要程度',
      '它是无损压缩所能达到的最大码长上界'
    ],
    answer: 0,
    hint: '再聪明的压缩软件（ZIP/ZSTD）也不可能把一个独立信源无损压到比它的香农熵 $H(X)$ 更短！',
    explanation: '香农第一定理证明：对任意无损前缀码，平均码长必满足 $\\bar{L} \\ge H(X)$；同时通过长块联合编码或算术编码，平均码长可以无限逼近 $H(X)$。不确定性越低（分布越集中），冗余越大，可压空间就越大。',
    formulaLatex: 'H(X) = -\\sum_{i} p_i \\log_2 p_i \\le \\bar{L}'
  },
  {
    id: 'q-prb-info-2',
    topicId: 'prb-info',
    pillarId: 'probability',
    level: 3,
    type: 'derivation',
    stem: '某四符号离散信源的概率分布为 $P = \\left(\\frac{1}{2},\\; \\frac{1}{4},\\; \\frac{1}{8},\\; \\frac{1}{8}\\right)$。计算该信源的香农熵 $H(X)$（以比特 bit 为单位）：',
    options: [
      '$2.00\\,\\mathrm{bits}$',
      '$1.50\\,\\mathrm{bits}$',
      '$1.75\\,\\mathrm{bits}$',
      '$1.25\\,\\mathrm{bits}$'
    ],
    answer: 2,
    hint: '各符号的自信息 $-\\log_2 p_i$ 正好分别是 $1, 2, 3, 3$ 比特，按概率加权平均即可！',
    explanation: '代入定义：$H(X) = \\frac{1}{2}\\log_2 2 + \\frac{1}{4}\\log_2 4 + \\frac{1}{8}\\log_2 8 + \\frac{1}{8}\\log_2 8 = \\frac{1}{2}(1) + \\frac{1}{4}(2) + \\frac{1}{8}(3) + \\frac{1}{8}(3) = 0.5 + 0.5 + 0.375 + 0.375 = 1.75\\,\\mathrm{bits}$，比等概率四符号的 $2\\,\\mathrm{bits}$ 省了 $0.25\\,\\mathrm{bits}$。',
    formulaLatex: 'H(X) = \\tfrac{1}{2}(1) + \\tfrac{1}{4}(2) + 2\\cdot\\tfrac{1}{8}(3) = 1.75\\,\\mathrm{bits}'
  },
  {
    id: 'q-prb-info-3',
    topicId: 'prb-info',
    pillarId: 'probability',
    level: 3,
    type: 'modeling',
    stem: '在训练大语言模型（Next-Token Prediction）或深度多分类神经网络时，为什么几乎所有现代框架都将“交叉熵损失（Cross-Entropy Loss）”作为标准目标函数？',
    options: [
      '因为交叉熵比均方误差计算起来少做一次加法',
      '因为交叉熵 $H(P, Q_\\theta) = H(P) + D_{\\mathrm{KL}}(P \\| Q_\\theta)$ 与 KL 散度仅差常数数据熵 $H(P)$：最小化交叉熵精确等价于最小化预测分布 $Q_\\theta$ 到真实数据分布 $P$ 的 KL 散度与最大似然估计',
      '因为交叉熵总能保证神经网络权重稀疏为零',
      '因为交叉熵在任意参数下都是严格凸函数'
    ],
    answer: 1,
    hint: '展开 $H(P, Q_\\theta) = -\\sum P \\log Q_\\theta$，立刻看到它既是负对数似然，又等于 $H(P) + D_{\\mathrm{KL}}(P\\|Q_\\theta)$！',
    explanation: '对于固定训练数据分布 $P$，数据固有熵 $H(P)$ 与模型参数 $\\theta$ 无关。因此 $\\arg\\min_\\theta H(P, Q_\\theta) = \\arg\\min_\\theta D_{\\mathrm{KL}}(P\\|Q_\\theta) = \\arg\\max_\\theta \\mathbb{E}_P[\\log Q_\\theta(x)]$，直接把信息论编码效率与统计学最大似然估计完美统一起来。',
    formulaLatex: 'H(P, Q_\\theta) = H(P) + D_{\\mathrm{KL}}(P \\| Q_\\theta)'
  },
  {
    id: 'q-prb-info-4',
    topicId: 'prb-info',
    pillarId: 'probability',
    level: 3,
    type: 'pitfall',
    stem: '在文献中人们常口语化地把 KL 散度 $D_{\\mathrm{KL}}(P \\| Q)$ 称为“KL 距离”。从严格度量空间公理看，KL 散度是否是真正的数学距离（Metric）？',
    options: [
      '是，它满足非负性、对称性与三角不等式全部三条距离公理',
      '不是，因为 KL 散度有时会取负值',
      '它满足对称性，只是不满足非负性',
      '不是！虽然吉布斯不等式保证 $D_{\\mathrm{KL}}(P\\|Q) \\ge 0$ 且当且仅当 $P=Q$ 时取 $0$，但它既不满足对称性（$D_{\\mathrm{KL}}(P\\|Q) \\ne D_{\\mathrm{KL}}(Q\\|P)$）也不满足三角不等式'
    ],
    answer: 3,
    hint: '想一想在变分推断里“正向 KL（覆盖全峰 Mean-Seeking）”与“反向 KL（锁定单峰 Mode-Seeking）”截然不同的行为——正源于它的不对称性！',
    explanation: '由吉布斯不等式，$D_{\\mathrm{KL}}(P\\|Q) \\ge 0$ 恒成立。然而当某点 $P(x)>0$ 但 $Q(x)=0$ 时 $D_{\\mathrm{KL}}(P\\|Q) = +\\infty$，交换位置却可能有限！因此它不是对称度量（若需对称且有限，可用 JS 散度或 Wasserstein 距离）。',
    formulaLatex: 'D_{\\mathrm{KL}}(P \\| Q) = \\sum_x P(x)\\log\\frac{P(x)}{Q(x)} \\neq D_{\\mathrm{KL}}(Q \\| P)'
  },

  // ==================== 25. dsc-graph (discrete, level 1) ====================
  {
    id: 'q-dsc-graph-1',
    topicId: 'dsc-graph',
    pillarId: 'discrete',
    level: 1,
    type: 'intuition',
    stem: '在谱图理论中，无向图的拉普拉斯矩阵 $L = D - A$（度矩阵减邻接矩阵）是半正定矩阵，其特征值满足 $0 = \\lambda_1 \\le \\lambda_2 \\le \\dots \\le \\lambda_n$。其中第二小特征值 $\\lambda_2$（代数连通度 / Fiedler 值）揭示了图网络的什么核心结构？',
    options: [
      '$\\lambda_2$ 等于图中最长路径的边数',
      '$\\lambda_2 > 0$ 当且仅当图连通；$\\lambda_2$ 越大说明图越难被少量边割裂（扩张性越强），而对应的 Fiedler 特征向量符号天然指引出图的最佳社区双划分',
      '$\\lambda_2$ 恒等于图中顶点的平均度数',
      '$\\lambda_2 = 0$ 说明该图是完全图 $K_n$'
    ],
    answer: 1,
    hint: '零特征值的重数 $=$ 连通分量数；$\\lambda_2$ 越接近 $0$，说明网络越“濒临断成两半”（存在明显瓶颈割）！',
    explanation: '由 Cheeger 不等式，图的最小稀疏割（瓶颈电导率）被 $\\lambda_2$ 上下夹紧。因此谱聚类（Spectral Clustering）正是先求拉普拉斯矩阵最小几个特征向量，将复杂图网络嵌入低维欧氏空间再做聚类分割。',
    formulaLatex: 'L = D - A, \\quad \\mathbf{x}^\\top L \\mathbf{x} = \\sum_{(i,j)\\in E} (x_i - x_j)^2 \\ge 0'
  },
  {
    id: 'q-dsc-graph-2',
    topicId: 'dsc-graph',
    pillarId: 'discrete',
    level: 1,
    type: 'derivation',
    stem: '一棵包含 $V = 10$ 个顶点的无向连通树，它必须恰好拥有多少条边 $E$？并且所有顶点的度数之和 $\\sum_{v\\in V} \\deg(v)$ 等于多少？',
    options: [
      '$E = 10$，度数之和 $= 20$',
      '$E = 9$，度数之和 $= 9$',
      '$E = 9$，度数之和 $= 18$',
      '$E = 11$，度数之和 $= 22$'
    ],
    answer: 2,
    hint: '连通无环树恒满足 $E = V - 1$；每条边连接两个端点，由握手引理总度数恒等于 $2E$！',
    explanation: '树是极小连通图（也是极大无环图），$V$ 个顶点的树必有 $E = V - 1 = 9$ 条边。由图论基本握手引理 $\\sum_{v\\in V}\\deg(v) = 2E = 2\\times 9 = 18$（这也说明任意无向图中奇度顶点必有偶数个）。',
    formulaLatex: 'E = V - 1 = 9, \\quad \\sum_{v\\in V} \\deg(v) = 2E = 18'
  },
  {
    id: 'q-dsc-graph-3',
    topicId: 'dsc-graph',
    pillarId: 'discrete',
    level: 1,
    type: 'modeling',
    stem: '通信运营商需要测算数据中心骨干网从源节点 $s$ 到汇节点 $t$ 的极限并发带宽，并精准定位出“扩容哪几条链路能立竿见影提升全网吞吐量”。最匹配的图论定理与算法框架是？',
    options: [
      '最大流最小割定理（Ford-Fulkerson / Dinic 算法）：最大流值精确等于最小割容量，最小割上满载的边即为全网唯一决定性瓶颈链路',
      '深度优先搜索（DFS）拓扑排序',
      '欧拉回路判别法',
      '图着色四色定理'
    ],
    answer: 0,
    hint: '木桶能装多少水取决于最短的那块板——在网络流里，最大流量严格等于“把 $s$ 和 $t$ 切开所需切断的最小总容量”！',
    explanation: '最大流最小割定理（也是线性规划强对偶在组合图论上的辉煌化身）不仅给出最大吞吐量，还通过残量网络的可达集瞬间指出最小割边集；给非最小割边扩容完全徒劳，唯有扩容最小割链路才能提高最大流。',
    formulaLatex: '\\max |f| = \\min_{(S, T)\\text{ cut}} c(S, T)'
  },
  {
    id: 'q-dsc-graph-4',
    topicId: 'dsc-graph',
    pillarId: 'discrete',
    level: 1,
    type: 'pitfall',
    stem: '若一个有向加权图中存在**负权边**（哪怕全图不存在负权环），直接套用经典的贪心 Dijkstra 算法求单源最短路，结果一定正确吗？',
    options: [
      '一定正确，只要没有负权环，Dijkstra 就完全适用',
      '一定正确，只需把所有边权加上一个大常数即可无损等价转化',
      '只有在无向图中才会出错，有向图永远正确',
      '不一定正确！Dijkstra 贪心假定“已出队最近节点未来绝不会被绕路变短”，但后续经过负权边可能把已锁定节点的距离进一步拉低（应改用 Bellman-Ford 或 SPFA 算法）'
    ],
    answer: 3,
    hint: '反例只需 3 个点：$s\\to a$ 权 $2$，$s\\to b$ 权 $3$，$b\\to a$ 权 $-5$。Dijkstra 会先锁死 $a=2$，错过 $s\\to b\\to a = -2$！（且全体加常数会惩罚边数多的路径，破坏等价性！）',
    explanation: 'Dijkstra 依赖边权非负的单调松弛不变式：一旦节点 $u$ 以当前最小距离弹出优先队列，其最短路即永久定型。负权边彻底打破此单调性，且“全图边权统一加常数 $C$”会让经过 $k$ 条边的路径额外增加 $kC$，从而篡改最短路选择。',
    formulaLatex: 'w(u,v) \\ge 0 \\;\\text{ 是 Dijkstra 贪心正确性的必要前提}'
  },

  // ==================== 26. dsc-comb (discrete, level 2) ====================
  {
    id: 'q-dsc-comb-1',
    topicId: 'dsc-comb',
    pillarId: 'discrete',
    level: 2,
    type: 'intuition',
    stem: '组合数学家 Herbert Wilf 将普通生成函数 $A(x) = \\sum_{n=0}^{\\infty} a_n x^n$ 形象地比喻为“晾晒数列的晾衣绳”。将离散数列打包成形式幂级数的最大威力在于？',
    options: [
      '生成函数必须对所有实数 $x$ 都绝对收敛才能使用',
      '生成函数只能用于等差数列求和',
      '幂级数乘法 $A(x)B(x)$ 自动实现离散卷积 $\\sum_{k=0}^n a_k b_{n-k}$，把棘手的组合递推与拆分数问题瞬间转化为简单的代数方程与部分分式展开',
      '生成函数能把任意整数分解成素数'
    ],
    answer: 2,
    hint: '多项式相乘时，$x^k \\cdot x^{n-k} = x^n$ 自动把所有“凑出总规模 $n$ 的方案”合并进 $x^n$ 的系数里！',
    explanation: '生成函数把组合对象的“不相交并”对应为加法，把“有序笛卡尔积/卷积”对应为乘法，把递推平移对应为乘 $x$。于是斐波那契递推、卡特兰数递推乃至整数拆分问题，都可以像解初等代数方程一样一举求出闭式通项！',
    formulaLatex: '\\left(\\sum_{n\\ge 0} a_n x^n\\right)\\left(\\sum_{n\\ge 0} b_n x^n\\right) = \\sum_{n\\ge 0}\\left(\\sum_{k=0}^n a_k b_{n-k}\\right) x^n'
  },
  {
    id: 'q-dsc-comb-2',
    topicId: 'dsc-comb',
    pillarId: 'discrete',
    level: 2,
    type: 'derivation',
    stem: '包含 $n = 3$ 对左右括号的合法匹配序列（如 `((()))`、`()()()` 等）共有多少种？（即计算第 $3$ 个卡特兰数 $C_3 = \\frac{1}{n+1}\\binom{2n}{n}$）：',
    options: [
      '$4$',
      '$5$',
      '$6$',
      '$14$'
    ],
    answer: 1,
    hint: '代入公式 $C_3 = \\frac{1}{4}\\binom{6}{3}$，或者手动枚举 3 对括号的所有合法写法！',
    explanation: '由卡特兰数通项：$C_3 = \\frac{1}{3+1}\\binom{6}{3} = \\frac{1}{4}\\cdot\\frac{6\\times 5\\times 4}{3\\times 2\\times 1} = \\frac{20}{4} = 5$。全部 5 种分别为 `((()))`、`(()())`、`(())()`、`()(())`、`()()()`，它同时也是 3 节点不同构二叉树与五边形三角剖分的方案数。',
    formulaLatex: 'C_n = \\frac{1}{n+1}\\binom{2n}{n} \\implies C_3 = \\frac{1}{4}\\binom{6}{3} = 5'
  },
  {
    id: 'q-dsc-comb-3',
    topicId: 'dsc-comb',
    pillarId: 'discrete',
    level: 2,
    type: 'modeling',
    stem: '要精确统计 $1$ 到 $1000$ 中**既不能被 $2$ 整除、也不能被 $3$ 整除、也不能被 $5$ 整除**的整数个数（或计算 $n$ 封信全部装错信封的错排数 $D_n$），且避免多条件重叠重复扣减，最标准的组合计数原理是？',
    options: [
      '容斥原理（Inclusion-Exclusion Principle）：按单集合减、两两交集加回、三者交集再减的交错和精确去重',
      '斯特林公式渐近近似',
      '抽屉原理（鸽巢原理）',
      '直接将三个倍数集合的大小相加再从 $1000$ 中减去'
    ],
    answer: 0,
    hint: '“多减了的加回来，加多了的再减去”——正负交替的集合交并恒等式！',
    explanation: '直接减去 $\\lfloor 1000/2\\rfloor + \\lfloor 1000/3\\rfloor + \\lfloor 1000/5\\rfloor$ 会把 $6, 10, 15$ 的倍数扣两次、把 $30$ 的倍数扣三次。容斥原理通过交错求和 $|\\overline{\\bigcup A_i}| = |U| - \\sum|A_i| + \\sum|A_i\\cap A_j| - |A_1\\cap A_2\\cap A_3|$ 给出绝对精确计数（本题精确为 $266$ 个）。',
    formulaLatex: '\\left|\\bigcup_{i=1}^m A_i\\right| = \\sum_i |A_i| - \\sum_{i<j}|A_i\\cap A_j| + \\dots + (-1)^{m-1}\\left|\\bigcap_{i=1}^m A_i\\right|'
  },
  {
    id: 'q-dsc-comb-4',
    topicId: 'dsc-comb',
    pillarId: 'discrete',
    level: 2,
    type: 'pitfall',
    stem: '从一副 $52$ 张扑克牌中任抽 $5$ 张，求“至少包含 $1$ 张 A”的手牌数。某同学这样列式：“先从 $4$ 张 A 里选 $1$ 张（$\\binom{4}{1}$），再从剩下 $51$ 张里任选 $4$ 张（$\\binom{51}{4}$），故答案是 $4\\binom{51}{4}$。” 这个算式为何是错的？',
    options: [
      '算漏了不含 A 的情况',
      '算漏了包含 $4$ 张 A 的情况',
      '应该改用排列数而非组合数',
      '严重重复计数！含有 $2$ 张 A 的手牌会被重复算 $2$ 次，含 $3$ 张 A 会被算 $3$ 次，含 $4$ 张 A 会被算 $4$ 次；正确解法是用补集法 $\\binom{52}{5} - \\binom{48}{5}$'
    ],
    answer: 3,
    hint: '“先选出红桃 A 再在剩下 51 张里抽到黑桃 A”与“先选出黑桃 A 再抽到红桃 A”明明是同一副手牌！',
    explanation: '组合计数最隐蔽的陷阱就是“给无序集合人为引入先后挑选顺序导致重复”。当“至少一个”条件出现时，反面“一个都没有”往往极其干净：总手牌 $\\binom{52}{5} = 2,598,960$ 减去无 A 手牌 $\\binom{48}{5} = 1,712,304$，精确得 $886,656$（而错误算式得 $999,600$）。',
    formulaLatex: '\\binom{52}{5} - \\binom{48}{5} \\neq \\binom{4}{1}\\binom{51}{4}'
  },

  // ==================== 27. dsc-complexity (discrete, level 3) ====================
  {
    id: 'q-dsc-complexity-1',
    topicId: 'dsc-complexity',
    pillarId: 'discrete',
    level: 3,
    type: 'intuition',
    stem: '千禧年七大数学难题之首 $\\mathbf{P} \\stackrel{?}{=} \\mathbf{NP}$ 所追问的本质问题，用最精准的通俗语言表述是？',
    options: [
      '“所有能在多项式时间内快速**验证**一个候选解是否正确的判定问题（$\\mathbf{NP}$），是否也都能在多项式时间内快速**找到**这个解（$\\mathbf{P}$）？”',
      '“是否存在任何计算机永远算不出来的问题？”',
      '“并行计算是否一定比串行计算快？”',
      '“多项式时间算法是否等于指数时间算法？”'
    ],
    answer: 0,
    hint: '解一道超难数独或拼图很费劲，但别人给你答案你几秒就能核对完——“好验”是否等价于“好解”？',
    explanation: '$\\mathbf{P}$ 刻画可由确定性图灵机在多项式时间内求解的判定问题，$\\mathbf{NP}$ 刻画“是”实例存在多项式长度证据（Certificate）且可在多项式时间内被验证的判定问题。若 $\\mathbf{P}=\\mathbf{NP}$，几乎所有现代公钥密码都将瓦解，而组合优化与定理自动证明将迎爆发。',
    formulaLatex: '\\mathbf{P} \\subseteq \\mathbf{NP} \\subseteq \\mathbf{PSPACE} \\subseteq \\mathbf{EXPTIME}'
  },
  {
    id: 'q-dsc-complexity-2',
    topicId: 'dsc-complexity',
    pillarId: 'discrete',
    level: 3,
    type: 'derivation',
    stem: '已知判定问题 $A$ 是 $\\mathbf{NP}$-完全（NPC）问题。若你证明了新问题 $B \\in \\mathbf{NP}$，并且构造了一个多项式时间多一归约（Karp 归约）将 $A$ 归约到 $B$（记作 $A \\le_p B$），由此可以严格推出什么结论？',
    options: [
      '问题 $B$ 一定属于 $\\mathbf{P}$',
      '问题 $B$ 比问题 $A$ 更简单',
      '问题 $B$ 也是 $\\mathbf{NP}$-完全问题（因为 $A \\le_p B$ 表明 $B$ 至少和 $A$ 一样难，故 $B$ 为 $\\mathbf{NP}$-难；结合 $B\\in\\mathbf{NP}$ 即得 NPC）',
      '归约方向写反了，什么也推不出来'
    ],
    answer: 2,
    hint: '记牢归约方向口诀：“已知难题 $\\le_p$ 待证新题”——如果你能用 $B$ 解决已知最难的 $A$，那 $B$ 绝不可能比 $A$ 软！',
    explanation: '若 $A \\le_p B$，意味着任何求解 $B$ 的多项式算法都能顺手在多项式时间内解决 $A$。因 $A$ 是 NPC，所有 $\\mathbf{NP}$ 问题都可归约到 $A$，由传递性皆可归约到 $B$，故 $B$ 是 $\\mathbf{NP}$-难；又因 $B\\in\\mathbf{NP}$，遂证得 $B$ 是 $\\mathbf{NP}$-完全问题！',
    formulaLatex: '(A \\in \\mathbf{NPC}) \\land (A \\le_p B) \\land (B \\in \\mathbf{NP}) \\implies B \\in \\mathbf{NPC}'
  },
  {
    id: 'q-dsc-complexity-3',
    topicId: 'dsc-complexity',
    pillarId: 'discrete',
    level: 3,
    type: 'modeling',
    stem: '物流公司要求在 $2$ 秒内为 $5000$ 个配送点规划总里程尽量短的多车路径（VRP，已知为 $\\mathbf{NP}$-难问题）。面对 $\\mathbf{NP}$-难壁垒，成熟算法工程师与科研人员的正确破局策略是？',
    options: [
      '直接向上级宣称此问题在数学上完全无解，放弃项目',
      '放弃寻找最坏情况多项式精确算法，转向有近似比保证的近似算法、针对实际结构加速的分支定界/整数规划求解器（如列生成）或启发式局部搜索',
      '尝试穷举所有 $5000!$ 条排列路径并等超级计算机算完',
      '把所有距离矩阵元素四舍五入为 $1$ 使问题退化'
    ],
    answer: 1,
    hint: '$\\mathbf{NP}$-难不是“不能做”，而是告诉你别死磕最坏情况精确多项式算法，改用近似比、参数化复杂度或结构启发式！',
    explanation: '计算复杂性理论在工程中的核心价值是“精准避坑与选型”：一旦识别出问题属于 $\\mathbf{NP}$-难，就应立即切入近似算法（如欧氏 TSP 的 PTAS）、固定参数可解（FPT）、松弛取整或混合整数规划（MILP）+ 邻域搜索，在秒级拿回距理论最优仅 $1\\%$ 以内的工程解。',
    formulaLatex: '\\operatorname{Cost}(\\mathrm{ALG}) \\le (1 + \\varepsilon)\\,\\operatorname{OPT}'
  },
  {
    id: 'q-dsc-complexity-4',
    topicId: 'dsc-complexity',
    pillarId: 'discrete',
    level: 3,
    type: 'pitfall',
    stem: '在技术讨论中常有人说：“$\\mathbf{NP}$ 就是 Non-Polynomial（非多项式时间）的缩写，所以只要一个问题在 $\\mathbf{NP}$ 里，就一定是指数级极慢难题。” 这句话错在哪里？',
    options: [
      '没有错，$\\mathbf{NP}$ 确实代表非多项式时间',
      '只错了一半，$\\mathbf{NP}$ 问题都是对数时间',
      '$\\mathbf{NP}$ 指的是量子计算机能在多项式时间解决的问题',
      '完全错误！$\\mathbf{NP}$ 是 Nondeterministic Polynomial（非确定性多项式时间）的缩写，且 $\\mathbf{P} \\subseteq \\mathbf{NP}$——每一个多项式时间简单问题（如最短路判定、二分查找）全都在 $\\mathbf{NP}$ 之中！'
    ],
    answer: 3,
    hint: '任何你能快速“解出来”的问题，当然也能快速“验证”——所以 $\\mathbf{P}$ 是 $\\mathbf{NP}$ 的子集，绝不是补集！',
    explanation: '这是计算机科学界流传最广的望文生义误区！$\\mathbf{NP}$ 中的 N 代表 Nondeterministic（非确定性图灵机），并非 Non-。真正代表“极难”的是 $\\mathbf{NP}$-难（NP-hard）与 $\\mathbf{NP}$-完全（NP-complete），而非单纯的“属于 $\\mathbf{NP}$”。',
    formulaLatex: '\\mathbf{NP} = \\text{Nondeterministic Polynomial}, \\quad \\mathbf{P} \\subseteq \\mathbf{NP}'
  },

  // ==================== 28. dsc-game (discrete, level 3) ====================
  {
    id: 'q-dsc-game-1',
    topicId: 'dsc-game',
    pillarId: 'discrete',
    level: 3,
    type: 'intuition',
    stem: '博弈论中，一个策略组合 $(s_1^*, s_2^*, \\dots, s_n^*)$ 构成纳什均衡（Nash Equilibrium），其最精确的稳定含义是？',
    options: [
      '所有参与者的总收益达到全局最大',
      '在其他所有参与者保持各自策略不变的前提下，没有任何单个参与者可以通过“单方面改变自己的策略”而获得严格更高的收益',
      '每个参与者都能赢得正的收益',
      '所有参与者必须提前签订具有法律效力的合作契约'
    ],
    answer: 1,
    hint: '纳什均衡是“无人有动力单方面反悔”的自锁状态——每个人的策略都是对其他人策略的最佳应对！',
    explanation: '纳什均衡刻画非合作博弈中的自洽不动点：$u_i(s_i^*, s_{-i}^*) \\ge u_i(s_i, s_{-i}^*)$ 对一切参与者 $i$ 与可选策略 $s_i$ 成立。纳什借助角谷不动点定理证明：任何有限策略博弈至少存在一个混合策略纳什均衡。',
    formulaLatex: '\\forall i,\\; \\forall s_i \\in S_i, \\quad u_i(s_i^*, s_{-i}^*) \\ge u_i(s_i, s_{-i}^*)'
  },
  {
    id: 'q-dsc-game-2',
    topicId: 'dsc-game',
    pillarId: 'discrete',
    level: 3,
    type: 'derivation',
    stem: '在经典的两人零和“猜硬币（Matching Pennies）”博弈中，双方同时亮出正面（H）或反面（T）：若相同则甲得 $+1$、乙得 $-1$；若不同则甲得 $-1$、乙得 $+1$。该博弈的唯一纳什均衡是？',
    options: [
      '双方都固定出正面（纯策略均衡）',
      '甲以 $2/3$ 概率出正面，乙以 $1/3$ 概率出正面',
      '双方均以 $\\left(\\frac{1}{2}, \\frac{1}{2}\\right)$ 的概率等可能随机出正面与反面（混合策略均衡，期望收益均为 $0$）',
      '该博弈不存在任何纳什均衡'
    ],
    answer: 2,
    hint: '在纯策略下只要你被对手猜透就会输，所以必须让对手选正选反的期望收益完全无差异！',
    explanation: '设乙以概率 $q$ 出正面，则甲出正面的期望收益为 $q(1)+(1-q)(-1) = 2q-1$，出反面的期望收益为 $q(-1)+(1-q)(1) = 1-2q$。令两者相等得 $2q-1 = 1-2q \\implies q = \\frac{1}{2}$；对称地甲也以 $p = \\frac{1}{2}$ 随机出牌，构成唯一混合策略纳什均衡。',
    formulaLatex: '2q - 1 = 1 - 2q \\implies p^* = q^* = \\frac{1}{2}, \\quad \\mathbb{E}[u_1] = \\mathbb{E}[u_2] = 0'
  },
  {
    id: 'q-dsc-game-3',
    topicId: 'dsc-game',
    pillarId: 'discrete',
    level: 3,
    type: 'modeling',
    stem: '现要拍卖一件独一无二的稀缺物品，所有竞买人心理估值各不相同且彼此保密。主办方希望设计一种密封投标规则，使得“如实报出自己内心真实最高估值 $b_i = v_i$”成为每个人的弱占优策略（无论别人怎么出价，说真话永远不吃亏）。应采用？',
    options: [
      '维克里第二价格密封拍卖（Vickrey Auction）：出价最高者胜出，但只需支付“全场第二高的报价”',
      '第一价格密封拍卖：出价最高者胜出并支付自己的报价',
      '全额支付拍卖：无论输赢所有人都支付自己的报价',
      '随机抽签并按固定低价出售'
    ],
    answer: 0,
    hint: '把你的支付价与你自己的报价脱钩（改由第二名决定），你抬高报价有亏本风险，压低报价有错失盈利风险，唯有说真话最优！',
    explanation: '在第二价格拍卖（VCG 机制的单物品特例）中，你的报价 $b_i$ 只决定“赢不赢”，不决定“赢了付多少钱”（付的是他人最高价 $b_{\\max,-i}$）。若 $b_i < v_i$ 可能错失本可赚钱的交易；若 $b_i > v_i$ 可能以高于估值 $v_i$ 的价格买单亏损，故如实报价 $b_i = v_i$ 是严格意义下的弱占优策略。',
    formulaLatex: 'p_{\\mathrm{winner}} = \\max_{j \\neq i^*} b_j \\implies b_i^* = v_i \\text{ (DSIC)}'
  },
  {
    id: 'q-dsc-game-4',
    topicId: 'dsc-game',
    pillarId: 'discrete',
    level: 3,
    type: 'pitfall',
    stem: '经济学初学者常误以为：“既然纳什均衡是所有理性人博弈的稳定结局，那么纳什均衡必然是帕累托最优的（即总社会福利最大化）。” 这一观点是否正确？',
    options: [
      '正确，“看不见的手”保证所有非合作均衡都帕累托最优',
      '只要参与者超过 $3$ 人就一定帕累托最优',
      '只有混合策略纳什均衡才不是帕累托最优',
      '错误！经典反例“囚徒困境”与“布雷斯交通悖论”表明：个体理性驱动的唯一纳什均衡（双双背叛）往往导致全体参与者收益严格劣于合作状态（帕累托次优）'
    ],
    answer: 3,
    hint: '想想囚徒困境：双方都选择“坦白背叛”是唯一占优策略均衡，但明明双方都“沉默合作”大家都能少坐好几年牢！',
    explanation: '个体理性与集体理性的撕裂，正是博弈论与机制设计存在的根本价值！在囚徒困境、公地悲剧以及 Braess 道路悖论（多修一条路反而让所有司机更堵）中，自私纳什均衡的效率损失被称为“无政府代价（Price of Anarchy）”，需要制度设计或重复博弈声誉机制加以矫正。',
    formulaLatex: '\\mathrm{PoA} = \\frac{\\max_{s \\in \\mathrm{OPT}} W(s)}{\\min_{s \\in \\mathrm{NE}} W(s)} \\ge 1'
  },

  // ==================== 29. opt-convex (optimization, level 2) ====================
  {
    id: 'q-opt-convex-1',
    topicId: 'opt-convex',
    pillarId: 'optimization',
    level: 2,
    type: 'intuition',
    stem: '凸优化大师 Rockafellar 有句名言：“优化问题的真正分水岭不在线性与非线性，而在凸与非凸。” 凸优化之所以如此“温顺可控”，最根本的几何性质是？',
    options: [
      '在凸可行域上最小化凸函数时，任意局部极小值点必然同时是全局极小值点，局部梯度信息就能无误锁定全局最优解',
      '所有凸函数都是线性函数',
      '凸优化问题总能在 1 步之内算出解析闭式解',
      '凸函数处处二阶可微且海森矩阵恒为单位阵'
    ],
    answer: 0,
    hint: '把碗状曲面想象成凸函数：无论你在碗壁哪一处往下滑，只要滑到四周都比你高的谷底，那就一定是整个碗的最低点！',
    explanation: '若 $x$ 是局部极小而存在更优的 $y$（$f(y)<f(x)$），由凸集与凸函数定义，连线段上的点 $x_\\theta = (1-\\theta)x + \\theta y$ 既可行又满足 $f(x_\\theta) \\le (1-\\theta)f(x) + \\theta f(y) < f(x)$，当 $\\theta \\to 0^+$ 时与 $x$ 为局部极小矛盾！因此凸优化彻底免于局部最优陷阱。',
    formulaLatex: 'f(\\theta x + (1-\\theta)y) \\le \\theta f(x) + (1-\\theta)f(y) \\implies \\text{Local Min} = \\text{Global Min}'
  },
  {
    id: 'q-opt-convex-2',
    topicId: 'opt-convex',
    pillarId: 'optimization',
    level: 2,
    type: 'derivation',
    stem: '使用拉格朗日乘子法求解等式约束凸优化问题：$\\min_{x, y} (x^2 + y^2) \\;\\text{ s.t. }\\; x + y = 2$。其最优解 $(x^*, y^*)$ 与最优目标值 $f^*$ 分别是？',
    options: [
      '$(2, 0)$，$f^* = 4$',
      '$(1, 1)$，$f^* = 2$',
      '$(\\frac{1}{2}, \\frac{3}{2})$，$f^* = \\frac{5}{2}$',
      '$(0, 0)$，$f^* = 0$'
    ],
    answer: 1,
    hint: '几何上就是求原点到直线 $x+y=2$ 的最短距离平方；代数上令 $L(x,y,\\lambda)=x^2+y^2+\\lambda(x+y-2)$ 偏导全为零！',
    explanation: '构造拉格朗日函数 $L(x,y,\\lambda) = x^2 + y^2 + \\lambda(x + y - 2)$。令 $\\partial_x L = 2x + \\lambda = 0,\\; \\partial_y L = 2y + \\lambda = 0$，得 $x = y = -\\lambda/2$。代入约束 $x+y=2$ 得 $x^* = 1, y^* = 1$（$\\lambda^* = -2$），最优值 $f^* = 1^2 + 1^2 = 2$。',
    formulaLatex: '\\nabla f(x^*) + \\lambda^* \\nabla h(x^*) = 0 \\implies (x^*, y^*) = (1, 1),\\; f^* = 2'
  },
  {
    id: 'q-opt-convex-3',
    topicId: 'opt-convex',
    pillarId: 'optimization',
    level: 2,
    type: 'modeling',
    stem: '在支持向量机（SVM）分类器训练中，将原始凸二次规划转化为**拉格朗日对偶问题**并结合 KKT 互补松弛条件 $\\alpha_i g_i(x^*) = 0$，带来了哪两项至关重要的结构红利？',
    options: [
      '把分类问题变成了无监督聚类问题',
      '彻底消除了所有超参数，无需交叉验证',
      '样本仅以内积 $x_i^\\top x_j$ 形式出现从而无缝引入高维非线性核技巧（Kernel Trick），且互补松弛条件使绝大多数非边界样本的 $\\alpha_i = 0$，仅靠极少数“支持向量”决定决策面',
      '让模型参数维度扩大到样本数的平方倍'
    ],
    answer: 2,
    hint: '互补松弛 $\\alpha_i (1 - y_i(w^\\top x_i + b)) = 0$ 说明：离分界线很远的样本约束没拉紧，乘子 $\\alpha_i$ 自动归零！',
    explanation: '对偶转化让优化变量从高维（甚至无穷维再生核希尔伯特空间）的权重 $w$ 变为样本乘子 $\\alpha$，只依赖核矩阵 $K_{ij} = \\langle\\phi(x_i), \\phi(x_j)\\rangle$；同时 KKT 互补松弛赋予了模型天然的稀疏性，远离间隔边界的样本删掉也不会改变超平面。',
    formulaLatex: '\\alpha_i^* \\ge 0,\\; g_i(x^*) \\le 0,\\; \\alpha_i^* g_i(x^*) = 0 \\;(\\text{KKT 互补松弛})'
  },
  {
    id: 'q-opt-convex-4',
    topicId: 'opt-convex',
    pillarId: 'optimization',
    level: 2,
    type: 'pitfall',
    stem: '关于拉格朗日对偶中的弱对偶（$d^* \\le p^*$）与强对偶（$d^* = p^*$），以下哪一判断是严谨无误的？',
    options: [
      '只有凸优化问题才满足弱对偶 $d^* \\le p^*$',
      '只要是凸优化问题，就无条件自动满足强对偶 $d^* = p^*$，绝无反例',
      '强对偶意味着原问题与对偶问题拥有完全相同的决策变量维度',
      '弱对偶 $d^* \\le p^*$ 对一切（含非凸）优化问题恒成立；而凸优化要保证强对偶 $d^* = p^*$ 仍需附加约束规范条件（如 Slater 条件：存在严格可行内点）'
    ],
    answer: 3,
    hint: '弱对偶永远免费赠送（哪怕极端非凸！）；但凸问题若可行域边界退化违背 Slater 条件，仍可能出现非零对偶间隙！',
    explanation: '由极大极小不等式 $\\max_\\lambda \\min_x L \\le \\min_x \\max_\\lambda L$，弱对偶对任意优化问题无条件成立。对于凸优化，Slater 条件（存在 $x_0$ 使所有非线性不等式约束严格满足 $g_i(x_0) < 0$）是保证强对偶与 KKT 充要性的经典充分条件。',
    formulaLatex: 'd^* = \\max_{\\lambda\\ge 0}\\inf_x L(x,\\lambda) \\le \\inf_x\\sup_{\\lambda\\ge 0} L(x,\\lambda) = p^*'
  },

  // ==================== 30. opt-variational (optimization, level 3) ====================
  {
    id: 'q-opt-variational-1',
    topicId: 'opt-variational',
    pillarId: 'optimization',
    level: 3,
    type: 'intuition',
    stem: '从微积分求函数极值跃升到变分法（Calculus of Variations，如最速降线与肥皂膜极小曲面问题），最本质的数学对象跃迁是？',
    options: [
      '从求实数极值变成求复数极值',
      '只是把求一阶导数换成了求三阶导数',
      '决策未知量从有限维空间里的一个“点” $x\\in\\mathbb{R}^n$，跃升为无穷维函数空间里的一整条“函数/轨道” $y(x)$，令泛函一阶变分 $\\delta J[y] = 0$ 即导出欧拉-拉格朗日微分方程',
      '变分法只能用于离散图论路径查找'
    ],
    answer: 2,
    hint: '函数把“数”映成“数”，泛函把“整条曲线”映成“一个数”（如总滑落时间、总作用量），变分法就是给整条曲线做微小抖动求驻点！',
    explanation: '给候选轨道 $y(x)$ 加上任意端点为零的微小扰动 $\\varepsilon\\eta(x)$，令 $\\left.\\frac{d}{d\\varepsilon}J[y+\\varepsilon\\eta]\\right|_{\\varepsilon=0} = 0$ 并分部积分，由变分法基本引理立刻把“全局最优轨道条件”化为局域微分方程 $\\frac{\\partial L}{\\partial y} - \\frac{d}{dx}\\frac{\\partial L}{\\partial y\'} = 0$。',
    formulaLatex: '\\delta \\int_a^b L(x, y, y\')\\,dx = 0 \\implies \\frac{\\partial L}{\\partial y} - \\frac{d}{dx}\\left(\\frac{\\partial L}{\\partial y\'}\\right) = 0'
  },
  {
    id: 'q-opt-variational-2',
    topicId: 'opt-variational',
    pillarId: 'optimization',
    level: 3,
    type: 'derivation',
    stem: '一维质量为 $m$ 的质点在势场 $V(x)$ 中运动，其拉格朗日量（动能减势能）为 $L(x, \\dot{x}) = \\frac{1}{2}m\\dot{x}^2 - V(x)$。将其代入欧拉-拉格朗日方程 $\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{x}}\\right) - \\frac{\\partial L}{\\partial x} = 0$，化简后精确得到哪一条物理定律？',
    options: [
      '$m\\ddot{x} = -V\'(x)$（牛顿第二定律 $F = ma$）',
      '$\\frac{1}{2}m\\dot{x}^2 + V(x) = 0$',
      '$m\\ddot{x} = +V\'(x)$',
      '$m\\dot{x} = V(x)$'
    ],
    answer: 0,
    hint: '分别算 $\\frac{\\partial L}{\\partial \\dot{x}} = m\\dot{x}$ 和 $\\frac{\\partial L}{\\partial x} = -V\'(x)$，注意两项之间还有一个减号！',
    explanation: '计算偏导：$\\frac{\\partial L}{\\partial \\dot{x}} = m\\dot{x} \\implies \\frac{d}{dt}(m\\dot{x}) = m\\ddot{x}$；$\\frac{\\partial L}{\\partial x} = -V\'(x)$。代入欧拉-拉格朗日方程得 $m\\ddot{x} - (-V\'(x)) = 0 \\implies m\\ddot{x} = -V\'(x) = F(x)$。整个牛顿力学、麦克斯韦方程与广义相对论竟全都统一于同一条变分原理！',
    formulaLatex: '\\frac{d}{dt}(m\\dot{x}) - (-V\'(x)) = 0 \\iff m\\ddot{x} = -V\'(x)'
  },
  {
    id: 'q-opt-variational-3',
    topicId: 'opt-variational',
    pillarId: 'optimization',
    level: 3,
    type: 'modeling',
    stem: '在可回收火箭垂直软着陆（如 SpaceX 着陆制导）中，发动机推力受限于闭区间约束 $0 \\le u(t) \\le u_{\\max}$，且需要在耗油量最少的前提下精准抵消高度与速度。经典无约束变分法不再直接适用，现代工程应采用？',
    options: [
      '仅用二阶泰勒多项式拟合着陆轨迹',
      '最优控制理论：庞特里亚金极大值原理（Pontryagin’s Maximum Principle，允许控制量取边界极值，自然导出开关型 Bang-Bang 最优推力律）或 HJB 动态规划',
      '高斯-赛德尔线性方程组迭代',
      '欧几里得最大公约数算法'
    ],
    answer: 1,
    hint: '当控制输入 $u(t)$ 被关在闭区间 $[0, u_{\\max}]$ 里时，最优推力往往顶死在最大值或最小值边界上，这正是庞特里亚金极大值原理的舞台！',
    explanation: '经典欧拉-拉格朗日方程要求最优解在开集内部（偏导为零），而庞特里亚金极大值原理通过引入协态变量（伴随动量）与哈密顿函数 $H(x, u, \\lambda)$，直接把约束边界上的极值纳入统一变分框架，成为航天制导与强化学习控制的理论基石。',
    formulaLatex: 'u^*(t) = \\arg\\min_{u \\in U} H\\bigl(x^*(t), u, \\lambda^*(t)\\bigr)'
  },
  {
    id: 'q-opt-variational-4',
    topicId: 'opt-variational',
    pillarId: 'optimization',
    level: 3,
    type: 'pitfall',
    stem: '物理学界习惯把哈密顿变分原理通俗称为“最小作用量原理”。从严格变分法来看，真实物理轨道是否**一定**使作用量泛函 $S[q] = \\int_{t_1}^{t_2} L\\,dt$ 达到全局最小值？',
    options: [
      '是的，自然界永远严格选择作用量最小的路径，绝无例外',
      '是的，因为欧拉-拉格朗日方程已经包含了二阶充分条件',
      '作用量总是等于零，谈不上极小极大',
      '不一定！欧拉-拉格朗日方程只保证一阶变分为零（$\\delta S = 0$，更严谨应称“平稳作用量原理”）；当轨道跨越共轭点（如球面上超过半圆的大圆弧或凹面镜反射光线）时，真实路径可以是作用量的鞍点而非极小点'
    ],
    answer: 3,
    hint: '回想一元微积分里 $f\'(x)=0$ 可能是极小、极大或拐点——泛函里的 $\\delta S = 0$ 同理只是“驻点（平稳路径）”！',
    explanation: '例如在球面上连接两点且绕过对跖点（超过半圈）的大圆弧仍是自由粒子的合法测地线（$\\delta S = 0$），但稍微向两侧偏离即可缩短弧长，说明它只是作用量泛函的鞍点而非极小点。判定真正极小值还需检验二阶变分（Legendre 条件与 Jacobi 无共轭点条件）。',
    formulaLatex: '\\delta S[q] = 0 \\;(\\text{平稳/驻点条件，未必全局极小})'
  },

  // ==================== 31. opt-fem (optimization, level 3) ====================
  {
    id: 'q-opt-fem-1',
    topicId: 'opt-fem',
    pillarId: 'optimization',
    level: 3,
    type: 'intuition',
    stem: '有限元方法（FEM）在离散求解偏微分方程前，为什么要费心把 PDE 乘以测试函数 $v$ 再做分部积分转化为“弱形式（变分形式）”，而不是直接离散二阶导数？',
    options: [
      '为了把方程阶数升高到四阶以提高精度',
      '分部积分把一个导数从未知解 $u$ 转移到测试函数 $v$ 上，将光滑性要求从 $C^2$ 降至仅需一阶弱可微（Sobolev 空间 $H^1$），使分段线性“帐篷”基函数合法可用，且自然吸纳诺伊曼通量边界条件与材料间断',
      '因为分部积分可以把非线性方程全部变成代数恒等式 $0=0$',
      '弱形式可以完全省去网格剖分步骤'
    ],
    answer: 1,
    hint: '分段线性折线在单元节点处有“折角”，求不了经典二阶导，但求一阶弱导数毫无压力！',
    explanation: '强形式要求解处处存在经典二阶导数，遇到复合材料界面跳变、L 形凹角应力奇点或点载荷就会彻底崩溃；弱形式把导数对称均摊给 $u$ 和 $v$，不仅几何适应性极强，还让刚度矩阵天然保持对称正定（SPD）！',
    formulaLatex: '\\text{强形式 } (-\\Delta u = f,\\; u\\in C^2) \\xrightarrow{\\text{分部积分}} \\text{弱形式 } (\\int \\nabla u\\cdot\\nabla v = \\int f v,\\; u\\in H^1)'
  },
  {
    id: 'q-opt-fem-2',
    topicId: 'opt-fem',
    pillarId: 'optimization',
    level: 3,
    type: 'derivation',
    stem: '考虑一维泊松方程边值问题：$-u\'\'(x) = f(x),\\; x \\in (0, 1)$，配齐次狄利克雷边界 $u(0) = u(1) = 0$。两边同乘测试函数 $v \\in H_0^1(0,1)$（满足 $v(0)=v(1)=0$）并做分部积分，所得标准弱形式为？',
    options: [
      '$-\\int_0^1 u\'(x) v\'(x)\\,dx = \\int_0^1 f(x) v(x)\\,dx$',
      '$\\int_0^1 u(x) v(x)\\,dx = \\int_0^1 f\'(x) v\'(x)\\,dx$',
      '$\\int_0^1 u\'(x) v\'(x)\\,dx = \\int_0^1 f(x) v(x)\\,dx$',
      '$\\int_0^1 u\'\'(x) v\'\'(x)\\,dx = \\int_0^1 f(x) v(x)\\,dx$'
    ],
    answer: 2,
    hint: '分部积分 $\\int_0^1 (-u\'\') v\\,dx = [-u\' v]_0^1 + \\int_0^1 u\' v\'\\,dx$，注意负负得正且边界项因 $v(0)=v(1)=0$ 恰好为零！',
    explanation: '逐项展开：$\\int_0^1 (-u\'\')v\\,dx = -\\bigl[u\'(x)v(x)\\bigr]_0^1 + \\int_0^1 u\'(x)v\'(x)\\,dx$。由于测试函数在边界取零（$v(0)=v(1)=0$），边界项精确消去，留下对称正定双线性型 $a(u,v) = \\int_0^1 u\'v\'\\,dx = \\int_0^1 f v\\,dx$。',
    formulaLatex: '\\int_0^1 (-u\'\')v\\,dx = -\\bigl[u\'v\\bigr]_0^1 + \\int_0^1 u\'v\'\\,dx = \\int_0^1 u\'v\'\\,dx = \\int_0^1 f v\\,dx'
  },
  {
    id: 'q-opt-fem-3',
    topicId: 'opt-fem',
    pillarId: 'optimization',
    level: 3,
    type: 'modeling',
    stem: '对一架大飞机机翼做百万节点三维弹性有限元离散后，组装出 $10^6 \\times 10^6$ 维度的刚度方程 $K\\mathbf{u} = \\mathbf{f}$，其中 $K$ 高度稀疏（每行仅约 $30$ 个非零元）且对称正定（SPD）。应选用哪类线性方程组求解器？',
    options: [
      '预处理共轭梯度法（PCG）或代数多重网格法（AMG），充分利用稀疏性与对称正定性，在接近 $O(N)$ 复杂度与可控内存下求解',
      '显式计算稠密逆矩阵 $K^{-1}$ 再与 $\\mathbf{f}$ 相乘',
      '克拉默法则（Cramer’s Rule）逐个计算百万阶行列式',
      '固定步长普通梯度下降迭代 $10$ 步'
    ],
    answer: 0,
    hint: '百万阶稠密矩阵仅存储就要 $8\\,\\mathrm{TB}$ 内存！稀疏 SPD 矩阵的黄金搭档永远是共轭梯度（CG）与多重网格（Multigrid）！',
    explanation: '直接求逆会彻底破坏稀疏性并引发 $O(N^3)$ 灾难；而共轭梯度法只需做极廉价的稀疏矩阵-向量乘法 $K\\mathbf{p}$，配合不完全 Cholesky 或多重网格预处理器，可在几十步内收敛到机器精度，是现代 CAE 仿真的心脏。',
    formulaLatex: 'K \\mathbf{u} = \\mathbf{f} \\;\\; (K = K^\\top \\succ 0,\\; \\mathrm{nnz}(K) = O(N))'
  },
  {
    id: 'q-opt-fem-4',
    topicId: 'opt-fem',
    pillarId: 'optimization',
    level: 3,
    type: 'pitfall',
    stem: '在用混合有限元求解不可压缩流体 Stokes 方程（同时求解速度场 $\\mathbf{u}$ 与压力场 $p$）时，若偷懒给速度与压力选用完全同阶的分段线性单元（$P_1$-$P_1$），即便不断加密网格，数值结果会出现什么严重病态？',
    options: [
      '只要网格足够密，任意单元组合都必然稳定收敛',
      '速度场与压力场会自动全等于零',
      '刚度矩阵会变成对角矩阵',
      '违反 LBB（inf-sup）相容稳定性条件，导致压力场出现剧烈的“棋盘格”伪振荡（Spurious Checkerboard Modes）；必须选用满足 LBB 条件的匹配单元（如 Taylor-Hood $P_2$-$P_1$）或加稳定化项'
    ],
    answer: 3,
    hint: '混合鞍点问题里，速度空间必须比压力空间“足够丰富”，否则压力场里藏着速度根本感知不到的高频棋盘格噪声！',
    explanation: 'Stokes 方程是鞍点型混合变分问题，除了强制性外，速度与压力有限元空间 $(V_h, Q_h)$ 必须满足 Ladyzhenskaya-Babuška-Brezzi（LBB / inf-sup）条件。同阶 $P_1$-$P_1$ 违背该条件导致压力不唯一、剧烈棋盘振荡，改用二次速度配线性压力的 Taylor-Hood 单元即可根治。',
    formulaLatex: '\\inf_{q_h \\in Q_h} \\sup_{v_h \\in V_h} \\frac{\\int q_h \\nabla\\cdot v_h}{\\|v_h\\|_{H^1}\\|q_h\\|_{L^2}} \\ge \\beta > 0 \\;(\\text{LBB 条件})'
  },

  // ==================== 32. opt-sparse (optimization, level 4) ====================
  {
    id: 'q-opt-sparse-1',
    topicId: 'opt-sparse',
    pillarId: 'optimization',
    level: 4,
    type: 'intuition',
    stem: '面对未知数远多于观测方程的欠定系统 $Ax = y$，从高维几何直觉来看，为什么最小化 $\\ell_1$ 范数 $\\|x\\|_1$ 能自动选出大量分量精确为零的**稀疏解**，而最小化 $\\ell_2$ 范数 $\\|x\\|_2$ 几乎总是得到稠密非零解？',
    options: [
      '因为 $\\ell_1$ 等值球是顶点尖锐且恰好扎在各坐标轴上的交叉多胞体（菱形/正八面体），扩张时极易率先在坐标轴尖角处触碰超平面 $Ax=y$；而 $\\ell_2$ 球面处处光滑圆润，切点几乎从不落在坐标轴上',
      '因为 $\\ell_1$ 范数是非凸函数，而 $\\ell_2$ 范数是凸函数',
      '因为 $\\ell_1$ 范数只对正数有定义',
      '因为 $\\ell_2$ 范数没有最小值'
    ],
    answer: 0,
    hint: '在二维平面画一个旋转 $45^\\circ$ 的菱形（$\\ell_1$ 球）和一个圆（$\\ell_2$ 球），用一条斜直线去切它们——直线更容易撞在菱形的哪个部位？',
    explanation: '$\\ell_1$ 范数是不可微但保持**凸性**的奇妙折中（是 $\\ell_0$ 伪范数在单位超立方体上最紧的凸包络）：既保留了多项式时间可解的全局凸优化福利，又借由坐标轴尖角几何天然诱导出精确稀疏性，成为 LASSO 与压缩感知的灵魂。',
    formulaLatex: '\\|x\\|_1 = \\sum_{i=1}^n |x_i| \\quad (\\text{最紧凸松弛替代 } \\|x\\|_0)'
  },
  {
    id: 'q-opt-sparse-2',
    topicId: 'opt-sparse',
    pillarId: 'optimization',
    level: 4,
    type: 'derivation',
    stem: '近端梯度下降（ISTA / FISTA）求解 LASSO 的核心一步是一维软阈值（Soft-Thresholding）近端算子：$x^* = \\arg\\min_{x \\in \\mathbb{R}} \\left[\\frac{1}{2}(x - y)^2 + \\lambda |x|\\right]$。当观测值 $y = 5$、稀疏惩罚系数 $\\lambda = 2$ 时，最优解 $x^*$ 等于？',
    options: [
      '$5$',
      '$2.5$',
      '$3$',
      '$0$'
    ],
    answer: 2,
    hint: '软阈值算子把绝对值不超过 $\\lambda$ 的分量直接“砍成 $0$”，超过 $\\lambda$ 的分量向零方向“收缩 $\\lambda$”：$S_\\lambda(y) = \\operatorname{sign}(y)\\max(|y|-\\lambda, 0)$！',
    explanation: '当 $x > 0$ 时目标函数导数为 $(x - 5) + 2 = 0 \\implies x^* = 3 > 0$（满足次梯度含零条件）。软阈值算子 $S_2(5) = \\max(5 - 2, 0) = 3$；若观测值落在 $[-2, 2]$ 内则会被精确压缩到 $0$，这正是 $\\ell_1$ 正则自动做特征稀疏筛选的代数机制。',
    formulaLatex: '\\operatorname{prox}_{\\lambda|\\cdot|}(y) = \\operatorname{sign}(y)\\max(|y|-\\lambda,\\, 0) \\implies S_2(5) = 3'
  },
  {
    id: 'q-opt-sparse-3',
    topicId: 'opt-sparse',
    pillarId: 'optimization',
    level: 4,
    type: 'modeling',
    stem: '在生成式 AI（流匹配/WGAN）与单细胞发育轨迹追踪中，需要度量并平滑插值两个支撑集几乎不重叠的高维经验概率分布 $\\mu$ 与 $\\nu$。相比传统 KL/JS 散度在支撑不交时梯度消失或爆炸的缺陷，应选用哪一前沿数学工具？',
    options: [
      '依然强行使用 KL 散度并把零概率强行截断为 $0$',
      '最优传输 Wasserstein 距离（配合熵正则化 Sinkhorn 迭代或连续流匹配速度场），它感知底层样本空间的几何距离，即使两分布支撑完全分离也能给出平滑有意义的测地线梯度',
      '计算两个分布采样点个数的差值',
      '用欧几里得最大公约数比较两分布'
    ],
    answer: 1,
    hint: '把两堆不重叠的沙丘搬成一样所需的“质量 $\\times$ 搬运距离”始终平滑连续——这就是推土机距离（Wasserstein Distance）的几何魔力！',
    explanation: 'KL 与 JS 散度只逐点比较密度比值，不关心样本点在空间中离得多远；而最优传输 $W_2(\\mu, \\nu)$ 把底层几何度量 $c(x,y) = \\|x-y\\|^2$ 编织进概率距离中，不仅提供平滑几何梯度，其 Sinkhorn 熵正则算法还能在 GPU 上以矩阵乘法高速并行求解。',
    formulaLatex: 'W_p(\\mu, \\nu) = \\left(\\inf_{\\pi \\in \\Pi(\\mu,\\nu)} \\int \\|x - y\\|^p\\,d\\pi(x,y)\\right)^{1/p}'
  },
  {
    id: 'q-opt-sparse-4',
    topicId: 'opt-sparse',
    pillarId: 'optimization',
    level: 4,
    type: 'pitfall',
    stem: '压缩感知声称可以用远低于奈奎斯特极限的 $m \\ll n$ 次测量精确恢复 $k$-稀疏信号。若某信号在标准像素基下是稀疏的（只有 $k$ 个亮点），我们能否只直接随机拍下前 $m$ 个像素点（即测量矩阵取单位阵的前 $m$ 行），再靠 $\\ell_1$ 最小化神奇还原其余未拍到的亮点？',
    options: [
      '能，只要信号足够稀疏，$\\ell_1$ 优化总能还原全部未观测像素',
      '能，只要把 $\\ell_1$ 换成 $\\ell_2$ 就能完美恢复',
      '只有当 $k = 1$ 时才能从前 $m$ 个像素还原后面未观测像素',
      '不能！压缩感知要求测量基与稀疏基高度“非相干”（满足限制等距性质 RIP，如部分傅里叶或随机高斯投影），使每个观测都混入全局稀疏信息；若测量基与稀疏基完全重合，落在未采区域里的亮点信息量为零，绝无可能恢复'
    ],
    answer: 3,
    hint: '就像一页白纸上只有 3 个黑点，如果你只看纸的左半边，再厉害的凸优化大师也不可能猜出右半边的黑点坐标！',
    explanation: '压缩感知不是违背信息守恒的魔术！它要求每一次线性测量 $y_i = \\langle\\phi_i, x\\rangle$ 都是对整个稀疏信号的全局随机混合（非相干采样），从而满足限制等距性质（RIP：$(1-\\delta)\\|x\\|_2^2 \\le \\|\\Phi x\\|_2^2 \\le (1+\\delta)\\|x\\|_2^2$），确保 $m = O(k\\log(n/k))$ 个全局投影足以无损锁死稀疏信号。',
    formulaLatex: '(1-\\delta_k)\\|x\\|_2^2 \\le \\|\\Phi x\\|_2^2 \\le (1+\\delta_k)\\|x\\|_2^2 \\quad (\\text{RIP 非相干前提})'
  }
];

export const QUESTIONS = [...QUESTIONS_BASE, ...QUESTIONS_V3];
