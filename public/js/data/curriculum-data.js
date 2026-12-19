// 数理经纬 · AxiomForge — 核心数学课程与知识图谱数据
// 严格遵循 _spec/V3_CONTRACT.md 全局 ID 字典与导出 Schema（8 支柱 × 6 专题 = 48 专题 + 4 条系统学习路线）
import { TOPICS_V3, LEARNING_TRACKS, V3_TOPIC_PATCHES } from './curriculum-ext-v3.js';

export { LEARNING_TRACKS };

export const PILLARS = [
  {
    id: 'foundations',
    name: '逻辑、集合与数论',
    shortName: '数理基础',
    color: '#4338CA',
    summary: '以公理化证明、整数算术与形式系统为地基，界定数学真理的边界与计算能力的极限。',
    tagline: '从欧几里得公理到哥德尔边界：一切严谨推理的基石'
  },
  {
    id: 'algebra',
    name: '代数与对称结构',
    shortName: '代数结构',
    color: '#0F766E',
    summary: '抽离具体数值，用线性空间、群、环、域与张量刻画变换法则与守恒对称性。',
    tagline: '以不变应万变：对称性如何统领方程、物理与高维数据'
  },
  {
    id: 'analysis',
    name: '分析与微积分',
    shortName: '分析微积',
    color: '#1D4ED8',
    summary: '用极限精确驯服无穷小与连续变化，从实变流形延伸至复平面与无穷维函数空间。',
    tagline: '量化连续与无穷：洞察局部变化与整体积分的对偶统一'
  },
  {
    id: 'geometry',
    name: '几何与拓扑流形',
    shortName: '几何拓扑',
    color: '#7C3AED',
    summary: '超越平直欧氏空间，以曲率度量弯曲时空，以同伦与同调捕捉形变下永恒的拓扑骨架。',
    tagline: '弯曲空间与永恒形状：从非欧公设到高维数据拓扑'
  },
  {
    id: 'dynamics',
    name: '微分方程与动力系统',
    shortName: '方程动力',
    color: '#B45309',
    summary: '用微分方程书写自然界演化律，借助频域对偶与相空间剖析稳定、扩散、波动与混沌。',
    tagline: '自然的演化语法：从线性叠加、傅里叶频谱到蝴蝶效应'
  },
  {
    id: 'probability',
    name: '概率、随机与信息论',
    shortName: '随机信息',
    color: '#0369A1',
    summary: '在不确定性中建立测度秩序，以贝叶斯更新、随机过程与香农熵量化信息与风险。',
    tagline: '驯服随机与噪声：从统计大数秩序到通信容量极限'
  },
  {
    id: 'discrete',
    name: '离散数学、算法与博弈',
    shortName: '离散博弈',
    color: '#BE123C',
    summary: '研究离散网络、组合结构、计算复杂性边界以及多主体理性互动的均衡机制。',
    tagline: '数字世界与理性秩序：图谱、复杂性边界与机制设计'
  },
  {
    id: 'optimization',
    name: '最优化与科学计算',
    shortName: '优化计算',
    color: '#047857',
    summary: '在约束条件与离散网格中寻找极值解，将抽象数学转化为工程仿真、稀疏感知与智能算法。',
    tagline: '在约束中逼近最优：对偶理论、有限元与高维稀疏重构'
  }
];

export const LEVELS = [
  {
    id: 1,
    name: '启蒙筑基',
    badge: 'L1 · 启蒙筑基',
    desc: '公理直觉与核心工具'
  },
  {
    id: 2,
    name: '大学核心',
    badge: 'L2 · 大学核心',
    desc: '严密体系与工程基石'
  },
  {
    id: 3,
    name: '现代高等',
    badge: 'L3 · 现代高等',
    desc: '抽象统一与跨科视角'
  },
  {
    id: 4,
    name: '科研前沿',
    badge: 'L4 · 科研前沿',
    desc: '高维建模与当代突破'
  }
];

const TOPICS_BASE = [
  // ==================== 1. FOUNDATIONS ====================
  {
    id: 'fnd-logic',
    pillarId: 'foundations',
    level: 1,
    code: 'FND-01',
    title: '公理化体系与数学证明法',
    subtitle: 'Axiomatic Systems & Proof Techniques',
    tagline: '从少数不证自明的公理出发，用演绎逻辑构筑牢不可破的真理大厦',
    formulaLatex: '(P \\Rightarrow Q) \\iff (\\neg Q \\Rightarrow \\neg P)',
    keyEquations: [
      { label: '德摩根对偶律', latex: '\\neg(\\forall x\\, P(x)) \\iff \\exists x\\, \\neg P(x)' },
      { label: '数学归纳法公理', latex: '[P(0) \\land \\forall k\\,(P(k)\\Rightarrow P(k+1))] \\Rightarrow \\forall n\\in\\mathbb{N},\\, P(n)' },
      { label: '归谬法结构', latex: '(P \\land \\neg Q \\Rightarrow \\bot) \\Rightarrow (P \\Rightarrow Q)' }
    ],
    intuition: '数学证明不是靠举一万个例子「猜对」，而是像搭建悬索桥一样让每根钢索都锁死在公理桥墩上。逆否命题让我们把「正面强攻困难」的问题翻转成「从结论失效反推前提崩溃」；数学归纳法则像一排无穷长的多米诺骨牌，只需推倒第 $0$ 块并保证任意第 $k$ 块必能撞倒第 $k+1$ 块，有限的几行推理就能锁定无穷多个自然数的永恒真理。',
    theoremSkeleton: [
      {
        name: '反证法与逆否等价原理',
        statement: '在经典二值逻辑中，命题 $P \\Rightarrow Q$ 与其逆否命题 $\\neg Q \\Rightarrow \\neg P$ 逻辑等价，且等价于 $P \\land \\neg Q$ 导出矛盾 $\\bot$。',
        proofIdea: '构造真值表验证三者在 $P, Q$ 的全部 $4$ 种真值组合下取值完全一致，从而确立归谬推理的合法性。'
      },
      {
        name: '良序原理与强归纳法等价性',
        statement: '自然数集 $\\mathbb{N}$ 的每个非空子集均有最小元，这一性质与强数学归纳法互为充要条件。',
        proofIdea: '假设强归纳前提成立而结论对某些 $n$ 失效，取反例集合的最小元 $m$，则所有小于 $m$ 的数均成立，立刻推出 $P(m)$ 成立，产生矛盾。'
      },
      {
        name: '鸽巢原理（抽屉原理）',
        statement: '若将 $n+1$ 个元素映射至 $n$ 个集合中，则必存在至少一个目标集合包含不少于 $2$ 个元素。',
        proofIdea: '若每个抽屉至多含 $1$ 个元素，则总元素数不超过 $n$，与共有 $n+1$ 个元素矛盾。'
      }
    ],
    prerequisites: [],
    nextTopics: ['fnd-number', 'fnd-godel', 'alg-linalg', 'ana-calculus', 'geo-noneuclid', 'prb-bayes', 'dsc-graph'],
    milestoneIds: ['his-euclid', 'his-boole', 'his-cantor-hilbert'],
    caseIds: ['case-rsa-ecc', 'case-vcg-auction'],
    labId: 'logic_proof',
    researchPrompt: '请结合公理化方法，对比经典逻辑（允许排中律与反证法）与直觉主义构造性逻辑在定理证明上的差异，并说明 Lean 4 等交互式定理证明器如何将数学证明转化为类型检查程序。',
    mapPos: { x: 95, y: 70 }
  },
  {
    id: 'fnd-number',
    pillarId: 'foundations',
    level: 1,
    code: 'FND-02',
    title: '初等数论、同余与欧几里得算法',
    subtitle: 'Elementary Number Theory, Congruences & Euclidean Algorithm',
    tagline: '把无限整数卷绕成有限时钟，用辗转相除解开整除与线性丢番图方程',
    formulaLatex: '\\gcd(a,b) = \\gcd(b,\\, a \\bmod b) = ax + by',
    keyEquations: [
      { label: '算术基本定理', latex: 'n = \\prod_{i=1}^{k} p_i^{e_i} \\quad (p_1 < p_2 < \\dots < p_k)' },
      { label: '中国剩余定理', latex: 'x \\equiv a_i \\pmod{m_i} \\iff x \\equiv \\sum_{i=1}^{r} a_i M_i y_i \\pmod{M}' },
      { label: '费马小定理', latex: 'a^{p-1} \\equiv 1 \\pmod{p} \\quad (p \\text{ 为素数},\\, p \\nmid a)' }
    ],
    intuition: '同余算术就像把无限延伸的整数直线一圈圈缠绕在周长为 $m$ 的钟表盘上：只关心余数，不关心绕了几圈，原本庞大的整数运算瞬间变成有限闭环里的代数游戏。欧几里得算法则像用短尺反复去量长棍，每次砍去整倍长度只留余段，几何上不断把大矩形切出最大正方形，只需对数级步数就能找到两数的最大公因数及其线性组合系数。',
    theoremSkeleton: [
      {
        name: '裴蜀定理（Bézout 恒等式）',
        statement: '对任意不全为零的整数 $a,b$，存在整数 $x,y$ 使得 $ax+by=\\gcd(a,b)$，且所有形如 $au+bv$ 的数均为 $\\gcd(a,b)$ 的倍数。',
        proofIdea: '考虑集合 $S=\\{ax+by > 0 : x,y\\in\\mathbb{Z}\\}$，由良序原理取最小正元素 $d$，用带余除法证明 $d\\mid a$ 且 $d\\mid b$，进而 $d=\\gcd(a,b)$。'
      },
      {
        name: '欧几里得素数无穷定理',
        statement: '素数有无穷多个。',
        proofIdea: '假设仅有有限个素数 $p_1,\\dots,p_k$，构造 $N = p_1 p_2 \\cdots p_k + 1$，则 $N$ 的任一素因子都不在原列表中，导出矛盾。'
      },
      {
        name: '中国剩余定理（CRT）',
        statement: '若 $m_1,\\dots,m_r$ 两两互素，则同余方程组 $x \\equiv a_i \\pmod{m_i}$ 在模 $M=\\prod m_i$ 下有唯一解。',
        proofIdea: '令 $M_i = M/m_i$，因 $\\gcd(M_i, m_i)=1$，由裴蜀定理求逆元 $y_i$ 使 $M_i y_i \\equiv 1 \\pmod{m_i}$，线性叠加即构造出解，作差验证唯一性。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['fnd-primes', 'alg-group'],
    milestoneIds: ['his-euclid', 'his-gauss'],
    caseIds: ['case-rsa-ecc'],
    labId: 'euclidean_crt',
    researchPrompt: '请展示扩展欧几里得算法如何在线性时间内求模逆元，并解释中国剩余定理如何用于大整数加速运算（如 RSA 解密 CRT 加速）及多通道信号频率解模糊。',
    mapPos: { x: 310, y: 70 }
  },
  {
    id: 'fnd-primes',
    pillarId: 'foundations',
    level: 2,
    code: 'FND-03',
    title: '素数分布、模算术与现代密码数论',
    subtitle: 'Prime Distribution, Modular Arithmetic & Cryptographic Number Theory',
    tagline: '单向计算不对称性铸就互联网信任盾牌，素数密度直连解析数论皇冠',
    formulaLatex: '\\pi(x) \\sim \\frac{x}{\\ln x}, \\qquad a^{\\varphi(n)} \\equiv 1 \\pmod{n}',
    keyEquations: [
      { label: '欧拉乘积公式', latex: '\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s} = \\prod_{p\\text{ prime}} \\frac{1}{1 - p^{-s}}' },
      { label: 'RSA 加解密对偶', latex: '(m^e)^d = m^{1 + k\\varphi(n)} \\equiv m \\pmod{n}' },
      { label: '离散对数单向映射', latex: 'y \\equiv g^x \\pmod{p} \\quad (\\text{正向易, 逆向难})' }
    ],
    intuition: '素数在整数中看似杂乱无章，但放远视野到百万、亿级规模，它们的平均密度却像被一只无形的手精确抚平为 $1/\\ln x$。现代密码学巧妙利用了数论中的「计算单行道」：把两个千位大素数相乘只需毫秒，但把乘积反向拆回原素数却需要超级计算机算上宇宙年龄；欧拉定理保证只要握有 $\\varphi(n)$ 这把陷门钥匙，密文就能通过一次模幂运算无损还原。',
    theoremSkeleton: [
      {
        name: '欧拉定理（Euler Theorem）',
        statement: '若整数 $a$ 与正整数 $n$ 互素，则 $a^{\\varphi(n)} \\equiv 1 \\pmod{n}$，其中 $\\varphi(n)$ 为小于 $n$ 且与 $n$ 互素的正整数个数。',
        proofIdea: '取模 $n$ 的既约剩余系 $R=\\{r_1,\\dots,r_{\\varphi(n)}\\}$，乘以 $a$ 只是对 $R$ 做双射重排，将所有元素连乘并消去 $\\prod r_i$ 即得结论。'
      },
      {
        name: '素数定理（Prime Number Theorem）',
        statement: '不超过 $x$ 的素数个数 $\\pi(x)$ 满足渐近关系 $\\lim_{x\\to\\infty} \\frac{\\pi(x)}{x/\\ln x} = 1$。',
        proofIdea: '通过黎曼 $\\zeta(s)$ 函数的解析延拓，证明 $\\zeta(s)$ 在临界线边界 $\\operatorname{Re}(s)=1$ 上无零点，再用复分析 Tauberian 定理反演得到素数计数渐近主项。'
      },
      {
        name: '椭圆曲线群律与 ECDLP 安全性',
        statement: '有限域 $\\mathbb{F}_p$ 上非奇异曲线 $y^2 = x^3 + ax + b$ 的有理点连同无穷远点构成有限阿贝尔群。',
        proofIdea: '用「弦切法」定义几何加法，验证结合律（借助 Bézout 定理），其上标量乘法 $Q = kP$ 在大素数阶子群中缺乏亚指数级索引演算攻击。'
      }
    ],
    prerequisites: ['fnd-number'],
    nextTopics: ['alg-galois'],
    milestoneIds: ['his-euler', 'his-gauss', 'his-riemann'],
    caseIds: ['case-rsa-ecc'],
    labId: 'rsa_ecc',
    researchPrompt: '请对比 RSA（基于大整数分解）与椭圆曲线密码 ECC（基于椭圆曲线离散对数）在密钥长度与计算复杂度上的差异，并探讨 Shor 量子算法威胁下「格密码（Lattice-based Cryptography）」的数学抗量子原理。',
    mapPos: { x: 540, y: 70 }
  },
  {
    id: 'fnd-godel',
    pillarId: 'foundations',
    level: 4,
    code: 'FND-04',
    title: '集合基数、可计算性与哥德尔不完备定理',
    subtitle: 'Set Cardinality, Computability & Gödel Incompleteness',
    tagline: '当数学系统强大到能谈论自身，它就注定在完备性与一致性之间面临永恒撕裂',
    formulaLatex: '\\mathrm{Con}(T) \\not\\vdash_T \\mathrm{Con}(T), \\qquad |\\mathbb{N}| < |\\mathcal{P}(\\mathbb{N})| = |\\mathbb{R}|',
    keyEquations: [
      { label: '康托尔对角线基数律', latex: '\\forall S,\\quad |S| < |\\mathcal{P}(S)|' },
      { label: '哥德尔自指不动点', latex: 'T \\vdash G \\leftrightarrow \\neg \\mathrm{Prov}_T(\\ulcorner G \\urcorner)' },
      { label: '图灵停机不可判定性', latex: 'H = \\{\\langle M, w \\rangle \\mid M \\text{ halts on } w\\} \\notin \\mathrm{REC}' }
    ],
    intuition: '康托尔用一根精妙的对角线戳破了「无穷都一样大」的幻觉：哪怕把无穷多个实数排成一张无限长表格，只要把第 $n$ 行第 $n$ 列的数字逐位改掉，就能造出永远漏网的新实数。哥德尔把同一把对角线利刃挥向数学证明本身：给每个符号与公式编上唯一素数幂编号，让算术系统能写出一句「本命题在此系统内不可证明」的自指宣言——若它可证则系统自相矛盾，若系统无矛盾则必存在真却不可证的幽灵命题。',
    theoremSkeleton: [
      {
        name: '康托尔定理与不可数性',
        statement: '不存在从任意集合 $S$ 到其幂集 $\\mathcal{P}(S)$ 的满射，特别地实数集 $\\mathbb{R}$ 不可数。',
        proofIdea: '假设存在满射 $f: S \\to \\mathcal{P}(S)$，构造对角子集 $D = \\{x \\in S : x \\notin f(x)\\}$；若 $D = f(a)$，则 $a \\in D \\iff a \\notin D$，矛盾。'
      },
      {
        name: '哥德尔第一不完备定理',
        statement: '任何一致且递归可公理化、足以表达初等算术（如皮亚诺算术）的形式系统 $T$，必存在语句 $G$ 使得 $T \\nvdash G$ 且 $T \\nvdash \\neg G$。',
        proofIdea: '通过哥德尔配数将语法证明关系算术化，利用对角引理构造自指句 $G \\leftrightarrow \\neg\\mathrm{Prov}_T(\\ulcorner G\\urcorner)$，验证 $G$ 与 $\\neg G$ 均不可在一致的 $T$ 中推出。'
      },
      {
        name: '图灵停机问题不可判定性',
        statement: '不存在通用图灵机 $H$，能对任意程序 $M$ 和输入 $w$ 在有限步内准确判定 $M(w)$ 是否停机。',
        proofIdea: '假设 $H$ 存在，构造反相程序 $D(x)$：若 $H(x,x)$ 判停机则死循环，判死循环则停机；将 $D$ 自身编码喂给 $D$ 即触发逻辑悖论。'
      }
    ],
    prerequisites: ['fnd-logic', 'dsc-complexity'],
    nextTopics: [],
    milestoneIds: ['his-cantor-hilbert', 'his-godel-turing', 'his-compressed-lean'],
    caseIds: ['case-vcg-auction'],
    labId: 'godel_diagonal',
    researchPrompt: '请从对角线论证的统一视角，串联康托尔不可数定理、哥德尔第一不完备定理与图灵停机不可判定性三者之间的结构同构，并解释这对自动定理证明和大模型形式化验证意味着什么。',
    mapPos: { x: 865, y: 70 }
  },

  // ==================== 2. ALGEBRA ====================
  {
    id: 'alg-linalg',
    pillarId: 'algebra',
    level: 1,
    code: 'ALG-01',
    title: '线性空间、特征谱与奇异值分解 SVD',
    subtitle: 'Vector Spaces, Eigenspectra & Singular Value Decomposition',
    tagline: '把一切线性变换拆解为旋转、拉伸与再旋转，用主轴压榨高维数据的灵魂',
    formulaLatex: 'A = U \\Sigma V^\\top = \\sum_{i=1}^{r} \\sigma_i \\mathbf{u}_i \\mathbf{v}_i^\\top',
    keyEquations: [
      { label: '特征谱方程', latex: 'A\\mathbf{v} = \\lambda \\mathbf{v}, \\qquad \\det(A - \\lambda I) = 0' },
      { label: '秩-零化度定理', latex: '\\operatorname{rank}(A) + \\dim(\\ker A) = n' },
      { label: 'Eckart-Young 低秩最优逼近', latex: '\\min_{\\operatorname{rank}(B)\\le k} \\|A - B\\|_F = \\sqrt{\\sum_{i=k+1}^{r} \\sigma_i^2}' }
    ],
    intuition: '不要把矩阵死记成一堆填满数字的表格，而要把它看成对空间的「弹性拉伸机器」。当你把一个单位球面扔进任意矩阵 $A$，它总会被压成一个倾斜的椭球——椭球的几根互相垂直的主半轴长度就是奇异值 $\\sigma_i$，指向就是左奇异向量 $\\mathbf{u}_i$。SVD 告诉我们：哪怕面对百万像素的图片或大模型权重矩阵，只要保留最大的前 $k$ 根主轴，就能以极低秩的骨架复现绝大部分信息。',
    theoremSkeleton: [
      {
        name: '实对称矩阵谱定理',
        statement: '任意实对称矩阵 $A = A^\\top \\in \\mathbb{R}^{n\\times n}$ 必存在正交矩阵 $Q$ 使 $A = Q \\Lambda Q^\\top$，且全部特征值为实数。',
        proofIdea: '先证不同特征值对应特征向量正交，再对维度施归纳法：取单位特征向量 $\\mathbf{q}_1$，在其正交补子空间上 $A$ 仍保持不变且对称，逐维正交对角化。'
      },
      {
        name: '奇异值分解（SVD）存在性定理',
        statement: '任意实矩阵 $A \\in \\mathbb{R}^{m\\times n}$ 均可分解为 $A = U \\Sigma V^\\top$，其中 $U,V$ 正交，$\\Sigma$ 为非负对角矩。',
        proofIdea: '对半正定对称矩阵 $A^\\top A$ 应用谱定理得正交基 $\\{\\mathbf{v}_i\\}$ 与非负特征值 $\\sigma_i^2$，令 $\\mathbf{u}_i = A\\mathbf{v}_i/\\sigma_i$ 并扩充为 $\\mathbb{R}^m$ 的标准正交基。'
      },
      {
        name: 'Eckart–Young–Mirsky 低秩逼近定理',
        statement: '截断 SVD $A_k = \\sum_{i=1}^k \\sigma_i \\mathbf{u}_i \\mathbf{v}_i^\\top$ 在谱范数与 Frobenius 范数下均为秩不超过 $k$ 的最优逼近。',
        proofIdea: '利用奇异值的极大极小刻画（Weyl 不等式）结合秩不等式，证明任意秩 $k$ 矩阵 $B$ 与 $A$ 的误差不可能小于 $\\sigma_{k+1}$。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['alg-group', 'alg-tensor', 'ana-vector', 'ana-functional', 'geo-tda', 'dyn-ode', 'dyn-fourier', 'opt-convex', 'opt-sparse'],
    milestoneIds: ['his-descartes', 'his-gauss', 'his-cantor-hilbert'],
    caseIds: ['case-pagerank', 'case-backprop-lora', 'case-eht-sparse'],
    labId: 'svd_geometry',
    researchPrompt: '请从奇异值分解（SVD）与低秩流形假设出发，深度解析大语言模型微调技术 LoRA（$\\Delta W = BA$）为何仅训练不到 1% 的参数就能逼近全参数微调效果，并讨论奇异值谱衰减快慢对模型泛化的启示。',
    mapPos: { x: 145, y: 135 }
  },
  {
    id: 'alg-group',
    pillarId: 'algebra',
    level: 2,
    code: 'ALG-02',
    title: '群论、对称变换与不变量',
    subtitle: 'Group Theory, Symmetries & Invariants',
    tagline: '抛开物体的外形，单抽「保持结构不变的操作集合」就能预言晶体、粒子与守恒律',
    formulaLatex: '|G| = |G \\cdot x| \\cdot |G_x|, \\qquad G / \\ker\\varphi \\cong \\operatorname{Im}\\varphi',
    keyEquations: [
      { label: '拉格朗日定理', latex: '|G| = [G:H]\\cdot |H| \\quad (H \\le G)' },
      { label: '伯恩赛德计数引理', latex: '|X/G| = \\frac{1}{|G|} \\sum_{g \\in G} |X^g|' },
      { label: '群同态第一定理', latex: 'G / \\ker(\\varphi) \\cong \\operatorname{Im}(\\varphi)' }
    ],
    intuition: '对称性不是美学形容词，而是精确的「操作代数」。把正三角形旋转 $120^\\circ$ 或沿中线翻转后它看上去毫无变化，所有这些「做了等于没做」的刚体动作连同它们的先后复合，就构成了一个群。群论的威力在于只看操作之间的乘法表，无需关心被旋转的是雪花、分子还是基本粒子的波函数——只要对称群确定，系统的能级简并度、化学键红外活性乃至物理守恒量就被彻底锁定。',
    theoremSkeleton: [
      {
        name: '拉格朗日定理（Lagrange Theorem）',
        statement: '若 $H$ 是有限群 $G$ 的子群，则子群阶数 $|H|$ 必整除母群阶数 $|G|$。',
        proofIdea: '验证 $H$ 的所有左陪集 $gH$ 构成 $G$ 的不交划分，且每个左陪集通过左乘 $g$ 与 $H$ 一一对应，故大小皆为 $|H|$。'
      },
      {
        name: '轨道-稳定子定理',
        statement: '群 $G$ 作用在集合 $X$ 上时，任意元素 $x$ 的轨道大小 $|G\\cdot x|$ 等于稳定子群 $G_x$ 的指数 $[G:G_x]$。',
        proofIdea: '建立从左陪集空间 $G/G_x$ 到轨道 $G\\cdot x$ 的映射 $gG_x \\mapsto g\\cdot x$，检验其良定义且为双射。'
      },
      {
        name: '凯莱定理（Cayley Theorem）',
        statement: '任何群 $G$ 都同构于某个对称群（置换群）的子群。',
        proofIdea: '将每个元素 $g\\in G$ 映射到左平移双射 $L_g(x)=gx$，验证 $g\\mapsto L_g$ 为单射群同态。'
      }
    ],
    prerequisites: ['fnd-number', 'alg-linalg'],
    nextTopics: ['alg-galois', 'alg-tensor'],
    milestoneIds: ['his-galois', 'his-noether'],
    caseIds: ['case-rsa-ecc', 'case-tda-protein'],
    labId: 'group_symmetry',
    researchPrompt: '请阐述群作用与等变性（Equivariance）如何从经典几何对称性迁移到当代几何深度学习（如 SE(3)-等变图神经网络在蛋白质三维结构预测 AlphaFold 中的核心作用）。',
    mapPos: { x: 375, y: 135 }
  },
  {
    id: 'alg-galois',
    pillarId: 'algebra',
    level: 3,
    code: 'ALG-03',
    title: '环、有限域与伽罗瓦理论',
    subtitle: 'Rings, Finite Fields & Galois Theory',
    tagline: '在域扩张与根置换群之间架起黄金词典，终结五次方程求根公式千年悬案',
    formulaLatex: '[E : F] = |\\operatorname{Gal}(E/F)|, \\qquad H \\longleftrightarrow E^H',
    keyEquations: [
      { label: '理想商环同构', latex: 'F[x]/(p(x)) \\cong \\mathbb{F}_{q^d} \\quad (p \\text{ 为 } d \\text{ 次不可约多项式})' },
      { label: '可解群正规列', latex: '\\{e\\} = G_0 \\trianglelefteq G_1 \\trianglelefteq \\dots \\trianglelefteq G_k = G,\\quad G_{i+1}/G_i \\text{ 阿贝尔}' },
      { label: '有限域乘法群循环性', latex: '\\mathbb{F}_{q}^{\\times} \\cong \\mathbb{Z}/(q-1)\\mathbb{Z} \\quad (q = p^n)' }
    ],
    intuition: '为什么二次方程有优雅的求根公式，三次、四次历经艰辛也能写出根式解，到了五次方程却彻底无解？二十岁的伽罗瓦没有死磕代数配方法，而是跳到高维俯瞰方程所有根之间的「对称洗牌群」。每开一次 $n$ 次方根，就像剥开一层可交换的洋葱皮；只有当根的对称群能一层层剥成阿贝尔群时，方程才可用根式求解。而 $5$ 个元素的置换群 $S_5$ 藏着一块坚硬不可拆的 $A_5$ 单群内核，于是五次方程注定没有通用根式解。',
    theoremSkeleton: [
      {
        name: '伽罗瓦基本定理',
        statement: '对有限伽罗瓦扩张 $E/F$，中间域 $K$ 与伽罗瓦群 $\\operatorname{Gal}(E/F)$ 的子群 $H$ 之间存在保包含反向的双射，且正规子群对应正规扩张。',
        proofIdea: '利用 Artin 引理证 $[E:E^H]=|H|$，结合 Dedekind 特征标线性无关性建立子群与固定域的双向互逆对应。'
      },
      {
        name: '阿贝尔-鲁菲尼-伽罗瓦不可解定理',
        statement: '多项式 $f(x)\\in F[x]$ 可用根式求解，当且仅当其分裂域的伽罗瓦群为可解群；特别地，$n\\ge 5$ 时一般 $n$ 次方程无根式求根公式。',
        proofIdea: '根式扩张塔对应商群为循环群的正规列；而对 $n\\ge 5$，交错群 $A_n$ 为非阿贝尔单群，导致 $S_n$ 不可解。'
      },
      {
        name: '有限域存在唯一性定理',
        statement: '阶为 $q$ 的有限域存在当且仅当 $q=p^n$（$p$ 为素数），且同阶有限域在同构意义下唯一。',
        proofIdea: '将 $\\mathbb{F}_{p^n}$ 构造为多项式 $x^{p^n}-x$ 在 $\\mathbb{F}_p$ 上的分裂域，并用分裂域唯一性完成证明。'
      }
    ],
    prerequisites: ['alg-group', 'fnd-primes'],
    nextTopics: [],
    milestoneIds: ['his-alkhwarizmi', 'his-galois', 'his-noether'],
    caseIds: ['case-shannon-polar', 'case-rsa-ecc'],
    labId: 'galois_fields',
    researchPrompt: '请解释有限域 $\\mathbb{F}_{2^m}$ 的多项式商环算术如何同时支撑 AES 加密算法中的 S-盒设计与 Reed-Solomon / BCH 纠错码（深空通信与二维码抗损核心），给出具体运算流程。',
    mapPos: { x: 625, y: 135 }
  },
  {
    id: 'alg-tensor',
    pillarId: 'algebra',
    level: 4,
    code: 'ALG-04',
    title: '张量代数、李群与表示论初阶',
    subtitle: 'Tensor Algebra, Lie Groups & Representation Theory',
    tagline: '写下独立于坐标系的自然法则，用无穷小生成元描绘连续对称性的几何灵魂',
    formulaLatex: 'T^{i_1 \\dots i_p}_{j_1 \\dots j_q}, \\qquad \\exp(tX) = \\sum_{k=0}^{\\infty} \\frac{t^k}{k!} X^k',
    keyEquations: [
      { label: '李括号与无穷小非对易性', latex: '[X, Y] = XY - YX \\in \\mathfrak{g}' },
      { label: 'BCH 局部乘法展开', latex: '\\log(e^X e^Y) = X + Y + \\frac{1}{2}[X,Y] + \\frac{1}{12}[X,[X,Y]] + \\cdots' },
      { label: '舒尔引理（不可约表示）', latex: 'T\\rho_1(g) = \\rho_2(g)T \\implies T = 0 \\text{ 或 } T = \\lambda I' }
    ],
    intuition: '坐标只是人类贴在空间上的尺子，真正的物理规律绝不会因为你把坐标轴旋转了 $30^\\circ$ 或从直角坐标换成球坐标就改变——张量正是按精确逆变/协变规律同步变形、从而确保方程形式永恒不变的数学对象。而李群把「弯曲流形」与「连续对称群」合二为一：三维旋转群 $SO(3)$ 是弯曲的，但只需在单位元处切出一张平直切空间（李代数 $\\mathfrak{so}(3)$），就能把复杂的非欧旋转运算化简成熟悉的叉积线性代数。',
    theoremSkeleton: [
      {
        name: '张量积的泛性质',
        statement: '任意双线性映射 $B: V \\times W \\to U$ 均唯一分解为通过张量积空间 $V \\otimes W$ 的线性映射 $\\tilde{B}: V \\otimes W \\to U$。',
        proofIdea: '以 $V\\times W$ 的自由向量空间模去双线性关系子空间，直接检验商映射诱导的线性扩张存在且唯一。'
      },
      {
        name: '李群-李代数对应（指数映射）',
        statement: '矩阵李群 $G$ 在单位元处的切空间 $\\mathfrak{g}$ 对交换子 $[X,Y]=XY-YX$ 封闭，且 $\\exp: \\mathfrak{g} \\to G$ 在原点邻域为局部微分同胚。',
        proofIdea: '对单参数子群 $\\gamma(t)$ 求导得 $\\gamma\'(t)=X\\gamma(t)$，利用反函数定理验证 $\\mathrm{d}\\exp_0 = \\mathrm{id}$。'
      },
      {
        name: '诺特定理（对称性与守恒律）',
        statement: '作用量泛函在任意连续单参数李群变换下的不变性，必然对应一个沿演化轨道严格守恒的物理荷。',
        proofIdea: '对拉格朗日量施加无穷小对称变分 $\\delta q$，结合欧拉-拉格朗日方程化出全时间导数为零的诺特流。'
      }
    ],
    prerequisites: ['alg-linalg', 'alg-group', 'geo-riemann'],
    nextTopics: [],
    milestoneIds: ['his-riemann', 'his-noether'],
    caseIds: ['case-riemann-gps', 'case-backprop-lora'],
    labId: 'lie_so3',
    researchPrompt: '请解释机器人姿态估计与 SLAM 中为何在李群 $SE(3)$ 及其李代数 $\\mathfrak{se}(3)$ 上做流形优化（而非直接对欧拉角求导），并推导旋转矩阵微扰 $\\exp(\\boldsymbol{\\phi}^\\wedge)R$ 的雅可比更新形式。',
    mapPos: { x: 890, y: 135 }
  },

  // ==================== 3. ANALYSIS ====================
  {
    id: 'ana-calculus',
    pillarId: 'analysis',
    level: 1,
    code: 'ANA-01',
    title: '极限、导数与微积分基本定理',
    subtitle: 'Limits, Derivatives & Fundamental Theorem of Calculus',
    tagline: '以切线逼近曲线、以窄条累加面积，在瞬间速率与全局累积之间建立互逆桥梁',
    formulaLatex: '\\int_{a}^{b} f\'(x)\\,\\mathrm{d}x = f(b) - f(a)',
    keyEquations: [
      { label: 'ε-δ 极限严密定义', latex: '\\forall \\varepsilon > 0,\\, \\exists \\delta > 0,\\quad 0 < |x-x_0| < \\delta \\Rightarrow |f(x)-L| < \\varepsilon' },
      { label: '泰勒展开与局部逼近', latex: 'f(x) = \\sum_{k=0}^{n} \\frac{f^{(k)}(x_0)}{k!}(x-x_0)^k + R_n(x)' },
      { label: '链式求导法则', latex: '\\frac{\\mathrm{d}}{\\mathrm{d}x} f(g(x)) = f\'(g(x))\\cdot g\'(x)' }
    ],
    intuition: '如果你用显微镜无限放大一条光滑曲线，任何弯曲在局部都会拉直成一条直线——这条切线的斜率就是导数，它捕捉的是此时此刻的变化率。相反，积分像是把一座起伏山坡切成无穷多根极细的垂直木条再把面积加起来。微积分最震撼的奇迹在于：这两个看似毫不相干的操作竟是精确互逆的——计算整段路程的总增量，不需要把每微秒位移相加，只需拿终点原函数减去起点原函数。',
    theoremSkeleton: [
      {
        name: '拉格朗日中值定理',
        statement: '若 $f$ 在 $[a,b]$ 连续、在 $(a,b)$ 可微，则存在 $c \\in (a,b)$ 使 $f\'(c) = \\frac{f(b)-f(a)}{b-a}$。',
        proofIdea: '构造辅助函数 $g(x) = f(x) - \\frac{f(b)-f(a)}{b-a}(x-a)$ 使端点值相等，再套用罗尔定理即得驻点 $c$。'
      },
      {
        name: '微积分基本定理（Newton–Leibniz）',
        statement: '若 $f$ 在 $[a,b]$ 连续且 $F(x)=\\int_a^x f(t)\\,\\mathrm{d}t$，则 $F\'(x)=f(x)$，且对任意原函数 $G$ 有 $\\int_a^b f(x)\\,\\mathrm{d}x = G(b)-G(a)$。',
        proofIdea: '将差商 $\\frac{F(x+h)-F(x)}{h}$ 写成 $\\frac{1}{h}\\int_x^{x+h} f(t)\\,\\mathrm{d}t$，用连续性与积分中值定理取 $h\\to 0$ 极限。'
      },
      {
        name: '泰勒公式（带拉格朗日余项）',
        statement: '$n+1$ 阶可微函数可局部展开为 $n$ 次多项式与余项 $\\frac{f^{(n+1)}(\\xi)}{(n+1)!}(x-x_0)^{n+1}$ 之和。',
        proofIdea: '反复应用柯西中值定理比较 $f(x)-T_n(x)$ 与 $(x-x_0)^{n+1}$ 的高阶导数比值。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['ana-vector', 'geo-topology', 'dyn-ode', 'dyn-fourier', 'prb-clt'],
    milestoneIds: ['his-archimedes', 'his-newton-leibniz'],
    caseIds: ['case-backprop-lora', 'case-sir-epidemic'],
    labId: 'calculus_ftc',
    researchPrompt: '请从高阶链式法则出发，详细对比前向模式自动微分与反向模式自动微分（Backpropagation）的计算图复杂度，说明为何深度学习面对百万参数单标量损失函数必然选择反向传播。',
    mapPos: { x: 130, y: 200 }
  },
  {
    id: 'ana-vector',
    pillarId: 'analysis',
    level: 2,
    code: 'ANA-02',
    title: '多元微积分、散度旋度与 Stokes 统一公式',
    subtitle: 'Multivariable Calculus, Div/Curl & Generalized Stokes Theorem',
    tagline: '流形内部的总变化等于边界上的净通量——一式统领电磁场与流体力学',
    formulaLatex: '\\int_{\\Omega} \\mathrm{d}\\omega = \\int_{\\partial \\Omega} \\omega',
    keyEquations: [
      { label: '高斯散度定理', latex: '\\iiint_{V} (\\nabla \\cdot \\mathbf{F})\\,\\mathrm{d}V = \\iint_{\\partial V} \\mathbf{F} \\cdot \\mathrm{d}\\mathbf{S}' },
      { label: '经典斯托克斯旋度定理', latex: '\\iint_{\\Sigma} (\\nabla \\times \\mathbf{F}) \\cdot \\mathrm{d}\\mathbf{S} = \\oint_{\\partial \\Sigma} \\mathbf{F} \\cdot \\mathrm{d}\\mathbf{r}' },
      { label: '梯度最速上升性质', latex: 'D_{\\mathbf{u}} f(\\mathbf{x}) = \\nabla f(\\mathbf{x}) \\cdot \\mathbf{u}' }
    ],
    intuition: '把一片水域想象成向量场：散度 $\\nabla\\cdot\\mathbf{F}$ 测量某点是往外冒水的「泉眼」还是吸水的「漏斗」；旋度 $\\nabla\\times\\mathbf{F}$ 则像把一只小水车丢进流场，看它绕轴旋转得多猛烈。高斯定理和斯托克斯定理表达了同一个朴素直觉：不管内部小涡旋或小泉眼如何相互抵消，相邻微元共用边界的通量全都会一正一负抵消殆尽，最终只剩下最外层大边界上的净流出量！',
    theoremSkeleton: [
      {
        name: '高斯散度定理（Divergence Theorem）',
        statement: '光滑向量场 $\\mathbf{F}$ 在闭区域 $V$ 内的散度体积分，等于它穿过闭边界曲面 $\\partial V$ 向外的总通量。',
        proofIdea: '将区域沿三个坐标轴分别化为简单区域，在每个分量方向套用一维微积分基本定理再求和。'
      },
      {
        name: '隐函数定理与反函数定理',
        statement: '若映射 $F:\\mathbb{R}^n\\to\\mathbb{R}^n$ 在点 $\\mathbf{x}_0$ 处的雅可比矩阵 $\\det J_F(\\mathbf{x}_0) \\neq 0$，则 $F$ 在局部存在光滑逆映射。',
        proofIdea: '将方程 $F(\\mathbf{x})=\\mathbf{y}$ 改写为以 $J_F(\\mathbf{x}_0)^{-1}$ 预处理的压缩不动点算子，套用巴拿赫压缩映射原理。'
      },
      {
        name: '广义斯托克斯定理',
        statement: '对定向紧致光滑流形 $\\Omega$ 与任意光滑微分形式 $\\omega$，均有 $\\int_\\Omega \\mathrm{d}\\omega = \\int_{\\partial\\Omega} \\omega$。',
        proofIdea: '借助单位分解将积分局部化到上半欧氏空间 $\\mathbb{H}^n$ 的坐标卡上，在坐标卡内直接由一维牛顿-莱布尼茨公式验证。'
      }
    ],
    prerequisites: ['ana-calculus', 'alg-linalg'],
    nextTopics: ['ana-complex', 'geo-riemann', 'dyn-pde', 'opt-convex', 'opt-variational'],
    milestoneIds: ['his-newton-leibniz', 'his-gauss'],
    caseIds: ['case-fem-aircraft', 'case-backprop-lora'],
    labId: 'ct_radon',
    researchPrompt: '请利用广义斯托克斯公式与外微分形式，推导麦克斯韦方程组从积分守恒律到微分形式的统一写法，并探讨离散外微积分（Discrete Exterior Calculus）如何在网格仿真中严格保持散度/旋度守恒。',
    mapPos: { x: 355, y: 200 }
  },
  {
    id: 'ana-complex',
    pillarId: 'analysis',
    level: 3,
    code: 'ANA-03',
    title: '复分析、解析函数与留数定理',
    subtitle: 'Complex Analysis, Holomorphic Functions & Residue Theorem',
    tagline: '复可微一次即无穷次光滑，绕奇点一圈的围道积分只需数清内部的「奇点残渣」',
    formulaLatex: '\\oint_{\\gamma} f(z)\\,\\mathrm{d}z = 2\\pi i \\sum_{k} \\operatorname{Res}(f, z_k)',
    keyEquations: [
      { label: '柯西-黎曼方程', latex: '\\frac{\\partial u}{\\partial x} = \\frac{\\partial v}{\\partial y}, \\qquad \\frac{\\partial u}{\\partial y} = -\\frac{\\partial v}{\\partial x}' },
      { label: '柯西积分公式', latex: 'f(z_0) = \\frac{1}{2\\pi i} \\oint_{\\gamma} \\frac{f(z)}{z - z_0}\\,\\mathrm{d}z' },
      { label: '欧拉复指数恒等式', latex: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta' }
    ],
    intuition: '实数轴上趋近一点只有左右两个方向，而复平面上可以从 $360^\\circ$ 任意螺旋路径逼近。要求所有方向导数完全一致，给函数套上了极强的几何刚性：它在局部只能做「保角缩放加旋转」，且一旦可微一次就自动无穷次可微！更不可思议的是，解析函数的内部值完全被它的边界值锁死；计算棘手的实轴无穷积分时，只需把路径撑进复平面绕开极点，把奇点处的留数相加便瞬间出答案。',
    theoremSkeleton: [
      {
        name: '柯西积分定理与积分公式',
        statement: '若 $f$ 在单连通区域 $D$ 内解析，则沿任意闭曲线的积分为 $0$；且内部任意点的值由边界围道积分唯一决定。',
        proofIdea: '结合柯西-黎曼方程与格林公式证明围道积分为零；对 $\\frac{f(z)}{z-z_0}$ 挖去小圆盘令半径趋零即得积分公式。'
      },
      {
        name: '刘维尔定理与代数基本定理',
        statement: '复平面上有界整函数必为常数；由此推得任意非常数复系数多项式至少有一个复根。',
        proofIdea: '对大圆盘套用柯西导数估计 $|f\'(z_0)|\\le M/R \\to 0$ 证得常数；若多项式 $P(z)$ 无零点则 $1/P(z)$ 为有界整函数，矛盾。'
      },
      {
        name: '留数定理（Residue Theorem）',
        statement: '若 $f$ 在简单闭曲线 $\\gamma$ 内部除有限个孤立奇点 $z_k$ 外均解析，则 $\\oint_\\gamma f(z)\\,\\mathrm{d}z = 2\\pi i \\sum \\operatorname{Res}(f,z_k)$。',
        proofIdea: '用同伦变形将大围道缩紧为围绕各奇点的小圆圈之和，在每个小圆上展开洛朗级数，唯独 $(z-z_k)^{-1}$ 项积分贡献 $2\\pi i a_{-1}$。'
      }
    ],
    prerequisites: ['ana-vector'],
    nextTopics: ['ana-functional'],
    milestoneIds: ['his-euler', 'his-gauss', 'his-riemann'],
    caseIds: ['case-fft-5g', 'case-ct-radon'],
    labId: 'complex_residue',
    researchPrompt: '请说明复平面上的共形映射（保角变换，如 Joukowsky 变换）如何用于机翼绕流气动设计，以及解析延拓和留数定理如何通过拉普拉斯逆变换判断控制系统的极点稳定性。',
    mapPos: { x: 610, y: 200 }
  },
  {
    id: 'ana-functional',
    pillarId: 'analysis',
    level: 4,
    code: 'ANA-04',
    title: '泛函分析、巴拿赫与希尔伯特空间',
    subtitle: 'Functional Analysis, Banach & Hilbert Spaces',
    tagline: '把函数当成无穷维空间里的向量，以正交投影与算子谱统一量子力学与机器学习',
    formulaLatex: '\\langle f, g \\rangle = \\int_{\\Omega} f(x)\\overline{g(x)}\\,\\mathrm{d}\\mu(x), \\qquad \\|f\\|_2 = \\sqrt{\\langle f, f \\rangle}',
    keyEquations: [
      { label: '帕塞瓦尔能量恒等式', latex: '\\|f\\|_2^2 = \\sum_{n=1}^{\\infty} |\\langle f, e_n \\rangle|^2' },
      { label: '里斯表示定理', latex: '\\forall \\ell \\in \\mathcal{H}^* ,\\quad \\exists!\\, y \\in \\mathcal{H}:\\; \\ell(x) = \\langle x, y \\rangle' },
      { label: '再生核希尔伯特空间（RKHS）', latex: 'f(x) = \\langle f, K(\\cdot, x) \\rangle_{\\mathcal{H}}' }
    ],
    intuition: '如果把一条连续曲线在无穷多个点上的取值排成一列，一个函数就成了一根「无穷维向量」。在完备内积空间（希尔伯特空间）里，我们重新找回了欧氏几何的温暖直觉：两个函数可以算夹角和垂直，勾股定理化身帕塞瓦尔能量守恒，解偏微分方程或拟合机器学习核函数本质上都是把目标函数「垂直投影」到某个闭子空间上寻找最短距离。',
    theoremSkeleton: [
      {
        name: '希尔伯特投影定理与里斯表示定理',
        statement: '希尔伯特空间 $\\mathcal{H}$ 中任意元素到闭凸子集有唯一最近点；且每个连续线性泛函都唯一对应与某固定向量的内积。',
        proofIdea: '利用平行四边形法则证明极小化序列是柯西列，借助空间完备性得到唯一投影；对 $\\ker(\\ell)^\\perp$ 取单位向量即构造出里斯表示元。'
      },
      {
        name: '巴拿赫压缩映射不动点定理',
        statement: '完备度量空间上的压缩映射 $d(Tx,Ty) \\le q\\, d(x,y)\\,(q<1)$ 必有唯一不动点，且迭代序列几何收敛。',
        proofIdea: '由几何级数控制相邻迭代间距证明 $\\{T^n x_0\\}$ 为柯西列，利用完备性取极限并由连续性验证 $Tx^*=x^*$。'
      },
      {
        name: '紧自伴算子谱定理',
        statement: '希尔伯特空间上的紧自伴算子存在由特征函数组成的标准正交基，且非零特征值至多可数并趋于零。',
        proofIdea: '通过瑞利商在单位球面上取得极大值构造主特征函数，随后限制在正交补子空间反复迭代直至范数归零。'
      }
    ],
    prerequisites: ['alg-linalg', 'ana-complex', 'dyn-fourier'],
    nextTopics: [],
    milestoneIds: ['his-cantor-hilbert', 'his-fourier'],
    caseIds: ['case-fem-aircraft', 'case-ct-radon'],
    labId: 'hilbert_projection',
    researchPrompt: '请从再生核希尔伯特空间（RKHS）与神经正切核（NTK）的视角，解释为何无限宽神经网络的梯度下降等价于函数空间中的核岭回归，以及泛函分析如何为 PDE 弱解（Lax-Milgram 定理）提供存在唯一性保证。',
    mapPos: { x: 860, y: 200 }
  },

  // ==================== 4. GEOMETRY ====================
  {
    id: 'geo-noneuclid',
    pillarId: 'geometry',
    level: 1,
    code: 'GEO-01',
    title: '欧氏公理与双曲/球面非欧几何',
    subtitle: 'Euclidean Axioms & Hyperbolic / Spherical Geometry',
    tagline: '松开第五平行公设的一颗铆钉，三角形内角和不再锁定 180°，人类视野骤然跃出平直空间',
    formulaLatex: '\\alpha + \\beta + \\gamma - \\pi = K \\cdot \\mathrm{Area}(\\triangle)',
    keyEquations: [
      { label: '球面余弦定理 (K > 0)', latex: '\\cos c = \\cos a\\cos b + \\sin a\\sin b\\cos C' },
      { label: '双曲余弦定理 (K < 0)', latex: '\\cosh c = \\cosh a\\cosh b - \\sinh a\\sinh b\\cos C' },
      { label: '庞加莱圆盘双曲度量', latex: '\\mathrm{d}s^2 = \\frac{4(\\mathrm{d}x^2 + \\mathrm{d}y^2)}{(1 - x^2 - y^2)^2}' }
    ],
    intuition: '在平坦桌面上，过直线外一点只能画一条平行线，三角形内角和死死等于 $180^\\circ$。可一旦你站在地球仪表面，两条「垂直赤道的经线」竟在北极相交，三角形内角和总是大于 $180^\\circ$；而在马鞍形的双曲空间里，空间向外呈指数级爆炸扩张，过直线外一点能画出无穷多条永不相交的「平行线」，三角形变得瘦削、内角和小于 $180^\\circ$——这也正是双曲空间天生擅长无损嵌入庞大树状知识图谱的几何秘诀。',
    theoremSkeleton: [
      {
        name: '高斯-博内局部三角形定理（Girard–Gauss）',
        statement: '常曲率 $K$ 曲面上的测地三角形，其内角和与 $\\pi$ 的差值精确等于曲率 $K$ 乘以三角形面积。',
        proofIdea: '在球面上利用三条大圆切出的月牙（二角形）面积与球总面积的容斥关系直接算出 $\\alpha+\\beta+\\gamma-\\pi = \\mathrm{Area}/R^2$。'
      },
      {
        name: '第五公设的相对独立性（庞加莱圆盘模型）',
        statement: '若欧氏几何无矛盾，则双曲几何同样无矛盾，故平行公设不可能由欧氏前四条公设推出。',
        proofIdea: '在欧氏单位圆盘内部将与边界正交的圆弧定义为「直线」，验证它满足前四条公设却违背唯一平行公设。'
      },
      {
        name: '双曲空间指数体积增长律',
        statement: '半径为 $r$ 的二维双曲圆盘周长为 $2\\pi\\sinh r$，面积为 $2\\pi(\\cosh r - 1)$，随半径呈指数扩张。',
        proofIdea: '对庞加莱圆盘径向度量积分计算测地半径 $r = \\ln\\frac{1+\\rho}{1-\\rho}$，代入极坐标弧长与面积元即得。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['geo-topology', 'geo-riemann'],
    milestoneIds: ['his-euclid', 'his-gauss', 'his-riemann'],
    caseIds: ['case-riemann-gps'],
    labId: 'noneuclid_poincare',
    researchPrompt: '请解释双曲几何的指数空间容量为何让「庞加莱嵌入（Poincaré Embeddings）」在仅用极低维度时就能比欧氏空间更保真地表示层级知识图谱与复杂网络，并推导双曲空间中的黎曼梯度更新。',
    mapPos: { x: 140, y: 265 }
  },
  {
    id: 'geo-topology',
    pillarId: 'geometry',
    level: 3,
    code: 'GEO-03',
    title: '点集拓扑、同伦群与欧拉示性数',
    subtitle: 'Point-Set Topology, Homotopy & Euler Characteristic',
    tagline: '扔掉尺子与量角器，在橡皮泥般的连续形变中提炼永不磨灭的「洞与连通」基因',
    formulaLatex: '\\chi(M) = V - E + F = 2 - 2g',
    keyEquations: [
      { label: '连续映射开集定义', latex: 'f \\text{ 连续} \\iff \\forall U \\text{ 开集},\\; f^{-1}(U) \\text{ 为开集}' },
      { label: '布劳威尔不动点定理', latex: '\\forall f \\in C(D^n, D^n),\\quad \\exists x^* \\in D^n:\\; f(x^*) = x^*' },
      { label: '基本群同伦不变性', latex: 'X \\simeq Y \\implies \\pi_1(X, x_0) \\cong \\pi_1(Y, y_0)' }
    ],
    intuition: '拓扑学是一门「不带尺子的几何学」。只要不撕裂也不粘连，你可以把橡皮泥捏成的咖啡杯慢慢揉成一只甜甜圈，因为两者都恰好有 $1$ 个贯穿孔洞（亏格 $g=1$），但无论怎么揉都不可能变成没有洞的实心球。欧拉示性数 $V-E+F$ 揭示了一个神奇的守恒律：无论你怎么给球面划分三角网格，顶点数减棱数加面数永远死死等于 $2$——局部的细碎几何变化完全撼动不了全局拓扑基因。',
    theoremSkeleton: [
      {
        name: '欧拉多面体公式与曲面分类',
        statement: '任意可定向紧致无边连通曲面在同胚意义下由其亏格 $g$（洞的个数）唯一决定，且欧拉示性数 $\\chi = 2 - 2g$。',
        proofIdea: '对三角剖分不断进行边收缩或拆去面，验证每步保持 $V-E+F$ 不变，最后归结为标准 $4g$ 边形贴合模型。'
      },
      {
        name: '布劳威尔不动点定理（Brouwer）',
        statement: '闭圆盘 $D^n$ 到自身的任意连续映射必存在至少一个不动点 $f(x^*)=x^*$。',
        proofIdea: '若无不动点，可沿 $f(x)$ 到 $x$ 的射线构造从 $D^n$ 到边界球面 $S^{n-1}$ 的连续收缩映射，这与基本群/同调群 $\\pi_1(D^2)=0 \\neq \\mathbb{Z}=\\pi_1(S^1)$ 矛盾。'
      },
      {
        name: '海涅-博雷尔紧致性定理',
        statement: '欧氏空间 $\\mathbb{R}^n$ 的子集是紧致的（任意开覆盖有有限子覆盖），当且仅当它有界且闭。',
        proofIdea: '对闭立方体用二分法反证有限子覆盖存在性，再将任意有界闭集嵌入大闭立方体中传递紧致性。'
      }
    ],
    prerequisites: ['geo-noneuclid', 'ana-calculus'],
    nextTopics: ['geo-tda'],
    milestoneIds: ['his-euler', 'his-riemann', 'his-nash'],
    caseIds: ['case-tda-protein', 'case-vcg-auction'],
    labId: 'topology_euler',
    researchPrompt: '请剖析布劳威尔与角谷不动点定理如何成为证明纳什均衡存在性的核心拓扑引擎，并举例说明拓扑绝缘体中的「陈数（Chern Number）」如何保护量子输运免受材料杂质干扰。',
    mapPos: { x: 420, y: 265 }
  },
  {
    id: 'geo-riemann',
    pillarId: 'geometry',
    level: 3,
    code: 'GEO-02',
    title: '微分几何、联络与黎曼曲率张量',
    subtitle: 'Differential Geometry, Connections & Riemannian Curvature',
    tagline: '无需跳出宇宙，仅靠蚂蚁在曲面内部的局部测距就能称量出空间的弯曲与引力',
    formulaLatex: 'R_{\\mu\\nu} - \\frac{1}{2} R g_{\\mu\\nu} = \\frac{8\\pi G}{c^4} T_{\\mu\\nu}',
    keyEquations: [
      { label: '黎曼度规线元', latex: '\\mathrm{d}s^2 = g_{ij}(x)\\,\\mathrm{d}x^i \\mathrm{d}x^j' },
      { label: '测地线微分方程', latex: '\\frac{\\mathrm{d}^2 x^k}{\\mathrm{d}t^2} + \\Gamma^{k}_{ij} \\frac{\\mathrm{d}x^i}{\\mathrm{d}t}\\frac{\\mathrm{d}x^j}{\\mathrm{d}t} = 0' },
      { label: '高斯-博内全局定理', latex: '\\iint_{M} K\\,\\mathrm{d}A = 2\\pi \\chi(M)' }
    ],
    intuition: '高斯的「绝妙定理」揭示了一件颠覆直觉的事实：把一张白纸卷成圆柱，虽然在我们三维眼里它弯了，但生活在纸面上的二维蚂蚁量出的三角形内角和仍是 $180^\\circ$，因为纸没有被拉伸——圆柱的内蕴曲率为零；相反，你永远无法把橘子皮不撕裂地压平在桌上。黎曼把这一思想推向任意维流形：只需规定每一点的内积尺子 $g_{ij}$，就能用平行移动绕一小圈后的偏转角度（曲率张量）测出宇宙的弯曲，而爱因斯坦正是用它把万有引力改写成了时空几何。',
    theoremSkeleton: [
      {
        name: '高斯绝妙定理（Theorema Egregium）',
        statement: '曲面的高斯曲率 $K = \\kappa_1 \\kappa_2$ 仅依赖于第一基本形式 $g_{ij}$ 及其偏导数，在局部等距形变下严格不变。',
        proofIdea: '利用高斯-科达齐方程将主曲率乘积完全表示为度规分量 $E,F,G$ 及其一二阶偏导的显式代数式（Brioschi 公式）。'
      },
      {
        name: '黎曼几何基本定理（Levi-Civita 联络）',
        statement: '每个黎曼流形 $(M,g)$ 上存在唯一的无挠且与度规相容的仿射联络 $\\nabla$。',
        proofIdea: '由度规相容与无挠条件写出三个循环置换等式，两加一减即可唯一解出克里斯托费尔符号 $\\Gamma^k_{ij}$ 的 Koszul 显式公式。'
      },
      {
        name: '高斯-博内定理（Gauss–Bonnet）',
        statement: '闭定向光滑曲面上高斯曲率的总积分等于 $2\\pi\\chi(M)$，将局部弯曲与全局拓扑紧紧焊接在一起。',
        proofIdea: '将曲面剖分为足够细小的测地三角形，在每个三角形上累加局部角盈定理，内部边与顶点角恰好抵消出 $2\\pi(V-E+F)$。'
      }
    ],
    prerequisites: ['geo-noneuclid', 'ana-vector'],
    nextTopics: ['alg-tensor'],
    milestoneIds: ['his-gauss', 'his-riemann'],
    caseIds: ['case-riemann-gps'],
    labId: 'riemann_gps',
    researchPrompt: '请结合黎曼度规 $g_{\\mu\\nu}$ 与史瓦西解，定量推导 GPS 卫星同时承受的狭义相对论速度时间膨胀与广义相对论引力时间膨胀，并说明若不做每天约 $38\\,\\mu\\text{s}$ 的相对论校正会导致怎样的定位灾难。',
    mapPos: { x: 655, y: 265 }
  },
  {
    id: 'geo-tda',
    pillarId: 'geometry',
    level: 4,
    code: 'GEO-04',
    title: '代数拓扑、持续同调与拓扑数据分析',
    subtitle: 'Algebraic Topology, Persistent Homology & TDA',
    tagline: '在多尺度噪点云中扫描拓扑洞的生灭条形码，穿透高维数据的形状本质',
    formulaLatex: 'H_k(X) = \\ker(\\partial_k) / \\operatorname{Im}(\\partial_{k+1}), \\qquad \\partial_{k} \\circ \\partial_{k+1} = 0',
    keyEquations: [
      { label: '贝蒂数与欧拉示性数', latex: '\\beta_k = \\operatorname{rank}(H_k(X)), \\qquad \\chi(X) = \\sum_{k\\ge 0} (-1)^k \\beta_k' },
      { label: 'Vietoris-Rips 多尺度滤流', latex: 'K_{\\varepsilon_1} \\subseteq K_{\\varepsilon_2} \\subseteq \\dots \\subseteq K_{\\varepsilon_m}' },
      { label: '持续图瓶颈稳定性定理', latex: 'd_B(\\operatorname{Dgm}(f), \\operatorname{Dgm}(g)) \\le \\|f - g\\|_{\\infty}' }
    ],
    intuition: '真实科研数据往往是散落在高维空间里充满噪声的离散点云，你如何判断它底层藏着一个圆环、空腔还是两条分叉轨道？持续同调的做法既优雅又直观：以每个数据点为圆心同时吹大半径 $\\varepsilon$ 的气球，气球相交就连线成面，随着 $\\varepsilon$ 从零慢慢增大，各种连通块（$H_0$）、环洞（$H_1$）和空腔（$H_2$）不断诞生又闭合。那些转瞬即逝的短寿命条形码是随机噪声，而横跨大尺度的长寿条形码正是数据真正的拓扑骨架！',
    theoremSkeleton: [
      {
        name: '边界的边界为零（链复形公理）',
        statement: '任意 $k$-单纯形的边界算子满足 $\\partial_{k-1} \\circ \\partial_k = 0$，从而每个边界都是闭链，允许定义同调商群 $H_k = Z_k / B_k$。',
        proofIdea: '展开 $\\partial_{k-1}(\\partial_k [v_0,\\dots,v_k])$，每对删除索引 $(i,j)$ 恰好以相反符号出现两次并两两抵消。'
      },
      {
        name: '持续同调结构分解定理',
        statement: '域系数上的有限持久模可唯一分解为区间模的直和，精确对应持续条形码中的诞生-消亡对 $(b_i, d_i)$。',
        proofIdea: '将滤流同调群视为单变量多项式主理想整环 $\\mathbb{F}[t]$ 上的有限生成分次模，套用 PID 模结构定理即得唯一区间分解。'
      },
      {
        name: 'Cohen-Steiner 稳定性定理',
        statement: '输入点云或标量函数受到小扰动时，其持续图的瓶颈距离严格受限于输入扰动的无穷范数。',
        proofIdea: '利用交错距离（Interleaving Distance）在滤流同调层级建立代数组合匹配，将函数扰动转化为持久图点对的匹配上界。'
      }
    ],
    prerequisites: ['geo-topology', 'alg-linalg'],
    nextTopics: [],
    milestoneIds: ['his-cantor-hilbert', 'his-compressed-lean'],
    caseIds: ['case-tda-protein'],
    labId: 'tda_rips',
    researchPrompt: '请阐述持续同调（Persistent Homology）如何将蛋白质三维原子坐标转化为抗旋转、抗平移的「持久条形码特征」，用于预测药物-靶点结合亲和力或病毒突变逃逸能力，并给出关键计算步骤。',
    mapPos: { x: 895, y: 265 }
  },

  // ==================== 5. DYNAMICS ====================
  {
    id: 'dyn-ode',
    pillarId: 'dynamics',
    level: 2,
    code: 'DYN-01',
    title: '常微分方程、相平面与李雅普诺夫稳定性',
    subtitle: 'ODEs, Phase Portraits & Lyapunov Stability',
    tagline: '不求显式解析解，单凭相空间流线与能量函数即可断定系统的宿命与稳态',
    formulaLatex: '\\dot{\\mathbf{x}} = \\mathbf{f}(\\mathbf{x}), \\qquad \\dot{V}(\\mathbf{x}) = \\nabla V(\\mathbf{x}) \\cdot \\mathbf{f}(\\mathbf{x}) \\le 0',
    keyEquations: [
      { label: '线性系统矩阵指数解', latex: '\\mathbf{x}(t) = e^{At}\\mathbf{x}(0)' },
      { label: 'SIR 传染病动力学方程', latex: '\\dot{S} = -\\beta SI,\\quad \\dot{I} = \\beta SI - \\gamma I,\\quad \\dot{R} = \\gamma I' },
      { label: '平衡点线性化雅可比判据', latex: '\\operatorname{Re}(\\lambda_i(J_{\\mathbf{f}}(\\mathbf{x}^*))) < 0 \\implies \\text{局部渐近稳定}' }
    ],
    intuition: '常微分方程就像给相空间里每个点插上一支箭头，指明系统下一微秒将奔向何方。大多数真实非线性方程（如生态竞争、传染病爆发或航天器姿态）根本写不出初等解析解，但李雅普诺夫给出了一招绝杀：想象在平衡点周围挖出一口「广义能量碗」$V(\\mathbf{x})$，如果你能证明系统无论走在哪里，它的「高度」$V$ 都在持续下降（$\\dot{V} < 0$），那么根本不必解方程，就能铁板钉钉保证小球最终必然滑落碗底静止！',
    theoremSkeleton: [
      {
        name: '皮卡-林德勒夫存在唯一性定理',
        statement: '若 $\\mathbf{f}(t,\\mathbf{x})$ 连续且关于 $\\mathbf{x}$ 满足局部 Lipschitz 条件，则初值问题存在唯一的局部解。',
        proofIdea: '将微分方程改写为积分算子 $(T\\mathbf{x})(t) = \\mathbf{x}_0 + \\int_{t_0}^t \\mathbf{f}(s,\\mathbf{x}(s))\\,\\mathrm{d}s$，在足够小时间区间上验证其为压缩映射。'
      },
      {
        name: '李雅普诺夫直接法稳定性定理',
        statement: '若在平衡点邻域存在正定函数 $V(\\mathbf{x})$ 使 $\\dot{V} \\le 0$，则平衡点稳定；若 $\\dot{V} < 0$，则渐近稳定。',
        proofIdea: '利用 $V$ 的水平集构造任意小球内部的陷阱不变域，由 $\\dot{V}$ 严格负定保证轨线无法逃逸且能量单调趋于零。'
      },
      {
        name: '哈特曼-格罗布曼线性化定理',
        statement: '在双曲平衡点（雅可比矩阵无零实部特征值）邻域内，非线性相图与线性化系统 $\\dot{\\mathbf{y}}=J\\mathbf{y}$ 拓扑共轭。',
        proofIdea: '分解稳定与不稳定不变流形，通过压缩映射构造保持轨线时间参数的局部同胚变换。'
      }
    ],
    prerequisites: ['ana-calculus', 'alg-linalg'],
    nextTopics: ['dyn-pde', 'dyn-chaos', 'prb-stochastic', 'opt-variational'],
    milestoneIds: ['his-newton-leibniz', 'his-euler'],
    caseIds: ['case-sir-epidemic', 'case-kalman-apollo'],
    labId: 'sir_epidemic',
    researchPrompt: '请基于李雅普诺夫稳定性理论与 SIR 传染病相平面分析，推导基本再生数 $R_0 = \\beta S_0 / \\gamma$ 如何决定无病平衡点的稳定性阈值，并探讨如何构造控制李雅普诺夫函数（CLF）设计无人机抗风稳定控制器。',
    mapPos: { x: 280, y: 330 }
  },
  {
    id: 'dyn-fourier',
    pillarId: 'dynamics',
    level: 2,
    code: 'DYN-02',
    title: '傅里叶变换、频域对偶与小波多尺度分析',
    subtitle: 'Fourier Transform, Frequency Duality & Wavelets',
    tagline: '将复杂波形拆解为纯粹正弦谐波之和，让微积分卷积在频域瞬间化为小学乘法',
    formulaLatex: '\\hat{f}(\\xi) = \\int_{-\\infty}^{\\infty} f(t) e^{-2\\pi i \\xi t}\\,\\mathrm{d}t',
    keyEquations: [
      { label: '卷积-乘积对偶定理', latex: '\\mathcal{F}\\{f * g\\}(\\xi) = \\hat{f}(\\xi)\\cdot \\hat{g}(\\xi)' },
      { label: '奈奎斯特-香农采样定理', latex: 'f_s > 2 B \\implies f(t) = \\sum_{n=-\\infty}^{\\infty} f(nT)\\operatorname{sinc}\\!\\left(\\frac{t - nT}{T}\\right)' },
      { label: '海森堡时频不确定性原理', latex: '\\Delta t \\cdot \\Delta \\xi \\ge \\frac{1}{4\\pi}' }
    ],
    intuition: '把一段交响乐波形想象成一杯混合果汁，傅里叶变换就是一台超级分子离心机，它把混在一起的复杂声波精准拆回「低音提琴占多少、小提琴占多少、长笛占多少」的频谱配方。更神奇的是时间与频率的镜像对偶：时域里痛苦的微分运算到了频域只是乘以 $i\\omega$，耗时的卷积滤波变成了逐点相乘；而当信号出现突发尖峰时，小波变换用「可伸缩的短波窗」兼顾时间与频率定位，弥补了经典傅里叶全局平均的短板。',
    theoremSkeleton: [
      {
        name: '普朗歇尔（Plancherel）等距定理',
        statement: '傅里叶变换可唯一延拓为 $L^2(\\mathbb{R})$ 上的酉算子，信号在时域与频域的总能量严格相等：$\\|f\\|_2 = \\|\\hat{f}\\|_2$。',
        proofIdea: '先在急降速函数空间 $\\mathcal{S}(\\mathbb{R})$ 中用高斯核技巧验证反演公式与内积守恒，再利用稠密性延拓至整个 $L^2$。'
      },
      {
        name: 'Cooley–Tukey 快速傅里叶变换（FFT）分治原理',
        statement: '长度为 $N=2^m$ 的离散傅里叶变换可递归拆为偶奇子序列，将复杂度从 $O(N^2)$ 锐减至 $O(N\\log N)$。',
        proofIdea: '利用单位根的周期性与对称性 $\\omega_N^{k+N/2} = -\\omega_N^k$，将 $N$ 点求和拆为两个 $N/2$ 点 DFT 加蝶形线性合并。'
      },
      {
        name: '奈奎斯特-香农采样定理',
        statement: '最高频率严格小于 $B$ 的带限信号，可由频率 $f_s > 2B$ 的离散采样点通过 sinc 插值无损重构。',
        proofIdea: '离散采样等价于频谱周期延拓；当 $f_s > 2B$ 时各延拓副本互不混叠，乘以理想低通矩形窗即精确截回原频谱。'
      }
    ],
    prerequisites: ['ana-calculus', 'alg-linalg'],
    nextTopics: ['dyn-pde', 'ana-functional', 'opt-sparse'],
    milestoneIds: ['his-fourier', 'his-kalman-fft'],
    caseIds: ['case-fft-5g', 'case-ct-radon', 'case-eht-sparse'],
    labId: 'fourier_fft',
    researchPrompt: '请从傅里叶切片定理（Fourier Slice Theorem）出发，解释医院 CT 扫描如何通过拉东变换（Radon Transform）把多角度 X 射线投影转化为二维频域切片并重建人体断层图像，并对比小波变换在医学图像去噪中的优势。',
    mapPos: { x: 475, y: 330 }
  },
  {
    id: 'dyn-pde',
    pillarId: 'dynamics',
    level: 2,
    code: 'DYN-03',
    title: '三大经典偏微分方程与边值问题',
    subtitle: 'Canonical PDEs (Heat, Wave, Laplace) & Boundary Values',
    tagline: '扩散抹平棱角、波动传递信息、调和达成平衡——三大方程主宰宏观物理图景',
    formulaLatex: 'u_t = \\alpha \\Delta u, \\qquad u_{tt} = c^2 \\Delta u, \\qquad \\Delta u = 0',
    keyEquations: [
      { label: '一维热核基本解', latex: 'G(x,t) = \\frac{1}{\\sqrt{4\\pi \\alpha t}} \\exp\\!\\left(-\\frac{x^2}{4\\alpha t}\\right)' },
      { label: '达朗贝尔波动行波解', latex: 'u(x,t) = \\frac{1}{2}[\\phi(x+ct)+\\phi(x-ct)] + \\frac{1}{2c}\\int_{x-ct}^{x+ct}\\psi(s)\\,\\mathrm{d}s' },
      { label: '调和函数均值性质', latex: 'u(\\mathbf{x}_0) = \\frac{1}{|\\partial B_r|} \\int_{\\partial B_r(\\mathbf{x}_0)} u(\\mathbf{y})\\,\\mathrm{d}S' }
    ],
    intuition: '偏微分方程描述的是「空间各点彼此拉扯如何推动时间演化」。三类经典方程性格截然不同：热传导方程（抛物型）是彻底的和平主义者，瞬间把一切尖锐锯齿抹成光滑高斯钟形；波动方程（双曲型）是忠实的信使，保持波形尖峰以有限光速/声速沿特征锥向前传播；拉普拉斯方程（椭圆型）则像绷紧在铁丝框上的肥皂膜，内部每一点的高度恰好等于周围一圈的平均高度，绝不在内部凭空凸出极值。',
    theoremSkeleton: [
      {
        name: '拉普拉斯方程极值原理',
        statement: '有界连通区域上的非常数调和函数（$\\Delta u = 0$）必在区域边界 $\\partial\\Omega$ 上取得最大值与最小值。',
        proofIdea: '由球面均值性质，若内部某点取极大值则邻域球面上处处相等，利用连通性推出函数恒为常数。'
      },
      {
        name: '波动方程有限传播速度与能量守恒',
        statement: '无耗散波动方程的扰动仅影响依赖域内的时空点，且总能量 $E(t)=\\frac{1}{2}\\int (u_t^2 + c^2|\\nabla u|^2)\\,\\mathrm{d}x$ 恒定。',
        proofIdea: '对能量 $E(t)$ 求时间导数，代入方程并利用分部积分/散度定理消去边界项即得 $\\frac{\\mathrm{d}E}{\\mathrm{d}t}=0$。'
      },
      {
        name: '分离变量与本征函数展开法',
        statement: '在规则区域上，线性齐次 PDE 可分离时空变量 $u(x,t)=X(x)T(t)$，通过 Sturm–Liouville 本征函数系叠加匹配初边值。',
        proofIdea: '将空间算子化为自伴本征值问题，获得完备正交模态，再用傅里叶内积确定各模态初始振幅。'
      }
    ],
    prerequisites: ['ana-vector', 'dyn-ode', 'dyn-fourier'],
    nextTopics: ['opt-fem'],
    milestoneIds: ['his-fourier', 'his-newton-leibniz'],
    caseIds: ['case-fem-aircraft', 'case-itos-risk'],
    labId: 'pde_trio',
    researchPrompt: '请揭示扩散型生成式 AI（Diffusion Models）的前向加噪/反向去噪过程与抛物型 Fokker-Planck 偏微分方程及热传导方程之间的深层数学联系，并说明边界条件设计如何影响高维采样质量。',
    mapPos: { x: 650, y: 330 }
  },
  {
    id: 'dyn-chaos',
    pillarId: 'dynamics',
    level: 3,
    code: 'DYN-04',
    title: '非线性动力系统、分岔与混沌吸引子',
    subtitle: 'Nonlinear Dynamics, Bifurcations & Strange Attractors',
    tagline: '确定性方程也能孕育不可长期预测的蝴蝶效应，在有限相空间内无限折叠拉伸',
    formulaLatex: '\\lambda = \\lim_{t\\to\\infty} \\frac{1}{t} \\ln \\frac{\\|\\delta \\mathbf{x}(t)\\|}{\\|\\delta \\mathbf{x}(0)\\|} > 0',
    keyEquations: [
      { label: '洛伦兹大气对流系统', latex: '\\dot{x}=\\sigma(y-x),\\; \\dot{y}=x(\\rho-z)-y,\\; \\dot{z}=xy-\\beta z' },
      { label: 'Logistic 倍周期分岔映射', latex: 'x_{n+1} = r x_n (1 - x_n)' },
      { label: '费根鲍姆普适常数', latex: '\\delta = \\lim_{k\\to\\infty} \\frac{r_k - r_{k-1}}{r_{k+1} - r_k} \\approx 4.6692016' }
    ],
    intuition: '混沌绝不是随机掷骰子，而是完全确定性规则下的「揉面团效应」：先把相空间像拉面一样指数级拉长（正李雅普诺夫指数放大初始微小误差），再在有限盒子里反复对折压回，于是原本紧挨着的两粒芝麻几轮之后便散落天涯。虽然单条轨道的长期走势无法精确预报，但所有轨道最终都被吸进一只拥有分数维度的精致「奇异吸引子」蝴蝶双翼上，展现出惊人的统计稳定性与分岔普适律。',
    theoremSkeleton: [
      {
        name: '庞加莱-本迪克松定理（二维无混沌）',
        statement: '二维平面光滑自治微分方程的有界轨道，其长期归宿只能趋向平衡点或闭极限环，不可能出现混沌。',
        proofIdea: '平面上闭曲线由若尔当曲线定理把空间分成内外两半，轨道不得自交的拓扑约束锁死了折叠拉伸的可能。'
      },
      {
        name: '沙尔科夫斯基定理（周期三蕴含混沌）',
        statement: '若区间连续自映射存在周期为 $3$ 的点，则它必然同时拥有任意正整数周期的周期轨道。',
        proofIdea: '追踪区间像的覆盖关系图，利用中值定理构造任意长度的符号动力闭环与不动点。'
      },
      {
        name: '塔肯斯延迟嵌入定理（Takens）',
        statement: '仅观测混沌系统的单个标量时间序列 $s(t)$，通过延迟向量 $(s(t), s(t-\\tau), \\dots, s(t-(d-1)\\tau))$ 可在 $d > 2D$ 维中微分同胚重建原吸引子。',
        proofIdea: '应用惠特尼嵌入定理证明一般观测映射诱导的延迟坐标在吸引子流形上为浸入且单射。'
      }
    ],
    prerequisites: ['dyn-ode'],
    nextTopics: [],
    milestoneIds: ['his-newton-leibniz', 'his-kalman-fft'],
    caseIds: ['case-kalman-apollo', 'case-sir-epidemic'],
    labId: 'chaos_lorenz',
    researchPrompt: '请结合洛伦兹系统的最大李雅普诺夫指数 $\\lambda_{\\max}$ 说明中期数值天气预报为何存在约两周的可预报性上限，并解释集合卡尔曼滤波（EnKF）与数据同化如何对抗混沌误差增长。',
    mapPos: { x: 845, y: 330 }
  },

  // ==================== 6. PROBABILITY ====================
  {
    id: 'prb-bayes',
    pillarId: 'probability',
    level: 1,
    code: 'PRB-01',
    title: '概率公理体系与贝叶斯推断更新',
    subtitle: 'Kolmogorov Axioms & Bayesian Inference',
    tagline: '以测度公理为随机立法，让每一份新观测证据持续校准我们对世界的信念分布',
    formulaLatex: 'P(H \\mid E) = \\frac{P(E \\mid H)\\, P(H)}{\\sum_{k} P(E \\mid H_k)\\, P(H_k)}',
    keyEquations: [
      { label: '全概率分解公式', latex: 'P(E) = \\sum_{k} P(E \\mid H_k)\\, P(H_k)' },
      { label: '贝叶斯赔率更新形式', latex: '\\frac{P(H_1 \\mid E)}{P(H_2 \\mid E)} = \\frac{P(E \\mid H_1)}{P(E \\mid H_2)} \\cdot \\frac{P(H_1)}{P(H_2)}' },
      { label: '柯尔莫哥洛夫可数可加性', latex: 'P\\!\\left(\\bigsqcup_{n=1}^{\\infty} A_n\\right) = \\sum_{n=1}^{\\infty} P(A_n)' }
    ],
    intuition: '贝叶斯公式不是枯燥的分数倒腾，而是一台「科学认知升级引擎」。面对一种发病率仅万分之一的罕见病，即便试剂盒准确率高达 $99\\%$，检测呈阳性后真正患病的概率依然不到 $1\\%$——因为健康基数太庞大，假阳性人数淹没了真阳性。贝叶斯思维强迫我们把「原有底盘认知（先验）」与「新证据的鉴别力（似然比）」相乘，像雷达卡尔曼滤波一样，每收到一个含噪新读数就把不确定云团收窄一圈。',
    theoremSkeleton: [
      {
        name: '柯尔莫哥洛夫概率公理体系',
        statement: '概率空间 $(\\Omega, \\mathcal{F}, P)$ 由非负性、规范性 $P(\\Omega)=1$ 与两两互斥事件的可数可加性唯一奠定。',
        proofIdea: '将随机事件纳入测度论 $\\sigma$-代数框架，由此自然导出容斥原理、连续性与条件期望的严密存在性。'
      },
      {
        name: '贝叶斯后验更新定理',
        statement: '在正先验与已知似然模型下，给定数据 $E$ 的后验分布正比于先验与似然的乘积：$p(\\theta\\mid E) \\propto p(E\\mid\\theta)p(\\theta)$。',
        proofIdea: '利用联合概率的两种乘法分解 $P(H\\cap E)=P(H\\mid E)P(E)=P(E\\mid H)P(H)$ 并用全概率公式归一化分母。'
      },
      {
        name: '共轭先验闭式更新性质',
        statement: '当先验与似然属于同一指数族共轭对（如 Beta-Binomial 或 Gaussian-Gaussian）时，后验保持同族解析形式。',
        proofIdea: '将指数族充分统计量直接相加即可完成超参数更新，无需高维数值积分归一化。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['prb-clt', 'prb-info', 'dsc-comb', 'dsc-game'],
    milestoneIds: ['his-gauss', 'his-shannon', 'his-kalman-fft'],
    caseIds: ['case-kalman-apollo', 'case-sir-epidemic'],
    labId: 'kalman_filter',
    researchPrompt: '请推导卡尔曼滤波的「预测-更新」两步递推如何本质上是高斯线性动态系统中的精确递归贝叶斯推断，并解释当观测噪声协方差 $R$ 与过程噪声 $Q$ 变化时卡尔曼增益如何自动权衡模型与传感器。',
    mapPos: { x: 125, y: 395 }
  },
  {
    id: 'prb-clt',
    pillarId: 'probability',
    level: 2,
    code: 'PRB-02',
    title: '大数定律、中心极限定理与统计检验',
    subtitle: 'Law of Large Numbers, CLT & Hypothesis Testing',
    tagline: '无数微小独立随机扰动汇聚之时，无论个体多么怪异，集体总会自动坍缩为高斯钟形曲线',
    formulaLatex: '\\frac{\\bar{X}_n - \\mu}{\\sigma / \\sqrt{n}} \\xrightarrow{d} \\mathcal{N}(0, 1)',
    keyEquations: [
      { label: '切比雪夫尾概率界', latex: 'P(|X - \\mu| \\ge k\\sigma) \\le \\frac{1}{k^2}' },
      { label: '霍夫丁指数集中不等式', latex: 'P(|\\bar{X}_n - \\mu| \\ge \\varepsilon) \\le 2\\exp\\!\\left(-\\frac{2n\\varepsilon^2}{(b-a)^2}\\right)' },
      { label: '最大似然与费雪信息界', latex: '\\operatorname{Var}(\\hat{\\theta}) \\ge \\frac{1}{I(\\theta)} = \\left(-\\mathbb{E}\\left[\\frac{\\partial^2 \\ln p}{\\partial\\theta^2}\\right]\\right)^{-1}' }
    ],
    intuition: '单个分子的撞击毫无规律，单次投掷硬币结果无法预知，但只要把成千上万个独立微小随机项叠加起来，极端偏差相互抵消的概率会压倒性胜出。大数定律保证样本均值随样本量增加牢牢钉死在真实期望上；中心极限定理更进一步揭示：均值误差缩小的标准速率是 $1/\\sqrt{n}$，且涨落形状总会被一只无形的吸引子塑造成高斯钟形——这就是为什么从人类身高、仪器的测量误差到民意抽样误差全都被正态分布统领。',
    theoremSkeleton: [
      {
        name: '弱大数定律（Chebyshev / Khinchin）',
        statement: '独立同分布且具期望 $\\mu$ 的随机变量，其样本均值 $\\bar{X}_n$ 依概率收敛至 $\\mu$。',
        proofIdea: '在有限方差下直接对 $\\bar{X}_n$ 套用切比雪夫不等式，得偏差概率上界 $\\sigma^2/(n\\varepsilon^2) \\to 0$。'
      },
      {
        name: '林德伯格-莱维中心极限定理',
        statement: '若 $X_i$ 独立同分布且均值 $\\mu$、方差 $\\sigma^2 \\in (0,\\infty)$，则标准化和的分布弱收敛于标准正态分布。',
        proofIdea: '取特征函数 $\\varphi_n(t) = [\\varphi_Z(t/\\sqrt{n})]^n$，在原点二阶泰勒展开得 $(1 - t^2/(2n) + o(1/n))^n \\to e^{-t^2/2}$。'
      },
      {
        name: 'Neyman–Pearson 检验最优引理',
        statement: '在固定第一类错误率 $\\alpha$ 下，似然比检验 $\\Lambda(x) = L_1(x)/L_0(x) > c$ 达到最大统计检验功效。',
        proofIdea: '将检验功效最大化表述为带测度约束的线性泛函极值问题，用拉格朗日乘子直接比较任意其他检验域的积分差。'
      }
    ],
    prerequisites: ['prb-bayes', 'ana-calculus'],
    nextTopics: ['prb-info', 'prb-stochastic'],
    milestoneIds: ['his-gauss', 'his-cantor-hilbert'],
    caseIds: ['case-itos-risk', 'case-kalman-apollo'],
    labId: 'clt_galton',
    researchPrompt: '请剖析经典中心极限定理在重尾分布（如金融极端崩盘、柯西分布或幂律网络）下为何会失效，并解释 Hoeffding / Bernstein 集中不等式如何支撑统计学习理论中的样本复杂度与泛化误差界。',
    mapPos: { x: 365, y: 395 }
  },
  {
    id: 'prb-info',
    pillarId: 'probability',
    level: 3,
    code: 'PRB-04',
    title: '香农熵、互信息、KL 散度与信道容量',
    subtitle: 'Shannon Entropy, Mutual Information & Channel Capacity',
    tagline: '用对数精确称量「不确定性的重量」，划定数据压缩与抗噪通信不可逾越的物理红线',
    formulaLatex: 'H(X) = -\\sum_{x} p(x)\\log_2 p(x), \\qquad C = B\\log_2\\!\\left(1 + \\frac{S}{N}\\right)',
    keyEquations: [
      { label: 'KL 散度（相对熵）', latex: 'D_{\\mathrm{KL}}(P \\| Q) = \\sum_{x} P(x) \\log \\frac{P(x)}{Q(x)} \\ge 0' },
      { label: '互信息与不确定性消减', latex: 'I(X;Y) = H(X) - H(X\\mid Y) = D_{\\mathrm{KL}}(P_{XY} \\| P_X P_Y)' },
      { label: '交叉熵分解（AI 损失核心）', latex: 'H(P, Q) = H(P) + D_{\\mathrm{KL}}(P \\| Q)' }
    ],
    intuition: '如果你已经知道明天必出太阳，天气预报告诉你「明天晴」就毫无信息量；越出人意料的事件，发生时带来的惊喜度 $-\\log_2 p(x)$ 越大。香农把平均惊喜度定义为熵 $H(X)$，它直接告诉你把一条消息无损压缩成 $0/1$ 比特流所需的绝对最小平均长度。更震撼的是香农第二定理：哪怕信道里充满雪花噪声，只要传输速率严格低于信道容量 $C = \\max I(X;Y)$，总能设计出巧妙纠错码让误码率无限趋近于零！',
    theoremSkeleton: [
      {
        name: '吉布斯不等式（KL 散度非负性）',
        statement: '对任意两个概率分布 $P,Q$，均有 $D_{\\mathrm{KL}}(P\\|Q) \\ge 0$，等号成立当且仅当 $P=Q$ 几乎处处成立。',
        proofIdea: '对凹函数 $\\ln t$ 应用琴生不等式（或 $\\ln t \\le t-1$），得 $-D_{\\mathrm{KL}} = \\sum P(x)\\ln\\frac{Q(x)}{P(x)} \\le \\ln\\sum Q(x) = 0$。'
      },
      {
        name: '香农无损信源编码定理',
        statement: '独立同分布信源的无损前缀码最优平均码长 $L^*$ 严格夹在 $[H(X),\\, H(X)+1)$ 之间。',
        proofIdea: '用 Kraft 不等式 $\\sum 2^{-l_i} \\le 1$ 结合吉布斯不等式证下界 $L \\ge H(X)$；取 $l_i = \\lceil -\\log_2 p_i \\rceil$ 构造香农码证上界。'
      },
      {
        name: '香农有噪信道编码定理',
        statement: '对任意速率 $R < C = \\max_{p(x)} I(X;Y)$，存在码长 $n\\to\\infty$ 的编码方案使译码错误概率趋于 $0$；若 $R > C$ 则不可能。',
        proofIdea: '采用随机编码与联合典型集译码论证高维球体装填不重叠性，反面利用 Fano 不等式导出误码下界。'
      }
    ],
    prerequisites: ['prb-bayes', 'prb-clt'],
    nextTopics: [],
    milestoneIds: ['his-shannon'],
    caseIds: ['case-shannon-polar', 'case-backprop-lora'],
    labId: 'shannon_polar',
    researchPrompt: '请从交叉熵 $H(P,Q) = H(P) + D_{\\mathrm{KL}}(P\\|Q)$ 与互信息瓶颈出发，解释大语言模型「下一个词元预测（Next-Token Prediction）」与无损数据压缩的数学等价性，以及极化码（Polar Codes）如何成为首个被严格证明达到香农容量的构造性编码。',
    mapPos: { x: 605, y: 395 }
  },
  {
    id: 'prb-stochastic',
    pillarId: 'probability',
    level: 3,
    code: 'PRB-03',
    title: '马尔可夫链、布朗运动与伊藤随机微积分',
    subtitle: 'Markov Chains, Brownian Motion & Itô Stochastic Calculus',
    tagline: '当路径处处连续却处处不可微，平方涨落 $(\\mathrm{d}W_t)^2 = \\mathrm{d}t$ 改写了传统微积分链式法则',
    formulaLatex: '\\mathrm{d}f(t, X_t) = \\left(\\frac{\\partial f}{\\partial t} + \\mu f_x + \\frac{1}{2}\\sigma^2 f_{xx}\\right)\\mathrm{d}t + \\sigma f_x\\,\\mathrm{d}W_t',
    keyEquations: [
      { label: '马尔可夫链平稳分布', latex: '\\boldsymbol{\\pi} P = \\boldsymbol{\\pi}, \\qquad \\sum_i \\pi_i = 1' },
      { label: '布朗运动二次变差律', latex: '(\\mathrm{d}W_t)^2 = \\mathrm{d}t, \\qquad \\mathrm{d}W_t \\cdot \\mathrm{d}t = 0' },
      { label: 'Black-Scholes 期权定价 PDE', latex: '\\frac{\\partial V}{\\partial t} + \\frac{1}{2}\\sigma^2 S^2 \\frac{\\partial^2 V}{\\partial S^2} + rS\\frac{\\partial V}{\\partial S} - rV = 0' }
    ],
    intuition: '经典微积分里，光滑曲线在 $\\mathrm{d}t$ 内移动 $O(\\mathrm{d}t)$，二阶项 $(\\mathrm{d}x)^2$ 可直接扔掉。但布朗运动颗粒受无穷密集撞击剧烈抖动，在 $\\mathrm{d}t$ 内位移高达 $\\sqrt{\\mathrm{d}t}$，导致平方项 $(\\mathrm{d}W_t)^2 = \\mathrm{d}t$ 绝不能丢！伊藤把这多出的二阶曲率漂移 $\\frac{1}{2}\\sigma^2 f_{xx}\\,\\mathrm{d}t$ 写入随机链式法则，解开了金融衍生品定价与扩散生成模型。',
    theoremSkeleton: [
      {
        name: '佩龙-弗罗贝尼乌斯与遍历马尔可夫链收敛定理',
        statement: '有限不可约非周期马尔可夫链存在唯一平稳分布 $\\boldsymbol{\\pi}$，且从任意初态出发 $P^n \\to \\mathbf{1}\\boldsymbol{\\pi}$ 指数收敛。',
        proofIdea: '利用耦合论证（Coupling）或转移矩阵第二大特征值模长严格小于 $1$ 的谱隙估计证总变差距离几何衰减。'
      },
      {
        name: '伊藤引理（Itô Lemma）',
        statement: '对满足 $\\mathrm{d}X_t = \\mu\\,\\mathrm{d}t + \\sigma\\,\\mathrm{d}W_t$ 的伊藤过程与 $C^{1,2}$ 函数 $f$，其微分必须保留二阶漂移修正 $\\frac{1}{2}\\sigma^2 f_{xx}\\,\\mathrm{d}t$。',
        proofIdea: '在时间剖分上对 $f(t,X_t)$ 做二阶泰勒展开，利用布朗运动二次变差 $\\sum (\\Delta W_k)^2 \\to t$ 在 $L^2$ 中收敛于确定性积分。'
      },
      {
        name: '费曼-卡茨公式（Feynman–Kac）',
        statement: '一类抛物型偏微分方程的解可精确表示为对应随机微分方程沿无穷多条布朗样本路径的条件数学期望。',
        proofIdea: '对折现后的过程 $e^{-rt}u(t,X_t)$ 应用伊藤引理，令其漂移项为零（即满足 PDE）使其成为鞅，再取首尾期望相等。'
      }
    ],
    prerequisites: ['prb-clt', 'dyn-ode'],
    nextTopics: [],
    milestoneIds: ['his-cantor-hilbert', 'his-kalman-fft'],
    caseIds: ['case-itos-risk', 'case-pagerank'],
    labId: 'ito_bs',
    researchPrompt: '请利用伊藤引理构造无风险对冲组合推导 Black-Scholes 偏微分方程，并对比它在金融市场厚尾波动率微笑下的局限，以及谷歌 PageRank 如何通过「阻尼随机游走」确保互联网马尔可夫链不可约且唯一收敛。',
    mapPos: { x: 835, y: 395 }
  },

  // ==================== 7. DISCRETE ====================
  {
    id: 'dsc-graph',
    pillarId: 'discrete',
    level: 1,
    code: 'DSC-01',
    title: '图论、最短路、最大流与谱图理论',
    subtitle: 'Graph Theory, Shortest Paths, Max-Flow & Spectral Graphs',
    tagline: '抽离空间距离只留连接关系，用拉普拉斯矩阵特征谱听出复杂网络的社团结构',
    formulaLatex: '\\max |f| = \\min c(S, T), \\qquad L = D - A',
    keyEquations: [
      { label: '握手引理', latex: '\\sum_{v \\in V} \\deg(v) = 2|E|' },
      { label: '图拉普拉斯二次型', latex: '\\mathbf{x}^\\top L \\mathbf{x} = \\sum_{(i,j)\\in E} w_{ij}(x_i - x_j)^2' },
      { label: 'PageRank 幂迭代方程', latex: '\\mathbf{r} = \\alpha P^\\top \\mathbf{r} + (1-\\alpha)\\frac{\\mathbf{1}}{n}' }
    ],
    intuition: '从柯尼斯堡七桥到全球互联网与蛋白质互作网络，图论教会我们丢掉冗余的几何坐标，只保留「谁连接了谁」。最大流最小割定理极具工程诗意：一座城市管网最多能输多少水，精确等于剪断整个网络所需破坏的最窄瓶颈总容量。而把邻接矩阵写成图拉普拉斯算子 $L=D-A$ 后，第二小特征值（Fiedler 谱隙）就像敲击鼓面听到的最低共振音高，瞬间暴露出网络最容易一分为二的脆弱社团边界。',
    theoremSkeleton: [
      {
        name: '欧拉回路充要定理',
        statement: '连通无向图存在经过每条边恰好一次的闭回路，当且仅当每个顶点的度数均为偶数。',
        proofIdea: '必要性由每次进出顶点消耗两条边显然；充分性用贪心走闭环再逐步拼接剩余子环完成归纳构造。'
      },
      {
        name: '福特-富尔克森最大流最小割定理',
        statement: '在任意容量网络中，源点到汇点的最大可行流量严格等于所有 $s$-$t$ 割容量的最小值。',
        proofIdea: '弱对偶保证任意流不超过任意割；当残量网络中不再存在增广路径时，源点可达集 $S$ 诱导的割恰好满载，取等。'
      },
      {
        name: '切格不等式（Cheeger Inequality）',
        statement: '归一化图拉普拉斯算子的第二小特征值 $\\lambda_2$ 与图的最小稀疏割电导率 $h(G)$ 满足 $\\frac{\\lambda_2}{2} \\le h(G) \\le \\sqrt{2\\lambda_2}$。',
        proofIdea: '将示性向量代入瑞利商得下界，对第二特征向量按阈值扫描切割并用柯西-施瓦茨不等式证上界。'
      }
    ],
    prerequisites: ['fnd-logic'],
    nextTopics: ['dsc-comb', 'dsc-complexity'],
    milestoneIds: ['his-euler'],
    caseIds: ['case-pagerank', 'case-simplex-logistics'],
    labId: 'pagerank_markov',
    researchPrompt: '请阐述谱图理论中的图拉普拉斯矩阵 $L = D - A$ 如何自然推广经典傅里叶变换到非欧图结构，进而催生了图卷积神经网络（GCN）与 PageRank 网页排序算法，并讨论过平滑（Over-smoothing）的谱学根源。',
    mapPos: { x: 145, y: 460 }
  },
  {
    id: 'dsc-comb',
    pillarId: 'discrete',
    level: 2,
    code: 'DSC-02',
    title: '组合计数、递推关系与生成函数',
    subtitle: 'Combinatorics, Recurrences & Generating Functions',
    tagline: '把无穷计数数列晾在形式幂级数的晾衣绳上，用代数乘除与复分析一口气解出通项',
    formulaLatex: 'G(x) = \\sum_{n=0}^{\\infty} a_n x^n, \\qquad C_n = \\frac{1}{n+1}\\binom{2n}{n}',
    keyEquations: [
      { label: '卡特兰数生成函数', latex: 'C(x) = \\frac{1 - \\sqrt{1 - 4x}}{2x} = \\sum_{n=0}^{\\infty} C_n x^n' },
      { label: '容斥原理计数式', latex: '\\left|\\bigcup_{i=1}^n A_i\\right| = \\sum_{\\emptyset\\neq I\\subseteq [n]} (-1)^{|I|-1} \\left|\\bigcap_{i\\in I} A_i\\right|' },
      { label: '斯特林渐近逼近', latex: 'n! \\sim \\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^n' }
    ],
    intuition: '组合数学绝不是笨拙地列举所有情况，而是寻找「一一对应的双射魔法」与「打包处理的代数工具」。生成函数最迷人的地方在于：把一整串离散计数序列 $a_0,a_1,a_2,\\dots$ 当成多项式系数挂在 $x^n$ 上后，组合世界里头疼的「把 $n$ 个球分进两个盒子」的卷积拼接，立刻退化成两个函数简单的相乘！于是连斐波那契数列、合法括号匹配（卡特兰数）乃至整数分拆，都能像解一元二次方程一样优雅求出封闭解。',
    theoremSkeleton: [
      {
        name: '常系数线性递推特征根法',
        statement: '递推 $a_n = c_1 a_{n-1} + \\dots + c_k a_{n-k}$ 的通项由特征多项式根的幂次线性组合唯一确定。',
        proofIdea: '将生成函数 $G(x)$ 写为有理分式 $P(x)/Q(x)$，作部分分式分解后逐项按几何级数展开即可直接读出 $x^n$ 系数。'
      },
      {
        name: '卡特兰数反射原理证明',
        statement: '从 $(0,0)$ 走到 $(n,n)$ 且不越过对角线的单调路径数精确等于 $\\frac{1}{n+1}\\binom{2n}{n}$。',
        proofIdea: '把所有触碰坏线 $y=x+1$ 的非法路径在首次触碰点后关于该直线镜像翻转，与 $(0,0)\\to(n-1,n+1)$ 路径建立双射，相减即得。'
      },
      {
        name: '拉姆齐定理（Ramsey Theorem）',
        statement: '只要完全图顶点足够多，任意红蓝二染色中必存在指定大小的同色完全子图——彻底的无序在足够大尺度下不可能存在。',
        proofIdea: '对 $r,s$ 施双归纳法，任取一点由鸽巢原理分出红邻集或蓝邻集，证明 $R(r,s) \\le R(r-1,s) + R(r,s-1)$。'
      }
    ],
    prerequisites: ['dsc-graph', 'prb-bayes'],
    nextTopics: ['dsc-complexity'],
    milestoneIds: ['his-euler', 'his-boole'],
    caseIds: ['case-shannon-polar', 'case-simplex-logistics'],
    labId: 'comb_genfunc',
    researchPrompt: '请展示如何用指数型生成函数（EGF）分析随机图连通分量与哈希表碰撞概率，并说明「概率方法（Probabilistic Method，Erdős）」如何通过非构造性期望论证证明极端组合结构（如低密度纠错码或扩张图）的存在。',
    mapPos: { x: 385, y: 460 }
  },
  {
    id: 'dsc-complexity',
    pillarId: 'discrete',
    level: 3,
    code: 'DSC-03',
    title: '图灵机、计算复杂性与 P vs NP',
    subtitle: 'Turing Machines, Complexity Theory & P vs NP',
    tagline: '区分「容易验证答案」与「容易找到答案」的鸿沟，丈量一切算法效率的理论天花板',
    formulaLatex: '\\mathrm{P} \\subseteq \\mathrm{NP} \\subseteq \\mathrm{PSPACE} \\subseteq \\mathrm{EXPTIME}',
    keyEquations: [
      { label: '多项式归约偏序', latex: 'A \\le_p B \\land B \\in \\mathrm{P} \\implies A \\in \\mathrm{P}' },
      { label: '主定理分治复杂度', latex: 'T(n) = aT(n/b) + f(n)' },
      { label: 'NP-完全定义', latex: 'L \\in \\mathrm{NPC} \\iff (L \\in \\mathrm{NP}) \\land (\\forall A \\in \\mathrm{NP},\\; A \\le_p L)' }
    ],
    intuition: '填好一张 $100\\times 100$ 的数独极难，但检查别人填好的数独对不对只需几秒——这就是 $\\mathrm{NP}$ 问题的直觉画像。计算复杂性理论不关心某台电脑快十倍还是慢十倍，而是用「多项式归约」把成千上万个看似迥异的难题（物流排班、芯片布线、蛋白质折叠、布尔可满足性 SAT）串成同一张多米诺链条：如果其中任何一个 NP-完全难题找到了多项式时间巧解，整座链条将轰然倒塌，不仅物流调度瞬间最优，现代公钥密码也将随之瓦解。',
    theoremSkeleton: [
      {
        name: '库克-莱文定理（Cook–Levin）',
        statement: '布尔可满足性问题 $\\mathrm{SAT}$ 是首个被严格证明的 $\\mathrm{NP}$-完全问题。',
        proofIdea: '将任意非确定性图灵机在多项式时间内的完整计算历史表编码为多项式规模的布尔合取范式（CNF），状态转移合法当且仅当公式可满足。'
      },
      {
        name: '时间层次定理（Time Hierarchy Theorem）',
        statement: '给予图灵机严格更多的渐近计算时间，它必然能解决先前时间类内绝对无法解决的新判定问题，故 $\\mathrm{P} \\subsetneq \\mathrm{EXPTIME}$。',
        proofIdea: '使用带步数计时的通用模拟器构造对角线反相图灵机，强制与所有较快机器在自身编码上输出相反结果。'
      },
      {
        name: 'PCP 定理与近似难度边界',
        statement: '$\\mathrm{NP}$ 中任意证明均可改写为仅随机抽查常数个比特就能高概率辨伪的概率可检验证明。',
        proofIdea: '通过代数低次测试与间隙放大构造归约，推出诸如 Max-3SAT 等问题甚至连超过特定常数比值的近似解都属 NP-难。'
      }
    ],
    prerequisites: ['dsc-graph', 'dsc-comb'],
    nextTopics: ['fnd-godel'],
    milestoneIds: ['his-boole', 'his-godel-turing'],
    caseIds: ['case-rsa-ecc', 'case-simplex-logistics'],
    labId: 'complexity_pnp',
    researchPrompt: '请结合多项式归约解释为什么物流车辆路径规划（VRP）与芯片布局布线属于 NP-难问题，并对比「松弛凸优化近似」「启发式分支定界」与「SAT/SMT 求解器」在工业级求解 NP-难问题时的数学权衡。',
    mapPos: { x: 630, y: 460 }
  },
  {
    id: 'dsc-game',
    pillarId: 'discrete',
    level: 3,
    code: 'DSC-04',
    title: '博弈论、纳什均衡与拍卖机制设计',
    subtitle: 'Game Theory, Nash Equilibrium & Mechanism Design',
    tagline: '当每个人都足够聪明且只顾自身利益，用不动点刻画稳态，用激励相容设计好规则',
    formulaLatex: 'u_i(s_i^*, s_{-i}^*) \\ge u_i(s_i, s_{-i}^*) \\quad \\forall i, \\forall s_i \\in S_i',
    keyEquations: [
      { label: '冯·诺依曼零和极大极小定理', latex: '\\max_{x\\in\\Delta_m}\\min_{y\\in\\Delta_n} x^\\top A y = \\min_{y\\in\\Delta_n}\\max_{x\\in\\Delta_m} x^\\top A y' },
      { label: 'VCG 维克里-克拉克-格罗夫斯支付', latex: 'p_i(\\mathbf{b}) = \\max_{a} \\sum_{j\\neq i} b_j(a) - \\sum_{j\\neq i} b_j(a^*)' },
      { label: '演化博弈复制者动态', latex: '\\dot{x}_i = x_i \\left(f_i(\\mathbf{x}) - \\bar{f}(\\mathbf{x})\\right)' }
    ],
    intuition: '在单人最优化里，你面对的是沉默的大自然；但在博弈论里，你面对的是同样在算计你的理性对手。纳什均衡是一种「无人后悔的锁定态」：一旦大家都采用这套策略，任何一个人单方面变卦只会让自己更吃亏——哪怕像囚徒困境那样集体受损。而「机制设计」更被称为逆向博弈论：工程师像立法者一样反推规则（例如让二价密封拍卖与 VCG 机制把每个人的支付额与自己的报价脱钩），让「老实说真话」成为每个自利者的占优策略！',
    theoremSkeleton: [
      {
        name: '纳什存在性定理（Nash Theorem）',
        statement: '任意有限参与人、有限纯策略集的非合作博弈，必至少存在一个混合策略纳什均衡。',
        proofIdea: '将所有参与人的最优反应映射组合成乘积单纯形上的集值映射，验证上半连续与非空凸值后套用角谷不动点定理。'
      },
      {
        name: '极大极小定理与线性规划对偶等价',
        statement: '有限双人零和博弈存在唯一混合策略博弈值，双方攻防策略互为线性规划原问题与对偶问题的最优解。',
        proofIdea: '将行方最大化保底收益写成线性规划，其拉格朗日对偶恰好就是列方最小化最大损失，由强对偶定理取等。'
      },
      {
        name: 'VCG 激励相容定理',
        statement: '在 VCG 拍卖中，每个竞标者只需支付其参与给他人造成的「社会福利外部性损失」，如实报价成为弱占优策略。',
        proofIdea: '写出竞标者 $i$ 的净效用等于总社会福利减去与其报价无关的常数项，故最大化个人效用严格等价于帮助机制选出真实社会最优配置。'
      }
    ],
    prerequisites: ['prb-bayes', 'opt-convex'],
    nextTopics: [],
    milestoneIds: ['his-nash'],
    caseIds: ['case-vcg-auction', 'case-simplex-logistics'],
    labId: 'vcg_auction',
    researchPrompt: '请以互联网广告竞价、无线电频谱拍卖或碳排放权交易为例，推导 VCG 机制如何实现占优策略激励相容（DSIC），并讨论在多智能体强化学习（MARL）或 GAN 对抗训练中寻找纳什均衡为何比单目标梯度下降困难得多。',
    mapPos: { x: 855, y: 460 }
  },

  // ==================== 8. OPTIMIZATION ====================
  {
    id: 'opt-convex',
    pillarId: 'optimization',
    level: 2,
    code: 'OPT-01',
    title: '凸集凸函数、拉格朗日对偶与 KKT 条件',
    subtitle: 'Convex Optimization, Duality & KKT Conditions',
    tagline: '在凸碗世界里局部最优即是全球冠军，对偶函数为任何最优解提供铁证下界',
    formulaLatex: '\\nabla f(x^*) + \\sum_{i=1}^{m} \\lambda_i^* \\nabla g_i(x^*) + \\sum_{j=1}^{p} \\nu_j^* \\nabla h_j(x^*) = 0',
    keyEquations: [
      { label: '凸函数琴生定义', latex: 'f(\\theta x + (1-\\theta)y) \\le \\theta f(x) + (1-\\theta)f(y) \\quad (\\theta \\in [0,1])' },
      { label: '互补松弛条件', latex: '\\lambda_i^* \\ge 0,\\quad g_i(x^*) \\le 0,\\quad \\lambda_i^* g_i(x^*) = 0' },
      { label: '弱对偶与强对偶', latex: 'd^* = \\max_{\\lambda\\ge 0,\\,\\nu} g(\\lambda,\\nu) \\le p^* \\quad (\\text{Slater 条件下取等})' }
    ],
    intuition: '优化大师 Rockafellar 说过：最优化真正的分水岭不是线性与非线性，而是凸与非凸。如果目标函数是一只光滑的凸碗，你闭着眼睛往低处滚，只要滚不动了，就一定是全宇宙最低点，绝不会陷进假山谷。面对带边界围栏的约束优化，KKT 条件的几何画面极为生动：小球停在围栏边上时，推动它往下滚的负重力（$-\\nabla f$）必须恰好被所有紧贴着的围栏的法向推力（$\\sum \\lambda_i \\nabla g_i$）完美抵消，没碰到的围栏推力 $\\lambda_i$ 自动归零。',
    theoremSkeleton: [
      {
        name: '凸优化全局最优性定理',
        statement: '在凸集上极小化凸函数时，任何局部极小点必然是全局极小点，且所有全局极小点构成凸集。',
        proofIdea: '若存在更低点 $y$，沿连线段 $x_\\theta = (1-\\theta)x^* + \\theta y$ 由凸性得 $f(x_\\theta) < f(x^*)$，令 $\\theta\\to 0^+$ 违背局部极小性。'
      },
      {
        name: '斯莱特条件与强对偶定理（Slater）',
        statement: '若凸优化问题存在严格满足不等式约束的内点，则原问题最优值 $p^*$ 严格等于拉格朗日对偶问题最优值 $d^*$。',
        proofIdea: '在目标-约束像空间中构造不可达下界凸集，套用超平面分离定理，分离超平面的法向量即给出最优对偶乘子。'
      },
      {
        name: 'KKT 充要最优性条件',
        statement: '在满足强对偶的可微凸问题中，原对偶点 $(x^*,\\lambda^*,\\nu^*)$ 最优当且仅当满足原可行、对偶可行、互补松弛与梯度平稳四条法则。',
        proofIdea: '利用强对偶 $f(x^*) = g(\\lambda^*,\\nu^*) \\le L(x^*,\\lambda^*,\\nu^*) \\le f(x^*)$ 迫使链中每个不等号全部取等。'
      }
    ],
    prerequisites: ['alg-linalg', 'ana-vector'],
    nextTopics: ['dsc-game', 'opt-sparse'],
    milestoneIds: ['his-gauss', 'his-nash'],
    caseIds: ['case-simplex-logistics', 'case-backprop-lora', 'case-eht-sparse'],
    labId: 'simplex_polytope',
    researchPrompt: '请结合拉格朗日对偶与互补松弛条件，解释支持向量机（SVM）为何仅依赖极少数边界「支持向量」就能决定分类超平面，以及单纯形法与内点法如何在全球供应链与航空机组调度中秒级求解百万变量线性规划。',
    mapPos: { x: 405, y: 525 }
  },
  {
    id: 'opt-variational',
    pillarId: 'optimization',
    level: 3,
    code: 'OPT-02',
    title: '变分法、欧拉-拉格朗日方程与最优控制',
    subtitle: 'Calculus of Variations, Euler-Lagrange & Optimal Control',
    tagline: '大自然总是精打细算的懒汉——在无穷多条候选路径中，真实轨道令作用量取驻值',
    formulaLatex: '\\frac{\\partial L}{\\partial q} - \\frac{\\mathrm{d}}{\\mathrm{d}t}\\left(\\frac{\\partial L}{\\partial \\dot{q}}\\right) = 0',
    keyEquations: [
      { label: '哈密顿最小作用量原理', latex: '\\delta S[q] = \\delta \\int_{t_1}^{t_2} L(t, q, \\dot{q})\\,\\mathrm{d}t = 0' },
      { label: '庞特里亚金哈密顿函数', latex: 'H(x, u, p) = p^\\top f(x, u) - \\ell(x, u), \\quad u^* = \\arg\\max_{u\\in U} H' },
      { label: 'HJB 动态规划方程', latex: '-\\frac{\\partial V}{\\partial t} = \\min_{u\\in U}\\left\\{\\ell(x,u) + \\nabla V(x)^\\top f(x,u)\\right\\}' }
    ],
    intuition: '普通微积分找的是令函数最小的「一个点」，变分法找的却是令泛函最小的「整条函数曲线」——比如两点之间最速降线不是直线而是摆线，光线在折射介质中走的是耗时最短的路径。欧拉-拉格朗日方程的方法极为干脆：在候选最优路径上叠加一撮两端固定为零的微小抖动 $\\varepsilon\\eta(t)$，通过一次分部积分把导数甩到主项上，要求一阶变分对一切抖动为零，自然界宏大的力学与火箭省油轨迹方程便水落石出。',
    theoremSkeleton: [
      {
        name: '欧拉-拉格朗日必要条件',
        statement: '若光滑曲线 $q(t)$ 使泛函 $J[q]=\\int_{t_1}^{t_2} L(t,q,\\dot{q})\\,\\mathrm{d}t$ 取极值，则必满足 $\\frac{\\partial L}{\\partial q} - \\frac{\\mathrm{d}}{\\mathrm{d}t}\\frac{\\partial L}{\\partial \\dot{q}} = 0$。',
        proofIdea: '令 $g(\\varepsilon)=J[q+\\varepsilon\\eta]$，对 $g\'(0)=0$ 应用分部积分消去 $\\dot{\\eta}$，再套用变分法基本引理去掉任意测试函数 $\\eta$。'
      },
      {
        name: '贝尔曼最优性原理与 HJB 方程',
        statement: '最优轨迹的任意后半段对剩余问题依然是最优的；值函数 $V(t,x)$ 满足一阶非线性 Hamilton–Jacobi–Bellman 偏微分方程。',
        proofIdea: '将时间区间拆为 $[t,t+\\Delta t]$ 与 $[t+\\Delta t, T]$，对值函数做一阶泰勒展开并令 $\\Delta t \\to 0$。'
      },
      {
        name: '庞特里亚金极大值原理（PMP）',
        statement: '即使控制输入 $u(t)$ 落在带硬边界的非光滑集合中（如火箭推力开关），最优控制仍逐点最大化哈密顿量 $H(x,u,p)$。',
        proofIdea: '引入针状变分（Needle Variation）取代光滑变分，利用伴随协态变量 $p(t)$ 刻画终端目标对轨迹扰动的敏感度。'
      }
    ],
    prerequisites: ['ana-vector', 'dyn-ode'],
    nextTopics: ['opt-fem'],
    milestoneIds: ['his-euler', 'his-noether', 'his-kalman-fft'],
    caseIds: ['case-kalman-apollo', 'case-fem-aircraft'],
    labId: 'ot_flow',
    researchPrompt: '请推导火箭垂直软着陆（如 SpaceX 回收着陆）燃料最省控制问题如何通过庞特里亚金极大值原理得出「Bang-Bang 推力切换结构」，并对比变分法与深度强化学习在连续最优控制中的互补关系。',
    mapPos: { x: 585, y: 525 }
  },
  {
    id: 'opt-fem',
    pillarId: 'optimization',
    level: 3,
    code: 'OPT-03',
    title: '数值 PDE、弱解形式与有限元方法 FEM',
    subtitle: 'Numerical PDEs, Weak Formulation & Finite Element Method',
    tagline: '化整为零拼接局部基函数，在稀疏刚度矩阵中把飞机机翼与摩天大楼提前「算出来」',
    formulaLatex: 'a(u_h, v_h) = \\ell(v_h) \\;\\forall v_h \\in V_h \\iff K\\mathbf{u} = \\mathbf{f}',
    keyEquations: [
      { label: '伽辽金弱形式（泊松问题）', latex: '\\int_{\\Omega} \\nabla u \\cdot \\nabla v\\,\\mathrm{d}x = \\int_{\\Omega} f v\\,\\mathrm{d}x \\quad \\forall v \\in H_0^1(\\Omega)' },
      { label: 'Céa 最佳逼近误差界', latex: '\\|u - u_h\\|_{V} \\le \\frac{M}{\\alpha} \\inf_{v_h \\in V_h} \\|u - v_h\\|_{V}' },
      { label: 'CFL 显式差分稳定条件', latex: '\\mathrm{CFL} = \\frac{c\\,\\Delta t}{\\Delta x} \\le 1' }
    ],
    intuition: '教科书里的偏微分方程只解球体和方盒子，可真实的飞机机翼、心脏瓣膜和桥梁满是复杂曲面，根本写不出解析解。有限元法（FEM）堪称工程数学最伟大的桥梁：先乘以测试函数分部积分降低求导阶数（弱形式），再把机翼切成百万个微小的四面体网格，在每个小网格里只用极简单的帐篷形分段多项式拼接。因为每个帐篷只和紧邻的几个邻居重叠，最终拼出的百万阶刚度矩阵 $K$ 绝大部分元素都是零，让超级计算机几分钟内算出真实应力与气流。',
    theoremSkeleton: [
      {
        name: 'Lax–Milgram 弱解存在唯一性定理',
        statement: '若希尔伯特空间上的双线性型 $a(u,v)$ 连续且强制（$a(v,v)\\ge \\alpha\\|v\\|^2$），则变分方程 $a(u,v)=\\ell(v)$ 存在唯一弱解。',
        proofIdea: '通过里斯表示定理把双线性型转化为有界线性算子 $A$，由强制性证明 $A$ 单射、值域闭且稠密，故为双射。'
      },
      {
        name: '伽辽金正交性与 Céa 引理',
        statement: '有限元解误差 $u-u_h$ 关于能量内积正交于离散子空间 $V_h$，从而数值误差在常数倍内达到该子空间的理论最佳逼近。',
        proofIdea: '用连续弱形式减去离散方程得 $a(u-u_h, v_h)=0$，代入强制性与连续性不等式两行即证得 Céa 界。'
      },
      {
        name: 'Lax 等价定理（数值格式收敛准则）',
        statement: '对适定线性演化 PDE，一个相容的有限差分格式收敛，当且仅当它是数值稳定的（如满足 CFL 条件）。',
        proofIdea: '将时间步进算子幂次的一致有界性（Banach–Steinhaus 一致有界原理）与局部截断误差累积结合推导。'
      }
    ],
    prerequisites: ['dyn-pde', 'opt-variational'],
    nextTopics: [],
    milestoneIds: ['his-cantor-hilbert', 'his-kalman-fft'],
    caseIds: ['case-fem-aircraft'],
    labId: 'fem_poisson',
    researchPrompt: '请从弱解变分原理与稀疏刚度矩阵出发，解释有限元方法如何把大飞机气动弹性分析的物理风洞试错成本降低一个量级，并对比经典 FEM 与物理信息神经网络（PINNs）在精度、收敛保证与泛化上的优劣。',
    mapPos: { x: 760, y: 525 }
  },
  {
    id: 'opt-sparse',
    pillarId: 'optimization',
    level: 4,
    code: 'OPT-04',
    title: '压缩感知、L1 稀疏恢复与最优传输',
    subtitle: 'Compressed Sensing, L1 Sparsity & Optimal Transport',
    tagline: '打破奈奎斯特采样铁律，以菱形 L1 几何与推土机距离重塑黑洞成像与现代生成模型',
    formulaLatex: '\\min_{\\mathbf{x}} \\|\\mathbf{x}\\|_1 \\quad \\text{s.t. } A\\mathbf{x} = \\mathbf{y}, \\qquad W_p(\\mu,\\nu) = \\left(\\inf_{\\pi\\in\\Pi(\\mu,\\nu)} \\int c(x,y)^p\\,\\mathrm{d}\\pi\\right)^{1/p}',
    keyEquations: [
      { label: 'LASSO 稀疏回归', latex: '\\min_{\\mathbf{x}} \\frac{1}{2}\\|A\\mathbf{x} - \\mathbf{y}\\|_2^2 + \\lambda \\|\\mathbf{x}\\|_1' },
      { label: '限制等距性质（RIP）', latex: '(1-\\delta_s)\\|\\mathbf{x}\\|_2^2 \\le \\|A\\mathbf{x}\\|_2^2 \\le (1+\\delta_s)\\|\\mathbf{x}\\|_2^2' },
      { label: 'Kantorovich–Rubinstein 运输对偶', latex: 'W_1(\\mu,\\nu) = \\sup_{\\|f\\|_{\\mathrm{Lip}}\\le 1} \\left(\\mathbb{E}_\\mu[f] - \\mathbb{E}_\\nu[f]\\right)' }
    ],
    intuition: '欠定方程组 $A\\mathbf{x}=\\mathbf{y}$ 未知数比方程多，按理有无穷多组解；但自然界绝大多数图像与信号在某种基下都是「稀疏」的（绝大多数系数为零）。为什么 $\\ell_1$ 范数最小化能神奇地精准挑出唯一稀疏真相？画个几何图就秒懂：$\\ell_2$ 等值面是光滑圆球，碰到解直线时切点往往在非零坐标上；而 $\\ell_1$ 等值面是棱角尖锐的钻石菱形，膨胀时尖角几乎必然先撞上坐标轴！最优传输则像用最小总搬运功把一堆沙土塑造成目标沙堆，给出了比 KL 散度更具几何平滑性的分布距离。',
    theoremSkeleton: [
      {
        name: 'Candès–Romberg–Tao 压缩感知精确恢复定理',
        statement: '若测量矩阵 $A$ 满足 $2s$-阶限制等距性 $\\delta_{2s} < \\sqrt{2}-1$，则任意 $s$-稀疏信号均可通过凸规划 $\\min\\|\\mathbf{x}\\|_1$ 精确无损恢复。',
        proofIdea: '将误差向量 $\\mathbf{h}=\\hat{\\mathbf{x}}-\\mathbf{x}$ 分解为支撑集与递减块，利用 RIP 能量保真与 $\\ell_1$ 极小性推出 $\\|\\mathbf{h}\\|_2 = 0$。'
      },
      {
        name: 'Kantorovich 对偶与 Sinkhorn 熵正则最优传输',
        statement: '最优传输问题等价于寻找 $1$-Lipschitz 势函数最大化期望差；加入熵正则后退化为矩阵交替缩放（Sinkhorn 算法），复杂度降至近线性。',
        proofIdea: '通过线性规划强对偶引入势函数对 $(\\varphi,\\psi)$；熵罚项使耦合矩阵具 Gibbs 核形态 $\\mathrm{diag}(u)K\\mathrm{diag}(v)$。'
      },
      {
        name: '近端梯度与软阈值算子（ISTA）',
        statement: '非光滑 $\\ell_1$ 正则目标的近端映射有逐分量闭式解 $S_\\lambda(z) = \\operatorname{sign}(z)\\max(|z|-\\lambda, 0)$。',
        proofIdea: '将次微分 $0 \\in z - x + \\lambda \\partial |x|$ 按 $x>0, x<0, x=0$ 三种情况直接求解。'
      }
    ],
    prerequisites: ['alg-linalg', 'opt-convex', 'dyn-fourier'],
    nextTopics: [],
    milestoneIds: ['his-fourier', 'his-compressed-lean'],
    caseIds: ['case-eht-sparse', 'case-ot-gen', 'case-ct-radon'],
    labId: 'sparse_l1',
    researchPrompt: '请对比压缩感知中的 $\\ell_1$ 稀疏恢复（用于事件视界望远镜 EHT 给首张黑洞拍照与 MRI 加速扫描）与最优传输（Wasserstein 距离及 Flow Matching 在现代图像/视频生成模型中的应用），提炼它们共同依赖的高维凸几何思想。',
    mapPos: { x: 905, y: 525 }
  }
];

function mergeUniqueIds(baseList, extraList) {
  const out = [];
  const seen = new Set();
  for (const item of [...(baseList || []), ...(extraList || [])]) {
    if (item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

const PILLAR_ORDER = new Map(PILLARS.map((p, idx) => [p.id, idx]));

const PATCHED_BASE_TOPICS = TOPICS_BASE.map((topic) => {
  const patch = V3_TOPIC_PATCHES?.[topic.id];
  if (!patch) return topic;
  return {
    ...topic,
    code: patch.code ?? topic.code,
    mapPos: patch.mapPos ? { ...patch.mapPos } : topic.mapPos,
    prerequisites: mergeUniqueIds(topic.prerequisites, patch.addPrerequisites),
    nextTopics: mergeUniqueIds(topic.nextTopics, patch.addNextTopics),
    milestoneIds: mergeUniqueIds(topic.milestoneIds, patch.addMilestoneIds),
    caseIds: mergeUniqueIds(topic.caseIds, patch.addCaseIds),
  };
});

export const TOPICS = [...PATCHED_BASE_TOPICS, ...TOPICS_V3].sort((a, b) => {
  const pa = PILLAR_ORDER.get(a.pillarId) ?? 99;
  const pb = PILLAR_ORDER.get(b.pillarId) ?? 99;
  if (pa !== pb) return pa - pb;
  const ca = Number(String(a.code || '').split('-')[1]) || 99;
  const cb = Number(String(b.code || '').split('-')[1]) || 99;
  return ca - cb;
});
