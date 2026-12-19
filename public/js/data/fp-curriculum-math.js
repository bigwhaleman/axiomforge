// 数理经纬 · AxiomForge V4.0 — 全量 48 专题第一性原理（公理、删减崩塌、反例与边界）数据
// 严格遵循双站统一契约：48/48 真实 topic.id，16 个核心深度专题 (tier: 'deep') + 32 个标准专题 (tier: 'lite')

export const MATH_FIRST_PRINCIPLES = {
  // ==========================================================================
  // 1. FOUNDATIONS（逻辑、集合与数论）
  // ==========================================================================
  'fnd-logic': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '为何数学真理不能由十万个正例归纳得出，而必须锁定在有限公理与保真推理规则之上？',
    axioms: [
      {
        name: '无矛盾律与经典排中律',
        statement: '任一命题 $P$ 不能同时为真且为假，且经典逻辑假定 $P \\lor \\neg P$ 恒真，从而赋予反证法合法性。',
        latex: '\\neg(P \\land \\neg P), \\qquad P \\lor \\neg P',
        whyNeeded: '若容许矛盾，则爆炸原理 $(P \\land \\neg P) \\Rightarrow Q$ 会让系统推导出一切命题，真理与谬误彻底失焦。',
      },
      {
        name: '皮亚诺数学归纳公理',
        statement: '包含 $0$ 且对后继运算 $n \\mapsto n+1$ 封闭的自然数子集必为全体 $\\mathbb{N}$。',
        latex: '(0 \\in S \\land \\forall k\\,(k \\in S \\Rightarrow k+1 \\in S)) \\implies S = \\mathbb{N}',
        whyNeeded: '没有归纳公理，有限步推理永远只能检验有限个数字，无法把命题锁死到无穷集 $\\mathbb{N}$ 上。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去数学归纳法的奠基步 $P(0)$ 或删去排中律',
        collapse: '删去奠基步后，归纳步虽无懈可击却能“证明”任何荒谬命题；删去排中律则退化为直觉主义逻辑，纯粹存在性反证法失效。',
        minimalBrokenExample: '命题 $P(n): n = n + 1$ 严格满足归纳步 $P(k) \\Rightarrow P(k+1)$，但因缺少奠基步而全盘皆错。',
      },
    ],
    counterexamples: [
      {
        title: '欧拉素数多项式幻觉',
        claimBroken: '对所有非负整数 $n$，$f(n) = n^2 + n + 41$ 必为素数。',
        object: '取 $n = 40$ 或 $n = 41$：$f(40) = 41^2 = 1681$、$f(41) = 41 \\times 43$ 皆为合数。',
        latex: 'f(n) = n^2 + n + 41,\\quad f(0),\\dots,f(39) \\text{ 全为素数},\\quad f(40) = 41^2',
        takeaway: '连续 40 个正例验证依然不能代替一步演绎证明；单个反例即可彻底击穿全称命题。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '从经典逻辑切换至构造性/直觉主义逻辑（如 Lean/Coq 构造核）',
        behavior: '双重否定消去 $\\neg\\neg P \\Rightarrow P$ 不再自动成立，证明 $\\exists x\\,P(x)$ 必须给出具体算法或构造对象。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：给出一个满足归纳递推步 $P(k) \\Rightarrow P(k+1)$ 但全局为假的命题，并说明在经典逻辑中为何“逆命题”不等价于“逆否命题”？参考要点：如 $P(n): n = n+1$ 缺奠基步；$P\\Rightarrow Q$ 等价于 $\\neg Q \\Rightarrow \\neg P$，而逆命题 $Q\\Rightarrow P$ 在 $P=\\text{假},Q=\\text{真}$ 时真值相反。',
  },

  'fnd-number': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '整除性与同余运算为何能把无限的整数算术压缩进有限环，而又不丢失唯一分解结构？',
    axioms: [
      {
        name: '带余除法（欧几里得整环公理）',
        statement: '对任意整数 $a$ 与正整数 $b$，存在唯一整数 $q, r$ 满足 $a = bq + r$ 且 $0 \\le r < b$。',
        latex: '\\forall a \\in \\mathbb{Z},\\, b \\in \\mathbb{Z}^+,\\; \\exists!\\,(q,r):\\; a = bq + r,\\; 0 \\le r < b',
        whyNeeded: '余数严格递减保证欧几里得算法必然在有限步终止，并直接导出裴蜀恒等式与唯一因子分解。',
      },
      {
        name: '模数两两互素条件（CRT 前提）',
        statement: '同余方程组 $x \\equiv a_i \\pmod{m_i}$ 保证对任意余数组均有解的核心前提是 $\\gcd(m_i, m_j) = 1$ ($i \\neq j$)。',
        latex: '\\gcd(m_i, m_j) = 1 \\;(i \\neq j) \\implies \\mathbb{Z}/(\\prod m_i)\\mathbb{Z} \\cong \\prod (\\mathbb{Z}/m_i\\mathbb{Z})',
        whyNeeded: '只有互素才能保证 $M_i = M/m_i$ 在模 $m_i$ 下存在乘法逆元，从而构造正交幂等基。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去唯一分解环（UFD）性质或删去 CRT 互素条件',
        collapse: '在一般代数整数环中素因子分解不再唯一；在模数不互素时，CRT 同余组可能无解或解在模 $\\prod m_i$ 下不唯一。',
        minimalBrokenExample: '在 $\\mathbb{Z}[\\sqrt{-5}]$ 中 $6 = 2 \\cdot 3 = (1+\\sqrt{-5})(1-\\sqrt{-5})$ 有两种本质不同的不可约分解；同余组 $x \\equiv 1 \\pmod 4,\\; x \\equiv 2 \\pmod 6$ 无解。',
      },
    ],
    counterexamples: [
      {
        title: '合数模下消去律失效',
        claimBroken: '若 $ac \\equiv bc \\pmod m$ 且 $c \\not\\equiv 0 \\pmod m$，则必有 $a \\equiv b \\pmod m$。',
        object: '模 $m = 6$ 下，$2 \\cdot 3 \\equiv 4 \\cdot 3 \\pmod 6$（均为 $0$），且 $3 \\not\\equiv 0 \\pmod 6$，但 $2 \\not\\equiv 4 \\pmod 6$。',
        latex: '2 \\cdot 3 \\equiv 4 \\cdot 3 \\pmod 6,\\quad 3 \\not\\equiv 0 \\pmod 6,\\quad 2 \\not\\equiv 4 \\pmod 6',
        takeaway: '模 $m$ 消去 $c$ 必须要求 $\\gcd(c, m) = 1$；否则 $\\mathbb{Z}/m\\mathbb{Z}$ 含有零因子，不能自由约分。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '线性丢番图方程 $ax + by = c$ 当 $\\gcd(a,b) \\nmid c$ 时',
        behavior: '整数解集严格为空；仅有当 $\\gcd(a,b) \\mid c$ 时才存在无穷多组沿向量 $(-b/d, a/d)$ 平移的通解。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何模 $m$ 算术里只有当 $m$ 为素数时每个非零余数都有乘法逆元？若 $m$ 为合数会发生什么？参考要点：由裴蜀定理，$a$ 模 $m$ 可逆当且仅当 $\\gcd(a,m)=1$；若 $m=pq$，则 $p,q$ 为零因子（$pq\\equiv 0$）而不可逆。',
  },

  'fnd-set': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '为什么不能随意用一句话定义一个集合，ZFC 公理究竟是如何既封堵罗素悖论又保留无穷算术的？',
    axioms: [
      {
        name: '分离公理模式（替代无限制概括）',
        statement: '给定已存在的集合 $A$ 与性质 $\\varphi$，才能分离出子集 $\\{x \\in A : \\varphi(x)\\}$，禁止在全域上直接造集。',
        latex: '\\forall A\\,\\exists B\\,\\forall x\\,(x \\in B \\iff x \\in A \\land \\varphi(x))',
        whyNeeded: '将集合构造限定为“从已有合法集合中切割子集”，彻底阻止“所有集合的集合”这类过大对象引发自我包含悖论。',
      },
      {
        name: '选择公理（AC）与无穷公理',
        statement: '无穷公理保证存在归纳集（自然数集 $\\mathbb{N}$）；选择公理保证任意一族非空集合的笛卡尔积非空。',
        latex: '\\forall \\mathcal{F}\\,(\\varnothing \\notin \\mathcal{F} \\implies \\exists f: \\mathcal{F} \\to \\bigcup\\mathcal{F},\\; \\forall S\\in\\mathcal{F},\\, f(S)\\in S)',
        whyNeeded: '无无穷公理则一切集合皆有限；无选择公理则佐恩引理、任意向量空间存在基与吉洪诺夫紧致定理同时失效。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '放宽分离公理为无限制概括公理，或删去选择公理（退回 ZF）',
        collapse: '无限制概括立即引爆罗素悖论令系统不一致；退回 ZF 后允许存在没有基的向量空间与不可比较大小的基数对。',
        minimalBrokenExample: '无限制概括造出 $R = \\{x : x \\notin x\\}$ 导致 $R \\in R \\iff R \\notin R$；在 ZF 中可相容地存在“无穷但戴德金有限”的集合。',
      },
    ],
    counterexamples: [
      {
        title: '良序关系与常见实数序的鸿沟',
        claimBroken: '实数集 $\\mathbb{R}$ 按通常大小关系 $\\le$ 构成良序集，可直接实施超限归纳。',
        object: '开区间 $(0, 1) \\subseteq \\mathbb{R}$ 非空，但在通常序 $\\le$ 下没有最小元素。',
        latex: '\\inf(0, 1) = 0 \\notin (0, 1)',
        takeaway: '良序定理仅断言存在某种（依赖选择公理的非构造性）良序，而非日常的实数自然序。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '连续统假设 CH（是否存在严格介于 $\\aleph_0$ 与 $2^{\\aleph_0}$ 之间的基数）',
        behavior: '哥德尔（1940）与科恩（1963）证明 CH 独立于 ZFC：在 ZFC 一致的前提下，CH 既不可证也不可伪。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么康托尔-伯恩斯坦-施罗德定理证明“双单射蕴含双射”时不需要选择公理，而证明“任意两集合基数可比较”却等价于选择公理？参考要点：前者通过交替轨道显式构造分段双射；后者等价于任意集合可良序化（Hartogs 定理）。',
  },

  'fnd-primes': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '看似随机的素数分布如何受黎曼 $\\zeta$ 函数零点刚性支配，又如何支撑起计算单向陷门？',
    axioms: [
      {
        name: '有限乘法群阶与欧拉定理前提',
        statement: '模 $n$ 既约剩余类构成阶为 $\\varphi(n)$ 的有限阿贝尔群 $(\\mathbb{Z}/n\\mathbb{Z})^\\times$，要求底数满足 $\\gcd(a, n) = 1$。',
        latex: '\\gcd(a, n) = 1 \\implies a^{\\varphi(n)} \\equiv 1 \\pmod n',
        whyNeeded: '拉格朗日定理应用于 $(\\mathbb{Z}/n\\mathbb{Z})^\\times$ 直接锁死 RSA 加密指数 $e$ 与解密指数 $d$ 的模 $\\varphi(n)$ 互逆关系。',
      },
      {
        name: '算术基本定理与欧拉乘积恒等式',
        statement: '正整数唯一素因子分解直接等价于狄利克雷级数 $\\zeta(s)$ 对全体素数的无穷乘积展开（$\\operatorname{Re}(s) > 1$）。',
        latex: '\\sum_{n=1}^{\\infty} \\frac{1}{n^s} = \\prod_{p\\text{ prime}} \\frac{1}{1 - p^{-s}} \\quad (\\operatorname{Re}(s) > 1)',
        whyNeeded: '这是将离散素数计数问题转化为复分析零点分布研究的唯一桥梁。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去 RSA 中 $n=pq$ 的大素数独立性或删去 $\\gcd(a,n)=1$',
        collapse: '若 $p,q$ 过于接近，费马因式分解毫秒级攻破；若复用共享素因子，欧几里得 $\\gcd$ 直接泄露私钥。',
        minimalBrokenExample: '若 $n_1 = pq_1, n_2 = pq_2$ 共享素因子 $p$，只需算 $\\gcd(n_1, n_2) = p$ 即可在多项式时间彻底击穿两把 RSA 密钥。',
      },
    ],
    counterexamples: [
      {
        title: '卡迈克尔数击穿费马素性检验逆命题',
        claimBroken: '若对所有与 $n$ 互素的 $a$ 都有 $a^{n-1} \\equiv 1 \\pmod n$，则 $n$ 必为素数。',
        object: '最小卡迈克尔数 $n = 561 = 3 \\times 11 \\times 17$ 是合数，却满足对一切 $\\gcd(a, 561) = 1$ 皆有 $a^{560} \\equiv 1 \\pmod{561}$。',
        latex: '561 = 3 \\cdot 11 \\cdot 17,\\quad \\forall a\\perp 561,\\; a^{560} \\equiv 1 \\pmod{561}',
        takeaway: '费马小定理仅是素数的必要条件而非充分条件；密码素性检测必须使用 Miller-Rabin 强伪素数检验。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '量子计算模型下（Shor 量子周期发现算法）',
        behavior: '大整数分解与有限域/椭圆曲线离散对数均从经典亚指数/指数复杂度坍缩至多项式时间 $O((\\log N)^3)$，迫使密码学转向抗量子格密码。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何欧拉乘积公式在 $\\operatorname{Re}(s) \\le 1$ 处绝对收敛失效，以及为何合数 $561$ 能骗过费马素性检验？参考要点：调和级数 $\\sum 1/n$ 在 $s=1$ 处发散（$\zeta(s)$ 有单极点）；$561-1=560$ 同时被 $3-1=2, 11-1=10, 17-1=16$ 整除，由 CRT 导致所有互素底数均满足 $a^{560}\\equiv 1$。',
  },

  'fnd-category': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '如果我们完全禁止偷看对象的“内部元素”，仅凭外部态射箭头的复合网络，能否唯一锁定一个数学对象的本质？',
    axioms: [
      {
        name: '态射复合的结合律',
        statement: '只要态射 $f: A \\to B$、$g: B \\to C$、$h: C \\to D$ 首尾相接，其复合必须满足 $(h \\circ g) \\circ f = h \\circ (g \\circ f)$。',
        latex: '(h \\circ g) \\circ f = h \\circ (g \\circ f)',
        whyNeeded: '没有结合律，长路径箭头图表的“交换性”甚至没有良定义，米田嵌入 $\\mathrm{Hom}(A,-)$ 也无法成为函子。',
      },
      {
        name: '单位态射公理',
        statement: '每个对象 $A$ 必须配备唯一单位态射 $\\mathrm{id}_A: A \\to A$，满足对任意 $f: A \\to B$ 有 $f \\circ \\mathrm{id}_A = f$ 且 $\\mathrm{id}_B \\circ f = f$。',
        latex: 'f \\circ \\mathrm{id}_A = f = \\mathrm{id}_B \\circ f',
        whyNeeded: '米田引理的双向构造核心正是将自然变换 $\\alpha$ 映至 $\\alpha_A(\\mathrm{id}_A)$；缺了 $\\mathrm{id}_A$，同构与泛性质全部无法定义。',
      },
      {
        name: '自然变换交换方块条件（自然性）',
        statement: '函子间变换 $\\eta: F \\Rightarrow G$ 必须对范畴内一切态射 $f: X \\to Y$ 满足 $\\eta_Y \\circ F(f) = G(f) \\circ \\eta_X$。',
        latex: '\\eta_Y \\circ F(f) = G(f) \\circ \\eta_X',
        whyNeeded: '自然性把“依赖人为选基的偶然同构”与“独立于坐标选取的典范同构”（如 $V \\cong V^{**}$）截然区分开来。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去自然变换的自然性方块条件（仅保留逐对象映射族 $\\eta_X: F(X)\\to G(X)$）',
        collapse: '米田引理瞬间崩塌：$\\mathrm{Hom}(A,-) \\Rightarrow F$ 的变换族不再由单点 $\\alpha_A(\\mathrm{id}_A)$ 唯一决定，而是膨胀为无穷维自由拼接。',
        minimalBrokenExample: '在有限维向量空间范畴 $\\mathbf{FinVect}$ 中，逐对象任选一组基可得 $V \\cong V^*$，但该同构族不满足自然性方块，不是自然同构；唯有二次对偶 $V \\cong V^{**}$ 满足自然性。',
      },
      {
        droppedAxiom: '删去函子保复合律 $F(g\\circ f) = F(g)\\circ F(f)$（仅要求映射对象与箭头）',
        collapse: '无法把同构映到同构，代数拓扑的同调/基本群函子不再是拓扑不变量，伴随与单子结构彻底瓦解。',
        minimalBrokenExample: '对矩阵逐元素取绝对值 $F(A) = (|a_{ij}|)$ 保持方阵维度，却破坏矩阵乘法复合 $F(AB) \\neq F(A)F(B)$，因此不是自函子。',
      },
    ],
    counterexamples: [
      {
        title: '有限维向量空间对偶 $V \\cong V^*$ 非自然同构',
        claimBroken: '只要对范畴内每个对象 $X$ 都存在同构 $F(X) \\cong G(X)$，这两个函子就是自然同构的。',
        object: '在 $\\mathbf{FinVect}_k$ 上，恒等函子 $\\mathrm{Id}$ 与对偶函子 $(-)^*$ 在每个对象上维度相同故同构，但对不可逆线性映射甚至自同构 $f$ 均无法使 $\\eta_Y \\circ f = (f^*)^{-1} \\circ \\eta_X$ 普适交换。',
        latex: '\\dim V = \\dim V^* \\not\\implies \\mathrm{Id} \\cong (-)^* \\text{ naturally}',
        takeaway: '同构是否“自然”，取决于它能否无需选基就能与所有态射兼容交换，这是范畴论对现代数学最犀利的提纯。',
      },
      {
        title: '双射态射未必是范畴论同构（如连续双射非同胚）',
        claimBroken: '只要态射既是单态射又是满态射（bimorphism），它就必是范畴中的同构。',
        object: '拓扑空间范畴 $\\mathbf{Top}$ 中的恒等映射 $\\mathrm{id}: ([0,1], \\text{离散}) \\to ([0,1], \\text{欧氏})$，或环范畴 $\\mathbf{Ring}$ 中的包含映射 $\\mathbb{Z} \\hookrightarrow \\mathbb{Q}$。',
        latex: '\\mathbb{Z} \\hookrightarrow \\mathbb{Q} \\text{ 在 } \\mathbf{Ring} \\text{ 中既单又满，却不可逆}',
        takeaway: '“单且满 $\\Rightarrow$ 同构”仅在 $\\mathbf{Set}$ 或阿贝尔范畴等特殊范畴成立，一般范畴中必须显式验证存在双边逆态射。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非局部小范畴（对象间态射类 $\\mathrm{Hom}(A,B)$ 构成真类而非集合）',
        behavior: '表示函子 $\\mathrm{Hom}(A,-)$ 的落脚点超出 $\\mathbf{Set}$，标准米田引理需提升至 Grothendieck 宇宙层级处理。',
      },
      {
        condition: '遗忘函子失去左伴随或对象不具备极限/余极限时',
        behavior: '自由对象或商对象可能不存在（如域范畴 $\\mathbf{Field}$ 中不存在任意两域的积与余积），RAPL 定理需先确认极限存在。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：米田引理中为什么一个自然变换 $\\alpha: \\mathrm{Hom}(A,-) \\Rightarrow F$ 在无穷多个对象上的全部取值，会被单个元素 $x = \\alpha_A(\\mathrm{id}_A) \\in F(A)$ 完全锁死？参考要点：对任意对象 $B$ 和态射 $f: A\\to B$，将自然性方块作用于 $\\mathrm{id}_A$ 立得 $\\alpha_B(f) = \\alpha_B(f\\circ\\mathrm{id}_A) = F(f)(\\alpha_A(\\mathrm{id}_A)) = F(f)(x)$。',
  },

  'fnd-godel': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '为什么任何强大到能编码初等算术的机械公理系统，都不可能同时做到无矛盾且囊括全部算术真理？',
    axioms: [
      {
        name: '递归可公理化（有效可枚举性）',
        statement: '公理集合与推导规则必须能被图灵机在有限步内机械检验，即证明关系 $\\mathrm{Proof}_T(p, \\ulcorner\\varphi\\urcorner)$ 原始递归可判。',
        latex: '\\mathrm{Prov}_T(y) \\equiv \\exists x\\,\\mathrm{Proof}_T(x, y)',
        whyNeeded: '只有证明可机械检查，才能把元数学的“可证性”编码回算术内部公式 $\\mathrm{Prov}_T$；若允许把全部真算术语句直接当公理（True Arithmetic），完备性虽恢复却失去可判定公理表。',
      },
      {
        name: '算术表达力（含罗宾逊算术 $Q$ 的加法与乘法）',
        statement: '系统必须同时包含自然数加法与乘法公理，从而能用中国剩余定理/哥德尔 $\\beta$-函数编码任意有限符号序列。',
        latex: 'T \\supseteq Q \\implies \\text{所有可计算关系均可在 } T \\text{ 内表示}',
        whyNeeded: '若只有加法没有乘法（Presburger 算术），系统既一致又完备且可判定，哥德尔不完备定理不触发！',
      },
      {
        name: '一致性（及第一定理原版中的 $\\omega$-一致性）',
        statement: '系统不能同时证明 $\\varphi$ 与 $\\neg\\varphi$（Rosser 技巧将 $\\omega$-一致性弱化为单纯一致性）。',
        latex: '\\mathrm{Con}(T) \\equiv \\neg \\mathrm{Prov}_T(\\ulcorner 0=1 \\urcorner)',
        whyNeeded: '不一致的系统因爆炸原理可以证明一切命题，形式上“完备”但毫无意义。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去乘法公理（退化为仅含加法的 Presburger 算术）',
        collapse: '系统丧失哥德尔配数与自指对角引理能力，结果反倒变得完全可判定且完备——揭示“算术不完备”的精确临界阈值在于加法与乘法同时存在。',
        minimalBrokenExample: 'Presburger 算术 $\\mathrm{Th}(\\mathbb{N}, +, 0, 1)$ 与实闭域一阶理论 $\\mathrm{Th}(\\mathbb{R}, +, \\times, <)$ 均被证明既完备又存在判定算法（Tarski 消去量词定理）。',
      },
      {
        droppedAxiom: '删去递归可公理化条件（将标准模型 $\\mathbb{N}$ 上所有真语句集合 $\\mathrm{Th}(\\mathbb{N})$ 作为公理）',
        collapse: '形式上获得一致且完备的理论，但公理集本身不再递归可枚举（超越算术阶层），无法写成任何算法或证明检查器。',
        minimalBrokenExample: '塔斯基真理不可定义定理表明：算术真理集 $\\{\\ulcorner\\varphi\\urcorner : \\mathbb{N}\\models\\varphi\\}$ 不能被任何算术公式定义。',
      },
    ],
    counterexamples: [
      {
        title: '实数一阶算术打破“一切含乘法的理论皆不完备”幻觉',
        claimBroken: '只要一个数学理论包含加法和乘法，就必然受哥德尔不完备定理支配而不可判定。',
        object: '实闭域的一阶理论 $\\mathrm{RCF} = \\mathrm{Th}(\\mathbb{R}, +, \\times, 0, 1, <)$ 拥有加乘法，却被 Tarski 证明是完备且算法可判定的！',
        latex: '\\mathrm{Th}(\\mathbb{R}, +, \\times) \\text{ 完备可判定}, \\quad \\mathrm{Th}(\\mathbb{N}, +, \\times) \\text{ 不完备不可判定}',
        takeaway: '症结不在“实数比自然数简单”，而在于 $\\mathrm{RCF}$ 无法用一阶公式把离散整数子集 $\\mathbb{N}$ 从 $\\mathbb{R}$ 中框出来，因而无法编码离散哥德尔数。',
      },
      {
        title: '古德斯坦（Goodstein）定理：PA 不可证却在二阶/ZFC 中为真的自然数命题',
        claimBroken: '哥德尔构造的不可证句只是毫无数学意义的“人为自指文字游戏”。',
        object: 'Goodstein 序列按遗传基数展开递增基底并减 1，看似爆炸增长却终必归零；Kirby-Paris 证明该纯数论真命题在皮亚诺算术 PA 内不可证。',
        latex: '\\text{ZFC} \\vdash (\\forall m,\\; \\exists k,\\, G_k(m) = 0), \\qquad \\text{PA} \\nvdash (\\forall m,\\; \\exists k,\\, G_k(m) = 0)',
        takeaway: '不完备性会击中实打实的组合与数论定理，而证明它需要超越 PA 归纳强度的超限序数 $\\varepsilon_0$。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '第二不完备定理的适用边界：$\\mathrm{Con}(T)$ 仅不能在 $T$ 自身内部证明',
        behavior: '更强的系统 $T\'$（如 ZFC 证明 PA 的一致性，或 Gentzen 用 $\\varepsilon_0$ 超限归纳证明 PA 一致性）完全可以证明弱系统 $T$ 的一致性，但这又将信任链向上推一层。',
      },
      {
        condition: '有限状态机/有界内存计算模型 vs 图灵完备模型',
        behavior: '正则语言与有限自动机的停机问题是完全可判定的；只有达到图灵完备（无界存储与无界循环）时，停机不可判定性与莱斯定理才全面生效。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么实数的一阶加乘法理论（RCF）完备可判定，而自然数的一阶加乘法理论（PA）却不完备？哥德尔第二不完备定理究竟禁止什么、不禁止什么？参考要点：RCF 无法一阶定义整数集 $\\mathbb{N}$ 故无法配数；第二定理禁止一致系统自证一致性，但允许更强系统证明弱系统的一致性。',
  },

  // ==========================================================================
  // 2. ALGEBRA（代数与对称结构）
  // ==========================================================================
  'alg-linalg': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '线性变换究竟保留了什么核心结构，使得无论多高维的矩阵都能被 SVD 拆成正交旋转与主轴伸缩？',
    axioms: [
      {
        name: '线性叠加公理（齐次性与可加性）',
        statement: '映射 $T: V \\to W$ 满足 $T(\\alpha \\mathbf{u} + \\beta \\mathbf{v}) = \\alpha T(\\mathbf{u}) + \\beta T(\\mathbf{v})$。',
        latex: 'T(\\alpha \\mathbf{u} + \\beta \\mathbf{v}) = \\alpha T(\\mathbf{u}) + \\beta T(\\mathbf{v})',
        whyNeeded: '线性性保证了任意变换完全由它在有限组基向量上的像唯一决定，从而得以用有限矩阵编码无限空间映射。',
      },
      {
        name: '内积空间的正定与对称性（欧氏几何骨架）',
        statement: '内积 $\\langle \\mathbf{u}, \\mathbf{v} \\rangle$ 需满足对称（或共轭对称）、双线性与正定性（$\\langle \\mathbf{v}, \\mathbf{v} \\rangle = 0 \\iff \\mathbf{v} = \\mathbf{0}$）。',
        latex: '\\langle \\mathbf{v}, \\mathbf{v} \\rangle > 0 \\;(\\mathbf{v} \\neq \\mathbf{0}), \\qquad A^\\top A \\succeq 0',
        whyNeeded: '只有正定内积才能定义正交性与奇异值 $\\sigma_i = \\sqrt{\\lambda_i(A^\\top A)} \\ge 0$，支撑谱定理与 Eckart-Young 最优低秩逼近。',
      },
      {
        name: '矩阵正规性 $A^*A = AA^*$（正交对角化边界）',
        statement: '复矩阵存在标准正交特征基当且仅当它是正规矩阵（实对称、反对称、正交、酉矩阵均为其特例）。',
        latex: 'A = U \\Lambda U^* \\iff A^* A = A A^*',
        whyNeeded: '一般非正规矩阵的特征向量不必正交甚至缺失，唯有借助双边正交基（SVD $A=U\\Sigma V^\\top$）才能对一切矩阵普适成立。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去矩阵对称性/正规性（从 $A=A^\\top$ 放宽到一般方阵）',
        collapse: '特征值可能变为复数，特征向量失去正交性甚至不足 $n$ 个（不可对角化），必须退回若尔当型或使用双边正交的 SVD。',
        minimalBrokenExample: '剪切矩阵 $A = \\begin{pmatrix}1 & 1\\\\ 0 & 1\\end{pmatrix}$ 仅有特征值 $\\lambda=1$，几何重数为 $1 < 2$，不可对角化；但仍有完美 SVD。',
      },
      {
        droppedAxiom: '删去内积正定性（允许伪欧氏不定度规，如闵可夫斯基度规）',
        collapse: '出现非零的零长度向量（光锥），柯西-施瓦茨不等式反转，正交补子空间与原空间可能非平凡相交，标准投影定理与 SVD 崩溃。',
        minimalBrokenExample: '在度规 $g = \\mathrm{diag}(1, -1)$ 下，非零向量 $\\mathbf{v} = (1, 1)^\\top$ 满足 $\\mathbf{v}^\\top g \\mathbf{v} = 0$，与自身正交！',
      },
    ],
    counterexamples: [
      {
        title: '矩阵环零因子与不可交换性',
        claimBroken: '若实矩阵 $A, B$ 满足 $AB = 0$，则必有 $A = 0$ 或 $B = 0$；且总有 $(A+B)^2 = A^2 + 2AB + B^2$。',
        object: '$A = \\begin{pmatrix}1 & 0\\\\ 0 & 0\\end{pmatrix},\\; B = \\begin{pmatrix}0 & 0\\\\ 0 & 1\\end{pmatrix}$ 均非零却有 $AB = 0$；令 $C = \\begin{pmatrix}0 & 1\\\\ 0 & 0\\end{pmatrix}$ 则 $AC = C \\neq 0 = CA$。',
        latex: 'AB = 0 \\not\\implies (A = 0 \\lor B = 0), \\qquad AB \\neq BA',
        takeaway: '标量域的无零因子律与交换律在矩阵代数中全部失效，必须时刻警惕 $\\operatorname{Im}(B) \\subseteq \\ker(A)$。',
      },
      {
        title: '特征值全为零的矩阵未必是零矩阵',
        claimBroken: '若方阵 $A$ 的全部特征值均为 $0$，则 $A$ 必为零矩阵。',
        object: '幂零矩阵 $N = \\begin{pmatrix}0 & 1\\\\ 0 & 0\\end{pmatrix}$ 特征多项式为 $\\lambda^2 = 0$，特征值全为 $0$，但 $N \\neq 0$ 且最大奇异值 $\\sigma_1(N) = 1$！',
        latex: '\\lambda(N) = \\{0, 0\\}, \\qquad \\sigma(N) = \\{1, 0\\}',
        takeaway: '特征值只能反映对称/可对角化矩阵的尺度；对一般矩阵，衡量真实拉伸与范数的标尺是奇异值而非特征值。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '病态矩阵（条件数 $\\kappa(A) = \\sigma_{\\max}/\\sigma_{\\min} \\gg 1$）求解 $A\\mathbf{x}=\\mathbf{b}$',
        behavior: '虽然理论上 $\\det(A)\\neq 0$ 存在唯一解，但微小观测噪声会被放大 $\\kappa(A)$ 倍，必须使用截断 SVD 或 Tikhonov 正则化。',
      },
      {
        condition: '从有限维线性空间迈向无穷维函数空间',
        behavior: '所有范数不再等价，闭单位球不再紧致，连续算子可能完全没有特征值（如右移算子），谱论需升级为泛函分析算子谱。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么实对称矩阵的谱分解只需一组正交基 $Q$，而一般矩阵的 SVD 需要左右两组正交基 $U, V$？并举出一个特征值全为 $0$ 但奇异值不为 $0$ 的 $2\\times 2$ 矩阵。参考要点：非对称矩阵把输入正交基映出后不再正交，唯有通过 $A^\\top A$ 选取右奇异正交基才能使像向量保持正交；例子为 $N=[[0,1],[0,0]]$。',
  },

  'alg-matrix': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '当矩阵因缺特征向量而不可对角化时，若尔当标准型揭示了什么几何机制，为何数值计算却改用 Schur 分解？',
    axioms: [
      {
        name: '域的代数闭性（复数域 $\\mathbb{C}$）',
        statement: '若尔当标准型与舒尔酉三角化要求特征多项式完全分裂为一次因式，这依赖复数域 $\\mathbb{C}$ 的代数闭性。',
        latex: '\\det(\\lambda I - A) = \\prod_{i=1}^n (\\lambda - \\lambda_i) \\quad (\\lambda_i \\in \\mathbb{C})',
        whyNeeded: '在实数域 $\\mathbb{R}$ 上如二维旋转矩阵无实特征值，无法化为纯实上三角或实若尔当块。',
      },
      {
        name: '二次型合同变换下的惯性守恒（对称性）',
        statement: '西尔维斯特惯性定理要求矩阵 $A = A^\\top$ 实对称且坐标变换 $C$ 可逆，从而保证正负惯性指数 $(p,q)$ 不变。',
        latex: 'A\' = C^\\top A C \\quad (\\det C \\neq 0) \\implies (p(A\'), q(A\')) = (p(A), q(A))',
        whyNeeded: '特征值在合同变换下会改变大小，但符号计数 $(p,q)$ 是二次型几何曲率（椭圆/双曲/退化）的真正不变量。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '对若尔当块施加微小数值扰动 $\\varepsilon \\neq 0$（破坏严格相似不变量的连续性）',
        collapse: '重根瞬间分裂为相异特征值，若尔当块结构发生不连续跳变，相似变换矩阵 $P$ 的条件数爆炸至 $O(\\varepsilon^{-1/k})$。',
        minimalBrokenExample: '$J = \\begin{pmatrix}0 & 1\\\\ 0 & 0\\end{pmatrix}$ 加微扰 $\\begin{pmatrix}0 & 1\\\\ \\varepsilon & 0\\end{pmatrix}$ 立刻可对角化，但特征向量夹角趋于 $0$，数值极病态。',
      },
    ],
    counterexamples: [
      {
        title: '相似矩阵有相同特征多项式，但逆命题不成立',
        claimBroken: '若两个 $n\\times n$ 矩阵具有完全相同的特征多项式（乃至相同最小多项式），则它们必然相似。',
        object: '$I_2 = \\begin{pmatrix}1 & 0\\\\ 0 & 1\\end{pmatrix}$ 与 $J_2(1) = \\begin{pmatrix}1 & 1\\\\ 0 & 1\\end{pmatrix}$ 特征多项式同为 $(\\lambda-1)^2$ 却不相似；在 $4\\times 4$ 中 $J_2(0)\\oplus J_2(0)$ 与 $J_2(0)\\oplus J_1(0)\\oplus J_1(0)$ 连最小多项式都同为 $\\lambda^2$ 仍不相似！',
        latex: '\\chi_A = \\chi_B,\\; m_A = m_B \\not\\implies A \\sim B \\;(n \\ge 4)',
        takeaway: '判定矩阵相似的完备不变量是全体若尔当块的尺寸多重集（初等因子），而非单靠特征或最小多项式。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: 'Cholesky 分解 $A = LL^\\top$ 遭遇非正定对称矩阵时',
        behavior: '算法遇到非正主元开平方失败而立即中止，反过来使其成为数值检测矩阵正定性的最快标准方法。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何工程求解软件（LAPACK）用舒尔酉分解 $A=QTQ^*$ 而非若尔当分解 $A=PJP^{-1}$？参考要点：酉矩阵 $Q$ 条件数恒为 $1$、不放大浮点舍入误差，而若尔当结构对微扰不连续且过渡阵 $P$ 可任意病态。',
  },

  'alg-group': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '群的 4 条极简公理为何恰到好处——少任何一条对称代数就崩塌，而多加交换律又会扼杀三维空间？',
    axioms: [
      {
        name: '封闭性与结合律',
        statement: '任意 $a, b, c \\in G$ 满足 $ab \\in G$ 且 $(ab)c = a(bc)$。',
        latex: '\\forall a,b,c \\in G,\\quad (ab)c = a(bc)',
        whyNeeded: '结合律保证任意长度对称操作链的结果不依赖加括号顺序，且使凯莱左乘表示 $g \\mapsto L_g$ 成为合法同态。',
      },
      {
        name: '单位元公理',
        statement: '存在元素 $e \\in G$，对一切 $a \\in G$ 满足 $ea = ae = a$。',
        latex: '\\exists e \\in G,\\; \\forall a \\in G:\\; ea = ae = a',
        whyNeeded: '刻画“保持物体不动的基准操作”，也是定义“撤销操作（逆元）”和商群核 $\\ker\\varphi$ 的原点锚。',
      },
      {
        name: '逆元公理',
        statement: '对每个 $a \\in G$，存在 $a^{-1} \\in G$ 使得 $aa^{-1} = a^{-1}a = e$。',
        latex: '\\forall a \\in G,\\; \\exists a^{-1} \\in G:\\; a a^{-1} = a^{-1} a = e',
        whyNeeded: '保证方程 $ax=b$ 唯一可解、凯莱表每行每列为严格拉丁方、陪集构成等大小划分，从而支撑拉格朗日定理。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去逆元公理（退化为幺半群 Monoid）',
        collapse: '消去律彻底崩溃，凯莱表出现重复元素破坏拉丁方性质，陪集不再构成不交等价类划分，拉格朗日定理 $|H| \\mid |G|$ 失效。',
        minimalBrokenExample: '乘法幺半群 $(\\mathbb{Z}_6, \\times, 1)$ 阶为 $6$，其子幺半群 $\\{0, 1, 3, 4\\}$ 阶为 $4$，而 $4 \\nmid 6$；且 $2\\cdot 3 = 4\\cdot 3$ 破坏消去律。',
      },
      {
        droppedAxiom: '删去结合律（退化为拟群 / 圈 Loop）',
        collapse: '元素逆元与括号顺序不再唯一，幂次 $a^3$ 无良定义，凯莱定理（将群嵌入置换群，因映射复合天然结合）无法成立。',
        minimalBrokenExample: '整数减法 $(\\mathbb{Z}, -)$ 满足方程唯一可解，但 $(5 - 3) - 1 = 1 \\neq 3 = 5 - (3 - 1)$；八元数单位圈同样非结合。',
      },
    ],
    counterexamples: [
      {
        title: '交错群 $A_4$ 击穿拉格朗日定理逆命题',
        claimBroken: '若正整数 $d$ 整除有限群 $G$ 的阶 $|G|$，则 $G$ 必存在阶为 $d$ 的子群。',
        object: '四次交错群 $A_4$ 的阶为 $12$，虽然 $6 \\mid 12$，但 $A_4$ 不存在任何阶为 $6$ 的子群。',
        latex: '|A_4| = 12,\\quad 6 \\mid 12,\\quad \\nexists H \\le A_4 \\text{ s.t. } |H| = 6',
        takeaway: '反证：若存在 6 阶子群 $H$，则指数为 2 必正规，$A_4$ 中 8 个 3-轮换在 2 阶商群中必全落入 $H$，与 $|H|=6$ 矛盾。逆命题仅在素数幂（Sylow 定理）或阿贝尔群下成立。',
      },
      {
        title: '二面体群 $D_3$ 证伪“对称操作必可交换”',
        claimBroken: '刚体对称变换的先后顺序不影响最终姿态（群运算天然可交换）。',
        object: '正三角形对称群 $D_3$ 中旋转 $r$ ($120^\\circ$) 与翻转 $s$ 满足 $rs = r^{-1}s \\neq sr$。',
        latex: 'rs = r^2 s \\neq sr \\quad \\text{in } D_3',
        takeaway: '群公理刻意不要求交换律，正是为了容纳平面刚体、三维旋转 $SO(3)$ 与粒子物理规范群等真实非阿贝尔对称。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '商群构造 $G/H$ 当子群 $H$ 不满足正规性 $gHg^{-1} = H$ 时',
        behavior: '左右陪集依然各自划分 $G$，但陪集乘法 $(g_1H)(g_2H) = (g_1g_2)H$ 依赖代表元选取而失去良定义，无法构成群。',
      },
      {
        condition: '从有限群推广到无限群',
        behavior: '拉格朗日整除公式失去有限整数意义，伯恩赛德平均公式需升维为紧李群上的 Haar 测度积分。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：若删去群的逆元公理，拉格朗日定理为何崩塌？为何 $A_4$ 没有 6 阶子群却不违背 Sylow 定理？参考要点：无逆元则左乘不再是双射、陪集不构成等大划分；Sylow 定理仅保证素数幂 $p^k$ 阶子群存在，而 $6 = 2\\cdot 3$ 不是素数幂。',
  },

  'alg-galois': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '为何五次以上方程没有通用根式公式，不是人类算力不够，而是对称群 $S_5$ 的不可解拓扑所锁死？',
    axioms: [
      {
        name: '伽罗瓦扩张条件（正规 + 可分）',
        statement: '伽罗瓦基本定理要求有限域扩张 $E/F$ 同时是正规扩张（分裂域）与可分扩张（无重根不可约因子）。',
        latex: '[E:F] = |\\operatorname{Gal}(E/F)| \\iff E/F \\text{ 正规且可分}',
        whyNeeded: '缺正规性则自同构群太小（如 $\\mathbb{Q}(\\sqrt[3]{2})/\\mathbb{Q}$ 仅有恒等自同构），域与子群的双射词典崩塌。',
      },
      {
        name: '域的无零因子与乘法可逆公理',
        statement: '有限域 $\\mathbb{F}_q$ 的非零元构成循环乘法群，且由多项式商环 $F[x]/(p(x))$ 构域要求 $p(x)$ 不可约。',
        latex: 'F[x]/(p(x)) \\text{ 为域} \\iff p(x) \\text{ 在 } F[x] \\text{ 中不可约}',
        whyNeeded: '若 $p(x)$ 可约，则商环含有零因子而不再是域，纠错码与 AES 逆元 S-盒随之失效。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去域扩张的正规性条件',
        collapse: '自同构群阶数严格小于扩张次数 $[E:F]$，固定域 $E^{\\operatorname{Gal}(E/F)}$ 严格大于底域 $F$，伽罗瓦基本对应失效。',
        minimalBrokenExample: '扩张 $\\mathbb{Q}(\\sqrt[3]{2})/\\mathbb{Q}$ 次数为 $3$，因缺另外两个复根 $\\omega\\sqrt[3]{2}$，其自同构群阶为 $1 \\neq 3$。',
      },
    ],
    counterexamples: [
      {
        title: '阶为 6 的有限域不存在',
        claimBroken: '对任意正整数 $q \\ge 2$，都存在恰好包含 $q$ 个元素的有限域。',
        object: '阶为 $6 = 2 \\times 3$ 的有限域不存在：任何有限域的特征必为素数 $p$，故它作为 $\\mathbb{F}_p$-向量空间阶必为 $p^n$。',
        latex: '|\\mathbb{F}_q| = p^n \\implies \\nexists \\text{ 6 阶有限域 } (\\mathbb{Z}/6\\mathbb{Z} \\text{ 含零因子 } 2\\cdot 3=0)',
        takeaway: '有限域只能出现在素数幂阶 $2, 3, 4, 5, 7, 8, 9, \\dots$，合数 $6, 10, 12$ 永无有限域结构。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '正特征 $p > 0$ 上的不可分扩张（如 $\\mathbb{F}_p(t^{1/p})/\\mathbb{F}_p(t)$）',
        behavior: '多项式 $x^p - t = (x - t^{1/p})^p$ 导数恒为零且全部重根，经典零特征伽罗瓦理论须额外核验可分性。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么方程 $x^5 - 2 = 0$ 虽然是五次方程却依然可用根式求解，而 $x^5 - 4x + 2 = 0$ 却不能？参考要点：决定能否根式求解的是具体方程的伽罗瓦群是否可解；$x^5-2$ 的伽罗瓦群是 20 阶弗罗贝尼乌斯群（可解），而 $x^5-4x+2$ 的伽罗瓦群是不可解的 $S_5$。',
  },

  'alg-geometry': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '多项式代数理想与几何零点簇之间为何能建立精确对偶，又需要什么条件防止词典失真？',
    axioms: [
      {
        name: '底域代数闭性（Nullstellensatz 核心前提）',
        statement: '希尔伯特零点定理要求底域 $k = \\bar{k}$ 代数闭（如 $\\mathbb{C}$），从而保证非平凡真理想总有非空几何零点集。',
        latex: 'k = \\bar{k} \\implies I(V(J)) = \\sqrt{J}',
        whyNeeded: '在非代数闭域上，非单位理想对应的几何簇可能为空集，导致“理想 $\\leftrightarrow$ 代数簇”对偶词典直接断裂。',
      },
      {
        name: '良序单项式序（Gröbner 基终止前提）',
        statement: '单项式序须满足良序性（无无穷严格降链）与乘法相容性，方能保证多项式多元带余除法与 Buchberger 算法必然终止。',
        latex: '\\alpha \\succ \\beta \\implies \\alpha + \\gamma \\succ \\beta + \\gamma, \\qquad 1 \\preceq \\mathbf{x}^\\alpha',
        whyNeeded: '结合希尔伯特基定理（升链条件），单项式良序锁死了 Buchberger 算法绝不会死循环。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去底域代数闭性（从 $\\mathbb{C}$ 退回实数域 $\\mathbb{R}$）或删去根理想 $\\sqrt{J}$',
        collapse: '在 $\\mathbb{R}$ 上真理想 $\\langle x^2 + 1 \\rangle$ 零点集为空，使 $I(V(J)) = \\mathbb{R}[x] \\neq \\sqrt{J}$；忽略根理想则无法区分重数（如 $x^2=0$ 与 $x=0$）。',
        minimalBrokenExample: '在 $\\mathbb{R}[x]$ 中 $V(x^2 + 1) = \\varnothing$，但在 $\\mathbb{C}[x]$ 中 $V(x^2+1)=\\{\\pm i\\}$；且 $V(x^2)=V(x)=\\{0\\}$ 表明经典簇丢掉了幂零重数信息（逼出格罗滕迪克概形）。',
      },
    ],
    counterexamples: [
      {
        title: '多元多项式除法余式依赖除数顺序（非 Gröbner 基陷阱）',
        claimBroken: '只要多项式 $f$ 属于理想 $\\langle g_1, g_2 \\rangle$，用 $(g_1, g_2)$ 依次做多元带余除法余式必为 $0$。',
        object: '取 $f = x^2 y - x y^2 + y^2$，$g_1 = xy - 1,\\; g_2 = y^2 - 1$，虽然 $f \\in \\langle g_1, g_2 \\rangle$，但按字典序直接除以 $(g_1, g_2)$ 余式非零！',
        latex: 'f = x(xy-1) - y(y^2-1) + \\dots \\xrightarrow{(g_1, g_2)} r \\neq 0 \\text{ (直到补入 S-多项式 } x-y)',
        takeaway: '普通生成组无法判定理想隶属问题，唯有通过 Buchberger 算法补齐 S-多项式生成 Gröbner 基才能使余式唯一归零。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '高变量数/高次数下计算字典序 Gröbner 基',
        behavior: '最坏情况空间复杂度可达双指数级 $O(2^{2^n})$（Mayr-Meyer 构造），实际工程常先算分级反字典序（grevlex）再经 FGLM 转换。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何在 $\\mathbb{R}[x]$ 上希尔伯特零点定理不成立，以及如何靠 S-多项式判断一组多项式是否已是 Gröbner 基？参考要点：$x^2+1$ 在 $\\mathbb{R}$ 上无根却不是常数；Buchberger 判据指出只需所有配对 $S(g_i,g_j)$ 模 $G$ 约化为 $0$ 即可。',
  },

  'alg-tensor': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '为何三维旋转矩阵不能像向量一样直接加减，而必须先映射到平直李代数切空间再经指数映射回到流形？',
    axioms: [
      {
        name: '李代数双线性、反对称与雅可比恒等式',
        statement: '切空间 $\\mathfrak{g}$ 上的李括号 $[X,Y]$ 需满足反对称 $[X,Y]=-[Y,X]$ 与雅可比恒等式 $[X,[Y,Z]]+[Y,[Z,X]]+[Z,[X,Y]]=0$。',
        latex: '[X,[Y,Z]] + [Y,[Z,X]] + [Z,[X,Y]] = 0',
        whyNeeded: '雅可比恒等式正是李群乘法结合律在单位元处的无穷小导数投影，缺它就无法局部积分回李群。',
      },
      {
        name: '张量多重线性变换律（坐标无关性）',
        statement: '$(p,q)$-型张量在坐标基变换下必须按 $p$ 次逆变、$q$ 次协变线性规则同步变换。',
        latex: 'T^{\\prime i}_{\\; j} = \\frac{\\partial x^{\'i}}{\\partial x^a} \\frac{\\partial x^b}{\\partial x^{\'j}} T^a_{\\; b}',
        whyNeeded: '确保张量等式 $T=0$ 在任意坐标系下同时成立，使物理与几何方程彻底摆脱人为坐标网。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在非阿贝尔李群中删去 BCH 公式里的交换子项 $[X,Y]$（误以为 $e^X e^Y = e^{X+Y}$）',
        collapse: '三维刚体姿态插值与量子演化算符分解产生系统性相位与姿态漂移，非零曲率/非对易几何完全丢失。',
        minimalBrokenExample: '在 $SO(3)$ 中先绕 $x$ 轴转 $90^\\circ$ 再绕 $y$ 轴转 $90^\\circ$，与交换顺序后的姿态完全不同，差值正源于 $[\\hat{e}_x, \\hat{e}_y] = \\hat{e}_z \\neq 0$。',
      },
    ],
    counterexamples: [
      {
        title: '克里斯托费尔符号 $\\Gamma^k_{ij}$ 虽带三个指标却不是张量',
        claimBroken: '任何带上下指标、在给定坐标系下有 $n^3$ 个分量的数组都是张量。',
        object: '联络系数 $\\Gamma^k_{ij}$ 在坐标变换律中含有一项非齐次二阶偏导 $\\frac{\\partial^2 x^m}{\\partial x^{\'i}\\partial x^{\'j}}$；在平直欧氏空间直角坐标下它全为 $0$，换成极坐标后立刻非零！',
        latex: '\\Gamma^r_{\\theta\\theta} = -r \\neq 0 \\quad (\\text{平直平面极坐标}), \\qquad \\Gamma^k_{ij} = 0 \\;(\\text{直角坐标})',
        takeaway: '一个对象是否为张量由变换律决定而非由指标个数决定；平直空间零张量在任何坐标系下必全为零。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非紧或非连通李群上的指数映射 $\\exp: \\mathfrak{g} \\to G$',
        behavior: '$\\exp$ 仅保证在单位元邻域为局部微分同胚，全局未必满射（如 $SL(2,\\mathbb{R})$ 中含负特征值且不可对角化矩阵不在 $\\exp(\\mathfrak{sl}_2)$ 像中）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何欧拉角在三维旋转优化中会出现万向锁（Gimbal Lock），而李群 $SO(3)$ 切空间微扰 $\\exp(\\phi^\\wedge)R$ 却无奇点？参考要点：欧拉角坐标卡在俯仰角 $\\pm 90^\\circ$ 处雅可比秩亏丢失一个自由度；李代数在当前姿态处的指数映射始终在局部非奇异。',
  },

  // ==========================================================================
  // 3. ANALYSIS（分析与微积分）
  // ==========================================================================
  'ana-calculus': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '微积分基本定理究竟依赖实数系的哪条根本公理，才能把局部变化率无损地积回全局增量？',
    axioms: [
      {
        name: '实数完备性（确界公理 / 柯西完备性）',
        statement: '任意非空有上界的实数子集必在 $\\mathbb{R}$ 中有最小上界（上确界）。',
        latex: 'S \\subseteq \\mathbb{R},\\; S \\neq \\varnothing,\\; S \\text{ 有上界} \\implies \\exists \\sup S \\in \\mathbb{R}',
        whyNeeded: '介值定理、极值定理与拉格朗日中值定理全部建立在实数无“针孔裂缝”之上，缺之则微积分全部坍塌。',
      },
      {
        name: '被积函数连续性（与导数可积性前提）',
        statement: '牛顿-莱布尼茨公式 $\\int_a^b F\'(x)\\,\\mathrm{d}x = F(b)-F(a)$ 要求 $F\'$ 在 $[a,b]$ 上黎曼可积（连续为其经典充分条件）。',
        latex: '\\frac{\\mathrm{d}}{\\mathrm{d}x}\\int_a^x f(t)\\,\\mathrm{d}t = f(x) \\quad (f \\text{ 在 } x \\text{ 处连续})',
        whyNeeded: '若 $F$ 仅几乎处处可微或导数不黎曼可积，直接套用端点差会漏掉奇异跳跃或康托尔阶梯增量。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去实数完备性（将定义域限制在有理数域 $\\mathbb{Q}$）',
        collapse: '连续函数在闭有界区间上不再必取极值，介值定理与中值定理瞬间失效，微积分无法闭合。',
        minimalBrokenExample: '在 $\\mathbb{Q} \\cap [0, 2]$ 上，连续函数 $f(x) = x^2 - 2$ 在端点异号（$f(0)=-2, f(2)=2$），却在 $\\mathbb{Q}$ 中无任何零点！',
      },
    ],
    counterexamples: [
      {
        title: '魏尔斯特拉斯处处连续但处处不可微函数',
        claimBroken: '只要函数处处连续，它至多在孤立尖点处不可微，在绝大多数点必可微。',
        object: '函数 $W(x) = \\sum_{n=0}^{\\infty} a^n \\cos(b^n \\pi x)$（$0 < a < 1,\\; ab > 1 + \\frac{3}{2}\\pi$）在 $\\mathbb{R}$ 上一致收敛从而处处连续，却在每一点都没有有限导数。',
        latex: 'W(x) = \\sum_{n=0}^{\\infty} 2^{-n} \\cos(7^n \\pi x) \\in C(\\mathbb{R}), \\quad \\forall x,\\; W\'(x) \\text{ 不存在}',
        takeaway: '连续远弱于可微；在贝尔纲意义下，绝大多数连续函数其实是像布朗运动轨道一样处处锯齿的“不可微怪物”。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '对含非零阶跃或奇异连续函数（如康托尔阶梯函数 $c(x)$）套用牛顿-莱布尼茨公式',
        behavior: '康托尔函数处处连续、$c(0)=0, c(1)=1$ 且几乎处处 $c\'(x)=0$，故 $\\int_0^1 c\'(x)\\,\\mathrm{d}x = 0 \\neq 1 = c(1)-c(0)$，必须满足绝对连续性（AC）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：连续函数一定有原函数吗？反之，处处可微函数的导函数一定连续吗？参考要点：闭区间连续函数必有原函数（变上限积分）；但导函数不必连续，经典反例为 $f(x)=x^2\\sin(1/x)$（$f(0)=0$），其导数在 $x=0$ 处存在但不连续。',
  },

  'ana-series': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '为什么无穷项求和不能像有限加法那样任意交换次序或与极限/积分互换，一致收敛究竟守住了哪道防线？',
    axioms: [
      {
        name: '绝对收敛性（无条件重排防线）',
        statement: '实/复数级数 $\\sum a_n$ 的和在任意重排下保持不变，当且仅当它绝对收敛（$\\sum |a_n| < \\infty$）。',
        latex: '\\sum_{n=1}^{\\infty} |a_n| < \\infty \\iff \\forall \\sigma \\in S_\\mathbb{N},\\; \\sum a_{\\sigma(n)} = \\sum a_n',
        whyNeeded: '只有绝对收敛能压制正负项的无限相互抵消，使无穷加法继承有限加法的交换律与结合律。',
      },
      {
        name: '一致收敛公理（极限与连续/积分交换防线）',
        statement: '函数列 $f_n \\rightrightarrows f$ 要求误差上确界 $\\sup_{x\\in D}|f_n(x)-f(x)| \\to 0$，即阈值 $N(\\varepsilon)$ 独立于自变量 $x$。',
        latex: '\\forall \\varepsilon > 0,\\; \\exists N(\\varepsilon),\\; \\forall n \\ge N,\\; \\forall x \\in D:\\; |f_n(x) - f(x)| < \\varepsilon',
        whyNeeded: '将 $\\forall x$ 锁在 $\\exists N$ 之后，才能用 $\\varepsilon/3$ 三角不等式锁住连续性与黎曼积分的极限交换。',
      },
      {
        name: '导数列一致收敛条件（逐项求导防线）',
        statement: '要交换极限与微分 $(\\lim f_n)\' = \\lim f_n\'$，仅有 $f_n \\rightrightarrows f$ 远远不够，必须要求导数列 $f_n\'$ 一致收敛且至少一点收敛。',
        latex: 'f_n(x_0) \\to L \\;\\land\\; f_n\' \\rightrightarrows g \\implies f_n \\rightrightarrows f \\;\\land\\; f\' = g',
        whyNeeded: '微分是无界放大高频振荡的算子，振幅趋零的高频波列一致收敛于 $0$，其斜率却可剧烈震荡发散。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '将绝对收敛降格为条件收敛（删去 $\\sum |a_n| < \\infty$）',
        collapse: '加法交换律彻底瓦解（黎曼重排定理）：同一组无穷多个数，仅调换加法顺序就能拼出任何实数甚至 $\\pm\\infty$ 或振荡发散。',
        minimalBrokenExample: '交错调和级数 $1 - \\frac{1}{2} + \\frac{1}{3} - \\frac{1}{4} + \\cdots = \\ln 2$，重排为“一正两负” $1 - \\frac{1}{2} - \\frac{1}{4} + \\frac{1}{3} - \\cdots$ 后和瞬间变成 $\\frac{1}{2}\\ln 2$！',
      },
      {
        droppedAxiom: '将一致收敛降格为逐点收敛（允许 $N$ 依赖 $x$）',
        collapse: '连续函数列的极限可以撕裂出间断点，积分与极限交换 $\\lim \\int f_n = \\int \\lim f_n$ 可以严格不等。',
        minimalBrokenExample: '① $f_n(x) = x^n$ 在 $[0,1]$ 上处处连续且逐点收敛到在 $x=1$ 跳跃的间断函数；② 瘦高帐篷 $g_n(x) = n^2 x e^{-nx}$ 在 $[0,1]$ 逐点趋于 $0$，但 $\\int_0^1 g_n(x)\\,\\mathrm{d}x \\to 1 \\neq 0$。',
      },
    ],
    counterexamples: [
      {
        title: '一致收敛却不可逐项求导的高频微幅波列',
        claimBroken: '若光滑函数列 $f_n$ 一致收敛于 $f$，则导数列 $f_n\'$ 必收敛于 $f\'$。',
        object: '令 $f_n(x) = \\frac{\\sin(n^2 x)}{n}$，有 $\\sup_x |f_n(x)| = 1/n \\to 0$（一致收敛于 $0$），但 $f_n\'(x) = n \\cos(n^2 x)$ 在 $x=0$ 处等于 $n \\to \\infty$！',
        latex: 'f_n(x) = \\frac{\\sin(n^2 x)}{n} \\rightrightarrows 0, \\qquad f_n\'(0) = n \\to \\infty',
        takeaway: '微分会乘上频率因子 $n^2$；高频微小噪声几乎不改变函数值，却能把数值求导炸得粉碎。',
      },
      {
        title: '发散渐近级数（欧拉-斯特林级数）在有限项竟胜过收敛级数',
        claimBroken: '收敛半径为 $0$ 的发散级数在科学计算中毫无精度价值。',
        object: '积分 $I(x) = \\int_0^\\infty \\frac{e^{-t}}{1 + t/x}\\,\\mathrm{d}t \\sim \\sum_{k=0}^{\\infty} (-1)^k k! x^{-k}$ 对任何有限 $x>0$ 都发散，但在 $x=10$ 处截断至最佳阶 $K^* \\approx x = 10$ 时误差低至 $e^{-10} \\approx 4.5\\times 10^{-5}$！',
        latex: '\\left|I(x) - \\sum_{k=0}^{N} \\frac{(-1)^k k!}{x^k}\\right| \\le \\frac{(N+1)!}{x^{N+1}} \\quad (N^* \\approx \\lfloor x \\rfloor)',
        takeaway: '收敛级数要求固定 $x$ 令 $N\\to\\infty$，而渐近级数要求固定 $N$ 令 $x\\to\\infty$；超越最优截断点继续加项反而越加越差！',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '奇异摄动方程 $\\varepsilon y\'\' + y\' + y = 0$ 当 $\\varepsilon \\to 0^+$ 时',
        behavior: '直接令 $\\varepsilon = 0$ 会降低方程阶数并丢掉一个边界条件，解在厚度 $O(\\varepsilon)$ 的边界层内产生剧烈梯度，正则幂级数展开彻底失效。',
      },
      {
        condition: '泰勒级数遇到非解析光滑函数 $f(x) = e^{-1/x^2}$ ($x\\neq 0$), $f(0)=0$',
        behavior: '函数在 $x=0$ 处无穷次可微且所有阶导数 $f^{(k)}(0)=0$，泰勒级数处处收敛于 $0$，却只在原点等于原函数（$C^\\infty \\supsetneq C^\\omega$）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：给出一个光滑函数列 $f_n \\rightrightarrows 0$ 但 $f_n\'$ 发散的例子，并解释为何交错调和级数重排后会改变和的值？参考要点：$f_n(x)=\\sin(nx)/\\sqrt{n}$ 一致趋零而 $f_n\'(0)=\\sqrt{n}\\to\\infty$；条件收敛级数的正项和与负项和各自发散到 $\\pm\\infty$，故调整正负项抽取比例可逼近任意实数。',
  },

  'ana-vector': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '格林、高斯散度与斯托克斯旋度公式表面形态迥异，它们如何被外微分 $\\mathrm{d}^2 = 0$ 压成同一条边界守恒律？',
    axioms: [
      {
        name: '外微分的幂零性 $\\mathrm{d}^2 = 0$（边界的边界为空）',
        statement: '对任意光滑微分形式 $\\omega$ 连续作用两次外微分恒为零，在三维向量场下化身为 $\\nabla\\times(\\nabla f) = \\mathbf{0}$ 与 $\\nabla\\cdot(\\nabla\\times\\mathbf{F})=0$。',
        latex: '\\mathrm{d}(\\mathrm{d}\\omega) = 0 \\iff \\nabla\\times(\\nabla f)=\\mathbf{0},\\; \\nabla\\cdot(\\nabla\\times\\mathbf{F})=0',
        whyNeeded: '它精确对偶于拓扑公理 $\\partial(\\partial \\Omega)=\\varnothing$，也是保守场（无旋）与势函数存在性的核心判据。',
      },
      {
        name: '区域单连通性（闭形式 $\\Rightarrow$ 恰当形式前提）',
        statement: '无旋场 $\\nabla\\times\\mathbf{F}=\\mathbf{0}$ 存在全局标量势函数 $\\mathbf{F}=\\nabla\\phi$，要求定义域不含不可收缩的“洞”（单连通）。',
        latex: '\\mathrm{d}\\omega = 0 \\;\\land\\; H^1_{\\mathrm{dR}}(\\Omega)=0 \\implies \\exists \\alpha:\\; \\omega = \\mathrm{d}\\alpha',
        whyNeeded: '若区域有拓扑穿孔，绕洞一圈的环路积分可以非零，从而彻底阻止全局势函数存在。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去区域单连通性（在平面上挖掉原点 $\\mathbb{R}^2 \\setminus \\{(0,0)\\}$）',
        collapse: '旋度处处为零的向量场不再必然是保守场，环路积分不再为零而是记录绕原点的拓扑圈数。',
        minimalBrokenExample: '涡旋场 $\\mathbf{F}(x,y) = \\left(\\frac{-y}{x^2+y^2}, \\frac{x}{x^2+y^2}\\right)$ 处处满足 $\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} = 0$，但沿单位圆逆时针积分等于 $2\\pi \\neq 0$！',
      },
    ],
    counterexamples: [
      {
        title: '偏导数存在甚至所有方向导数存在仍不保证函数连续或可微',
        claimBroken: '若二元函数在某点的两个偏导数都存在，则函数在该点必连续且存在切平面。',
        object: '$f(x,y) = \\frac{xy}{x^2+y^2}$ ($f(0,0)=0$) 在原点处 $f_x(0,0)=f_y(0,0)=0$，但沿直线 $y=x$ 趋近原点极限为 $1/2 \\neq 0$，甚至不连续！',
        latex: 'f_x(0,0)=f_y(0,0)=0, \\qquad \\lim_{x\\to 0} f(x,x) = \\frac{1}{2} \\neq f(0,0)',
        takeaway: '偏导仅探测坐标轴两条线上的行为，而全微分要求曲面在全方向被单一线性切平面以 $o(\\|\\Delta\\mathbf{x}\\|)$ 精度贴合。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非定向曲面（如莫比乌斯带或克莱因瓶）上套用经典斯托克斯公式',
        behavior: '法向量无法在整个曲面上连续一致定向，标准有向曲面积分 $\\iint_\\Sigma (\\nabla\\times\\mathbf{F})\\cdot\\mathrm{d}\\mathbf{S}$ 无全局定义。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么在挖掉原点的平面上，处处无旋的向量场依然可以有非零闭环积分？这说明旋度为零只是保守场的什么条件？参考要点：$\mathbf{F}=(-y,x)/(x^2+y^2)$ 处处无旋但绕原点积分为 $2\\pi$；无旋仅是保守的必要条件，需叠加区域单连通性才充分。',
  },

  'ana-measure': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '为什么不能给实数轴的“每一个子集”都定义平移不变的长度，勒贝格测度究竟是如何用 $\\sigma$-代数与值域分层重写积分的？',
    axioms: [
      {
        name: '$\\sigma$-代数可测集族公理',
        statement: '测度只定义在包含全集、对补集和可数并封闭的子集族 $\\mathcal{F} \\subseteq 2^X$ 上，刻意放弃对一切子集赋测度。',
        latex: 'E_n \\in \\mathcal{F} \\implies \\bigcup_{n=1}^{\\infty} E_n \\in \\mathcal{F}, \\qquad E^c \\in \\mathcal{F}',
        whyNeeded: 'Vitali 不可测集证明“全幂集定义 + 非负 + 平移不变 + 可数可加”四者逻辑不相容，必须退守至 $\\sigma$-代数。',
      },
      {
        name: '可数可加性（$\\sigma$-可加性）',
        statement: '对两两不交的可数族可测集 $\\{E_n\\}_{n=1}^\\infty$，总测度等于各集测度的无穷级数和 $\\mu(\\bigsqcup E_n) = \\sum \\mu(E_n)$。',
        latex: '\\mu\\!\\left(\\bigsqcup_{n=1}^{\\infty} E_n\\right) = \\sum_{n=1}^{\\infty} \\mu(E_n)',
        whyNeeded: '这是测度上/下连续性、单调收敛定理（MCT）、控制收敛定理（DCT）与 $L^p$ 完备性的唯一引擎。',
      },
      {
        name: '控制函数条件（DCT 铁律）与 $p \\ge 1$ 凸性（$L^p$ 范数）',
        statement: '交换极限与积分需存在统一可积控制函数 $|f_n| \\le g \\in L^1$；$L^p$ 满足三角不等式（闵可夫斯基不等式）要求 $p \\ge 1$。',
        latex: '|f_n| \\le g \\in L^1 \\implies \\lim\\int f_n = \\int \\lim f_n; \\qquad \\|f+g\\|_p \\le \\|f\\|_p + \\|g\\|_p \\;(p\\ge 1)',
        whyNeeded: '没有统一控制函数，质量可以通过“逃向无穷远”或“越来越窄高”偷偷溜走；$p<1$ 则单位球内凹，丧失范数结构。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去可数可加性（仅保留有限可加测度）',
        collapse: '无法推出单点集可数并 $\\mu(\\mathbb{Q}) = \\sum \\mu(\\{q\\}) = 0$，单调收敛定理与控制收敛定理全部崩塌。',
        minimalBrokenExample: '在 $\\mathbb{N}$ 上定义有限集测度为 $0$、余有限集测度为 $1$ 的有限可加集函数：每个 $\\{n\\}$ 测度为 $0$，但可数并 $\\mathbb{N}$ 测度为 $1 \\neq \\sum 0$！',
      },
      {
        droppedAxiom: '删去控制收敛定理中的可积控制函数 $g \\in L^1$（仅保留几乎处处收敛）',
        collapse: '积分极限严格不等于极限的积分，质量可以在极限中凭空消失（仅剩法图引理单边不等号）。',
        minimalBrokenExample: '移动鼓包 $f_n = \\mathbf{1}_{[n, n+1]}$ 或瘦高脉冲 $h_n = n\\mathbf{1}_{(0, 1/n)}$ 均处处收敛于 $0$，但积分恒为 $1 \\neq 0$。',
      },
    ],
    counterexamples: [
      {
        title: 'Vitali 不可测集：全幂集平移不变测度之死',
        claimBroken: '实数轴 $[0,1]$ 的任意子集都能赋予一个非负、平移不变且可数可加的“长度”。',
        object: '利用选择公理从商集 $[0,1]/\\mathbb{Q}$ 的每个等价类中各选一代表元组成集合 $V$，其全体有理数平移 $V + q$ ($q\\in\\mathbb{Q}\\cap[-1,1]$) 两两不交且包夹 $[0,1] \\subseteq \\bigsqcup (V+q) \\subseteq [-1,2]$。',
        latex: '\\mu(V) = 0 \\Rightarrow \\sum \\mu(V+q) = 0 < 1; \\qquad \\mu(V) > 0 \\Rightarrow \\sum \\mu(V+q) = \\infty > 3',
        takeaway: '无论给 $\\mu(V)$ 赋 $0$ 还是正数都会立刻导出矛盾，强行逼出了现代测度论的 $\\sigma$-代数体系。',
      },
      {
        title: '打字机序列（依测度收敛但处处不收敛）与 $L^{0.5}$ 准范数非凸球',
        claimBroken: '若函数列在 $L^1$ 范数与测度意义下收敛于 $0$，则必至少几乎处处逐点收敛于 $0$；且对所有 $p>0$，$\\|\\cdot\\|_p$ 都是范数。',
        object: '在 $[0,1]$ 上依次取长度 $1, \\frac{1}{2}, \\frac{1}{2}, \\frac{1}{4}, \\dots$ 的扫描指示函数（打字机序列），$\\|f_n\\|_1 \\to 0$ 但对每个 $x\\in[0,1]$ 均有无穷多 $0$ 和 $1$；而 $p=0.5$ 时 $\\|(1,0)+(0,1)\\|_{0.5} = 4 > 1+1 = 2$。',
        latex: '\\|f_n\\|_{L^1} \\to 0 \\not\\implies f_n(x) \\to 0 \\text{ a.e.}; \\qquad \\|e_1+e_2\\|_{0.5} = 4 > \\|e_1\\|_{0.5}+\\|e_2\\|_{0.5}',
        takeaway: '$L^p$ 收敛只保证存在几乎处处收敛的“子列”；而 $0 < p < 1$ 打破三角不等式，单位球内凹非凸。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '富比尼（Fubini）定理在缺乏绝对可积条件 $\\iint |f| < \\infty$ 时',
        behavior: '交换二重积分次序 $\\int\\!\\int f\\,\\mathrm{d}x\\,\\mathrm{d}y$ 与 $\\int\\!\\int f\\,\\mathrm{d}y\\,\\mathrm{d}x$ 可以得出两个截然不同的有限数值（如 $f(x,y) = (x^2-y^2)/(x^2+y^2)^2$ 在 $[0,1]^2$ 上给出 $\\pi/4$ 与 $-\\pi/4$）。',
      },
      {
        condition: '非完备黎曼积分空间 vs 完备勒贝格 $L^2$ 空间',
        behavior: '连续函数空间在 $L^2$ 范数下存在无法收敛于黎曼可积函数的柯西列（如逼近肥康托尔集指示函数），唯有勒贝格完备化才能承接傅里叶 Plancherel 同构。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：狄利克雷函数 $\\mathbf{1}_\\mathbb{Q}$ 为何黎曼不可积却勒贝格可积为 $0$？若去掉勒贝格测度的“可数可加性”，$\\mu(\\mathbb{Q})=0$ 还能推出吗？参考要点：任意子区间均含无理数和有理数故黎曼上下和恒差 $1$；勒贝格靠可数可加性把可数个零测单点相加得 $\\mu(\\mathbb{Q})=\\sum 0=0$，删去可数可加性即无法推出。',
  },

  'ana-complex': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '仅仅把实导数定义里的实数增量换成复数增量，为何就会爆发出“一次可微即无穷次可微、边界锁死内部”的惊人刚性？',
    axioms: [
      {
        name: '复可微性与柯西-黎曼方程（方向无关缩放旋转）',
        statement: '极限 $\\lim_{\\Delta z \\to 0} \\frac{f(z+\\Delta z)-f(z)}{\\Delta z}$ 必须沿复平面 $360^\\circ$ 任意路径一致存在，等价于实可微且满足 $u_x = v_y,\\; u_y = -v_x$。',
        latex: '\\frac{\\partial f}{\\partial \\bar{z}} = 0 \\iff u_x = v_y,\\; u_y = -v_x',
        whyNeeded: '它强行锁死了 $f\'(z)$ 在局部只能是保角共形矩阵，将实部与虚部耦合为调和共轭对。',
      },
      {
        name: '区域单连通性与孤立奇点前提',
        statement: '柯西积分定理 $\\oint_\\gamma f(z)\\,\\mathrm{d}z = 0$ 要求围道内部全解析无洞；留数定理要求奇点孤立以便展开洛朗级数。',
        latex: '\\oint_\\gamma \\frac{\\mathrm{d}z}{z - z_0} = 2\\pi i \\neq 0',
        whyNeeded: '围道内部一旦包住极点或支点，积分立即捕捉到奇点处的 $-1$ 次幂系数（留数），不再为零。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去柯西-黎曼方程（允许依赖共轭变量 $\\bar{z}$）或删去区域全解析性',
        collapse: '函数丧失解析刚性、共形保角性与柯西积分公式，边界值不再决定内部值。',
        minimalBrokenExample: '最简单的复函数 $f(z) = \\bar{z}$ 处处实无穷次光滑，却满足 $\\partial f / \\partial \\bar{z} = 1 \\neq 0$，在复平面上处处不可微，且 $\\oint_{|z|=1} \\bar{z}\\,\\mathrm{d}z = 2\\pi i \\neq 0$！',
      },
    ],
    counterexamples: [
      {
        title: '满足柯西-黎曼方程却在原点不复可微的 Looman-Menchoff 边界例',
        claimBroken: '只要函数在一点处偏导存在且满足柯西-黎曼方程，它在该点就必然复可微。',
        object: '令 $f(z) = \\frac{xy(x+iy)}{x^2+y^2}$ ($z\\neq 0$), $f(0)=0$（或 $e^{-1/z^4}$）：在原点沿坐标轴偏导均为 $0$ 从而满足 CR 方程，但沿 $y=x$ 方向差商极限为 $(1+i)/2 \\neq 0$！',
        latex: 'u_x(0)=v_y(0)=u_y(0)=v_x(0)=0, \\quad \\lim_{t\\to 0}\\frac{f(t+it)}{t+it} = \\frac{1}{2} \\neq 0',
        takeaway: 'CR 方程成立必须配合实函数在一点的“实可微性”（或偏导连续性），才能等价推出复可微。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '遇到本性奇点（如 $e^{1/z}$ 在 $z=0$）或多值支点（如 $\\ln z,\\; \\sqrt{z}$）',
        behavior: 'Casorati-Weierstrass 与 Picard 大定理表明：在本性奇点任意小邻域内，函数几乎取遍整个复平面一切值无穷多次；支点则需割缝或黎曼面单值化。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何在实数上存在非零的有界光滑函数 $\\sin x$，而在复平面上有界整函数却必为常数（刘维尔定理）？参考要点：$\\sin z = (e^{iz}-e^{-iz})/(2i)$ 在虚轴方向指数爆炸无界；柯西导数估计 $|f\'(z_0)|\\le M/R$ 在整函数上可令 $R\\to\\infty$ 强迫 $f\'\\equiv 0$。',
  },

  'ana-functional': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '把向量推向无穷维函数空间后，有限维线性代数的哪些直觉存活下来了，又有哪些惨烈阵亡？',
    axioms: [
      {
        name: '空间完备性（巴拿赫/希尔伯特基石）',
        statement: '空间中每一柯西序列必收敛于该空间内部元素，不留“空洞”。',
        latex: '\\|x_m - x_n\\| \\to 0 \\implies \\exists x \\in \\mathcal{H}:\\; \\|x_n - x\\| \\to 0',
        whyNeeded: '希尔伯特投影定理、巴拿赫压缩不动点、闭图像定理与一致有界原理全部以完备性为生死命脉。',
      },
      {
        name: '平行四边形法则（内积空间与一般赋范空间的分野）',
        statement: '范数由内积诱导当且仅当满足 $\\|x+y\\|^2 + \\|x-y\\|^2 = 2(\\|x\\|^2 + \\|y\\|^2)$。',
        latex: '\\|x+y\\|^2 + \\|x-y\\|^2 = 2(\\|x\\|^2 + \\|y\\|^2)',
        whyNeeded: '它赋予希尔伯特空间严格凸性与正交分解 $\\mathcal{H} = M \\oplus M^\\perp$，支撑里斯表示定理与正交投影唯一性。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去完备性（如仅在多项式空间或连续函数空间 $C([0,1])$ 配 $L^2$ 范数）或删去子空间闭性',
        collapse: '最佳逼近投影点可能掉出空间之外而不存在，巴拿赫不动点迭代可能滑向空间外部空洞，里斯表示定理失效。',
        minimalBrokenExample: '在非完备内积空间 $C([-1,1])$（配 $L^2$ 范数）中，阶跃函数的连续逼近列构成柯西列却无极限，到子空间 $\\{f: \\int_0^1 f = 0\\}$ 的最近点投影可能不存在。',
      },
    ],
    counterexamples: [
      {
        title: '无穷维有界闭单位球不紧致 & 线性算子可以无任何特征值',
        claimBroken: '希尔伯特空间中任意有界序列必有收敛子列；且任意非零有界线性算子至少有一个复特征值。',
        object: '标准正交基 $\\{e_n\\}_{n=1}^\\infty$ 全部落在单位球面上，但任意两项距离 $\\|e_m - e_n\\| = \\sqrt{2}$，无任何收敛子列；$\\ell^2$ 上的右移算子 $S(x_1,x_2,\\dots)=(0,x_1,x_2,\\dots)$ 没有任何特征值！',
        latex: '\\|e_m - e_n\\|_2 = \\sqrt{2} \\;(m\\neq n); \\qquad S x = \\lambda x \\implies x = 0',
        takeaway: '海涅-博雷尔紧致性与代数基本定理在无穷维全面失效，必须引入弱收敛、紧算子与连续谱概念。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '无界算子（如量子力学微分算子 $D = -i\\frac{\\mathrm{d}}{\\mathrm{d}x}$）定义在稠密子空间上',
        behavior: '算子不再处处连续且定义域与自伴扩张边界条件直接决定物理能谱，必须谨慎区分“对称算子”与“自伴算子”。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何 $L^1([0,1])$ 范数无法由任何内积诱导？为何无穷维希尔伯特空间上的右移算子没有特征值？参考要点：验证 $f=\\mathbf{1}_{[0,1/2]}, g=\\mathbf{1}_{[1/2,1]}$ 破坏平行四边形法则（$1^2+1^2 \\neq 2(1/4+1/4)$）；若 $S x = \\lambda x$，首项 $0 = \\lambda x_1$ 递推迫使全部 $x_n=0$。',
  },

  // ==========================================================================
  // 4. GEOMETRY（几何与拓扑流形）
  // ==========================================================================
  'geo-noneuclid': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '欧几里得苦苦守候两千年的第五平行公设究竟为何不可由前四公设证明，松开它之后空间几何如何一分为三？',
    axioms: [
      {
        name: '欧氏前四公设（绝对几何公理基）',
        statement: '两点定直线、线段可无限延长、圆心半径定圆、凡直角皆相等——这是欧氏、双曲与局部黎曼几何共享的底盘。',
        latex: '\\text{Absolute Geometry} = \\{\\text{Axiom I, II, III, IV}\\}',
        whyNeeded: '前四公设完全不锁定空间曲率 $K$，为第五公设的三种相容分叉（$K=0, K<0, K>0$）留出了自由度。',
      },
      {
        name: '第五平行公设（Playfair 等价形式）',
        statement: '过直线 $l$ 外一点 $P$，恰有唯一一条直线与 $l$ 不相交（平行）。',
        latex: '\\exists!\\, l\' \\ni P:\\; l\' \\cap l = \\varnothing \\iff K = 0',
        whyNeeded: '它是等价于“三角形内角和恒为 $\\pi$”“勾股定理精确成立”及“存在任意缩放相似三角形”的唯一开关。',
      },
      {
        name: '高斯-博内常曲率角亏定律',
        statement: '常高斯曲率 $K$ 曲面上的测地三角形，其内角和偏离 $\\pi$ 的角盈/角亏精确正比于曲率与面积之积。',
        latex: '\\alpha + \\beta + \\gamma - \\pi = K \\cdot \\mathrm{Area}(\\triangle)',
        whyNeeded: '将抽象公理差异直接量化为可测量的内蕴几何不变量，无需跳出空间就能测出宇宙是否弯曲。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '将第五公设改为“过直线外一点存在无穷多条不相交测地线”（双曲几何 $K < 0$）',
        collapse: '三角形内角和严格小于 $180^\\circ$，相似三角形彻底消失（三角相等必全等！），圆周长随半径呈指数增长 $2\\pi\\sinh r$。',
        minimalBrokenExample: '庞加莱圆盘内任意理想三角形（顶点落在边界圆上）三个内角全为 $0^\\circ$，但面积有限且恒等于最大上界 $\\pi$！',
      },
      {
        droppedAxiom: '将第五公设改为“不存在任何平行线，任意两条测地线必相交”（球面/椭圆几何 $K > 0$）',
        collapse: '三角形内角和严格大于 $180^\\circ$，同时还迫使放宽第二公设（测地线有限闭合，如大圆）与唯一两点定直线（对跖点有无穷多大圆）。',
        minimalBrokenExample: '地球仪上由赤道段与两条相差 $90^\\circ$ 经线围成的球面三角形，三个角全为 $90^\\circ$，内角和高达 $270^\\circ$！',
      },
    ],
    counterexamples: [
      {
        title: '庞加莱圆盘模型击穿“第五公设可由前四公设证明”千年迷梦',
        claimBroken: '第五平行公设是冗余的，只要技巧足够高明，必能从欧氏前四公设逻辑推导出来。',
        object: '庞加莱圆盘 $\\mathbb{D} = \\{x^2+y^2 < 1\\}$ 完全建在欧氏几何内部，将与边界正交的圆弧定义为“直线”，严格满足前四公设却违背第五公设。',
        latex: '\\mathrm{Con}(\\text{Euclidean}) \\implies \\mathrm{Con}(\\text{Hyperbolic}) \\implies \\text{Axiom V 独立}',
        takeaway: '相对一致性模型法成为现代逻辑证明公理独立性的范式：若双曲几何有矛盾，欧氏几何自身也会立刻崩溃。',
      },
      {
        title: '双曲空间中不存在非全等的“相似三角形”',
        claimBroken: '无论在何种常曲率几何中，总可以把一个三角形按比例放大 $2$ 倍而保持三个内角不变。',
        object: '在 $K = -1$ 双曲平面中，由 $\\mathrm{Area}(\\triangle) = \\pi - (\\alpha+\\beta+\\gamma)$，内角一旦锁死，面积与全部边长（由双曲第二余弦定理）即被绝对锁死！',
        latex: '\\triangle_1 \\sim \\triangle_2 \\;\\text{in } \\mathbb{H}^2 \\implies \\mathrm{Area}(\\triangle_1) = \\mathrm{Area}(\\triangle_2) \\implies \\triangle_1 \\cong \\triangle_2',
        takeaway: '弯曲空间天生自带绝对长度标尺 $R = 1/\\sqrt{|K|}$，标度不变性（相似性）是平直欧氏空间 $K=0$ 独享的特权！',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '当测地三角形尺度远小于曲率半径（$r \\ll 1/\\sqrt{|K|}$）时',
        behavior: '球面余弦与双曲余弦公式二阶展开均精确退化为欧氏勾股定理 $c^2 \\approx a^2 + b^2 - 2ab\\cos C$，即弯曲流形局部渐近平直。',
      },
      {
        condition: '双曲平面整体等距嵌入三维欧氏空间 $\\mathbb{R}^3$（希尔伯特 1901 定理）',
        behavior: '尽管局部可做成伪球面，但完整的常负曲率双曲平面 $\\mathbb{H}^2$ 不可能光滑无奇点地等距嵌入 $\\mathbb{R}^3$，必须借助庞加莱圆盘等保角模型表达。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何在双曲几何中“三个角分别相等的两个三角形必然全等”？庞加莱圆盘为何足以证明第五公设独立于前四公设？参考要点：内角和直接锁死面积 $\\pi - (\\alpha+\\beta+\\gamma)$ 且双曲第二余弦定理用三角唯一确定边长；庞加莱圆盘在欧氏几何内造出了前四公设真而第五公设假的模型。',
  },

  'geo-projective': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '当透视投影把长度、角度和平行关系全部扭曲时，射影几何究竟靠哪项更深层的不变量把空间秩序重新钉死？',
    axioms: [
      {
        name: '无穷远点补全与点线完全对偶公理',
        statement: '射影平面 $\\mathbb{RP}^2$ 中任意两不同点确定唯一一条直线，且任意两不同直线（含原平行线）必交于唯一一点。',
        latex: '\\mathbf{x} \\sim \\lambda \\mathbf{x} \\in \\mathbb{R}^3\\setminus\\{\\mathbf{0}\\}, \\qquad \\mathbf{l}^\\top \\mathbf{x} = 0',
        whyNeeded: '彻底消除欧氏几何中“平行例外”，使齐次坐标下点与线完全互换对称，所有透视变换化为线性矩阵 $H \\in PGL(3)$。',
      },
      {
        name: 'Delaunay 空外接圆准则（计算几何最优剖分前提）',
        statement: '平面点集三角剖分的每个三角形外接圆内部严格不包含任何其他输入点（一般位置下无四点共圆）。',
        latex: '\\forall \\triangle_{ijk} \\in \\mathcal{D}(P),\\; \\forall p \\in P\\setminus\\{i,j,k\\}:\\; p \\notin \\mathrm{int}(\\mathrm{Circ}(\\triangle_{ijk}))',
        whyNeeded: '它等价于三维抛物面提升下凸壳，在所有剖分中最大化最小角，防止有限元网格出现狭长病态尖角。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在单应估计中删去“四点一般位置（无任意三点共线）”条件',
        collapse: '8 个齐次线性方程出现线性相关导致矩阵秩亏，单应矩阵 $H$ 失去唯一解，透视校正瞬间坍缩。',
        minimalBrokenExample: '若选用的 4 组特征点中有 3 点共线，则该直线外的自由度无法被约束，存在无穷多个不同单应矩阵将它们映到同一目标。',
      },
    ],
    counterexamples: [
      {
        title: '长度比与中点在射影变换下不再守恒',
        claimBroken: '透视拍照虽然改变线段长度，但线段的中点在照片里依然是投影线段的中点。',
        object: '等距铁轨枕木在透视画面中越远越密，中点严重偏向远端灭点；唯有共线四点的**交比** $(A,B;C,D)$ 严格保持不变。',
        latex: '\\frac{AC}{BC} \\neq \\frac{A\'C\'}{B\'C\'}, \\qquad (A,B;C,D) = (A\',B\';C\',D\')',
        takeaway: '仿射变换保中点与平行，射影变换连中点都破坏，唯有四点交比是透视摄影真正的数学 DNA。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: 'Delaunay 剖分遇到四点及以上严格共圆（退化构型）',
        behavior: '剖分失去唯一性（对角线两种切法皆满足空圆条件），算法需借助符号微扰（Simulation of Simplicity）稳定择优。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么三维空间中的欧氏平移不是 $3\\times 3$ 线性变换，却在齐次坐标下变成了 $4\\times 4$ 矩阵乘法？参考要点：平移 $\\mathbf{x}\\mapsto\\mathbf{x}+\\mathbf{t}$ 不保持原点（$\\mathbf{0}\\mapsto\\mathbf{t}\\neq\\mathbf{0}$）；升一维至 $(\\mathbf{x},1)^\\top$ 后，仿射平移变成高维线性剪切变换。',
  },

  'geo-topology': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '脱去长度、角度和曲率之后，什么性质在任意连续橡胶形变下依然纹丝不动，又如何锁住不动点与曲面分类？',
    axioms: [
      {
        name: '开集公理与连续性（原像保开）',
        statement: '拓扑空间由包含空集与全集、对任意并与有限交封闭的开集族定义；映射连续当且仅当任意开集的原像为开集。',
        latex: 'f: X \\to Y \\text{ 连续} \\iff \\forall U \\in \\tau_Y,\\; f^{-1}(U) \\in \\tau_X',
        whyNeeded: '彻底摆脱距离函数 $\\varepsilon$-$\\delta$，使“邻近性”成为纯集合论结构，定义同胚等价类。',
      },
      {
        name: '紧致性与连通性（布劳威尔不动点基石）',
        statement: '紧致空间中任意开覆盖均有有限子覆盖；闭圆盘 $D^n$ 的紧致、凸与无洞（可缩性）保证任何连续自映射必有不动点。',
        latex: 'f \\in C(D^n, D^n) \\implies \\exists x^* \\in D^n:\\; f(x^*) = x^*',
        whyNeeded: '缺紧致或添一个孔洞（如圆环/圆周），连续自映射便可像旋转一样彻底避开任何不动点。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去布劳威尔不动点定理中的闭紧性或无洞性（改为开圆盘或挖去圆心成圆环）',
        collapse: '不动点保证立即消失：流线可以把点无休止地推向缺失边界或绕洞永动旋转。',
        minimalBrokenExample: '① 开区间 $(0,1)$ 上的 $f(x) = x/2$ 连续但无不动点；② 圆周 $S^1$（有洞）上旋转 $90^\\circ$ 连续且紧致，却无任何不动点！',
      },
    ],
    counterexamples: [
      {
        title: '连续双射未必是同胚（逆映射可以断裂）',
        claimBroken: '若拓扑空间之间存在既连续又一一对应的双射 $f: X \\to Y$，则 $X$ 与 $Y$ 必然同胚。',
        object: '半开区间 $[0, 2\\pi)$ 经 $f(t) = e^{it}$ 连续双射到单位圆周 $S^1$，但逆映射在 $1$ 处硬生生撕开圆周而不连续！',
        latex: 'f(t) = e^{it}: [0, 2\\pi) \\to S^1 \\text{ 连续双射}, \\quad f^{-1} \\text{ 在 } (1,0) \\text{ 处不连续}',
        takeaway: '只有当定义域紧致且值域豪斯多夫（Hausdorff）时，连续双射才自动保证逆映射连续成为同胚。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '欧拉公式 $V - E + F = 2$ 遭遇非球面多面体（如亏格 $g \\ge 1$ 环面）',
        behavior: '欧拉示性数变为 $\\chi = 2 - 2g$（环面 $g=1$ 时 $\\chi = 0$），且对非定向闭曲面（如克莱因瓶）则服从 $\\chi = 2 - k$。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么咖啡杯和甜甜圈同胚（$\\chi = 0$），而球面与甜甜圈不同胚？在无限维空间中海涅-博雷尔定理（闭有界 $\\iff$ 紧致）还成立吗？参考要点：咖啡杯与环面亏格同为 $g=1$、基本群同构，而球面 $g=0, \\chi=2$；无限维中闭单位球有界闭但不紧致。',
  },

  'geo-riemann': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '如果生物永远无法离开曲面去“从外部高维俯视”，它仅靠曲面内部量长度和平行移动，究竟能否测出空间的弯曲？',
    axioms: [
      {
        name: '正定黎曼度规张量 $g_{ij}$（内蕴测距公理）',
        statement: '在光滑流形每点切空间赋予光滑变化的对称正定双线性型 $g_p(\\mathbf{u},\\mathbf{v})$，用于定义弧长、夹角与体积。',
        latex: '\\mathrm{d}s^2 = \\sum_{i,j} g_{ij}(x)\\,\\mathrm{d}x^i \\mathrm{d}x^j, \\qquad g_{ij}=g_{ji},\\; g \\succ 0',
        whyNeeded: '度规是黎曼几何唯一输入数据——高斯绝妙定理表明内蕴曲率完全由 $g_{ij}$ 及其一、二阶偏导决定，与外部嵌入无关！',
      },
      {
        name: 'Levi-Civita 联络双公理（度规相容 + 无挠）',
        statement: '联络 $\\nabla$ 同时满足保持内积 $\\nabla g = 0$（平行移动不改长度与夹角）与无挠性 $\\nabla_X Y - \\nabla_Y X = [X, Y]$。',
        latex: '\\nabla g = 0, \\qquad T(X,Y) = \\nabla_X Y - \\nabla_Y X - [X,Y] = 0',
        whyNeeded: '黎曼几何基本定理证明这两条公理唯一锁死了克里斯托费尔符号 $\\Gamma^k_{ij}$，使“最直路径（测地线）”与“最短路径”重合。',
      },
      {
        name: '曲率作为平行移动非对易度（和乐群 Holonomy）',
        statement: '黎曼曲率张量 $R(X,Y)Z = \\nabla_X\\nabla_Y Z - \\nabla_Y\\nabla_X Z - \\nabla_{[X,Y]}Z$ 度量沿无穷小闭环平行移动后的切向量转角偏差。',
        latex: 'R(X,Y)Z = [\\nabla_X, \\nabla_Y]Z - \\nabla_{[X,Y]}Z',
        whyNeeded: '曲率为零当且仅当空间局部等距于平直欧氏空间；非零曲率驱动测地线偏离（广义相对论潮汐引力）。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去无挠性或度规相容性（允许有挠联络或非度规联络）',
        collapse: '唯一联络定理崩溃：平行移动可能拉伸向量长度，且自平行曲线不再等同于弧长极值（测地线），广义相对论需扩展至爱因斯坦-嘉当理论。',
        minimalBrokenExample: '在平直 $\\mathbb{R}^2$ 上赋予非零常挠率联络，切向量沿直线平行移动会发生旋转，测地线与欧氏直线分道扬镳。',
      },
      {
        droppedAxiom: '混淆外蕴曲率（平均曲率/主曲率）与内蕴高斯曲率 $K = \\kappa_1 \\kappa_2$',
        collapse: '把可展曲面误判为内蕴弯曲，或以为可以通过等距弯曲把球面无褶皱铺平（地图投影必失真定理崩溃）。',
        minimalBrokenExample: '圆柱面在 $\\mathbb{R}^3$ 中看似弯曲（$\\kappa_1 = 1/R, \\kappa_2 = 0$），但高斯曲率 $K = 0$，剪开即可无拉伸展平；而球面 $K=1/R^2 > 0$，任何平面地图必然扭曲距离或面积！',
      },
    ],
    counterexamples: [
      {
        title: '圆柱面反例：外蕴弯曲却内蕴绝对平直（高斯绝妙定理）',
        claimBroken: '只要曲面在三维空间中视觉上是弯的，生活在曲面上的二维生物就一定能测出非零曲率。',
        object: '半径为 $R$ 的圆柱面 $x^2+y^2=R^2$ 具有局部等距参数化 $(\\theta, z) \\mapsto (R\\cos\\theta, R\\sin\\theta, z)$，其第一基本形式 $\\mathrm{d}s^2 = R^2\\mathrm{d}\\theta^2 + \\mathrm{d}z^2$ 与平直平面完全等距，高斯曲率 $K \\equiv 0$！',
        latex: 'H = \\frac{1}{2R} \\neq 0 \\;(\\text{外蕴弯}), \\qquad K = \\kappa_1\\kappa_2 = \\frac{1}{R}\\cdot 0 = 0 \\;(\\text{内蕴平})',
        takeaway: '高斯曲率是内蕴不变量：卷起一张纸不改纸面任何距离与内角和，所以 $K$ 纹丝不动；而吃披萨时把饼身横卷变挺，正因横向曲率迫使纵向曲率归零！',
      },
      {
        title: '测地线未必是全局最短路径（共轭点与割迹边界）',
        claimBroken: '流形上连接两点的任意测地线一定是这两点之间的最短曲线。',
        object: '在球面上，从北京沿大圆向南绕过南极再回到纽约的大圆优弧严格满足测地线方程，却比劣弧长得多；北极到南极存在无穷多条等长测地线。',
        latex: '\\nabla_{\\dot\\gamma}\\dot\\gamma = 0 \\not\\implies L(\\gamma) = d(p,q) \\;(\\text{超出割迹 } \\mathrm{Cut}(p))',
        takeaway: '测地线仅保证是长度泛函的“局部驻点（一阶变分为零）”，越过第一个共轭点后就丧失局部最短性。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '从正定黎曼度规进入洛伦兹伪黎曼度规（广义相对论时空签名 $(-,+,+,+)$）',
        behavior: '类时测地线不再是弧长极小而是固有时**极大值**（双生子佯谬）；且霍普夫-里诺（Hopf-Rinow）完备性定理不再直接成立（导致黑洞奇点定理）。',
      },
      {
        condition: '高斯-博内定理 $\\int_M K\\,\\mathrm{d}A = 2\\pi\\chi(M)$ 当曲面带边界 $\\partial M$ 时',
        behavior: '必须补入边界测地曲率积分项 $\\int_{\\partial M} \\kappa_g\\,\\mathrm{d}s$ 及拐角外角和，整体拓扑不变量由内部曲率与边界弯折共同分担。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何无法制作一张同时保持所有距离和角度完全不失真的世界平面地图？高斯-博内定理如何把局部几何曲率 $K$ 锁死到全局拓扑亏格 $g$ 上？参考要点：球面 $K=1/R^2>0$ 而平面 $K=0$，由高斯绝妙定理二者绝无局部等距映射；$\\int_M K\\,\\mathrm{d}A = 2\\pi(2-2g)$ 说明无论怎么揉捏环面（$g=1$），其总高斯曲率积分恒为 $0$。',
  },

  'geo-symplectic': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '相空间演化为何像不可压缩的几何流体般守恒辛面积，而规范场又如何把电磁力与杨-米尔斯力还原为纤维丛曲率？',
    axioms: [
      {
        name: '辛 2-形式的闭合性与非退化性',
        statement: '偶数维流形 $M^{2n}$ 上的 2-形式 $\\omega$ 满足闭性 $\\mathrm{d}\\omega = 0$ 与非退化性（$\\omega^n$ 为处处非零体积形式）。',
        latex: '\\mathrm{d}\\omega = 0, \\qquad \\omega^n \\neq 0',
        whyNeeded: '非退化性使任意哈密顿量 $H$ 唯一确定演化向量场 $\\iota_{X_H}\\omega = \\mathrm{d}H$；闭性通过嘉当魔术公式保证哈密顿流严格保辛。',
      },
      {
        name: '局部规范不变性公理',
        statement: '物理可观测量与作用量必须在纤维丛的局部对称群变换 $g(x) \\in G$ 下保持不变，迫使普通导数升级为协变导数 $D_A = \\mathrm{d} + A$。',
        latex: 'F = \\mathrm{d}A + A \\wedge A \\implies F\' = g^{-1} F g',
        whyNeeded: '若不引入联络 1-形式 $A$（规范势），局域相位/标架变换的导数项无法抵消，规范场交互作用随之消失。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '用非辛数值格式（如显式欧拉或标准 RK4）破坏离散流的保辛性',
        collapse: '相空间面积随时间系统性膨胀或收缩，长时程轨道能量出现单调世俗漂移，行星/分子模拟彻底失真。',
        minimalBrokenExample: '对简谐振子 $H = \\frac{1}{2}(p^2+q^2)$，显式欧拉每步把相空间面积放大 $(1 + \\Delta t^2)$ 倍，轨道螺旋外逃；而辛欧拉精确保持面积 $=1$，能量永久有界振荡！',
      },
    ],
    counterexamples: [
      {
        title: '格罗莫夫非挤压定理：保体积不等于保辛',
        claimBroken: '在 $2n$ 维相空间（$n \\ge 2$）中，只要变换保持 $2n$ 维相空间总体积不变，就能把半径 $R$ 的相空间球任意压细塞进半径 $r < R$ 的圆柱中。',
        object: 'Gromov（1985）证明：半径为 $R$ 的辛球 $B^{2n}(R)$ 只有当 $r \\ge R$ 时才能辛嵌入辛圆柱 $Z^{2n}(r) = B^2(r) \\times \\mathbb{R}^{2n-2}$ 中！',
        latex: '\\mathrm{Vol}(B^{2n}(R)) < \\infty = \\mathrm{Vol}(Z^{2n}(r)), \\quad \\text{但 } B^{2n}(R) \\hookrightarrow_{\\text{symp}} Z^{2n}(r) \\iff R \\le r',
        takeaway: '辛几何比单纯的保体积（刘维尔定理）刚硬得多，存在“辛骆驼穿不过针眼”的二维面积刚性障碍。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '奇数维流形（如 $\\mathbb{R}^3$ 或 $S^3$）上试图定义辛结构',
        behavior: '任何反对称矩阵在奇数维行列式恒为 $0$（必退化），故辛流形维数必为偶数，奇数维对应的是接触几何（Contact Geometry）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何达布定理说所有同维辛流形局部完全一样（无局部曲率），但辛流形仍具有深刻的全局刚性？参考要点：达布定理总能把 $\\omega$ 局部拉直为 $\\sum \\mathrm{d}q^i\\wedge\\mathrm{d}p_i$，但全局上存在格罗莫夫辛容量、阿诺德猜想不动点下界等拓扑不变量。',
  },

  'geo-tda': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '面对杂乱无章的高维含噪点云，持续同调如何靠“边界的边界为零”与多尺度滤流把真正的拓扑孔洞从噪声尘埃中筛出来？',
    axioms: [
      {
        name: '链复形核心公理 $\\partial_{k-1} \\circ \\partial_k = 0$',
        statement: '任意 $k$-单形链的边界本身没有边界，从而保证边界子群包含在闭链子群内（$\\operatorname{Im}\\partial_{k+1} \\subseteq \\ker\\partial_k$）。',
        latex: '\\partial_{k-1} \\circ \\partial_k = 0 \\implies H_k = \\ker\\partial_k / \\operatorname{Im}\\partial_{k+1}',
        whyNeeded: '只有 $\\partial^2=0$ 才让“闭链模去边界”的商群（同调群 $H_k$）良定义，贝蒂数 $\\beta_k = \\operatorname{rank} H_k$ 才能精确数出 $k$ 维孔洞。',
      },
      {
        name: '滤流嵌套单调性（持久性条码存在前提）',
        statement: '随着距离阈值 $\\varepsilon_1 \\le \\varepsilon_2$ 增大，Vietoris-Rips 复形满足嵌套包含 $K_{\\varepsilon_1} \\subseteq K_{\\varepsilon_2}$，诱导同调线性映射序列。',
        latex: 'K_{\\varepsilon_1} \\subseteq K_{\\varepsilon_2} \\implies H_k(K_{\\varepsilon_1}) \\to H_k(K_{\\varepsilon_2})',
        whyNeeded: '嵌套滤流使得持续模可唯一分解为区间条码 $(b_i, d_i)$，并通过 Cohen-Steiner 稳定性定理抗拒点云扰动。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去多尺度滤流，仅在单一固定半径 $\\varepsilon$ 下计算同调',
        collapse: '半径太小只看到散点噪声（$\\beta_0 = N$），半径太大所有洞瞬间被高维单形填死（$\\beta_1 = 0$），结果对微调参数极度脆弱。',
        minimalBrokenExample: '圆环点云取 $\\varepsilon$ 小于采样间距则 $\\beta_1=0$，取 $\\varepsilon$ 超过圆环直径也 $\\beta_1=0$，唯有追踪全尺度条码长度 $d-b$ 才能稳定识别真实主环。',
      },
    ],
    counterexamples: [
      {
        title: '相同贝蒂数未必代表同伦等价空间',
        claimBroken: '只要两个空间各阶同调群（所有贝蒂数）完全相同，它们在拓扑上就是等价的。',
        object: '三维球面 $S^3$ 与庞加莱同调球面 $\\Sigma^3 = SO(3)/I$ 具有完全相同的各阶整系数同调群（$H_0=H_3=\\mathbb{Z}, H_1=H_2=0$），但 $\\pi_1(S^3)=0$ 而 $|\\pi_1(\\Sigma^3)|=120$！',
        latex: 'H_*(\\Sigma^3;\\mathbb{Z}) \\cong H_*(S^3;\\mathbb{Z}), \\qquad \\pi_1(\\Sigma^3) \\neq \\pi_1(S^3)',
        takeaway: '同调群是基本群的阿贝尔化与高维线性影子：计算极快（线性代数）且极其稳健，但会遗忘非阿贝尔扭转与杯积信息。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '极少数远离主体点云的野值离群点（Outlier）',
        behavior: '瓶颈距离稳定性保证离群点若落在环心会迅速在极小 $\\varepsilon$ 刺破主环缩短条码寿命，实务中需先做密度滤波或使用 DTM（Distance-to-Measure）滤流。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：持续条码中“长条码”与“短条码”分别对应什么数学含义？为什么 Cohen-Steiner 稳定性定理对含噪数据至关重要？参考要点：长条码代表跨越多尺度的真实拓扑特征，贴近对角线的短条码多为采样噪声；稳定性定理保证点云扰动 $\\delta$ 至多移动持久图各点 $\\delta$ 距离，绝不把真信号震碎。',
  },
  // ==========================================================================
  // 5. DYNAMICS（微分方程与动力系统）
  // ==========================================================================
  'dyn-transform': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '拉普拉斯与 Z 变换为何能把难缠的时域微分和卷积化成复平面上的多项式乘除法，复平面极点究竟编码了什么？',
    axioms: [
      {
        name: '线性时不变性（LTI 公理）',
        statement: '系统算子 $\\mathcal{T}$ 同时满足叠加性（线性）与时间平移不变性，使复指数 $e^{st}$ 成为其精确特征函数。',
        latex: '\\mathcal{T}\\{e^{st}\\} = H(s)\\, e^{st}, \\qquad (h * u)(t) \\xleftrightarrow{\\mathcal{L}} H(s) U(s)',
        whyNeeded: '只有 LTI 系统才能用单个冲激响应 $h(t)$ 与传递函数 $H(s)$ 彻底刻画一切输入输出映射。',
      },
      {
        name: '收敛域（ROC）与因果稳定性条件',
        statement: '变换积分 $\\int_0^\\infty f(t)e^{-st}\\,\\mathrm{d}t$ 仅在收敛域内有效；因果有理系统 BIBO 稳定要求收敛域包含虚轴（即极点全在 $\\operatorname{Re}(s) < 0$ / $|z| < 1$）。',
        latex: '\\text{Causal BIBO Stable} \\iff \\forall p_i,\\; \\operatorname{Re}(p_i) < 0 \\;(\\text{或 } |p_i| < 1)',
        whyNeeded: '同一代数表达式 $H(s)$ 配不同 ROC 对应截然不同的因果/反因果时域信号；不看 ROC 就会反演错信号。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去终值定理的稳定性前提（忽略 $sF(s)$ 存在右半平面或虚轴极点）',
        collapse: '公式 $\\lim_{s\\to 0} sF(s)$ 照样算出一个有限数字，但真实时域信号其实发散爆炸或永续振荡，给出致命误判！',
        minimalBrokenExample: '对发散信号 $f(t) = e^{t}$（$F(s)=\\frac{1}{s-1}$），盲套终值定理得出 $\\lim_{s\\to 0}\\frac{s}{s-1} = 0$，与真实极限 $+\\infty$ 南辕北辙！',
      },
    ],
    counterexamples: [
      {
        title: '虚轴单极点（无阻尼振荡）的终值定理与 BIBO 失效',
        claimBroken: '只要系统的极点实部 $\\operatorname{Re}(p_i) \\le 0$（不大于零），该系统就一定 BIBO 稳定且满足终值定理。',
        object: '无阻尼谐振子 $H(s) = \\frac{1}{s^2 + 1}$ 极点在 $\\pm i$（实部等于 $0$）；输入有界共振信号 $\\sin t$ 时输出为 $\\frac{1}{2}(\\sin t - t\\cos t)$ 线性发散至无穷！',
        latex: 'H(s) = \\frac{1}{s^2 + 1}, \\quad u(t) = \\sin t \\implies y(t) \\sim -\\frac{t}{2}\\cos t \\to \\infty',
        takeaway: 'BIBO 稳定要求极点**严格**位于左半平面（$\\operatorname{Re}(p_i) < 0$）；落在虚轴边界上属于临界稳定，遇共振即发散。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非最小相位系统（右半平面存在零点）或时变/非线性反馈回路',
        behavior: '阶跃响应会出现初始反向超调（逆响应），且非线性耦合使传递函数 $H(s)$ 概念整体失效，须切入状态空间与李雅普诺夫分析。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何对 $f(t)=e^{2t}$ 盲目套用终值定理 $\\lim_{s\\to 0}sF(s)$ 会得到荒谬的 $0$？连续系统极点如何通过采样周期 $T$ 映射为离散 Z 平面极点？参考要点：$sF(s)=s/(s-2)$ 在右半平面 $s=2$ 有极点违背终值定理前提；离散化映射为 $z = e^{sT}$，把左半平面 $\\operatorname{Re}(s)<0$ 映进单位圆 $|z|<1$。',
  },

  'dyn-ode': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '决定论的常微分方程为何并非总有唯一解，又如何不求显式解就能用李雅普诺夫函数判定系统生死稳定？',
    axioms: [
      {
        name: '局部 Lipschitz 连续性（唯一性铁律）',
        statement: '一阶系统 $\\dot{x} = f(t, x)$ 在初值邻域存在**唯一**解的核心前提是 $f$ 对状态 $x$ 满足 $|f(t,x_1)-f(t,x_2)| \\le L|x_1-x_2|$。',
        latex: '|f(t, x_1) - f(t, x_2)| \\le L |x_1 - x_2| \\implies \\exists!\\, x(t) \\text{ locally}',
        whyNeeded: '连续性只保证解的存在（皮亚诺定理），唯有 Lipschitz 条件保证压缩映射唯一性，阻止相空间轨线彼此相交。',
      },
      {
        name: '李雅普诺夫能量单调递减公理',
        statement: '若在平衡点邻域存在正定光滑函数 $V(x)$ 使沿轨线导数 $\\dot{V}(x) = \\nabla V \\cdot f(x) \\le 0$（严格 $<0$），则平衡点稳定（渐近稳定）。',
        latex: 'V(x) > 0\\;(x\\neq 0),\\; V(0)=0,\\; \\dot{V}(x) < 0 \\implies x^*=0 \\text{ 渐近稳定}',
        whyNeeded: '无需解出非线性方程解析解，仅凭“广义能量盆地只降不升”的拓扑锁死即可证明全局或局部稳定。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去 Lipschitz 条件（仅保留 $f(x)$ 连续）',
        collapse: '决定论崩溃：同一初始状态在未来可以任意时刻分叉出无穷多条完全合法的不同解轨迹！',
        minimalBrokenExample: '方程 $\\dot{x} = 2\\sqrt{|x|},\\; x(0) = 0$ 在 $x=0$ 处连续但斜率无穷（非 Lipschitz）：既有零解 $x(t)\\equiv 0$，也有对任意 $t_0 \\ge 0$ 在 $t_0$ 时刻突然起跳的解 $(t-t_0)_+^2$！',
      },
    ],
    counterexamples: [
      {
        title: '有限时间爆破（局部 Lipschitz 无法保证全局存在）',
        claimBroken: '只要右端函数 $f(x)$ 无穷次光滑（如多项式），微分方程的解就一定对所有时间 $t \\in [0, \\infty)$ 存在。',
        object: '极简光滑方程 $\\dot{x} = x^2,\\; x(0) = 1$ 的唯一解为 $x(t) = \\frac{1}{1-t}$，在有限时间 $t = 1$ 处冲向无穷大！',
        latex: '\\dot{x} = x^2,\\; x(0)=1 \\implies x(t) = \\frac{1}{1-t} \\to +\\infty \\text{ as } t \\to 1^-',
        takeaway: '局部 Lipschitz 只保证小时间窗内的唯一解；要保证全时间存在，需全局线性增长界或不变紧区域（如 SIR 中 $S+I+R=1$）。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非双曲平衡点（雅可比矩阵特征值实部等于 $0$）套用哈特曼-格罗布曼线性化定理',
        behavior: '线性化失效！高阶非线性项可把线性中心变成稳定螺旋或不稳定螺旋（如 $\\dot{r} = \\pm r^3,\\; \\dot{\\theta}=1$），须使用中心流形定理或李雅普诺夫函数。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何光滑方程 $\\dot{x}=x^2$ 的解会在有限时间爆破，而 SIR 传染病模型却不会？在 $R_0 = \\beta/\\gamma > 1$ 时为何不用全员免疫就能阻止爆发？参考要点：SIR 受正单纯形 $S+I+R=1$ 紧区域约束故全局有界；只需初始易感比例 $S_0 < 1/R_0$ 即有效再生数 $R_0 S_0 < 1$，感染数立即单调衰减。',
  },

  'dyn-fourier': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '为什么时域里越尖锐的信号频谱就越宽广，而连续方波的傅里叶级数在跳跃点旁永远抹不掉那 9% 的 Gibbs 尖角？',
    axioms: [
      {
        name: '普朗歇尔等距公理（$L^2$ 能量守恒）',
        statement: '傅里叶变换是 $L^2(\\mathbb{R})$ 上的酉算子，时域总能量与频域总能量精确相等。',
        latex: '\\int_{-\\infty}^{\\infty} |f(t)|^2\\,\\mathrm{d}t = \\int_{-\\infty}^{\\infty} |\\hat{f}(\\xi)|^2\\,\\mathrm{d}\\xi',
        whyNeeded: '它赋予频域滤波、功率谱估计与正交小波基分解严格的欧氏几何保距基础。',
      },
      {
        name: '奈奎斯特带限采样条件（$f_s > 2 B$）',
        statement: '只有当信号频谱严格支撑在 $[-B, B]$ 且采样率高于最大频率的两倍时，离散采样才能通过 $\\mathrm{sinc}$ 插值无损重建原连续信号。',
        latex: '\\hat{f}(\\xi) = 0 \\;(|\\xi| > B) \\;\\land\\; f_s > 2B \\implies f(t) = \\sum_{n} f(nT)\\,\\mathrm{sinc}\\!\\left(\\frac{t-nT}{T}\\right)',
        whyNeeded: '低于奈奎斯特率会导致高频周期延拓重叠回低频（混叠 Aliasing），信息发生不可逆污染。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去带限条件或降低采样率至 $f_s < 2B$',
        collapse: '高频分量伪装成低频假信号（如车轮倒转错觉），任何后处理滤波器都无法再把混叠频谱分离出来。',
        minimalBrokenExample: '用 $f_s = 1\\,\\mathrm{Hz}$ 采样 $0.9\\,\\mathrm{Hz}$ 的正弦波 $\\sin(2\\pi\\cdot 0.9 t)$，所有采样点与 $-0.1\\,\\mathrm{Hz}$ 的低频波完全重合！',
      },
    ],
    counterexamples: [
      {
        title: 'Gibbs 过冲现象：逐点/L² 收敛却绝不一致收敛',
        claimBroken: '只要增加傅里叶级数的谐波项数 $N \\to \\infty$，方波的截断部分和最大峰值误差就会趋向于 $0$。',
        object: '方波部分和 $S_N(x)$ 在跳变点旁永远保留约 $\\frac{2}{\\pi}\\int_0^\\pi \\frac{\\sin t}{t}\\,\\mathrm{d}t - 1 \\approx 8.95\\%$（双边跳变幅度的 ~9%）的过冲尖峰，只是位置向间断点挤近，高度永不归零！',
        latex: '\\lim_{N\\to\\infty} \\sup_{x} |S_N(x) - f(x)| \\approx 0.0895 \\cdot \\Delta_{\\text{jump}} > 0',
        takeaway: '$L^2$ 能量误差趋零不等于 $L^\\infty$ 最大值误差趋零；实际通信必须用汉宁窗或 Fejér 切萨罗平均压制振铃。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '试图同时将信号在时间与频率上无限压缩（海森堡-加博不确定性原理）',
        behavior: '任何非零 $L^2$ 函数必受 $\\Delta t \\cdot \\Delta \\omega \\ge \\frac{1}{2}$ 铁律限制，不存在既严格时限又严格带限的非零信号，推动了多尺度小波变换诞生。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么不存在既严格有限时长又严格有限带宽的非零信号？FFT 如何把 $O(N^2)$ 的离散傅里叶变换压到 $O(N\\log N)$？参考要点：时限信号傅里叶变换是整函数，若在区间上为零则恒为零（解析延拓）；FFT 利用单位根对称性把偶奇索引递归二分分治。',
  },

  'dyn-pde': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '同样是二阶线性偏微分方程，为何仅改变二阶导数系数符号，就会分裂出信息瞬时传遍、有限波速与不可逆抹平三种截然不同的宇宙？',
    axioms: [
      {
        name: '阿达马适定性（Well-Posedness）三公理',
        statement: '偏微分方程定解问题适定当且仅当解存在、唯一，且连续依赖于初边值数据。',
        latex: '\\|u_1 - u_2\\| \\le C \\|g_1 - g_2\\|',
        whyNeeded: '缺连续依赖性则哪怕 $10^{-12}$ 的测量误差也会在瞬间爆炸，方程无法用于物理预测与数值仿真。',
      },
      {
        name: '主部判别式分类公理（椭圆 / 抛物 / 双曲）',
        statement: '由二阶主部系数判别式 $B^2 - 4AC$ 符号决定特征线实虚性：$<0$ 椭圆（拉普拉斯）、$=0$ 抛物（热传导）、$>0$ 双曲（波动）。',
        latex: '\\Delta = B^2 - 4AC: \\quad (<0\\text{ 椭圆},\\; =0\\text{ 抛物},\\; >0\\text{ 双曲})',
        whyNeeded: '方程类型直接锁死必须配什么边界/初始条件（如椭圆配全封闭边值、双曲配初值+初速度），配错立即不适定！',
      },
    ],
    ablations: [
      {
        droppedAxiom: '将热传导方程 $u_t = \\alpha u_{xx}$ 的时间方向反转（反向热方程 $\\alpha < 0$）',
        collapse: '高频模式 $e^{k^2 t}\\sin(kx)$ 以波数平方指数暴增，阿达马连续依赖性彻底崩塌，反向去模糊极度不适定！',
        minimalBrokenExample: '初值扰动 $u_0(x) = \\frac{1}{k}\\sin(kx)$ 在 $t=0$ 时趋于 $0$，但经反向热演化在任意微小时间 $t>0$ 振幅炸成 $\\frac{1}{k}e^{k^2 t} \\to \\infty$！',
      },
    ],
    counterexamples: [
      {
        title: '拉普拉斯方程柯西初值问题不适定（阿达马经典反例）',
        claimBroken: '只要给定初始位置 $u(x,0)$ 和初始斜率 $u_y(x,0)$，任何二阶偏微分方程的初值问题都是适定的。',
        object: '拉普拉斯方程 $u_{xx}+u_{yy}=0$ 配初值 $u(x,0)=0,\\; u_y(x,0)=\\frac{1}{n}\\sin(nx)$ 的精确解为 $u_n(x,y)=\\frac{1}{n^2}\\sin(nx)\\sinh(ny)$：初值趋于 $0$，但在任意 $y>0$ 处指数爆炸！',
        latex: 'u_n(x,y) = \\frac{1}{n^2}\\sin(nx)\\sinh(ny) \\xrightarrow{n\\to\\infty} \\infty \\quad (\\forall y > 0)',
        takeaway: '椭圆型方程绝不能提柯西初值问题，必须给全封闭边界的 Dirichlet 或 Neumann 边值条件。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '波动方程与热方程的传播速度对比',
        behavior: '波动方程严格服从有限传播速度 $c$（达朗贝尔依赖域 $[x-ct, x+ct]$）；经典热方程的高斯热核对任意 $t>0$ 全空间严格为正，隐含无穷大传播速度（宏观扩散近似的物理边界）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何调和函数（$\\nabla^2 u = 0$）在区域内部绝不能取得严格极大值或极小值？热方程与波动方程对高频锯齿初值的长期演化有何本质区别？参考要点：平均值性质决定内部每点等于周围均值故极值必在边界；热方程以 $e^{-\\alpha k^2 t}$ 瞬间抹平高频，波动方程守恒能量并保持间断沿特征线传播。',
  },

  'dyn-chaos': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '完全不含任何随机噪声的确定性微分方程，究竟必须跨越哪几道维数与非线性门槛，才会涌现出“蝴蝶效应”与奇异吸引子？',
    axioms: [
      {
        name: '三维相空间维度门槛（连续自治流混沌下界）',
        statement: '受庞加莱-本迪克松定理禁令与解轨线不可相交约束，光滑连续自治常微分方程 $\\dot{\\mathbf{x}} = \\mathbf{f}(\\mathbf{x})$ 出现混沌必须满足维数 $n \\ge 3$。',
        latex: '\\text{Continuous Autonomous Chaos} \\implies \\dim(\\mathbf{x}) \\ge 3',
        whyNeeded: '在二维平面内，约当曲线定理把闭合轨线变成不可穿越的墙，轨线无法完成“拉伸后再折叠回内部而不自交”的拓扑动作。',
      },
      {
        name: '非线性耦合与拉伸-折叠机制',
        statement: '线性自治系统 $\\dot{\\mathbf{x}} = A\\mathbf{x}$ 的解仅能呈指数发散、衰减或周期振荡，绝无有界混沌；混沌要求非线性项把相空间局部指数拉伸的同时将全局轨道折回有界区域。',
        latex: '\\lambda_{\\max} = \\lim_{t\\to\\infty}\\frac{1}{t}\\ln\\frac{\\|\\delta \\mathbf{x}(t)\\|}{\\|\\delta \\mathbf{x}(0)\\|} > 0 \\quad \\text{with bounded } \\mathbf{x}(t)',
        whyNeeded: '正最大李雅普诺夫指数 $\\lambda_{\\max}>0$ 与相空间有界性（耗散吸引子 $\\nabla\\cdot\\mathbf{f}<0$）共同构成了蝴蝶效应的数学指纹。',
      },
      {
        name: '耗散相体积收缩与分形维吸引子',
        statement: '洛伦兹系统散度 $\\nabla\\cdot\\mathbf{f} = -(\\sigma + 1 + \\beta) < 0$ 使三维相空间体积以指数速率塌缩至零，却因一正一零一负三个李雅普诺夫指数在折叠中形成分形维数 $D_{KY} \\approx 2.06$ 的奇异吸引子。',
        latex: '\\nabla\\cdot\\mathbf{f} = -(\\sigma + 1 + \\beta) < 0, \\qquad \\lambda_1 > 0 = \\lambda_2 > \\lambda_3,\\; \\sum \\lambda_i < 0',
        whyNeeded: '既要体积塌缩保证吸引子存在，又要在某方向指数拉伸保证敏感性，迫使吸引子既不是 2 维曲面也不是 3 维实体而是分形集合。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '将连续自治流维数从 $n = 3$ 降至 $n = 2$（或去掉洛伦兹方程的二次非线性项 $xz, xy$）',
        collapse: '庞加莱-本迪克松定理立即生效：二维连续自治有界轨线的 $\\omega$-极限集只能是不动点、极限环或异宿环，混沌彻底灭绝！',
        minimalBrokenExample: '二维范德波尔振子（强非线性）无论参数怎么调，最终只能收敛到唯一封闭极限环，最大李雅普诺夫指数 $\\lambda_{\\max} = 0$，绝无混沌。',
      },
      {
        droppedAxiom: '删去“连续时间”限制，改用离散迭代映射 $x_{n+1} = f(x_n)$',
        collapse: '三维维数门槛瞬间瓦解！离散映射允许跳跃跨越而不必连续不自交，仅仅 **1 维**非可逆映射就能爆发完备混沌与倍周期分岔！',
        minimalBrokenExample: '1D Logistic 映射 $x_{n+1} = r x_n (1-x_n)$ 在 $r > 3.5699\\dots$ 进入混沌，$r=4$ 时 $\\lambda = \\ln 2 > 0$，且具有普适费根鲍姆常数 $\\delta \\approx 4.6692$。',
      },
    ],
    counterexamples: [
      {
        title: '1D Logistic 映射击穿“一维系统必无混沌”的笼统说法',
        claimBroken: '因为庞加莱-本迪克松定理禁止低维混沌，所以一切一维或二维动力系统都不可能产生混沌。',
        object: '一维离散映射 $x_{n+1} = 4 x_n (1 - x_n)$（非可逆折叠）以及二维非自治受迫 Duffing 振子 $\\ddot{x} + \\delta\\dot{x} - x + x^3 = \\gamma\\cos(\\omega t)$（等价于 3 维自治系统）均具有严格正李雅普诺夫指数的混沌！',
        latex: 'x_{n+1} = 4 x_n(1-x_n) \\implies \\lambda = \\ln 2 > 0 \\;(\\text{1D 离散混沌})',
        takeaway: '“二维无混沌”严格限定于**连续、自治**的平面流；破坏“连续”（离散化）或破坏“自治”（引入时间周期驱动扩成 3 维）都会立刻打开混沌之门。',
      },
      {
        title: '正李雅普诺夫指数不等于混沌（无界发散反例）',
        claimBroken: '只要一个动力系统的最大李雅普诺夫指数 $\\lambda_{\\max} > 0$，它就一定是混沌系统。',
        object: '极简线性常微分方程 $\\dot{x} = x$ 的任意两条邻近轨线间距以 $e^t$ 指数分离（$\\lambda = 1 > 0$），但它只是一路发散到无穷远，既无拓扑混合也无稠密周期轨道，完全不是混沌！',
        latex: '\\dot{x} = x \\implies \\lambda = 1 > 0, \\quad \\text{但轨线无界发散，非混沌}',
        takeaway: 'Devaney 混沌定义要求在**紧致有界不变集**上同时满足初值敏感性、拓扑传递性与周期点稠密性，缺了有界折叠就不成混沌。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '混沌系统的可预测时间地平线（Lyapunov Horizon）',
        behavior: '若初始测量精度为 $\\delta_0$、容许预测误差为 $\\Delta$，则可预测上限仅为 $T_{\\text{pred}} \\approx \\frac{1}{\\lambda_{\\max}}\\ln(\\Delta/\\delta_0)$——测量精度提高 1000 倍，可预测时间只增加固定常数而非成倍延长！',
      },
      {
        condition: '洛伦兹系统瑞利数 $\\rho < \\rho_c \\approx 24.74$（经典 $\\sigma=10, \\beta=8/3$）',
        behavior: '系统处于稳态或瞬态混沌区，轨线最终落回稳定的非零对流不动点 $C^\\pm$，唯有越过亚临界霍普夫分岔门槛才锁入持久奇异吸引子。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何线性系统 $\\dot{x}=x$ 有 $\\lambda=1>0$ 却不是混沌？为何二维连续自治系统不能混沌，而一维 Logistic 映射却可以？参考要点：混沌需要有界紧集上的拉伸+折叠，线性发散无折叠；二维连续流受约当曲线定理限制轨线不能自交，而一维离散映射一步跳跃即可实现折叠。',
  },

  'dyn-nonlinear-pde': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '当偏微分方程失去线性叠加律后，光滑初值为何会在有限时间撕裂成激波，而色散与扩散不平衡又如何反常地雕琢出孤立子与生命斑图？',
    axioms: [
      {
        name: '积分守恒律与弱解 Rankine-Hugoniot 条件',
        statement: '经典光滑解爆破后，必须退回积分守恒律 $\\frac{\\mathrm{d}}{\\mathrm{d}t}\\int u\\,\\mathrm{d}x + [f(u)] = 0$，导出间断激波传播速度 $s = \\frac{f(u_R)-f(u_L)}{u_R-u_L}$。',
        latex: '\\int\\!\\int (u \\phi_t + f(u)\\phi_x)\\,\\mathrm{d}x\\,\\mathrm{d}t = 0 \\implies s = \\frac{f(u_R)-f(u_L)}{u_R - u_L}',
        whyNeeded: '古典导数在激波面处根本不存在；唯有分布弱解形式才能在间断发生后继续合法演化。',
      },
      {
        name: 'Lax 熵条件（物理唯一弱解选择公理）',
        statement: '对凸通量 $f\'\'(u) > 0$（如 Burgers 方程 $f(u)=u^2/2$），物理允许的激波必须满足特征线从两侧汇入激波：$f\'(u_L) > s > f\'(u_R)$。',
        latex: 'f\'(u_L) > s > f\'(u_R) \\iff u_L > s > u_R \\;(\\text{Burgers})',
        whyNeeded: '弱解本身不唯一！缺熵条件就会混入“特征线凭空从激波射出”的非物理膨胀激波，唯有粘性消失极限 $\\nu\\to 0^+$ 锁死唯一真解。',
      },
      {
        name: '非线性-色散精确平衡（KdV 孤立子）与扩散失衡（图灵斑图）',
        statement: 'KdV 中 $6uu_x$ 的波峰陡化与 $u_{xxx}$ 的高频色散精确抵消催生孤立子；图灵斑图要求“短程激活子慢扩散 + 长程抑制子快扩散”（$D_v \\gg D_u$）。',
        latex: 'u_t + 6uu_x + u_{xxx} = 0; \\qquad D_v f_u + D_u g_v > 2\\sqrt{D_u D_v \\det J}',
        whyNeeded: '揭示了非线性 PDE 中两股相反物理力竞争平衡后涌现稳态相干结构的普适机理。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去 Lax 熵条件（仅保留 Rankine-Hugoniot 弱解方程）',
        collapse: '同一初始间断对应无穷多弱解：既存在物理真实的连续稀疏扇，也存在违背热力学第二定律的“反向跳跃膨胀激波”。',
        minimalBrokenExample: 'Burgers 方程配初值 $u_L = 0, u_R = 1$：物理真解是连续稀疏波 $u=x/t$，但跳跃波 $s=1/2$ 同样严格满足 RH 条件却违背 $u_L > s > u_R$！',
      },
      {
        droppedAxiom: '在图灵反应-扩散系统中令双组分扩散系数相等（$D_u = D_v = D$）',
        collapse: '矩阵 $J - k^2 D I$ 的特征值仅在原稳定特征值上整体左移 $-k^2 D$，所有空间波数均保持严格稳定，图灵斑图彻底消失！',
        minimalBrokenExample: '若均匀稳态满足 $\\mathrm{tr}(J)<0, \\det(J)>0$ 且 $D_u = D_v$，则扩散只能单调抹平一切空间扰动，绝不可能自发破缺出条纹或斑点。',
      },
    ],
    counterexamples: [
      {
        title: 'Burgers 方程光滑正弦初值在有限时间爆破（打破“光滑初值必有全局光滑解”）',
        claimBroken: '对系数光滑、无奇点的自治偏微分方程，只要初值无穷次光滑，解就会永远保持光滑。',
        object: '无粘 Burgers 方程 $u_t + u u_x = 0$ 配光滑初值 $u_0(x) = \\sin x$，波峰向波谷追赶，在精确临界时刻 $t^* = -1/\\min u_0\'(x) = 1$ 处梯度 $|u_x| \\to \\infty$ 撕裂成激波！',
        latex: 'u_t + u u_x = 0,\\; u_0(x) = \\sin x \\implies t^* = \\frac{-1}{\\min_x \\cos x} = 1',
        takeaway: '线性叠加失效后，波速依赖波幅本身导致特征线必然交叉，全局理论必须引入弱解与熵解框架。',
      },
      {
        title: '双孤立子碰撞不遵守线性叠加，却完好穿行并留下“相移”',
        claimBroken: '两个非线性孤立波相撞时要么像线性波一样振幅直接相加，要么因强非线性彻底粉碎耗散。',
        object: 'KdV 方程中快高孤立子追上慢矮孤立子时，叠加瞬间合成波峰**低于**两者单独振幅之和，随后二者完好分离保持原速原形，唯独留下永久性的空间相移！',
        latex: '\\max(u_{\\text{collide}}) < A_1 + A_2, \\qquad \\Delta x_{\\text{shift}} \\neq 0',
        takeaway: 'KdV 具备无穷多守恒律与完全可积性（逆散射变换），孤立子像粒子般弹性碰撞，既不同于线性波也不同于混沌耗散。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非守恒型方程数值离散（如把 $(u^2/2)_x$ 错离散为 $u \\cdot u_x$）',
        behavior: '光滑区等价，但在激波处会算出错误的激波传播速度（Hou-LeFloch 定理），计算流体力学必须使用守恒型有限体积与迎风/Godunov 通量格式。',
      },
      {
        condition: '图灵系统的空间域尺寸 $L$ 过小时',
        behavior: '离散允许的最小非零波数 $k_1 = \\pi/L$ 超出图灵不稳定窗口 $(k_{\\min}, k_{\\max})$，小胚胎无法长出斑纹，解释了生物尺寸控制花纹模式（如小尾巴条纹、大躯干斑点）的数学机理。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何无粘 Burgers 方程在 $u_L < u_R$ 时必须选连续稀疏波而不是满足 RH 条件的跳跃激波？为何图灵斑图绝对要求抑制子扩散快于激活子（$D_v > D_u$）？参考要点：跳跃激波违背 Lax 熵条件（无法作为 $\\nu\\to 0^+$ 粘性极限获得）；若 $D_u=D_v$ 则扩散只会把所有特征值实部往负方向推，无法制造局部正增长波段。',
  },

  // ==========================================================================
  // 6. PROBABILITY（概率、随机与信息论）
  // ==========================================================================
  'prb-bayes': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '概率论为何必须建立在测度公理而非直觉频率之上，贝叶斯更新又如何把先验信念与观测证据融合成最优估计？',
    axioms: [
      {
        name: '柯尔莫哥洛夫概率三公理',
        statement: '概率是测度空间 $(\\Omega, \\mathcal{F}, P)$ 上满足非负性 $P(A)\\ge 0$、规范性 $P(\\Omega)=1$ 与可数可加性的测度。',
        latex: 'P(A) \\ge 0,\\quad P(\\Omega) = 1,\\quad P\\!\\left(\\bigsqcup_{n=1}^\\infty A_n\\right) = \\sum_{n=1}^\\infty P(A_n)',
        whyNeeded: '将一切随机事件与期望严格纳入勒贝格积分体系，为条件期望、鞅与连续分布铺平道路。',
      },
      {
        name: '全概率与贝叶斯后验律',
        statement: '给定证据 $E$（$P(E)>0$），后验概率正比于先验概率与似然函数的乘积。',
        latex: 'P(H \\mid E) = \\frac{P(E \\mid H)\\, P(H)}{\\sum_k P(E \\mid H_k)\\, P(H_k)}',
        whyNeeded: '确保新证据只能通过似然比动态更新信念，同时强制纳入基础率（先验），防止检察官谬误与误诊错觉。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '忽略贝叶斯分母与先验基础率 $P(H)$（直接把 $P(E \\mid H)$ 当成 $P(H \\mid E)$）',
        collapse: '在罕见事件检测中产生灾难性假阳性高估（基础率谬误）；在卡尔曼滤波中丢失动力学先验则退化为纯噪点观测。',
        minimalBrokenExample: '某罕见病患病率 $0.1\\%$，检测灵敏度 $99\\%$、假阳性率 $1\\%$：即使检测呈阳性，真实患病后验概率仅约 $\\frac{0.00099}{0.00099+0.00999} \\approx 9\\%$，而非 $99\\%$！',
      },
    ],
    counterexamples: [
      {
        title: '概率为零的事件未必是不可能事件',
        claimBroken: '若事件 $A$ 满足 $P(A) = 0$，则 $A$ 必然是空集 $\\varnothing$（绝对不可能发生）。',
        object: '在 $[0,1]$ 上均匀随机选取一个实数 $X \\sim U(0,1)$，取到任意指定点（如 $X = 0.5$）或取到有理数集 $\\mathbb{Q} \\cap [0,1]$ 的概率均严格为 $0$，但它们非空且每次试验必命中某个单点！',
        latex: 'P(X = 0.5) = 0 \\;\\land\\; \\{0.5\\} \\neq \\varnothing',
        takeaway: '连续概率空间中必须严格区分“不可能（空集）”与“几乎不可能（零测集）”。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '卡尔曼滤波面对强非线性动力学或非高斯双峰噪声时',
        behavior: '线性高斯闭式共轭性破裂，单峰均值/协方差无法刻画多模态后验，须切换至扩展卡尔曼（EKF）、无迹卡尔曼（UKF）或粒子滤波（SMC）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何罕见病 $99\\%$ 准确率的阳性检测结果往往真阳性率不到 $10\\%$？卡尔曼滤波中观测噪声 $R \\to \\infty$ 时卡尔曼增益 $K$ 趋向何值？参考要点：海量健康人群的 $1\\%$ 假阳性绝对人数远超罕见病患者；$R\\to\\infty$ 时 $K\\to 0$，滤波器完全信任动力学预测而忽略烂传感器。',
  },

  'prb-clt': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '为什么几乎所有独立微小噪声叠加后都会神奇地坍缩成钟形正态曲线，又在撕掉哪条假设后彻底拒绝收敛？',
    axioms: [
      {
        name: '有限二阶矩（有限方差公理 $\\sigma^2 < \\infty$）',
        statement: '经典林德伯格-莱维中心极限定理要求母体分布不仅期望存在，且方差 $0 < \\sigma^2 < \\infty$，从而保证特征函数在原点有二阶泰勒展开 $\\varphi(t) = 1 - \\frac{\\sigma^2}{2}t^2 + o(t^2)$。',
        latex: '\\mathrm{Var}(X_i) = \\sigma^2 < \\infty \\implies \\frac{\\sqrt{n}(\\bar{X}_n - \\mu)}{\\sigma} \\xrightarrow{d} \\mathcal{N}(0, 1)',
        whyNeeded: '标准误按 $O(n^{-1/2})$ 收缩并涌现高斯核 $e^{-t^2/2}$ 完全来自特征函数的二次主项；厚尾无穷方差直接摧毁该展开。',
      },
      {
        name: '独立性（或弱相依混合条件）',
        statement: '样本 $X_1, \\dots, X_n$ 须相互独立（或满足弱相依衰减条件），使得和的方差线性累加为 $n\\sigma^2$ 而非 $O(n^2)$。',
        latex: '\\mathrm{Var}\\!\\left(\\sum_{i=1}^n X_i\\right) = \\sum_{i=1}^n \\mathrm{Var}(X_i) + 2\\sum_{i<j}\\mathrm{Cov}(X_i, X_j)',
        whyNeeded: '若存在跨样本系统性正相关，$n^2$ 项协方差主导总方差，样本均值方差不再趋于 $0$，大数定律与 CLT 双双失效。',
      },
      {
        name: 'Lindeberg 渐近可忽略条件（非同分布边界）',
        statement: '对独立但不同分布序列，不能由单个极端大方差随机变量独霸总和，要求任意单变量尾巴占比随 $n\\to\\infty$ 归零。',
        latex: '\\frac{1}{s_n^2}\\sum_{k=1}^n \\mathbb{E}\\!\\left[(X_k-\\mu_k)^2 \\mathbf{1}_{|X_k-\\mu_k| > \\varepsilon s_n}\\right] \\to 0',
        whyNeeded: '防止“一只大象加一万只蚂蚁”的求和被单一变量主宰，从而把 CLT 严格推广到非同分布情形。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去有限方差前提（切换为重尾柯西分布或稳定指数 $\\alpha < 2$ 幂律分布）',
        collapse: '样本均值拒绝向正态坍缩，标准误 $n^{-1/2}$ 标度律崩塌；对柯西分布连大数定律都一并死掉，样本均值永不收敛！',
        minimalBrokenExample: '标准柯西分布 $p(x) = \\frac{1}{\\pi(1+x^2)}$ 的特征函数为 $e^{-|t|}$：无论样本量 $n = 10$ 还是 $n = 10^6$，样本均值 $\\bar{X}_n$ 的精确分布依然与单个样本 $X_1$ 完全相同！',
      },
      {
        droppedAxiom: '删去独立性（例如所有样本共享同一未知系统偏差 $X_i = Z + \\varepsilon_i$）',
        collapse: '样本均值方差卡死在 $\\mathrm{Var}(Z) > 0$ 的地板上，无论把样本量刷到一百万，估计误差也绝不会趋近于 $0$！',
        minimalBrokenExample: '若 $X_1 = X_2 = \\dots = X_n \\sim \\mathrm{Bernoulli}(0.5)$ 完全相关，则 $\\bar{X}_n = X_1$ 永远是两点分布，丝毫不向正态靠拢。',
      },
    ],
    counterexamples: [
      {
        title: '柯西分布：同时击穿大数定律与中心极限定理的终极厚尾怪物',
        claimBroken: '只要独立重复采样次数 $n$ 足够大，样本均值 $\\bar{X}_n$ 必然稳定收敛到某个常数且近似服从正态分布。',
        object: 'i.i.d. 柯西变量 $X_i \\sim \\mathrm{Cauchy}(0, 1)$ 满足 $\\varphi_{\\bar{X}_n}(t) = (e^{-|t/n|})^n = e^{-|t|} = \\varphi_{X_1}(t)$，取一百万次平均丝毫不比测一次更准！',
        latex: 'X_i \\stackrel{\\text{i.i.d.}}{\\sim} \\mathrm{Cauchy}(0,1) \\implies \\bar{X}_n \\stackrel{d}{=} X_1 \\;(\\forall n \\ge 1)',
        takeaway: '金融崩盘、极端地震与重尾网络流量常违背有限二阶矩，盲套正态 $3\\sigma$ 置信区间会带来致命黑天鹅误判。',
      },
      {
        title: '两两独立不等于相互独立 & 不相关不等于独立',
        claimBroken: '若随机变量间协方差 $\\mathrm{Cov}(X,Y) = 0$（零相关），则它们必然相互独立。',
        object: '取对称分布 $X \\sim \\mathcal{N}(0, 1)$ 并令 $Y = X^2$：显然 $Y$ 完全由 $X$ 决定（极度相依），但 $\\mathrm{Cov}(X, X^2) = \\mathbb{E}[X^3] - 0 = 0$！',
        latex: 'Y = X^2,\\; X \\sim \\mathcal{N}(0,1) \\implies \\mathrm{Cov}(X,Y) = 0, \\quad \\text{但 } X, Y \\text{ 强非线性相依}',
        takeaway: '相关系数只探测线性关系；零相关等价于独立仅在联合正态分布等极少数特例下成立。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: 'Berry-Esseen 收敛速率界与偏度极端母体',
        behavior: 'CLT 分布误差以 $O(\\rho / (\\sigma^3 \\sqrt{n}))$ 收敛：对于极端偏态分布（如极大三阶绝对矩 $\\rho$），教科书常说的“$n \\ge 30$ 就正态”会严重失灵，可能需要 $n > 1000$。',
      },
      {
        condition: '远尾大偏差区域（$|\\bar{X}_n - \\mu| = O(1)$ 而非 $O(n^{-1/2})$）',
        behavior: 'CLT 只刻画均值附近 $O(n^{-1/2})$ 的中心区，远尾概率不能用高斯尾估算，而由大偏差理论（Cramér 速率函数）精确主导。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么对柯西分布独立采样 10 万次取均值，波动幅度和只采 1 次完全一样？样本量 $n$ 翻 4 倍时，经典 CLT 的标准误缩小为原来的几分之几？参考要点：柯西分布特征函数 $e^{-|t|}$ 对平均运算严格不变且方差无穷大；经典标准误 $\\sigma/\\sqrt{n}$，故 $n$ 翻 4 倍标准误仅缩为 $1/2$。',
  },

  'prb-inference': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '任何统计估计量的精度天花板由谁锁死，而 MCMC 又如何在连分母归一化常数都算不出的高维空间里精确采样？',
    axioms: [
      {
        name: 'Fisher 信息正则条件（CRLB 前提）',
        statement: '克拉美-罗下界要求概率密度支撑集不依赖于未知参数 $\\theta$，使得积分与对 $\\theta$ 求导可以交换。',
        latex: '\\mathrm{Var}(\\hat{\\theta}) \\ge \\frac{1}{n I(\\theta)}, \\qquad \\frac{\\partial}{\\partial\\theta}\\int p_\\theta(x)\\,\\mathrm{d}x = \\int \\frac{\\partial p_\\theta}{\\partial\\theta}\\,\\mathrm{d}x',
        whyNeeded: '一旦支撑边界随 $\\theta$ 移动（如 $U(0,\\theta)$），导数交换失效，甚至可以出现 $O(1/n^2)$ 超快方差收敛。',
      },
      {
        name: '马尔可夫链不可约、非周期与细致平衡公理（MCMC 基石）',
        statement: 'Metropolis-Hastings 接收准则保证细致平衡 $\\pi(x)P(x,x\') = \\pi(x\')P(x\',x)$，配合不可约与非周期性锁死唯一遍历平稳分布 $\\pi$。',
        latex: '\\pi(x)q(x\'\\mid x)\\alpha(x\\to x\') = \\pi(x\')q(x\\mid x\')\\alpha(x\'\\to x)',
        whyNeeded: '归一化常数 $Z$ 在比值 $\\tilde{\\pi}(x\')/\\tilde{\\pi}(x)$ 中精确约去，免去高维分母积分，而不可约性防止链被困在局部孤岛。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去支撑集与 $\\theta$ 无关的正则条件，或让 MCMC 提议步长过小/不可约',
        collapse: 'CRLB 失效；MCMC 链在双峰后验间无法跨越高能量壁垒，导致表观收敛而实际漏掉整座概率高峰（亚稳态假收敛）。',
        minimalBrokenExample: '对 $X_i \\sim U(0, \\theta)$，最大顺序统计量 $X_{(n)}$ 修正后的无偏估计方差为 $O(1/n^2)$，远超经典 $O(1/n)$ 速率；MCMC 步长 $\\sigma$ 远小于两峰间距时链会卡死在单峰。',
      },
    ],
    counterexamples: [
      {
        title: 'Stein 悖论：高维（$d \\ge 3$）样本均值不再是最小均方误差最优估计',
        claimBroken: '对独立正态样本 $X \\sim \\mathcal{N}(\\boldsymbol{\\mu}, I_d)$，样本均值（即 MLE）在任何维度 $d$ 下都是均方误差不可超越的容许估计量。',
        object: '当维数 $d \\ge 3$ 时，James-Stein 压缩估计 $\\hat{\\boldsymbol{\\mu}}_{JS} = \\left(1 - \\frac{d-2}{\\|X\\|^2}\\right)X$ 在**任意**真实参数 $\\boldsymbol{\\mu} \\in \\mathbb{R}^d$ 下均严格比 MLE 拥有更小的总均方误差！',
        latex: '\\mathbb{E}\\|\\hat{\\boldsymbol{\\mu}}_{JS} - \\boldsymbol{\\mu}\\|^2 < \\mathbb{E}\\|X - \\boldsymbol{\\mu}\\|^2 = d \\quad (\\forall \\boldsymbol{\\mu}\\in\\mathbb{R}^d,\\; d \\ge 3)',
        takeaway: '引入轻微偏差（收缩正则化，如岭回归）可以换取远大于偏差平方的方差下降——这正是高维统计偏差-方差权衡的震撼源头。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '高维空间（$d \\gg 100$）运行随机游走 Metropolis-Hastings',
        behavior: '最优接受率需控制在 ~23.4% 且混合步数随维数劣化，高维贝叶斯推断须借助哈密顿蒙特卡洛（HMC / NUTS）利用梯度沿等势面滑行。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：Metropolis-Hastings 算法为什么不需要知道后验分布的归一化分母 $Z$？如果提议步长 $\\sigma$ 设得极大或极小，MCMC 采样分别会怎样退化？参考要点：接受率只用到密度比 $\\tilde{\\pi}(x\')/\\tilde{\\pi}(x)$，分母 $Z$ 精确约消；$\\sigma$ 极小导致步步接受但极慢扩散高自相关，$\\sigma$ 极大导致频繁落入低密度区被拒绝而链卡死不动。',
  },

  'prb-stochastic': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '布朗运动轨道为何处处不可微，又为何迫使普通微积分链式法则必须多补出一项二阶伊藤修正 $\\frac{1}{2}f\'\'\\,\\mathrm{d}t$？',
    axioms: [
      {
        name: '布朗运动二次变差公理 $(\\mathrm{d}W_t)^2 = \\mathrm{d}t$',
        statement: '标准维纳过程增量满足 $\\Delta W \\sim \\mathcal{N}(0, \\Delta t)$，其平方和在 $[0,T]$ 上依 $L^2$ 收敛到非零确定值 $T$，导致一阶振幅为 $O(\\sqrt{\\mathrm{d}t})$。',
        latex: '[W, W]_t = \\lim_{\\|\\Pi\\|\\to 0}\\sum (W_{t_{i+1}}-W_{t_i})^2 = t \\quad \\Longrightarrow \\quad (\\mathrm{d}W_t)^2 = \\mathrm{d}t',
        whyNeeded: '这是随机微积分与经典微积分分道扬镳的唯一根源：二阶泰勒项 $(\\mathrm{d}W_t)^2$ 不再是高阶无穷小，而是与 $\\mathrm{d}t$ 同阶！',
      },
      {
        name: '不可预见性（适应过程与左端点伊藤积分）',
        statement: '伊藤积分 $\\int H_s\\,\\mathrm{d}W_s$ 强制在每个微分区间取**左端点** $H_{t_i}(W_{t_{i+1}}-W_{t_i})$，保证策略绝不偷看未来噪声，从而产出严格鞅（零漂移公平博弈）。',
        latex: '\\mathbb{E}\\!\\left[\\int_0^T H_s\\,\\mathrm{d}W_s\\right] = 0, \\qquad \\mathbb{E}\\!\\left[\\left(\\int_0^T H_s\\,\\mathrm{d}W_s\\right)^2\\right] = \\mathbb{E}\\int_0^T H_s^2\\,\\mathrm{d}s',
        whyNeeded: '只有左端点不偷看未来，金融套利定价中的无套利鞅测度与伊藤等距才严格成立。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '套用普通微积分链式法则，漏掉伊藤引理中的二阶凸性项 $\\frac{1}{2}\\sigma^2 f\'\'\\,\\mathrm{d}t$',
        collapse: '几何布朗运动对数漂移率错算成 $\\mu$ 而非 $\\mu - \\frac{1}{2}\\sigma^2$，高波动资产的长期复合增长率被严重高估，期权定价出现无风险套利漏洞！',
        minimalBrokenExample: '对 $f(W_t) = W_t^2$，普通微积分给出 $\\int_0^T W_t\\,\\mathrm{d}W_t = \\frac{1}{2}W_T^2$（期望 $T/2 \\neq 0$），而正确伊藤公式为 $\\frac{1}{2}(W_T^2 - T)$（期望严格为 $0$）！',
      },
    ],
    counterexamples: [
      {
        title: '正期望收益率资产在高波动下的长期归零陷阱（波动率拖累）',
        claimBroken: '只要股票的瞬时预期收益率 $\\mu > 0$，持有时间足够长时其股价几乎必然趋向正无穷。',
        object: '几何布朗运动 $\\mathrm{d}S_t = \\mu S_t\\,\\mathrm{d}t + \\sigma S_t\\,\\mathrm{d}W_t$ 的精确解为 $S_t = S_0 \\exp\\!\\left((\\mu - \\frac{1}{2}\\sigma^2)t + \\sigma W_t\\right)$：当 $0 < \\mu < \\frac{1}{2}\\sigma^2$ 时，虽然 $\\mathbb{E}[S_t] = S_0 e^{\\mu t} \\to \\infty$，但几乎每条真实样本路径都满足 $S_t \\xrightarrow{\\text{a.s.}} 0$！',
        latex: '0 < \\mu < \\frac{1}{2}\\sigma^2 \\implies \\mathbb{E}[S_t] \\to +\\infty, \\quad \\text{但 } \\mathbb{P}\\!\\left(\\lim_{t\\to\\infty} S_t = 0\\right) = 1',
        takeaway: '集系平均（期望）与单条轨道时间平均在非遍历乘性随机过程中彻底分裂，高波动率会靠伊藤项 $-\\frac{1}{2}\\sigma^2$ 吞噬复利！',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '从伊藤积分切换到 Stratonovich 中点积分（物理白噪声极限）',
        behavior: 'Stratonovich 积分恢复经典链式法则，适合作为物理光滑关联噪声趋向白噪声（Wong-Zakai 定理）的极限，但不再是鞅，金融无套利定价仍必须用伊藤形式。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何随机积分 $\\int_0^T W_t\\,\\mathrm{d}W_t$ 等于 $\\frac{1}{2}(W_T^2 - T)$ 而非 $\\frac{1}{2}W_T^2$？为什么即使 $\\mu=10\\%$，当波动率 $\\sigma=50\\%$ 时长期持仓大概率亏光？参考要点：因 $(\\mathrm{d}W_t)^2 = \\mathrm{d}t$ 贡献了确定性负偏移 $-T/2$ 使积分为零均值鞅；对数增长率 $\\mu - \\sigma^2/2 = 0.10 - 0.125 = -0.025 < 0$。',
  },

  'prb-info': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '信息的本质为何不是“比特数”而是“意外程度的期望”，香农如何同时划出无损压缩与可靠通信的两条绝对物理红线？',
    axioms: [
      {
        name: '香农熵唯一性公理（连续、单调与分组可加性）',
        statement: '满足连续性、等概率单调增与级联分支可加性的不确定性度量，在差一正常数底数下唯一锁定为 $H(X) = -\\sum p_i \\log_2 p_i$。',
        latex: 'H(X) = -\\sum_{i} p_i \\log_2 p_i, \\qquad H(X,Y) = H(X) + H(Y\\mid X)',
        whyNeeded: '将通信工程中的最优编码长度下界与统计物理玻尔兹曼熵统一为同一不可约泛函。',
      },
      {
        name: 'KL 散度非负性（吉布斯不等式）与数据处理不等式',
        statement: '任意两分布满足 $D_{\\mathrm{KL}}(P\\|Q) \\ge 0$（等号仅当 $P=Q$）；且对马尔可夫链 $X\\to Y\\to Z$ 恒有 $I(X;Z) \\le I(X;Y)$。',
        latex: 'D_{\\mathrm{KL}}(P\\|Q) = \\sum p(x)\\log\\frac{p(x)}{q(x)} \\ge 0, \\qquad I(X;Z) \\le I(X;Y)',
        whyNeeded: '吉布斯不等式直接锁死无损平均码长 $\\bar{L} \\ge H(X)$；数据处理不等式宣布任何后处理算法绝不能凭空创造新信息。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '试图以超过信道容量 $R > C = \\max_{p(x)} I(X;Y)$ 的码率通信，或把 KL 散度当对称距离使用',
        collapse: '强逆定理证明当 $R > C$ 时无论纠错码多长多复杂，译码错误率必逼近 $1$；而 $D_{\\mathrm{KL}}(P\\|Q) \\neq D_{\\mathrm{KL}}(Q\\|P)$ 在变分推断中导致截然不同的“覆盖全峰 vs 锁死单峰”行为。',
        minimalBrokenExample: '若用误配模型 $Q$ 编码真实分布 $P$，每符号必然多付出 $D_{\\mathrm{KL}}(P\\|Q)$ 比特的额外编码税，无法消除。',
      },
    ],
    counterexamples: [
      {
        title: '连续微分熵可为负数且随坐标缩放而变（与离散熵的鸿沟）',
        claimBroken: '香农熵 $H(X)$ 对任何随机变量（包括连续随机变量）都必然非负且在可逆坐标缩放下保持不变。',
        object: '连续均匀分布 $X \\sim U(0, a)$ 的微分熵为 $h(X) = \\ln a$：当 $a = 1/e$ 时 $h(X) = -1 < 0$，且将 $X$ 放大 $c$ 倍后 $h(cX) = h(X) + \\ln|c|$！',
        latex: 'h(U(0, a)) = \\ln a < 0 \\;(\\text{当 } 0 < a < 1), \\qquad h(cX) = h(X) + \\ln|c|',
        takeaway: '微分熵缺少离散化的绝对基准点，真正跨离散/连续保持非负且坐标不变的本质不变量是**互信息** $I(X;Y)$ 与 **KL 散度**。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '有限码长通信（短包 5G URLLC 场景，而非 $N \\to \\infty$ 渐近极限）',
        behavior: '香农容量 $C$ 需引入 Polyanskiy 信道色散二阶惩罚项 $R(N,\\varepsilon) \\approx C - \\sqrt{V/N}\\,Q^{-1}(\\varepsilon)$，极化码与 LDPC 在有限块长下均存在可计算的容量退让。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么信道存在噪声时，不必靠把发射功率提到无穷大就能实现任意低的误码率？KL 散度为什么不构成数学上的“度量距离”？参考要点：香农信道编码定理用长码块高维球面装箱，只要码率 $R < C$ 即可使译码错误率随块长指数趋零；KL 散度既不对称也不满足三角不等式。',
  },

  'prb-causal': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '为什么手里哪怕握有无穷大的观测数据集，也永远无法单靠统计相关性推算出干预因果效应 $P(Y \\mid \\mathrm{do}(X))$？',
    axioms: [
      {
        name: '结构因果模型（SCM）与截断干预公理（$\\mathrm{do}$-算子）',
        statement: '干预 $\\mathrm{do}(X=x)$ 不是在观测分布中筛选条件子集 $P(Y\\mid X=x)$，而是用手术刀切断指向 $X$ 的所有父节点因果边，重写结构方程为 $X := x$。',
        latex: 'P(Y \\mid \\mathrm{do}(X=x)) \\neq P(Y \\mid X=x) \\quad (\\text{存在混杂路径时})',
        whyNeeded: '把“看到气压计下降（观测）”与“用手拨动气压计指针（干预）”在数学层面彻底分家，确立因果阶梯（关联→干预→反事实）。',
      },
      {
        name: 'd-分离与后门调整准则（混杂识别公理）',
        statement: '控制变量集 $Z$ 可无偏识别因果效应 $P(Y\\mid\\mathrm{do}(x)) = \\sum_z P(Y\\mid x,z)P(z)$，当且仅当 $Z$ 不含 $X$ 的后代且阻断 $X$ 与 $Y$ 间所有后门路径。',
        latex: 'P(y \\mid \\mathrm{do}(x)) = \\sum_{z} P(y \\mid x, z)\\, P(z) \\quad (Z \\text{ 满足后门准则})',
        whyNeeded: '它精确指出“该控制哪些变量、又绝对禁止控制哪些变量（对撞因子 Collider）”的图论铁律。',
      },
      {
        name: '假设空间复杂度控制（VC 维 / Rademacher 一致收敛公理）',
        statement: '经验风险最小化（ERM）能保证泛化到未见样本，核心前提是假设类 $\\mathcal{H}$ 的组合容量受控（$\\mathrm{VC}(\\mathcal{H}) < \\infty$），防止模型死记硬背训练噪声。',
        latex: 'R(h) \\le \\hat{R}_n(h) + O\\!\\left(\\sqrt{\\frac{d_{\\mathrm{VC}}\\ln(n/d_{\\mathrm{VC}}) + \\ln(1/\\delta)}{n}}\\right)',
        whyNeeded: '没有复杂度约束（归纳偏置），任何训练误差为 $0$ 的函数在测试集上都可能毫无泛化能力（无免费午餐定理）。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在回归/调整中盲目“把所有观测变量全放进控制集”（误控对撞因子 Collider $X \\to C \\leftarrow Y$）',
        collapse: '不仅不能消除偏差，反而打开了原本关闭的虚假相关路径（伯克森选择偏倚），在完全无因果关系的 $X, Y$ 间凭空造出强伪相关！',
        minimalBrokenExample: '若“天赋 $X$”与“勤奋 $Y$”在人群中完全独立，但二者都提高名校录取 $C$（$X\\to C\\leftarrow Y$）：一旦仅在录取学生 $C=1$ 中统计，天赋与勤奋立刻呈现虚假负相关！',
      },
      {
        droppedAxiom: '删去假设类有限 VC 维限制（使用 $\\mathrm{VC}(\\mathcal{H}) = \\infty$ 的正弦波家族 $x \\mapsto \\mathrm{sgn}(\\sin(\\omega x))$）',
        collapse: '哪怕只用一个实数参数 $\\omega$，也能完美打散任意大小的训练集，经验风险恒为 $0$ 但泛化上界彻底爆炸，PAC 可学习性崩溃！',
        minimalBrokenExample: '仅含 1 个标量参数的单参数分类器族 $\\{\\mathrm{sgn}(\\sin(\\omega x)) : \\omega \\in \\mathbb{R}\\}$ 具有**无穷大 VC 维**，彻底打破“参数少就一定不过拟合”的朴素直觉！',
      },
    ],
    counterexamples: [
      {
        title: '辛普森悖论：同一份数据，因果图决定该看合并统计还是分层统计',
        claimBroken: '若某疗法在男性组和女性组的治愈率都高于对照，则在合并总人群中它也必然高于对照；或者总该优先相信分层结果。',
        object: '当组别 $Z$ 为混杂因子（$Z\\to X, Z\\to Y$）时，合并数据可出现整体胜率反转，此时必须分层；但若 $Z$ 是治疗后的中介变量（$X\\to Z\\to Y$）或对撞因子，分层反而得出错误因果方向！',
        latex: 'P(Y\\mid X, Z=z) > P(Y\\mid \\bar{X}, Z=z)\\;(\\forall z) \\;\\land\\; P(Y\\mid X) < P(Y\\mid \\bar{X})',
        takeaway: '单看联合概率表 $P(X,Y,Z)$ 绝不可能判断该合并还是该分层，必须引入超越数据的因果结构图（DAG）先验！',
      },
      {
        title: '单参数无穷 VC 维函数族打破“VC 维 = 参数个数”幻觉',
        claimBroken: '参数化模型族的 VC 维一定不超过其可调实数参数的个数。',
        object: '1 维单参数阈值正弦族 $h_\\omega(x) = \\mathbf{1}_{\\sin(\\omega x) > 0}$ 可将任意 $n$ 个几何级数点 $x_k = 2^{-k}$ 标成全部 $2^n$ 种标签组合，仅 1 个参数却有 $\\mathrm{VC} = \\infty$！',
        latex: '\\#\\text{params} = 1, \\qquad \\mathrm{VC}(\\{\\mathbf{1}_{\\sin(\\omega x)>0}\\}) = \\infty',
        takeaway: '决定泛化复杂度的不是裸参数数量，而是函数族在数据空间中的几何打散能力（VC 维 / Rademacher 复杂度 / 范数边界）。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '存在未观测混杂因子 $U$（$X \\leftarrow U \\rightarrow Y$）导致所有后门路径无法观测阻断',
        behavior: '后门调整失效；必须依赖工具变量（IV）、前门准则（Pearl Front-Door）或随机对照试验（RCT）方可识别因果效应。',
      },
      {
        condition: '深度过参数化神经网络的“双下降（Double Descent）”现象',
        behavior: '经典无分布 VC 维界变得极度松弛甚至空洞，解释过参数化插值仍能泛化需转入数据依赖的 Rademacher 复杂度、隐式正则化与 PAC-Bayes 理论。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么控制“混杂因子”能消除虚假相关，而控制“对撞因子”反而会凭空制造虚假相关？为什么说仅看数据表本身永远无法解决辛普森悖论？参考要点：混杂路径 $X\\leftarrow Z\\rightarrow Y$ 默认畅通需条件化 $Z$ 阻断；对撞路径 $X\\to C\\leftarrow Y$ 默认阻断，条件化 $C$ 反而开启“解释消除”伪相关；同一统计表可对应不同 DAG 因果方向。',
  },
  // ==========================================================================
  // 7. DISCRETE（离散数学、算法与博弈）
  // ==========================================================================
  'dsc-graph': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '图的连接关系完全不依赖画法坐标，为何仅仅通过邻接/拉普拉斯矩阵特征谱，就能锁死网络瓶颈、随机游走稳态与社区割集？',
    axioms: [
      {
        name: '最大流-最小割强对偶公理（网络瓶颈定律）',
        statement: '任意非负容量有向网络中，从源点 $s$ 到汇点 $t$ 的最大可行流精确等于将 $s,t$ 分离的最小割集容量。',
        latex: '\\max |f| = \\min_{(S,T)\\text{ cut}} c(S, T)',
        whyNeeded: '将组合寻找最优路径流的问题转化为线规划强对偶凭证：找到饱和割集即构成最优性无可辩驳的证书。',
      },
      {
        name: '佩龙-弗罗贝尼乌斯不可约非周期条件（PageRank 收敛基石）',
        statement: '随机游走转移矩阵 $P$ 收敛到唯一严格正平稳分布 $\\pi$，要求图强连通（不可约）且无固定周期陷阱（非周期）。',
        latex: 'G_\\alpha = \\alpha P + (1-\\alpha)\\frac{\\mathbf{1}\\mathbf{1}^\\top}{n} \\implies \\exists!\\, \\pi > 0:\\; \\pi^\\top G_\\alpha = \\pi^\\top',
        whyNeeded: '谷歌 PageRank 引入阻尼随机跳转 $(1-\\alpha)$ 正是为了暴力强行修复悬挂节点与不连通图，保证谱隙与唯一稳态。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在 PageRank 中删去阻尼随机跳转项（令 $\\alpha = 1$）或在最短路 Dijkstra 中允许负权边',
        collapse: '遇悬挂节点或死循环蜘蛛陷阱时 PageRank 权重全被吸干或不再唯一；允许负权边则 Dijkstra 贪心弹出即锁死最短路的假设立刻崩塌。',
        minimalBrokenExample: '3 节点有向图 $A\\to B$ 权 $2$、$A\\to C$ 权 $5$、$C\\to B$ 权 $-10$：Dijkstra 先锁死 $d(B)=2$，错过经 $C$ 的真实最短路 $-5$！',
      },
    ],
    counterexamples: [
      {
        title: '高连通度不等于存在哈密顿回路，偶度连通才等价欧拉回路',
        claimBroken: '与欧拉回路类似，只要连通图中所有顶点度数均为偶数且 $\\ge 2$，就一定存在经过每个顶点恰一次的哈密顿回路。',
        object: '两个三角形共用一个顶点的领结图（或彼得森图，3-正则无桥）：所有顶点度数皆为偶数（2 或 4），存在欧拉回路，却因中心割点绝不存在哈密顿回路！',
        latex: '\\forall v,\\; 2\\mid\\deg(v) \\iff \\text{Eulerian}, \\qquad \\text{但无法推出 Hamiltonian}',
        takeaway: '欧拉回路判定只需 $O(V+E)$ 局部度数核查，而哈密顿回路判定跃迁为全局 NP-完全难题。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '图拉普拉斯第二小特征值（Fiedler 值 $\\lambda_2$）与切格不等式边界',
        behavior: '$\\lambda_2 = 0$ 当且仅当图不连通；切格不等式 $\\frac{\\lambda_2}{2} \\le h(G) \\le \\sqrt{2\\lambda_2}$ 在高维扩张图与弱连接社区之间给出了谱聚类误差的精确上下界。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何 Dijkstra 算法不能处理负权边，而 Bellman-Ford 可以？PageRank 中的阻尼因子 $\\alpha = 0.85$ 究竟修复了有向网络的哪两个数学缺陷？参考要点：Dijkstra 依赖“已弹出节点距离不可能再被更长路径缩短”，负权边打破此单调性；阻尼跳转同时消除不连通（不可约性）与周期循环（非周期性）。',
  },

  'dsc-comb': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '生成函数为何敢无视级数是否收敛，把离散计数数列挂在形式幂级数系数上，用代数求导和因式分解一键解出递推通项？',
    axioms: [
      {
        name: '形式幂级数环公理（代数乘法编码组合卷积）',
        statement: '在形式幂级数环 $\\mathbb{C}[[x]]$ 中，乘法 $(A\\cdot B)_n = \\sum_{k=0}^n a_k b_{n-k}$ 自动编码“把 $n$ 拆成两独立部分之和的组合拼接”，且逆元存在当且仅当常数项 $a_0 \\neq 0$。',
        latex: 'A(x)B(x) = \\sum_{n=0}^\\infty \\left(\\sum_{k=0}^n a_k b_{n-k}\\right)x^n, \\qquad A(x)^{-1}\\in\\mathbb{C}[[x]] \\iff a_0 \\neq 0',
        whyNeeded: '它把卡特兰卷积递推 $C_{n+1} = \\sum C_k C_{n-k}$ 瞬间压成二次代数方程 $x C(x)^2 - C(x) + 1 = 0$。',
      },
      {
        name: '抽屉/拉姆齐不可避免秩序公理',
        statement: '当离散结构规模超过拉姆齐数 $R(s, t)$ 时，无论怎样精心染色都绝不可能同时避开单色 $K_s$ 与单色 $K_t$。',
        latex: 'R(3, 3) = 6, \\qquad R(s, t) \\le \\binom{s+t-2}{s-1}',
        whyNeeded: '揭示了完全无序在足够大规模的离散系统中是逻辑不可能的。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在线性递推特征方程有重根时，误以为通解仍只是简单幂次组合 $\\sum c_i r_i^n$',
        collapse: '特征根重数 $m$ 导致基向量缺维，无法拟合任意初始条件，必须乘入多项式因子 $n^k r^n$ 补齐线性无关解空间。',
        minimalBrokenExample: '递推 $a_n = 4a_{n-1} - 4a_{n-2}$ 特征根为二重根 $r = 2$，若只设 $a_n = c\\cdot 2^n$ 无法匹配初值 $a_0=1, a_1=3$；通解必为 $(c_1 + c_2 n)2^n$。',
      },
    ],
    counterexamples: [
      {
        title: '形式幂级数收敛半径为零仍可合法运算（$n!$ 的普通生成函数）',
        claimBroken: '只有当幂级数 $\\sum a_n x^n$ 具有正收敛半径 $R > 0$ 时，才能使用生成函数代数工具。',
        object: '全排列数列的普通生成函数 $F(x) = \\sum_{n=0}^\\infty n! x^n$ 收敛半径 $R = 0$（仅在 $x=0$ 收敛），但它在形式幂级数环 $\\mathbb{C}[[x]]$ 中依然满足乘法可逆与组合恒等式，且改用指数生成函数 $\\sum n!\\frac{x^n}{n!} = \\frac{1}{1-x}$ 即立得正收敛半径！',
        latex: '\\sum_{n=0}^\\infty n! x^n \\;(R=0) \\quad\\text{vs}\\quad \\sum_{n=0}^\\infty n!\\frac{x^n}{n!} = \\frac{1}{1-x} \\;(R=1)',
        takeaway: '生成函数本质上是代数挂衣架而非实分析函数；带标号组合计数应选用指数生成函数（EGF）而非普通生成函数（OGF）。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '精确计算高阶拉姆齐数 $R(k, k)$（如 $R(5,5)$ 至今仍仅知 $43 \\le R(5,5) \\le 48$）',
        behavior: '组合状态空间以超指数级 $2^{\\binom{n}{2}}$ 爆炸，目前主要依靠概率方法（Erdős 下界）与 SAT 求解器夹逼。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：卡特兰数反射原理为什么能把“不越过对角线的好路径”转化为简单组合数之差？为什么 $R(3,3)=6$ 而不是 $5$？参考要点：每条越过 $y=x+1$ 的坏路径在首次触碰点后翻转剩余步，与从 $(-1,1)$ 到 $(n,n)$ 的全部路径建立双射；$K_5$ 可用五边形红边+五角星蓝边 2-染色避开任何单色三角形，故 $R(3,3)>5$。',
  },

  'dsc-algo': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '什么时候“每一步只顾眼前最优”的贪心策略竟然能锁定全局最优，而什么时候又必须退守动态规划或随机浓度界？',
    axioms: [
      {
        name: '拟阵（Matroid）遗传性与交换公理',
        statement: '独立集族 $\\mathcal{I}$ 满足非空、子集封闭（遗传性）与交换公理：若 $|A| < |B|$ 且 $A,B\\in\\mathcal{I}$，必存在 $x\\in B\\setminus A$ 使 $A\\cup\\{x\\}\\in\\mathcal{I}$。',
        latex: 'A, B \\in \\mathcal{I},\\; |A| < |B| \\implies \\exists x \\in B\\setminus A:\\; A \\cup \\{x\\} \\in \\mathcal{I}',
        whyNeeded: 'Rado-Edmonds 定理证明：贪心算法对**一切非负权函数**均达全局最优，当且仅当可行解族构成拟阵！',
      },
      {
        name: '最优子结构与无后效性（动态规划公理）',
        statement: '全局最优解包含子问题的最优解，且状态转移图必须是有向无环图（DAG），未来决策仅依赖当前状态而不受历史路径牵连。',
        latex: 'V(s) = \\min_{a} \\{c(s, a) + V(T(s, a))\\} \\quad (\\text{状态转移构成 DAG})',
        whyNeeded: '一旦出现状态环路或子问题彼此制约，记忆化递推无法拓扑排序而崩溃。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去拟阵交换公理（将图拟阵变为 0-1 背包或两拟阵交/二分图匹配）',
        collapse: '按性价比或权值降序贪心立即丧失全局最优保证，甚至可能走出任意坏的近似比！',
        minimalBrokenExample: '0-1 背包容量 $W=10$，物品 A（重 6 值 6.1，性价比 1.017）、物品 B/C（各重 5 值 5，性价比 1.0）：性价比贪心选 A 得 $6.1$，远劣于选 B+C 的全局最优 $10$！',
      },
    ],
    counterexamples: [
      {
        title: '最长简单路径不满足最优子结构（打破“凡路径极值皆可 DP”）',
        claimBroken: '既然无负环图的最短简单路径满足贝尔曼最优性原理可用 DP 求解，那么最长简单路径也必然满足最优子结构。',
        object: '在无向 4 环 $A-B-C-D-A$ 中，$A\\to C$ 的最长简单路径是 $A-B-C$（长 2），$C\\to A$ 的最长简单路径是 $C-B-A$（长 2），但它们共用顶点 $B$ 不能拼接成简单路径，子问题互相抢占顶点！',
        latex: '\\text{Shortest Path} \\in \\mathbf{P}, \\qquad \\text{Longest Simple Path} \\in \\mathbf{NP}\\text{-hard}',
        takeaway: '简单路径的“不可重复访问顶点”约束在取最大值时产生子问题耦合（违背无后效性），唯有在 DAG 上才能线性 DP 求解最长路。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '0-1 背包动态规划复杂度 $O(nW)$ 的伪多项式边界',
        behavior: '复杂度关于容量数值 $W$ 线性，但关于输入比特长度 $\\log_2 W$ 是指数级！当 $W$ 极大时需转用 FPTAS 缩放价值表。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：Kruskal 最小生成树为什么可以放心大胆用贪心算法，而 0-1 背包按性价比贪心却会翻车？参考要点：无环边集构成图拟阵（满足遗传性与交换公理），Rado-Edmonds 定理保证贪心必全局最优；0-1 背包可行集不满足拟阵交换公理（大件塞入后无法单步换入两小件）。',
  },

  'dsc-complexity': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '“快速验算一个答案（NP）”与“从零快速找出一个答案（P）”之间，究竟横亘着怎样的归约壁垒与证明障碍？',
    axioms: [
      {
        name: '多项式时间多一归约（Karp Reduction）',
        statement: '若存在多项式时间可计算函数 $f$ 使 $x \\in A \\iff f(x) \\in B$（记作 $A \\le_p B$），则 $B$ 至少与 $A$ 一样难；若 $B \\in \\mathbf{P}$ 则 $A \\in \\mathbf{P}$。',
        latex: 'A \\le_p B \\;\\land\\; B \\in \\mathbf{P} \\implies A \\in \\mathbf{P}',
        whyNeeded: '归约是把整个计算宇宙按难度分层、并由库克-莱文定理将数千个离散难题锁成同一命运共同体（NP-完全）的铁链。',
      },
      {
        name: 'NP 的证书验证定义（存在多项式长度可快验凭证）',
        statement: '语言 $L \\in \\mathbf{NP}$ 当且仅当存在多项式时间确定性验证机 $V$，使得 $x \\in L \\iff \\exists y\\,(|y| \\le |x|^c \\land V(x,y)=1)$。',
        latex: 'L \\in \\mathbf{NP} \\iff \\exists V \\in \\mathbf{P}:\\; x \\in L \\iff \\exists y \\in \\{0,1\\}^{\\mathrm{poly}(|x|)},\\, V(x,y)=1',
        whyNeeded: '精准刻画了“找证明难、查证明易”的不对称性——NP 不是“非多项式”，而是“非确定性多项式时间可验证”！',
      },
      {
        name: '时间层次定理与对角化分离原则',
        statement: '只要给确定性图灵机多一点超对数因子的时间预算 $f(n)\\log f(n) = o(g(n))$，它就能解决严格更多的问题（$\\mathrm{DTIME}(f) \\subsetneq \\mathrm{DTIME}(g)$）。',
        latex: '\\mathbf{P} \\subsetneq \\mathbf{EXPTIME}',
        whyNeeded: '虽然 $\\mathbf{P} \\stackrel{?}{=} \\mathbf{NP}$ 未决，但时间层次定理无条件证明了存在严格不可多项式求解的可判定问题。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '把归约方向写反（误以为证 $B \\in \\mathbf{NP}$-hard 只需把 $B$ 归约到已知 NPC 问题 $A$）',
        collapse: '逻辑完全颠倒！把 $B$ 归约到 $A$ 只能证明“$B$ 至多和 $A$ 一样难”（上界），完全无法证明 $B$ 很难（下界）！',
        minimalBrokenExample: '最简单的排序问题可以轻松多项式归约到 3-SAT，这绝不意味着排序是 NP-难的；证明 $B$ 是 NP-难必须把已知 NPC 问题 $A$ 归约到 $B$（$A \\le_p B$）！',
      },
      {
        droppedAxiom: '试图仅用经典黑盒对角线法（相对化证明）分离 $\\mathbf{P}$ 与 $\\mathbf{NP}$',
        collapse: 'Baker-Gill-Solovay（1975）构造出两个神谕 $A, B$ 使 $\\mathbf{P}^A = \\mathbf{NP}^A$ 且 $\\mathbf{P}^B \\neq \\mathbf{NP}^B$，宣判任何对神谕不敏感的纯粹对角化技巧绝不可能解决 P vs NP！',
        minimalBrokenExample: '图灵停机与时间层次定理的经典对角线证明在任何神谕下都成立（相对化），因此无法穿透 BGS 相对化障碍。',
      },
    ],
    counterexamples: [
      {
        title: '2-SAT vs 3-SAT：仅差一个文字的悬崖相变',
        claimBroken: '布尔可满足性 $k$-SAT 的计算难度随每个子句文字数 $k$ 平滑渐进增长，所有 $k \\ge 2$ 都是 NP-完全的。',
        object: '2-SAT 可转化为蕴含图的强连通分量（SCC）在线性时间 $O(V+E)$ 内精确求解（$\\in \\mathbf{P}$）；而仅仅多加 1 个文字的 3-SAT 立刻跃迁为 NP-完全！',
        latex: '\\text{2-SAT} \\in \\mathbf{NL} \\subseteq \\mathbf{P}, \\qquad \\text{3-SAT} \\in \\mathbf{NP}\\text{-complete}',
        takeaway: '计算复杂性世界充满尖锐相变（类似 2-着色 $\\in\\mathbf{P}$ vs 3-着色 NPC），必须靠严格归约而非直觉判断难度。',
      },
      {
        title: 'NP 不等于“指数时间难题”：所有 P 问题全在 NP 之内',
        claimBroken: 'NP 的意思是“非多项式时间（Non-Polynomial）”，所以只要一个问题在 NP 中就一定没有多项式算法。',
        object: '根据定义 $\\mathbf{P} \\subseteq \\mathbf{NP}$：素性检验（AKS 算法）、线性规划、最大匹配与最短路全部属于 $\\mathbf{P}$，因此全部属于 $\\mathbf{NP}$；甚至若 $\\mathbf{P} \\neq \\mathbf{NP}$，Ladner 定理证明存在既不在 P 也不 NP-完全的 NP-中间问题！',
        latex: '\\mathbf{P} \\subseteq \\mathbf{NP} \\subseteq \\mathbf{PSPACE} \\subseteq \\mathbf{EXPTIME}',
        takeaway: '只有 NP-完全（NPC）与 NP-难（NP-hard）问题才代表 NP 难度天花板，且即便无法求精确解，部分问题还受 PCP 定理限制连常数近似也 NP-难。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '三大证明障碍：相对化（BGS）、自然证明（Razborov-Rudich）与代数化（Aaronson-Wigderson）',
        behavior: '证明 $\\mathbf{P} \\neq \\mathbf{NP}$ 必须绕过全部三大已知元数学壁垒，须深入利用计算电路的精细非相对化代数/几何结构。',
      },
      {
        condition: '最坏情况复杂度 vs 平均情况与启发式实战（如现代 CDCL SAT 求解器）',
        behavior: 'NP-完全描述最坏情况行为；结构化工业实例常落在相变阈值之外，现代 SAT 求解器可秒解百万变量电路验证，而密码学则需要“平均情况也难”的单向函数。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：要证明新问题 $X$ 是 NP-难的，应该把 3-SAT 归约到 $X$，还是把 $X$ 归约到 3-SAT？为什么 2-SAT 是线性时间可解而 3-SAT 却跃迁为 NP-完全？参考要点：必须证 $\\text{3-SAT} \\le_p X$（若 $X$ 易则 3-SAT 易）；2-SAT 子句 $a\\lor b$ 等价于确定性蕴含 $\\neg a\\to b$ 构成二元图可达性，而 3-SAT 的 $a\\lor b\\lor c$ 引入分支选择无法化为图可达。',
  },

  'dsc-game': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '当每个参与者都绝对自私且理性时，纳什均衡为何往往滑向集体最坏结局，而 VCG 机制又如何用“外部性收费”迫使说真话成为唯一占优策略？',
    axioms: [
      {
        name: '混合策略单纯形凸紧化（纳什存在性基石）',
        statement: '将有限博弈的离散纯策略集扩张为概率混合策略单纯形 $\\Delta(S_i)$，使其成为非空紧致凸集，满足角谷/布劳威尔不动点定理前提。',
        latex: '\\sigma_i^* \\in \\arg\\max_{\\sigma_i \\in \\Delta(S_i)} u_i(\\sigma_i, \\sigma_{-i}^*) \\quad (\\forall i)',
        whyNeeded: '纯策略集合是离散非凸点集，均衡可能彻底不存在；唯有引入混合概率分布凸化，纳什定理才保证有限博弈必有均衡。',
      },
      {
        name: '激励相容（DSIC / 占优策略讲真话公理）',
        statement: '机制设计中，无论对手报何种策略 $b_{-i}$，玩家 $i$ 如实申报真实估值 $v_i$ 所获效用均不低于任何谎报 $b_i$。',
        latex: 'u_i(v_i, b_{-i}) \\ge u_i(b_i, b_{-i}) \\quad (\\forall b_i,\\; \\forall b_{-i})',
        whyNeeded: '摆脱对对手理性与先验分布的脆弱猜测，让市场参与者无需浪费算力相互猜忌压价。',
      },
      {
        name: 'VCG 外部性支付公理（克拉克枢轴规则）',
        statement: '中标者支付的不是自己的报价，而是“因为自己参与竞拍给社会其他全体成员造成的总福利损失”。',
        latex: 'p_i(\\mathbf{b}) = \\max_{x} \\sum_{j\\neq i} b_j(x) - \\sum_{j\\neq i} b_j(x^*(\\mathbf{b}))',
        whyNeeded: '将每个玩家的个人净收益 $v_i(x^*) - p_i$ 精确对齐到“全社会总福利减去一个与 $b_i$ 无关的常数”，强迫自私理性与社会最优彻底合流！',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去混合策略（仅允许纯策略选择）',
        collapse: '纳什均衡存在性定理崩溃，零和与非零和对抗博弈陷入无休止的循环追逐。',
        minimalBrokenExample: '剪刀石头布与猜硬币（Matching Pennies）没有任何纯策略纳什均衡：无论处于哪一格，总有一方单边改策略就能从 $-1$ 翻盘到 $+1$。',
      },
      {
        droppedAxiom: '删去 VCG 外部性定价，改为“中标者按自己报价支付”（第一价格密封拍卖）',
        collapse: '激励相容瞬间崩塌！如实报价赢了净收益恒为 $v_i - v_i = 0$，理性玩家被迫向下压价（Bid Shading），引发效率损失与策略内卷。',
        minimalBrokenExample: '单物品拍卖中真实估值 $v_1 = 100$，对手最高出价 $80$：在二价（VCG）中报 $100$ 净赚 $20$ 且讲真话占优；在一价中报 $100$ 净赚 $0$，压价报 $85$ 反而净赚 $15$！',
      },
    ],
    counterexamples: [
      {
        title: '布雷斯（Braess）悖论与囚徒困境：纳什均衡 $\\neq$ 社会最优',
        claimBroken: '只要放手让所有理性个体自由追逐自身最优，达成的纳什均衡必然帕累托有效；且给路网多修一条免费高速路只会减少通行时间。',
        object: '在布雷斯路网中，新增一条零耗时捷径后，所有自私司机的唯一纳什均衡通行时间反而从 $65$ 分钟恶化至 $80$ 分钟！囚徒困境中双背叛是唯一占优均衡，却严格劣于双合作。',
        latex: '\\mathrm{PoA} = \\frac{\\text{Cost}(\\text{Worst NE})}{\\text{Cost}(\\text{Social Optimum})} > 1',
        takeaway: '个体理性与集体最优存在“无政府代价（Price of Anarchy）”，这正是机制设计、拥堵定价与算法博弈论诞生的第一性动因。',
      },
      {
        title: 'VCG 拍卖对串谋（Collusion）与预算平衡的脆弱性',
        claimBroken: 'VCG 机制既讲真话又社会福利最大，因此是放之四海而皆准的完美无缺拍卖机制。',
        object: '在双边交易中，Myerson-Satterthwaite 定理证明不存在同时满足事后有效、激励相容、个体理性与预算平衡的机制；且组合拍卖中两名低价买家串谋虚报高价可在 VCG 下零元购！',
        latex: '\\text{IC} + \\text{IR} + \\text{Efficiency} \\implies \\text{双向交易无法同时预算平衡}',
        takeaway: '机制设计存在不可逾越的不可能定理（Arrow、Gibbard-Satterthwaite、Myerson-Satterthwaite），工程必须在真实性、收入与防串谋之间权衡。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '寻找一般非零和博弈的纳什均衡的计算复杂度（PPAD-完全）',
        behavior: '虽然双人零和博弈等价于线性规划可在多项式时间求解，但 Daskalakis-Goldberg-Papadimitriou 证明一般纳什均衡计算是 PPAD-完全的——均衡必然存在，却未必能在合理时间内算出来！',
      },
      {
        condition: '重复博弈（无限次或未知终止次数的 Folk 定理）',
        behavior: '单次囚徒困境中合作必败，但无限重复博弈中只要折现因子 $\\delta$ 足够接近 $1$，冷酷触发（Grim Trigger）等策略即可把长期合作稳固为子博弈精炼均衡。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为什么在二价密封拍卖（单物品 VCG）中，故意抬高报价（超过真实估值）或压低报价都绝不可能比“如实报价”更划算？为什么多修一条零延迟捷径反而可能让全城更堵车（布雷斯悖论）？参考要点：二价中支付只由对手最高价 $b_{-i}$ 决定，抬价只在 $b_{-i}>v_i$ 时亏本中标，压价只在 $b_{-i}<v_i$ 时痛失正收益；捷径改变了用户均衡流量分配，把车全引向两条原本拥堵敏感路段。',
  },

  'dsc-quantum': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '量子计算为何不是“经典并行暴力穷举”，而格密码又为何能抵御量子傅里叶周期攻击？',
    axioms: [
      {
        name: '酉演化与振幅干涉公理（量子计算核心）',
        statement: '量子态是复希尔伯特空间中的单位向量 $|\\psi\\rangle$，演化由酉矩阵 $U^\\dagger U = I$ 驱动，测量概率服从玻恩定则 $P(x)=|\\alpha_x|^2$。',
        latex: '|\\psi\'\\rangle = U|\\psi\\rangle,\\quad U^\\dagger U = I,\\quad \\sum_x |\\alpha_x|^2 = 1',
        whyNeeded: '复数概率幅允许错误路径相消干涉、正确路径相长干涉——没有复相位干涉，叠加态测量一次只能随机抽出一个无用结果！',
      },
      {
        name: '线性码最小汉明距离与高维格最短向量难题（SVP / LWE）',
        statement: '线性码最小距离 $d_{\\min}$ 决定纠错能力 $t = \\lfloor (d_{\\min}-1)/2 \\rfloor$；高维格 $\\Lambda(B) = \\{B\\mathbf{z} : \\mathbf{z}\\in\\mathbb{Z}^n\\}$ 在坏基下寻找最短非零向量缺乏周期结构，抵御 Shor 量子攻击。',
        latex: 't = \\left\\lfloor \\frac{d_{\\min} - 1}{2} \\right\\rfloor; \\qquad \\mathbf{b} = A\\mathbf{s} + \\mathbf{e} \\pmod q \\;(\\text{LWE})',
        whyNeeded: '将几何球面堆积（纠错码）与高维格几何规约（Regev 最坏到平均规约）统一为数字通信与抗量子安全的基石。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去容错 LWE 方程中的微小随机噪声向量 $\\mathbf{e}$（令 $\\mathbf{e}=\\mathbf{0}$）',
        collapse: '密码难题瞬间崩塌为普通模 $q$ 线性方程组 $A\\mathbf{s} = \\mathbf{b}$，高斯消元 $O(n^3)$ 毫秒级直接解出全部私钥！',
        minimalBrokenExample: '正是加进来的微小误差 $\\mathbf{e}$ 阻断了高斯消元的线性组合误差爆炸，把 $O(n^3)$ 线性代数变成了目前连量子计算机也无解的格难题。',
      },
    ],
    counterexamples: [
      {
        title: '量子并行绝不能靠“直接测量”一次性读出所有指数个答案',
        claimBroken: '量子计算机之所以快，是因为 $n$ 个量子比特能同时算出 $2^n$ 个函数值并一次性全部读取出来。',
        object: '对叠加态 $\\frac{1}{\\sqrt{2^n}}\\sum_x |x\\rangle|f(x)\\rangle$ 直接测量，只会以均等概率坍缩到**某一个**随机 $(x, f(x))$，获取的信息量与经典计算机算一次完全相同（Holevo 上界）！',
        latex: '\\text{Direct Measure}\\!\\left(\\frac{1}{\\sqrt{2^n}}\\sum_x |x\\rangle|f(x)\\rangle\\right) \\to \\text{仅 1 个随机样本}',
        takeaway: '量子加速的真正引擎是像量子傅里叶变换（QFT）那样精心编排相位干涉，把指数级振幅聚焦到周期或全局隐藏结构上。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非结构化无序数据库搜索（Grover 算法下界）',
        behavior: 'BBBV 定理证明量子计算对黑盒无序搜索至多提供二次加速 $O(\\sqrt{N})$，绝无法将一般 NP-完全问题压进多项式时间（普遍相信 $\\mathbf{NP} \\not\\subseteq \\mathbf{BQP}$）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：如果线性码最小距离 $d_{\\min} = 5$，它最多能可靠纠正几位错、检测几位错？为什么 LWE 密码方案少了微小噪声 $\\mathbf{e}$ 就会瞬间被攻破？参考要点：纠错 $\\lfloor(5-1)/2\\rfloor = 2$ 位、检错 $5-1 = 4$ 位；无噪声时 $A\\mathbf{s}=\\mathbf{b}\\pmod q$ 是普通线性方程组，高斯消元直接破解。',
  },

  // ==========================================================================
  // 8. OPTIMIZATION（最优化与科学计算）
  // ==========================================================================
  'opt-numerical': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '理论上存在唯一精确解的数学问题，在有限位浮点计算机上为何会瞬间算崩，数值分析如何靠条件数、正交多项式与 Krylov 空间驯服误差？',
    axioms: [
      {
        name: '条件数放大定律（问题固有敏感度 vs 算法稳定性）',
        statement: '线性系统 $A\\mathbf{x}=\\mathbf{b}$ 的相对解误差受条件数 $\\kappa(A) = \\|A\\|\\|A^{-1}\\|$ 控制：$\\frac{\\|\\delta\\mathbf{x}\\|}{\\|\\mathbf{x}\\|} \\le \\kappa(A)\\frac{\\|\\delta\\mathbf{b}\\|}{\\|\\mathbf{b}\\|}$。',
        latex: '\\frac{\\|\\delta\\mathbf{x}\\|}{\\|\\mathbf{x}\\|} \\le \\kappa(A)\\frac{\\|\\delta\\mathbf{b}\\|}{\\|\\mathbf{b}\\|}, \\qquad \\kappa_2(A) = \\frac{\\sigma_{\\max}(A)}{\\sigma_{\\min}(A)}',
        whyNeeded: '把“问题本身病态（任何双精度算法都救不了）”与“算法数值不稳定（如不选主元的高斯消元）”精准切割开来。',
      },
      {
        name: '共轭梯度法（CG）的对称正定公理',
        statement: '共轭梯度法将解 $A\\mathbf{x}=\\mathbf{b}$ 等价转化为极小化严格凸二次碗 $\\frac{1}{2}\\mathbf{x}^\\top A\\mathbf{x} - \\mathbf{b}^\\top\\mathbf{x}$，要求 $A = A^\\top \\succ 0$，收敛速率由 $\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}$ 决定。',
        latex: '\\|\\mathbf{x}_k - \\mathbf{x}^*\\|_A \\le 2\\left(\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}\\right)^k \\|\\mathbf{x}_0 - \\mathbf{x}^*\\|_A',
        whyNeeded: '缺对称正定性则 $A$-内积退化、搜索方向可能出现除零或发散，必须切换至 GMRES 或 BiCGSTAB。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在多项式插值中弃用切比雪夫节点而改用等距节点（高阶拉格朗日插值）',
        collapse: '勒贝格常数以指数级 $2^n/(n\\ln n)$ 爆炸，光滑函数在区间两端爆发剧烈龙格（Runge）振荡，阶数越高误差反而越大！',
        minimalBrokenExample: '对无限次光滑函数 $f(x) = \\frac{1}{1 + 25x^2}$ 在 $[-1,1]$ 做等距节点插值，随着节点数 $n \\to \\infty$，两端最大误差冲向 $+\\infty$；换用切比雪夫节点 $x_k=\\cos\\frac{(2k+1)\\pi}{2n}$ 则一致指数收敛！',
      },
    ],
    counterexamples: [
      {
        title: '微小残差不等于微小解误差（希尔伯特矩阵病态陷阱）',
        claimBroken: '如果近似解 $\\hat{\\mathbf{x}}$ 代回方程后残差 $\\|\\mathbf{b} - A\\hat{\\mathbf{x}}\\|$ 小于 $10^{-10}$，那么 $\\hat{\\mathbf{x}}$ 一定非常接近真实解 $\\mathbf{x}^*$。',
        object: '对 $12\\times 12$ 希尔伯特矩阵 $H_{ij} = \\frac{1}{i+j-1}$，条件数 $\\kappa(H_{12}) > 10^{16}$：哪怕残差低至 $10^{-12}$，计算解的相对误差仍可高达 $100\\%$ 以上，全部有效数字灰飞烟灭！',
        latex: '\\frac{\\|\\mathbf{x}^* - \\hat{\\mathbf{x}}\\|}{\\|\\mathbf{x}^*\\|} \\le \\kappa(A)\\frac{\\|\\mathbf{r}\\|}{\\|\\mathbf{b}\\|} \\quad (\\kappa \\gg 1 \\Rightarrow \\text{小残差可配巨误差})',
        takeaway: '数值验证绝不能只盯残差大小，必须联合估计条件数并使用预处理子（Preconditioner）把 $\\kappa(M^{-1}A)$ 压近 $1$。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: 'IEEE 754 双精度浮点运算（机器精度 $\\epsilon_{\\mathrm{mach}} \\approx 2.22\\times 10^{-16}$）中的相近大数相减',
        behavior: '灾难性抵消（Catastrophic Cancellation）瞬间损失全部有效位（如直接算 $\\sqrt{x^2+1}-x$ 当 $x=10^8$），需改写代数等价无抵消形式 $\\frac{1}{\\sqrt{x^2+1}+x}$。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何高阶等距多项式插值反而会引发龙格振荡发散，而切比雪夫节点却能药到病除？浮点计算 $10^8 + 10^{-9} - 10^8$ 为何会错得离谱？参考要点：等距节点端点处多项式节点积 $\\prod(x-x_i)$ 剧烈膨胀，切比雪夫节点在端点加密压平了节点积最大值；双精度仅 53 位尾数（约 15–17 位十进制），大数吃掉小数尾数。',
  },

  'opt-convex': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '“凸性”究竟给了优化问题什么神奇特权，让局部视野足以锁定全局唯一山谷，而对偶间隙又为何会在失去 Slater 条件时突然裂开？',
    axioms: [
      {
        name: '凸集与凸函数公理（弦在弧上方）',
        statement: '可行域 $C$ 任意两点连线段全落于 $C$ 内，且目标满足 $f(\\theta x + (1-\\theta)y) \\le \\theta f(x) + (1-\\theta)f(y)$（等价于一阶切线处处低于曲线、二阶海森阵半正定 $\\nabla^2 f \\succeq 0$）。',
        latex: 'f(y) \\ge f(x) + \\nabla f(x)^\\top (y - x), \\qquad \\nabla^2 f(x) \\succeq 0',
        whyNeeded: '它彻底铲除了虚假局部极小值陷阱：任何满足一阶最优性条件的局部极小点必然直接是全局最优解！',
      },
      {
        name: 'Slater 约束规范条件（强对偶闭合防线）',
        statement: '凸优化问题存在严格内点 $x_0$ 使所有非线性不等式约束严格成立 $g_i(x_0) < 0$（仿射约束仅需 $\\le 0$）。',
        latex: '\\exists x_0 \\in \\operatorname{relint}(\\mathcal{D}):\\; g_i(x_0) < 0 \\implies p^* = d^* \\;(\\text{零对偶间隙})',
        whyNeeded: '弱对偶 $d^* \\le p^*$ 对任何问题恒成立，但强对偶 $d^* = p^*$ 及 KKT 乘子存在性必须依靠 Slater 等约束规范条件保证。',
      },
      {
        name: 'KKT 四条件与互补松弛原理',
        statement: '原始可行、对偶可行（$\\lambda_i \\ge 0$）、拉格朗日梯度归零与互补松弛 $\\lambda_i g_i(x^*)=0$：只有贴紧边界的激活约束才产生非零影子价格 $\\lambda_i > 0$。',
        latex: '\\nabla f(x^*) + \\sum_i \\lambda_i \\nabla g_i(x^*) + \\sum_j \\nu_j \\nabla h_j(x^*) = 0, \\qquad \\lambda_i g_i(x^*) = 0',
        whyNeeded: '在凸性 + 强对偶下，KKT 从必要条件跃升为全局最优的**充要条件**，且乘子 $\\lambda_i$ 精确给出约束松动一单位的边际收益（影子价格）。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去凸性假设（允许非凸目标或非凸约束）',
        collapse: '一阶驻点与 KKT 点退化为仅必要不充分条件：KKT 点可以是鞍点、局部极小甚至局部极大，强对偶通常裂开非零对偶间隙 $p^* > d^*$！',
        minimalBrokenExample: '非凸函数 $f(x) = x^3$ 在 $x=0$ 处满足 $\\nabla f(0)=0$ 却是拐点鞍点；非凸优化 $\\min x^3$ s.t. $x^2 \\ge 1$ 存在虚假局部极小。',
      },
      {
        droppedAxiom: '在凸规划中删去 Slater 严格可行内点条件',
        collapse: '哪怕目标与约束全凸，强对偶仍可能崩塌出现非零对偶间隙 $p^* > d^*$，或 KKT 拉格朗日乘子干脆不存在！',
        minimalBrokenExample: '① 凸问题 $\\min f(x)=x$ s.t. $x^2 \\le 0$：唯一解 $x^*=0$，但 KKT 方程 $1 + 2\\lambda\\cdot 0 = 0$ 无解！② 凸问题 $\\min e^{-x}$ s.t. $x^2/y \\le 0, y>0$ 有 $p^*=1$ 而 $d^*=0$，强对偶间隙等于 $1$！',
      },
    ],
    counterexamples: [
      {
        title: '满足凸性却无 KKT 乘子 & 存在非零强对偶间隙的零内点反例',
        claimBroken: '只要优化问题的目标函数和所有不等式约束函数全都是凸函数，就一定满足强对偶 $p^* = d^*$ 且最优点必满足 KKT 条件。',
        object: '考虑凸规划 $\\min_{x\\in\\mathbb{R}} x$ 满足 $g(x) = x^2 \\le 0$：可行域仅含单点 $x=0$（无严格内点 $x^2 < 0$），$x^*=0$ 显然是全局最优，但 KKT 梯度条件 $1 + 2\\lambda x^* = 1 = 0$ 彻底无解！',
        latex: '\\min x \\;\\text{ s.t. }\\; x^2 \\le 0 \\implies x^*=0, \\quad \\nabla L(0) = 1 + 0\\cdot\\lambda \\neq 0',
        takeaway: '“凸优化 $\\Rightarrow$ 强对偶与 KKT 充要”永远隐含着 Slater 约束规范前提；约束相切退化时必须核验可行域内点。',
      },
      {
        title: '线性规划最优点未必唯一，甚至未必存在于单一孤立顶点',
        claimBroken: '线性规划如果有有限最优解，那么最优解一定唯一地落在可行多面体的某一个顶点上。',
        object: '当目标梯度 $\\mathbf{c}$ 恰好垂直于多面体的某条边界棱（或高维面）时，该整条棱上的无穷多个点（包含两端顶点及其全部凸组合）都是全局最优解！',
        latex: '\\mathbf{c} \\parallel \\nabla g_i \\implies \\text{整条边界线段 } [\\mathbf{v}_1, \\mathbf{v}_2] \\text{ 均为最优解}',
        takeaway: '单纯形基本定理的精确表述是：若存在有限最优解，则**至少有一个**最优解落在顶点上，而非最优解只能是唯一顶点。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '单纯形法最坏情况指数复杂度（Klee-Minty 畸变立方体）',
        behavior: '虽然单纯形法在工程中平均仅需 $O(m)$ 次转轴，但在 Klee-Minty 构造上会遍历全部 $2^n$ 个顶点；唯有椭球法与内点法保证多项式最坏复杂度。',
      },
      {
        condition: '不可微凸优化（如 L1 范数、合页损失与对偶非光滑点）',
        behavior: '经典梯度 $\\nabla f$ 在尖角处不存在，须推广为次微分集合 $\\partial f(x)$（$0 \\in \\partial f(x^*)$），算法升级为次梯度法或近端梯度法（Proximal Gradient）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：给出一个目标和约束全凸、但最优点不满足 KKT 条件的极简例子，并说明互补松弛条件 $\\lambda_i g_i(x^*)=0$ 的经济学直觉。参考要点：$\\min x$ s.t. $x^2\\le 0$ 在 $x^*=0$ 处违背 Slater 条件故无 KKT 乘子；互补松弛说明如果某种资源还有富余（$g_i(x^*)<0$），则该资源的边际影子价格 $\\lambda_i$ 必为 $0$。',
  },

  'opt-variational': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '变分法为何能把牛顿力学、光学折射与最优控制全部压进“寻找使泛函取极值的整条路径”，欧拉-拉格朗日方程又可能漏掉什么边界极值？',
    axioms: [
      {
        name: '一阶变分归零与变分法基本引理',
        statement: '光滑泛函 $J[y] = \\int_a^b L(x,y,y\')\\,\\mathrm{d}x$ 在内部极值曲线处对所有紧支测试扰动 $\\eta$ 满足 $\\delta J = 0$，导出欧拉-拉格朗日方程 $\\frac{\\partial L}{\\partial y} - \\frac{\\mathrm{d}}{\\mathrm{d}x}\\frac{\\partial L}{\\partial y\'} = 0$。',
        latex: '\\delta J[y;\\eta] = 0 \\;(\\forall \\eta\\in C_c^\\infty) \\implies \\frac{\\partial L}{\\partial y} - \\frac{\\mathrm{d}}{\\mathrm{d}x}\\left(\\frac{\\partial L}{\\partial y\'}\\right) = 0',
        whyNeeded: '将无穷维函数空间中的路径优化问题化约为二阶常微分方程边值问题。',
      },
      {
        name: '控制有界性与庞特里亚金极大值原理（PMP）',
        statement: '当控制量受盒约束 $u(t) \\in U$（如推力上限 $|u| \\le 1$）时，最优控制常打满边界（Bang-Bang 控制），须用哈密顿量极大值取代经典无约束导数为零。',
        latex: 'u^*(t) = \\arg\\max_{u \\in U} H(x^*(t), u, \\lambda^*(t))',
        whyNeeded: '经典变分法假设允许双向微小扰动 $u \\pm \\varepsilon \\delta u$，一旦控制顶在边界上，经典导数归零条件失效！',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去勒让德二阶凸性条件（$\\partial^2 L / \\partial (y\')^2 \\ge 0$）或忽略路径空间紧致性',
        collapse: '泛函的下确界可能无法由任何光滑曲线达到，极小化序列剧烈锯齿高频震荡却不收敛到可行解（Lavrentiev/Weierstrass 病态）。',
        minimalBrokenExample: '魏尔斯特拉斯经典反例 $J[y] = \\int_0^1 (y\'^2 - 1)^2 + y^2\\,\\mathrm{d}x$（$y(0)=y(1)=0$）：下确界为 $0$（靠无限细锯齿 $y\'=\\pm 1$ 贴近 $y=0$ 逼近），但绝不存在任何光滑曲线达到 $0$！',
      },
    ],
    counterexamples: [
      {
        title: '最速降线不是直线而是摆线（Cycloid）',
        claimBroken: '重力场下无摩擦质点从高点 $A$ 滑到低点 $B$，沿两点间最短路径（直线）滑行用时必然最短。',
        object: '最小化时间泛函 $T[y] = \\int \\frac{\\sqrt{1+y\'^2}}{\\sqrt{2gy}}\\,\\mathrm{d}x$：欧拉-拉格朗日方程给出先陡降加速再平冲的**摆线**，甚至可先降到低于终点再向上爬升，仍比直线快得多！',
        latex: 'y(1 + y\'^2) = C \\implies x(\\theta)=R(\\theta-\\sin\\theta),\\; y(\\theta)=R(1-\\cos\\theta)',
        takeaway: '几何最短（距离泛函）与动力最快（时间泛函）对应不同拉格朗日量，变分法揭示了“早期蓄能换全局省时”的非直观最优策略。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '最优控制中的汉密尔顿-雅可比-贝尔曼（HJB）方程遇到“维数灾难”与非光滑值函数',
        behavior: '值函数常在激波开关面不可微（须用 Crandall-Lions 粘性解定义），且网格求解状态空间维度 $d > 5$ 时算力指数爆炸，迫使高维转向强化学习近似或模型预测控制（MPC）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：欧拉-拉格朗日方程解出的曲线一定是泛函的全局极小值吗？为什么航天器最短时间变轨（受最大推力约束）往往采用“满推力加速→满推力刹车”的 Bang-Bang 控制而非光滑微调？参考要点：EL 方程仅是一阶驻点必要条件（可能是极大或鞍点）；推力线性进入哈密顿量，最大化有界线性函数必在约束端点取极值。',
  },

  'opt-fem': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '面对复杂飞机机翼几何与奇异载荷，有限元方法为何放弃直接求导转而“乘测试函数分部积分”，又如何保证网格越密解必收敛？',
    axioms: [
      {
        name: '双线性型连续性与强制性（Lax-Milgram 公理）',
        statement: 'PDE 弱形式 $a(u, v) = \\ell(v)$ 在希尔伯特空间 $V$ 上存在唯一稳定弱解，要求双线性型有界 $|a(u,v)| \\le M\\|u\\|\\|v\\|$ 且强制 $a(v,v) \\ge \\alpha \\|v\\|^2$（$\\alpha > 0$）。',
        latex: 'a(u, v) = \\ell(v)\\;(\\forall v \\in V), \\qquad a(v,v) \\ge \\alpha\\|v\\|_V^2 \\implies \\exists!\\, u \\in V',
        whyNeeded: '将二阶微分降阶为一阶弱导数放宽光滑要求，同时给出严格的先验能量稳定性界 $\\|u\\|_V \\le \\frac{1}{\\alpha}\\|\\ell\\|_{V^*}$。',
      },
      {
        name: '伽辽金正交性与 Lax 数值等价定理',
        statement: '有限元误差满足能量正交 $a(u - u_h, v_h) = 0$，导出 Céa 引理（$u_h$ 是子空间 $V_h$ 中的准最佳逼近）；对适定线性演化 PDE，相容格式收敛当且仅当数值稳定（Lax 等价定理）。',
        latex: '\\|u - u_h\\|_V \\le \\frac{M}{\\alpha} \\inf_{v_h \\in V_h} \\|u - v_h\\|_V; \\qquad \\text{Consistent} + \\text{Stable} \\iff \\text{Convergent}',
        whyNeeded: 'Céa 引理把 PDE 求解误差彻底转化成纯粹的函数逼近论问题（分段多项式插值误差 $O(h^p)$）。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '删去时间推进格式的 CFL 数值稳定性条件（如显式热方程取 $\\alpha\\Delta t / \\Delta x^2 > 1/2$）',
        collapse: '尽管截断误差随步长趋零（严格相容），但高频舍入噪声每步按放大因子 $|G|>1$ 指数炸裂，几步之内解就变成棋盘格无穷大！',
        minimalBrokenExample: '一维显式热传导差分取 $r = \\alpha\\Delta t / \\Delta x^2 = 0.55 > 0.5$ 时，最高频锯齿波的冯·诺依曼放大因子 $G = 1 - 4r = -1.2$，步步符号翻转暴涨！',
      },
    ],
    counterexamples: [
      {
        title: '混合有限元违反 LBB（inf-sup）稳定条件引发棋盘格压力伪振荡',
        claimBroken: '只要对流体斯托克斯方程的速度场和压力场都选用同一套连续分段线性单元（$P_1$-$P_1$），加密网格就一定能稳定收敛。',
        object: '等阶 $P_1$-$P_1$ 单元不满足 Ladyzhenskaya-Babuška-Brezzi（inf-sup）相容条件，压力场出现剧烈非物理棋盘格伪振荡；必须选用 Taylor-Hood 单元（$P_2$-$P_1$）或加稳定化项！',
        latex: '\\inf_{q_h} \\sup_{v_h} \\frac{b(v_h, q_h)}{\\|v_h\\|\\|q_h\\|} \\ge \\beta > 0 \\quad (\\text{LBB 稳定条件})',
        takeaway: '鞍点型混合 PDE（不可压缩流体/电磁）单靠强制性不够，两个离散函数空间必须满足精妙的 inf-sup 匹配。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '网格出现极度扁平狭长三角形（最小角趋于 $0$）或解存在裂纹/拐角奇异性',
        behavior: '刚度矩阵条件数按 $O(h^{-2} / \\sin\\theta_{\\min})$ 恶化且标准均匀加密收敛阶退化，需配合 Delaunay 网格质量控制与自适应网格加密（AMR）。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何线性一阶有限元基函数（分段折线“帽子函数”）的二阶导数在节点处不存在，却依然能精确求解二阶泊松方程 $-u\'\' = f$？参考要点：弱形式通过分部积分把一个导数转移到测试函数 $v$ 上，方程 $\\int u\'v\' = \\int fv$ 只需 $H^1$ 一阶弱导数平方可积，连续分段折线完全合法。',
  },

  'opt-sgd': {
    tier: 'deep',
    domain: 'math',
    essenceQuestion: '在动辄亿级参数、山谷蜿蜒且充满鞍点的非凸深度学习地形中，随机梯度下降与 ADMM 究竟靠什么机制逃离局部陷阱并保证收敛？',
    axioms: [
      {
        name: '$L$-光滑性（梯度 Lipschitz 连续）与步长稳定上界',
        statement: '梯度满足 $\\|\\nabla f(x) - \\nabla f(y)\\| \\le L\\|x - y\\|$，导出二次下降引理，锁死固定步长梯度下降不震荡发散的临界门槛 $\\eta < 2/L$。',
        latex: 'f(y) \\le f(x) + \\nabla f(x)^\\top(y-x) + \\frac{L}{2}\\|y-x\\|^2 \\implies \\eta < \\frac{2}{L}',
        whyNeeded: '没有光滑性上界 $L$，哪怕微小的步长都可能一步跨过狭谷底部导致目标值暴涨。',
      },
      {
        name: '随机梯度无偏性与方差界（Robbins-Monro 步长公理）',
        statement: '小批量随机梯度满足 $\\mathbb{E}[g_t] = \\nabla f(x_t)$ 与 $\\mathbb{E}\\|g_t - \\nabla f(x_t)\\|^2 \\le \\sigma^2$；要收敛至精确平稳点，步长须满足 $\\sum \\eta_t = \\infty$ 且 $\\sum \\eta_t^2 < \\infty$。',
        latex: '\\sum_{t=1}^\\infty \\eta_t = \\infty, \\qquad \\sum_{t=1}^\\infty \\eta_t^2 < \\infty',
        whyNeeded: '步长之和无穷保证能走到任意远的最优解，步长平方和有限保证累计随机噪声方差被压制归零！',
      },
      {
        name: 'ADMM 增广拉格朗日二次罚项公理（$\\rho > 0$）',
        statement: '在分裂约束 $Ax + Bz = c$ 上叠加二次增广项 $\\frac{\\rho}{2}\\|Ax+Bz-c\\|^2$，使对偶函数自动光滑、即使原目标非严格凸（如 L1 稀疏）也能全局收敛。',
        latex: '\\mathcal{L}_\\rho(x,z,y) = f(x) + g(z) + y^\\top(Ax+Bz-c) + \\frac{\\rho}{2}\\|Ax+Bz-c\\|^2 \\quad (\\rho > 0)',
        whyNeeded: '若删去增广项（$\\rho = 0$），普通拉格朗日对偶上升对线性或分段线性目标会剧烈震荡永不收敛。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '在随机梯度下降中保留恒定正步长 $\\eta_t \\equiv \\eta > 0$（违背 $\\sum \\eta_t^2 < \\infty$）',
        collapse: '迭代点无法收敛到精确驻点，而是在最优解周围形成半径为 $O(\\eta \\sigma^2)$ 的噪声游走云团永不停歇。',
        minimalBrokenExample: '对极简二次目标 $f(x) = \\frac{1}{2}x^2$ 加零均值噪声 $g_t = x_t + \\xi_t$（$\\mathrm{Var}(\\xi_t)=\\sigma^2$），恒定步长下稳态方差卡死在 $\\frac{\\eta \\sigma^2}{2-\\eta} > 0$！',
      },
      {
        droppedAxiom: '在 ADMM 中关闭二次增广罚项（令 $\\rho = 0$，退化为普通对偶上升）或把学习率推过 $\\eta > 2/L$',
        collapse: 'ADMM 面对非严格凸/L1 分裂子问题瞬间失去有界最小值而发散震荡；梯度下降越过 $2/L$ 临界线后在狭长山谷两侧呈几何级数 $(-1)^t (1-\\eta L)^t$ 炸飞！',
        minimalBrokenExample: '对 $f(x) = \\frac{1}{2}L x^2$，一步更新 $x_{t+1} = (1 - \\eta L)x_t$：只要 $\\eta > 2/L$，公比 $|1 - \\eta L| > 1$，无论初值离最优多近都会指数发散！',
      },
    ],
    counterexamples: [
      {
        title: 'Nesterov 加速动量不是单调下降算法（但渐近远快于单调下降）',
        claimBroken: '优秀的凸优化加速算法在每一步迭代中必然保证目标函数值单调递减 $f(x_{t+1}) \\le f(x_t)$。',
        object: 'Nesterov 加速梯度（NAG）利用惯性冲量把凸函数收敛速率从 $O(1/k)$ 飞跃到一阶下界最优 $O(1/k^2)$，但在谷底附近会出现明显的周期性“冲过头反弹”（$f(x_{t+1}) > f(x_t)$）！',
        latex: '\\text{GD: } O\\!\\left(\\frac{1}{k}\\right) \\text{ (单调)}, \\qquad \\text{NAG: } O\\!\\left(\\frac{1}{k^2}\\right) \\text{ (非单调阻尼振荡)}',
        takeaway: '短视的“步步必须下降”限制了动量积累；有时允许局部轻微回升（配合自适应重启 Adaptive Restart）才能打破条件数瓶颈。',
      },
      {
        title: '高维非凸损失地形的核心拦路虎往往不是坏局部极小，而是大量鞍点',
        claimBroken: '非凸优化卡住梯度归零的点时，绝大多数都是被四面高山围住的劣质局部极小值。',
        object: '在 $d$ 维随机非凸地形中，驻点海森矩阵全部 $d$ 个特征值恰好同为正的概率按 $2^{-d}$ 指数趋零，绝大多数驻点都是兼具正负曲率方向的鞍点；SGD 噪声与逃逸鞍点算法能沿负曲率方向迅速滚落！',
        latex: '\\nabla f(x^*) = 0,\\; \\lambda_{\\min}(\\nabla^2 f(x^*)) < 0 \\implies \\text{严格鞍点（噪声微扰即逃逸）}',
        takeaway: '随机梯度的噪声并不全是坏事：它既帮助逃离非凸鞍点，也提供倾向“宽阔平坦极小谷地”的隐式泛化正则化。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '非凸场景下 SGD 的理论收敛保证边界',
        behavior: '对一般光滑非凸函数，SGD 只能保证以 $O(1/\\sqrt{T})$ 速率找到一阶近似平稳点 $\\mathbb{E}\\|\\nabla f(x)\\|^2 \\le \\varepsilon$，无法保证找到全局最优（NP-难），需配合 PL 条件或神经正切核结构才得全局收敛。',
      },
      {
        condition: '多块（$\\ge 3$ 块变量）直接推广 ADMM',
        behavior: 'Chen-He-Ye-Yuan（2016）证明：经典的 2 块全局收敛 ADMM 若直接推广到 3 块线性约束凸问题，即使目标全凸且步长固定，也可能发散！',
      },
    ],
    selfCheckPrompt: '先自检再揭示：为何梯度下降的学习率一旦超过 $2/L$（$L$ 为最大曲率）就必然发散？为何 SGD 要想收敛到精确最优解，步长序列必须同时满足 $\\sum\\eta_t=\\infty$ 且 $\\sum\\eta_t^2<\\infty$？参考要点：沿最大特征值方向更新系数为 $1-\\eta L$，$|1-\\eta L|>1 \\iff \\eta>2/L$；发散步长和保证能走够远，平方和有限保证噪声累加方差收敛。',
  },

  'opt-sparse': {
    tier: 'lite',
    domain: 'math',
    essenceQuestion: '当观测方程个数远少于未知数维度时，线性代数宣判有无穷多解，为何最小化 $\\ell_1$ 范数竟能几乎魔术般地精确复原原信号？',
    axioms: [
      {
        name: '稀疏先验与受限等距性质（RIP 公理）',
        statement: '若信号 $x^*$ 仅有 $s \\ll N$ 个非零元，且测量矩阵 $A \\in \\mathbb{R}^{M\\times N}$ 对所有 $2s$-稀疏向量近似保距 $(1-\\delta)\\|x\\|_2^2 \\le \\|Ax\\|_2^2 \\le (1+\\delta)\\|x\\|_2^2$，则凸 $\\ell_1$ 极小化精确恢复 $x^*$。',
        latex: '\\min_x \\|x\\|_1 \\;\\text{ s.t. }\\; Ax = y \\quad \\text{精确恢复 } s\\text{-稀疏解当 } M = O(s \\log(N/s))',
        whyNeeded: '$\\ell_1$ 是非凸 NP-难 $\\ell_0$ 计数范数在单位球上的最紧凸包络，其菱形尖角天然落在坐标轴上从而迫使解稀疏；RIP 保证了任意两稀疏解的差绝不落入 $\\ker(A)$。',
      },
      {
        name: '最优传输质量守恒与 Kantorovich 强对偶',
        statement: '最优传输耦合矩阵 $\\Pi \\ge 0$ 须严格满足边际约束 $\\Pi\\mathbf{1}=\\mu,\\; \\Pi^\\top\\mathbf{1}=\\nu$，将两分布的几何移土成本定义为 Wasserstein 距离；加熵正则 $\\varepsilon H(\\Pi)$ 后可用 Sinkhorn 交替矩阵缩放高速求解。',
        latex: 'W_p^p(\\mu,\\nu) = \\inf_{\\Pi \\in \\Gamma(\\mu,\\nu)} \\langle C, \\Pi \\rangle, \\qquad \\Pi_\\varepsilon = \\mathrm{diag}(u)\\, e^{-C/\\varepsilon}\\, \\mathrm{diag}(v)',
        whyNeeded: '解决了 KL 散度在支撑集不重叠时直接爆炸为 $+\\infty$ 的致命痛点，赋予概率分布空间真实黎曼/几何测地插值能力。',
      },
    ],
    ablations: [
      {
        droppedAxiom: '把 $\\ell_1$ 稀疏惩罚换成光滑的 $\\ell_2$ 最小能量惩罚（最小二乘伪逆）',
        collapse: '$\\ell_2$ 球面光滑无尖角，超平面切点几乎总落在非坐标轴内部，把稀疏能量均匀涂抹到所有分量上，产生严重混叠伪影！',
        minimalBrokenExample: '欠定方程 $x_1 + 2x_2 = 2$ 的稀疏真解为 $(0, 1)$（$\\ell_1$ 精确命中），而最小 $\\ell_2$ 范数解为 $(0.4, 0.8)$，所有分量非零完全丢失稀疏性！',
      },
    ],
    counterexamples: [
      {
        title: '相干测量矩阵击穿 $\\ell_1$ 精确恢复（违反 RIP / 不相干性）',
        claimBroken: '只要信号足够稀疏且采样数 $M > 2s$，用任意 $M \\times N$ 线性测量矩阵配 $\\ell_1$ 优化都能完美复原信号。',
        object: '若测量矩阵 $A$ 为确定性单位矩阵前 $M$ 行（高度相干于标准稀疏基），则落在后 $N-M$ 个坐标上的 $1$-稀疏尖峰信号被测量矩阵直接映成 $Ax = 0$，彻底隐身无法恢复！',
        latex: 'A = [I_M \\; 0],\\; x^* = e_N \\implies Ax^* = 0 \\implies \\hat{x}_{\\ell_1} = 0 \\neq x^*',
        takeaway: '压缩感知成功需要“稀疏性”与“测量基-稀疏基不相干（如随机高斯/随机傅里叶采样）”双剑合璧。',
      },
    ],
    limitsAndBoundaries: [
      {
        condition: '熵正则最优传输（Sinkhorn）中正则系数 $\\varepsilon$ 过小或过大',
        behavior: '$\\varepsilon \\to 0$ 逼近精确 Wasserstein 解但迭代次数剧增且核矩阵 $e^{-C/\\varepsilon}$ 数值下溢（需 log-domain 稳定化）；$\\varepsilon$ 过大则传输方案过度模糊发散趋向独立乘积 $\\mu \\otimes \\nu$。',
      },
    ],
    selfCheckPrompt: '先自检再揭示：从高维几何形状看，为什么 $\\ell_1$ 约束球与线性超平面相切更容易切出含大量 $0$ 的稀疏解，而 $\\ell_2$ 球却不行？Wasserstein 距离相比 KL 散度在生成模型中有何根本优势？参考要点：$\\ell_1$ 球是多面体菱形，尖角全指向坐标轴，超平面极易先碰尖角；KL 散度在两分布支撑无交集时恒为 $+\\infty$ 梯度消失，而 Wasserstein 仍提供平滑几何梯度。',
  },
};

