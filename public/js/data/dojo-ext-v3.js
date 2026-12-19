// 数理经纬 · AxiomForge V3.0 — 推演道场扩展题库
// 严格遵循 _spec/V3_CONTRACT.md：16 个新增专题 × 4 题型 = 64 题

export const QUESTIONS_V3 = [
  // ==================== 1. fnd-set (foundations, level 2) ====================
  {
    id: 'q-fnd-set-1',
    topicId: 'fnd-set',
    pillarId: 'foundations',
    level: 2,
    type: 'intuition',
    stem: '康托尔定理指出对任意集合 $A$ 都有 $|A| < |\\mathcal{P}(A)|$（不存在从 $A$ 到其幂集 $\\mathcal{P}(A)$ 的满射）。该证明中构造的对角子集 $D = \\{x \\in A \\mid x \\notin f(x)\\}$ 的直觉本质是？',
    options: [
      '集合 $A$ 必须有限，否则无法定义子集 $D$',
      '对任意映射 $f: A \\to \\mathcal{P}(A)$，$D$ 在每个元素 $x$ 处都与 $f(x)$ 的隶属关系取反，故不可能成为任何 $x$ 的像',
      '幂集 $\\mathcal{P}(A)$ 中包含空集，因此比 $A$ 多出一个元素',
      '只有当 $A$ 为可数无限集时，$D$ 才不在 $f$ 的值域中'
    ],
    answer: 1,
    hint: '假设存在 $a \\in A$ 使得 $f(a) = D$，追问“$a$ 是否属于 $D$？”就会触发自指矛盾。',
    explanation: '若存在 $a \\in A$ 满足 $f(a) = D$，则由 $D$ 的定义得 $a \\in D \\iff a \\notin f(a) \\iff a \\notin D$，构成矛盾。因此任何 $f: A \\to \\mathcal{P}(A)$ 都不是满射，从而 $|A| < |\\mathcal{P}(A)|$，揭示了无穷基数不存在“最大无穷”。',
    formulaLatex: 'D = \\{x \\in A \\mid x \\notin f(x)\\} \\notin \\operatorname{Im}(f) \\implies |A| < |\\mathcal{P}(A)|'
  },
  {
    id: 'q-fnd-set-2',
    topicId: 'fnd-set',
    pillarId: 'foundations',
    level: 2,
    type: 'derivation',
    stem: '在冯·诺依曼序数算术中，设 $\\omega$ 为最小无限序数（即自然数集的序型）。计算序数加法 $1 + \\omega$ 与 $\\omega + 1$，下列结论正确的是？',
    options: [
      '$1 + \\omega = \\omega + 1$，因为序数加法满足交换律',
      '$1 + \\omega > \\omega$，且 $\\omega + 1 = \\omega$',
      '$1 + \\omega = \\omega$，而 $\\omega + 1 > \\omega$，序数加法不满足交换律',
      '$1 + \\omega$ 与 $\\omega + 1$ 均严格大于 $\\omega$ 但彼此不同'
    ],
    answer: 2,
    hint: '序数加法 $\\alpha + \\beta$ 表示将良序集 $\\beta$ 拼接在 $\\alpha$ 之后：在自然数列最前面加一个元素，和在最后面加一个最大元素，序型相同吗？',
    explanation: '在 $\\omega = \\{0, 1, 2, \\dots\\}$ 前端补一个元素构成 $\\{\\star, 0, 1, 2, \\dots\\}$，它与 $\\omega$ 保序同构，故 $1 + \\omega = \\omega$；而在 $\\omega$ 后端追加一个最大元素构成 $\\{0, 1, 2, \\dots, \\star\\}$，存在最大元而 $\\omega$ 无最大元，二者不保序同构，故 $\\omega + 1 > \\omega$。',
    formulaLatex: '1 + \\omega = \\omega < \\omega + 1'
  },
  {
    id: 'q-fnd-set-3',
    topicId: 'fnd-set',
    pillarId: 'foundations',
    level: 2,
    type: 'modeling',
    stem: '在代数学中证明“任意含幺交换环的真理想都包含于某个极大理想”或“任意向量空间都存在 Hamel 基”时，最常使用的与选择公理 (AC) 等价的偏序集工具是？',
    options: [
      '佐恩引理（Zorn\'s Lemma）：若非空偏序集的每个全序链都有上界，则它必有极大元',
      '抽屉原理（鸽巢原理）',
      '康托尔-伯恩斯坦定理（Cantor–Bernstein Theorem）',
      '正则公理（Axiom of Foundation）'
    ],
    answer: 0,
    hint: '将所有真理想或所有线性无关子集按集合包含关系 $\\subseteq$ 排成偏序集，验证任意上升链的并仍在其中。',
    explanation: '将所有真理想（或线性无关集）按包含关系 $\\subseteq$ 构成偏序集。任意全序链的并集仍是真理想（因单位元 $1$ 不在链中任何元素内）或线性无关集，即每条链均有上界。由佐恩引理立即得到极大元，即为极大理想或 Hamel 基。',
    formulaLatex: '\\text{AC} \\iff \\text{Zorn\'s Lemma} \\iff \\text{Well-Ordering Theorem}'
  },
  {
    id: 'q-fnd-set-4',
    topicId: 'fnd-set',
    pillarId: 'foundations',
    level: 2,
    type: 'pitfall',
    stem: '朴素集合论允许无限制地写出 $R = \\{x \\mid x \\notin x\\}$ 从而引发罗素悖论。ZFC 公理体系是通过哪项核心机制封堵这一漏洞的？',
    options: [
      '禁止集合包含超过可数个元素',
      '规定集合的元素只能是自然数，不能是其他集合',
      '彻底取消空集的存在性',
      '用分离公理模式取代无限制概括公理，要求子集只能从已存在的集合 $A$ 中按谓词筛选 $\\{x \\in A \\mid \\varphi(x)\\}$'
    ],
    answer: 3,
    hint: '在 ZFC 中，给定任意已存在集合 $A$，构造 $R_A = \\{x \\in A \\mid x \\notin x\\}$ 并不会推出悖论，反而推出什么结论？',
    explanation: '在分离公理模式下，对任意给定集合 $A$ 可合法定义 $R_A = \\{x \\in A \\mid x \\notin x\\}$。若假设 $R_A \\in A$ 则立得矛盾 $R_A \\in R_A \\iff R_A \\notin R_A$，由此严谨推出 $R_A \\notin A$，即“不存在包含一切集合的万有集合”，而不是体系矛盾。',
    formulaLatex: '\\forall A\\,\\exists B\\,\\forall x\\,(x \\in B \\iff x \\in A \\land \\varphi(x))'
  },

  // ==================== 2. fnd-category (foundations, level 3) ====================
  {
    id: 'q-fnd-category-1',
    topicId: 'fnd-category',
    pillarId: 'foundations',
    level: 3,
    type: 'intuition',
    stem: '在范畴论中，乘积 $A \\times B$、余积 $A \\sqcup B$ 或商对象等概念均通过“泛性质（Universal Property）”而非内部元素定义。由泛性质所确定的对象在唯一性上满足？',
    options: [
      '集合论意义下的严格相等（同一对象）',
      '仅保证基数相同，但可能不存在同构',
      '唯一到唯一同构（Unique up to unique isomorphism）',
      '仅保证存在同构，但同构态射可以有无穷多个'
    ],
    answer: 2,
    hint: '若 $P$ 与 $P\'$ 都满足同一泛性质，它们之间各自诱导唯一态射 $u: P \\to P\'$ 与 $v: P\' \\to P$，复合 $v \\circ u$ 必须等于什么？',
    explanation: '由泛性质的存在唯一性，$P$ 与 $P\'$ 间存在唯一的兼容态射 $u: P \\to P\'$ 与 $v: P\' \\to P$。复合 $v \\circ u: P \\to P$ 与恒等态射 $\\mathrm{id}_P$ 都满足从 $P$ 到自身的泛条件，由唯一性必有 $v \\circ u = \\mathrm{id}_P$，同理 $u \\circ v = \\mathrm{id}_{P\'}$，故对象唯一到唯一同构。',
    formulaLatex: 'v \\circ u = \\mathrm{id}_P,\\quad u \\circ v = \\mathrm{id}_{P\'}'
  },
  {
    id: 'q-fnd-category-2',
    topicId: 'fnd-category',
    pillarId: 'foundations',
    level: 3,
    type: 'derivation',
    stem: '在有限维实向量空间范畴 $\\mathbf{FinVect}_{\\mathbb{R}}$ 中，双对偶自然变换 $\\eta_V: V \\to V^{**}$ 定义为 $\\eta_V(v)(\\varphi) = \\varphi(v)$。对任意线性映射 $f: V \\to W$，诱导态射 $f^{**}: V^{**} \\to W^{**}$ 作用于 $\\Phi \\in V^{**}$ 与 $\\psi \\in W^*$ 时的表达式 $(f^{**}(\\Phi))(\\psi)$ 为？',
    options: [
      '$\\Phi(\\psi \\circ f)$',
      '$\\psi(f(\\Phi))$',
      '$\\Phi(f \\circ \\psi)$',
      '$f(\\Phi(\\psi))$'
    ],
    answer: 0,
    hint: '先写出对偶映射 $f^*: W^* \\to V^*$ 为 $f^*(\\psi) = \\psi \\circ f$，再对 $f^*$ 取一次对偶。',
    explanation: '一次对偶函子是逆变的：$f^*: W^* \\to V^*$ 满足 $f^*(\\psi) = \\psi \\circ f$。再取一次对偶得到协变的 $f^{**}: V^{**} \\to W^{**}$，满足 $(f^{**}(\\Phi))(\\psi) = \\Phi(f^*(\\psi)) = \\Phi(\\psi \\circ f)$。代入 $\\Phi = \\eta_V(v)$ 即得 $(f^{**}(\\eta_V(v)))(\\psi) = (\\psi \\circ f)(v) = \\eta_W(f(v))(\\psi)$，自然性交换图严格成立。',
    formulaLatex: '(f^{**}(\\Phi))(\\psi) = \\Phi(\\psi \\circ f) \\implies f^{**} \\circ \\eta_V = \\eta_W \\circ f'
  },
  {
    id: 'q-fnd-category-3',
    topicId: 'fnd-category',
    pillarId: 'foundations',
    level: 3,
    type: 'modeling',
    stem: '米田引理（Yoneda Lemma）给出自然双射 $\\mathrm{Nat}(\\mathrm{Hom}_{\\mathcal{C}}(A, -), F) \\cong F(A)$。它在现代代数几何（函子观点下的概形）与函数式编程（CPS 变换）中的核心建模威力在于？',
    options: [
      '把所有非线性问题线性化为矩阵方程',
      '消去范畴中所有的态射，只保留对象集合',
      '将任意范畴简化为有限群',
      '通过米田嵌入将抽象对象 $A$ 忠实满地编码为它到所有测试对象的态射函子 $\\mathrm{Hom}_{\\mathcal{C}}(A, -)$，对象完全由其与外界的关系决定'
    ],
    answer: 3,
    hint: '取 $F = \\mathrm{Hom}_{\\mathcal{C}}(B, -)$，米田引理立刻说明 $\\mathrm{Hom}_{\\mathcal{C}}(A, -) \\cong \\mathrm{Hom}_{\\mathcal{C}}(B, -) \\iff A \\cong B$。',
    explanation: '米田嵌入 $y: \\mathcal{C}^{\\mathrm{op}} \\to \\mathbf{Set}^{\\mathcal{C}}$ 是忠实满函子。这意味者一个对象完全由它与其他所有对象之间的态射网络唯一刻画（无需依赖“内部元素”），也是凯莱定理（任意群可嵌入对称群）在范畴论中的终极推广。',
    formulaLatex: '\\mathrm{Nat}\\bigl(\\mathrm{Hom}_{\\mathcal{C}}(A, -),\\, F\\bigr) \\cong F(A)'
  },
  {
    id: 'q-fnd-category-4',
    topicId: 'fnd-category',
    pillarId: 'foundations',
    level: 3,
    type: 'pitfall',
    stem: '在集合范畴 $\\mathbf{Set}$ 中，既是单射又是满射的函数必为双射（同构）。但在一般范畴 $\\mathcal{C}$ 中，若态射 $f: A \\to B$ 同时是单态射与满态射，它是否必定是同构？',
    options: [
      '是的，这在任意局部小范畴中都恒成立',
      '不一定；例如在含幺环范畴 $\\mathbf{Ring}$ 中，自然包含 $\\iota: \\mathbb{Z} \\hookrightarrow \\mathbb{Q}$ 既是单态射又是满态射，但显然不是环同构',
      '只有当 $A$ 和 $B$ 是无限集时才会失败',
      '仅在不可交换范畴中失败，在所有代数结构范畴中均成立'
    ],
    answer: 1,
    hint: '检验两个环同态 $g, h: \\mathbb{Q} \\to R$：若它们在 $\\mathbb{Z}$ 上处处相等，它们在任意分数 $p/q$ 上是否也必然相等？',
    explanation: '对环同态 $g, h: \\mathbb{Q} \\to R$，若 $g \\circ \\iota = h \\circ \\iota$，则对任意整数 $p, q$（$q \\neq 0$）有 $g(p/q) = g(p)g(q)^{-1} = h(p)h(q)^{-1} = h(p/q)$，故 $g = h$，说明 $\\iota$ 是满态射；同时 $\\iota$ 是单射因而是单态射。但 $\\mathbb{Z} \\not\\cong \\mathbb{Q}$，故双态射（bimorphism）未必是同构。',
    formulaLatex: '\\iota: \\mathbb{Z} \\hookrightarrow \\mathbb{Q} \\text{ in } \\mathbf{Ring}:\\; \\text{mono} \\land \\text{epi} \\not\\Rightarrow \\text{iso}'
  },

  // ==================== 3. alg-matrix (algebra, level 2) ====================
  {
    id: 'q-alg-matrix-1',
    topicId: 'alg-matrix',
    pillarId: 'algebra',
    level: 2,
    type: 'intuition',
    stem: '实二次型 $q(x) = x^T A x$（$A = A^T \\in \\mathbb{R}^{n\\times n}$）经任意可逆实线性坐标变换 $x = Py$ 化为规范形时，西尔维斯特惯性定理保证保持不变的核心不变量是？',
    options: [
      '正惯性指数 $p$、负惯性指数 $q$ 及秩 $r = p + q$（即正负特征值的个数）',
      '矩阵 $A$ 的全部特征值的具体数值',
      '矩阵 $A$ 的迹 $\\mathrm{tr}(A)$ 与行列式 $\\det(A)$',
      '矩阵 $A$ 的条件数 $\\kappa(A)$'
    ],
    answer: 0,
    hint: '合同变换 $P^T A P$ 一般不是相似变换，特征值大小会伸缩，但符号分布不会改变。',
    explanation: '在实可逆合同变换 $A \\mapsto P^T A P$ 下，特征值的具体大小、迹和行列式都会随 $P$ 改变（除非 $P$ 正交），但正、负、零平方项的个数（即惯性指数）严格守恒。这决定了二次曲面的拓扑类型与临界点的局部几何形态（极大、极小或鞍点）。',
    formulaLatex: 'P^T A P = \\operatorname{diag}(I_p, -I_q, 0_{n-p-q})'
  },
  {
    id: 'q-alg-matrix-2',
    topicId: 'alg-matrix',
    pillarId: 'algebra',
    level: 2,
    type: 'derivation',
    stem: '设 $3 \\times 3$ 复矩阵 $A$ 只有一个特征值 $\\lambda = 2$（代数重数为 $3$），且已知 $\\mathrm{rank}(A - 2I) = 1$。则 $A$ 的若尔当标准型 $J$ 包含的若尔当块结构必然是？',
    options: [
      '单个 $3$ 阶若尔当块 $J_3(2)$',
      '三个 $1$ 阶若尔当块 $J_1(2) \\oplus J_1(2) \\oplus J_1(2)$（即 $2I$）',
      '两个 $2$ 阶若尔当块 $J_2(2) \\oplus J_2(2)$',
      '一个 $2$ 阶块与一个 $1$ 阶块：$J_2(2) \\oplus J_1(2)$'
    ],
    answer: 3,
    hint: '特征值 $\\lambda$ 对应的若尔当块总个数等于其几何重数 $\\dim \\ker(A - \\lambda I) = n - \\mathrm{rank}(A - \\lambda I)$。',
    explanation: '几何重数为 $3 - \\mathrm{rank}(A - 2I) = 3 - 1 = 2$，意味着特征值 $\\lambda = 2$ 对应恰好 $2$ 个若尔当块。由于各块阶数之和等于代数重数 $3$，唯一可能的整数分拆是 $3 = 2 + 1$，因此 $J \\sim J_2(2) \\oplus J_1(2)$。',
    formulaLatex: '\\#\\text{blocks}(\\lambda) = n - \\operatorname{rank}(A - \\lambda I) = 3 - 1 = 2 \\implies J_2(2) \\oplus J_1(2)'
  },
  {
    id: 'q-alg-matrix-3',
    topicId: 'alg-matrix',
    pillarId: 'algebra',
    level: 2,
    type: 'modeling',
    stem: '在图像压缩、推荐系统协同过滤与降维建模中，需要对任意大型非方阵 $A \\in \\mathbb{R}^{m\\times n}$ 构造秩不超过 $k$ 的最佳近似矩阵 $A_k$（使误差 $\\|A - A_k\\|_F$ 或 $\\|A - A_k\\|_2$ 最小）。最契合的矩阵分解是？',
    options: [
      'Cholesky 分解 $A = LL^T$',
      '奇异值分解（SVD）$A = U \\Sigma V^T$ 并截断保留前 $k$ 个最大奇异值',
      '若尔当标准型分解 $A = P J P^{-1}$',
      'LU 分解 $PA = LU$'
    ],
    answer: 1,
    hint: 'Cholesky 与若尔当标准型都要求方阵（前者还要求对称正定），而哪一种分解适用于任意长方形矩阵且具有最优低秩截断定理？',
    explanation: '由 Eckart–Young–Mirsky 定理，对任意矩阵 $A = \\sum_{i=1}^r \\sigma_i u_i v_i^T$（$\\sigma_1 \\ge \\dots \\ge \\sigma_r > 0$），截断 SVD 得到的 $A_k = \\sum_{i=1}^k \\sigma_i u_i v_i^T$ 同时在谱范数与 Frobenius 范数下实现所有秩 $\\le k$ 矩阵中的全局最优逼近。',
    formulaLatex: '\\min_{\\operatorname{rank}(B) \\le k} \\|A - B\\|_F = \\|A - A_k\\|_F = \\sqrt{\\sum_{i=k+1}^r \\sigma_i^2}'
  },
  {
    id: 'q-alg-matrix-4',
    topicId: 'alg-matrix',
    pillarId: 'algebra',
    level: 2,
    type: 'pitfall',
    stem: '关于复方阵的相似性与若尔当标准型，下列哪个命题是**错误**的陷阱？',
    options: [
      '任意复方阵都相似于某个若尔当标准型，且在不计块排列顺序下唯一',
      '$n$ 阶复方阵可对角化的充要条件是其极小多项式无重根',
      '若两个 $n$ 阶复方阵具有相同的特征多项式与相同的极小多项式，则它们必然相似',
      '实对称矩阵必存在正交矩阵 $Q$ 使其正交对角化 $Q^T A Q = \\Lambda$'
    ],
    answer: 2,
    hint: '当阶数 $n \\le 3$ 时该命题碰巧成立，但试着在 $n = 4$ 且特征值全为 $0$、最高块阶数为 $2$ 的情形下找两个不同的若尔当分拆！',
    explanation: '取 $4\\times 4$ 矩阵 $J_2(0) \\oplus J_2(0)$ 与 $J_2(0) \\oplus J_1(0) \\oplus J_1(0)$：两者的特征多项式同为 $\\lambda^4$，极小多项式同为 $\\lambda^2$（最大若尔当块均为 $2$ 阶），但前者秩为 $2$ 而后者秩为 $1$，显然不相似。完整判定相似必须比较全部初级因子（各阶若尔当块个数）。',
    formulaLatex: 'J_2(0) \\oplus J_2(0) \\not\\sim J_2(0) \\oplus J_1(0) \\oplus J_1(0)'
  },

  // ==================== 4. alg-geometry (algebra, level 3) ====================
  {
    id: 'q-alg-geometry-1',
    topicId: 'alg-geometry',
    pillarId: 'algebra',
    level: 3,
    type: 'intuition',
    stem: '希尔伯特零点定理（Hilbert\'s Nullstellensatz）是连接交换代数与几何的核心桥梁。在代数闭域 $k$ 上，它建立的精确对应关系是？',
    options: [
      '多项式环 $k[x_1,\\dots,x_n]$ 中的每个理想都是主理想',
      '所有理想与所有仿射代数簇之间构成一一对应',
      '仿射代数簇上的每个点都对应一个零理想',
      '对任意理想 $I \\subseteq k[x_1,\\dots,x_n]$，其零点集 $V(I)$ 的消失理想满足 $I(V(I)) = \\sqrt{I}$，从而建立根理想与仿射代数簇的一一反序对应'
    ],
    answer: 3,
    hint: '比较理想 $I_1 = \\langle x \\rangle$ 与 $I_2 = \\langle x^2 \\rangle$：它们的零点集相同，但理想本身不同，必须取“根理想”才能消去重数差异。',
    explanation: '若 $f^m \\in I$，则 $f$ 在 $V(I)$ 上必恒为零，故 $\\sqrt{I} \\subseteq I(V(I))$ 平凡成立。希尔伯特零点定理的深刻之处在于代数闭域上反包含也成立：$I(V(I)) = \\sqrt{I}$，从而使几何对象（代数簇）与代数对象（根理想）形成精确字典。',
    formulaLatex: 'I(V(I)) = \\sqrt{I} = \\{f \\in k[x_1,\\dots,x_n] \\mid \\exists m \\ge 1,\\; f^m \\in I\\}'
  },
  {
    id: 'q-alg-geometry-2',
    topicId: 'alg-geometry',
    pillarId: 'algebra',
    level: 3,
    type: 'derivation',
    stem: '在多项式环 $\\mathbb{C}[x, y]$ 中取字典序 $x > y$，给定多项式 $f_1 = x^2 - y$ 与 $f_2 = xy - 1$。计算它们的 S-多项式 $S(f_1, f_2)$，结果为？',
    options: [
      '$x^2 - xy$',
      '$x - y^2$',
      '$y^2 - 1$',
      '$x^2y - x$'
    ],
    answer: 1,
    hint: '先求首项 $\\mathrm{LT}(f_1) = x^2$ 与 $\\mathrm{LT}(f_2) = xy$ 的最小公倍式 $L = x^2 y$，再计算 $\\frac{L}{\\mathrm{LT}(f_1)} f_1 - \\frac{L}{\\mathrm{LT}(f_2)} f_2$。',
    explanation: '首项最小公倍式 $L = \\mathrm{lcm}(x^2, xy) = x^2 y$。因此 $S(f_1, f_2) = \\frac{x^2 y}{x^2}(x^2 - y) - \\frac{x^2 y}{xy}(xy - 1) = y(x^2 - y) - x(xy - 1) = x - y^2$。Buchberger 算法正是通过不断对 S-多项式求余并加入非零余式来构造 Gröbner 基。',
    formulaLatex: 'S(f_1, f_2) = y(x^2 - y) - x(xy - 1) = x - y^2'
  },
  {
    id: 'q-alg-geometry-3',
    topicId: 'alg-geometry',
    pillarId: 'algebra',
    level: 3,
    type: 'modeling',
    stem: '在机械臂运动学逆解或非线性多项式方程组求解中，若希望系统地逐一消去变量 $x_1, x_2, \\dots, x_{n-1}$，得到仅含单变量 $x_n$ 的多项式方程以便求根，应选择哪种单项式序来计算 Gröbner 基？',
    options: [
      '分次逆字典序（grevlex），因为它总是直接产生一元多项式',
      '任意随机权重序',
      '字典序（lex，$x_1 > x_2 > \\dots > x_n$），由消元定理保证 $G \\cap k[x_k,\\dots,x_n]$ 是第 $k-1$ 消元理想的 Gröbner 基',
      '按多项式项数从少到多排序'
    ],
    answer: 2,
    hint: '消元定理要求：任何含待消变量的单项式必须严格大于所有仅含剩余变量的单项式。',
    explanation: '字典序 $x_1 > x_2 > \\dots > x_n$ 满足消元性质：由消元定理，若 $G$ 是理想 $I$ 关于字典序的 Gröbner 基，则 $G \\cap k[x_k,\\dots,x_n]$ 恰好是消元理想 $I \\cap k[x_k,\\dots,x_n]$ 的 Gröbner 基（工程中常先用计算更快的 grevlex 求出基，再通过 FGLM 算法转换为 lex 基）。',
    formulaLatex: 'G_k = G \\cap k[x_k, \\dots, x_n] \\text{ is a Gröbner basis of } I_k'
  },
  {
    id: 'q-alg-geometry-4',
    topicId: 'alg-geometry',
    pillarId: 'algebra',
    level: 3,
    type: 'pitfall',
    stem: '希尔伯特零点定理要求基域 $k$ 必须是**代数闭域**。在实数域 $\\mathbb{R}$ 上该定理直接失效的经典反例是？',
    options: [
      '真理想 $I = \\langle x^2 + 1 \\rangle \\subsetneq \\mathbb{R}[x]$ 在实轴上的零点集为空集 $V_{\\mathbb{R}}(I) = \\emptyset$，导致 $I(V_{\\mathbb{R}}(I)) = \\mathbb{R}[x] \\neq \\sqrt{I}$',
      '理想 $I = \\langle x - 1 \\rangle$ 在实轴上有两个不同零点',
      '理想 $I = \\langle x^2 - 1 \\rangle$ 的零点集在实轴上为空集',
      '多项式环 $\\mathbb{R}[x, y]$ 不是诺特环，因此不存在有限生成基'
    ],
    answer: 0,
    hint: '找一个在 $\\mathbb{R}$ 中没有实根、但并非整个环 $\\mathbb{R}[x]$ 的真理想。',
    explanation: '在 $\\mathbb{R}[x]$ 中，$x^2 + 1$ 不可约且无实根，故 $I = \\langle x^2 + 1 \\rangle$ 是极大（从而为根）真理想，但 $V_{\\mathbb{R}}(I) = \\emptyset$，于是 $I(\\emptyset) = \\mathbb{R}[x] \\neq I$。一旦扩域至代数闭域 $\\mathbb{C}$，$V_{\\mathbb{C}}(I) = \\{i, -i\\}$ 非空，零点定理立即恢复。',
    formulaLatex: 'V_{\\mathbb{R}}(\\langle x^2 + 1 \\rangle) = \\emptyset \\implies I(V_{\\mathbb{R}}(I)) = \\mathbb{R}[x] \\neq \\sqrt{I}'
  },

  // ==================== 5. ana-series (analysis, level 2) ====================
  {
    id: 'q-ana-series-1',
    topicId: 'ana-series',
    pillarId: 'analysis',
    level: 2,
    type: 'intuition',
    stem: '在实分析中，函数列 $\\{f_n\\}$ 的“一致收敛”比“逐点收敛”严格更强。一致收敛在分析计算中最核心的保护作用是？',
    options: [
      '确保每个 $f_n$ 都是多项式函数',
      '保证连续函数列的极限仍连续，且在闭区间上允许极限运算与黎曼积分安全交换顺序',
      '保证逐点有界即可推出导数列必然收敛',
      '保证收敛速度必然是指数级而非代数级'
    ],
    answer: 1,
    hint: '一致收敛要求 $\\sup_{x \\in I} |f_n(x) - f(x)| \\to 0$，即整条函数曲线同时落入极限曲线周围的 $\\varepsilon$-管道内。',
    explanation: '逐点收敛的函数列（如 $f_n(x) = x^n$ 在 $[0,1]$ 上）极限可能出现跳跃间断，甚至无法交换极限与积分。而一致收敛控制了全局上确界误差，保证极限函数继承连续性，且 $\\lim_{n\\to\\infty} \\int_a^b f_n(x)\\,dx = \\int_a^b f(x)\\,dx$。',
    formulaLatex: '\\lim_{n\\to\\infty} \\sup_{x \\in I} |f_n(x) - f(x)| = 0 \\implies \\lim_{n\\to\\infty} \\int_a^b f_n = \\int_a^b f'
  },
  {
    id: 'q-ana-series-2',
    topicId: 'ana-series',
    pillarId: 'analysis',
    level: 2,
    type: 'derivation',
    stem: '求幂级数 $\\displaystyle \\sum_{n=1}^{\\infty} \\frac{n!}{n^n} x^n$ 的收敛半径 $R$，结果为？',
    options: [
      '$R = e$',
      '$R = 1$',
      '$R = \\frac{1}{e}$',
      '$R = +\\infty$'
    ],
    answer: 0,
    hint: '使用达朗贝尔比值判别法计算 $\\lim_{n\\to\\infty} \\left|\\frac{a_{n+1}}{a_n}\\right|$，注意 $(1 + 1/n)^n \\to e$。',
    explanation: '记 $a_n = \\frac{n!}{n^n}$，则 $\\frac{a_{n+1}}{a_n} = \\frac{(n+1)!}{(n+1)^{n+1}} \\cdot \\frac{n^n}{n!} = \\left(\\frac{n}{n+1}\\right)^n = \\frac{1}{(1 + 1/n)^n} \\to \\frac{1}{e}$。因此收敛半径 $R = \\left(\\lim_{n\\to\\infty} \\frac{a_{n+1}}{a_n}\\right)^{-1} = e$（亦可由斯特林公式 $n! \\sim \\sqrt{2\\pi n}(n/e)^n$ 立即看出）。',
    formulaLatex: 'R = \\lim_{n\\to\\infty} \\frac{a_n}{a_{n+1}} = \\lim_{n\\to\\infty} \\left(1 + \\frac{1}{n}\\right)^n = e'
  },
  {
    id: 'q-ana-series-3',
    topicId: 'ana-series',
    pillarId: 'analysis',
    level: 2,
    type: 'modeling',
    stem: '流体力学中黏性边界层可用奇异摄动方程 $\\varepsilon y\'\' + y\' + y = 0$（$0 < \\varepsilon \\ll 1$，$y(0) = 0, y(1) = 1$）建模。若直接令 $\\varepsilon = 0$，方程降阶为一阶，无法同时满足两端边界条件。最标准的渐近求解框架是？',
    options: [
      '常规正则摄动展开 $y(x) = y_0(x) + \\varepsilon y_1(x) + \\dots$ 全局统一求解',
      '直接丢弃边界条件 $y(0) = 0$',
      '将 $\\varepsilon$ 替换为 $1$ 进行迭代',
      '匹配渐近展开法（Matched Asymptotic Expansions）：区分外区解与引入拉伸变量 $X = x/\\varepsilon$ 的边界层内区解，并在重叠区匹配'
    ],
    answer: 3,
    hint: '最高阶导数前乘以小参数 $\\varepsilon$ 时，解会在厚度 $O(\\varepsilon)$ 的边界层内剧烈变化，需放大局部尺度。',
    explanation: '当小参数 $\\varepsilon$ 乘在最高阶导数前，问题属于奇异摄动。在 $x = O(1)$ 的外区忽略 $\\varepsilon y\'\'$ 得外解 $y_{\\mathrm{out}} = e^{1-x}$；在 $x = O(\\varepsilon)$ 的边界层内引入拉伸坐标 $X = x/\\varepsilon$ 保留主平衡 $Y_{XX} + Y_X = 0$，求得内解后通过范戴克匹配原则合并为一致有效复合解 $y \\approx e^{1-x} - e \\cdot e^{-x/\\varepsilon}$。',
    formulaLatex: 'y_{\\mathrm{comp}}(x) \\sim e^{1-x} - e^{1 - x/\\varepsilon} \\quad (\\varepsilon \\to 0^+)'
  },
  {
    id: 'q-ana-series-4',
    topicId: 'ana-series',
    pillarId: 'analysis',
    level: 2,
    type: 'pitfall',
    stem: '物理与数论中频繁出现发散的渐近级数，例如 $\\int_0^\\infty \\frac{e^{-t}}{1 + t/x}\\,dt \\sim \\sum_{n=0}^{\\infty} (-1)^n \\frac{n!}{x^n}$（$x \\to +\\infty$）。下列关于发散渐近级数的说法中，哪一项是**错误**的误区？',
    options: [
      '固定阶数 $N$ 时，截断余项在 $x \\to +\\infty$ 时满足 $R_N(x) = O(x^{-(N+1)})$',
      '对于固定的大 $x$，先减小后增大的项在最小项附近（最优截断 $N \\approx x$）往往能达到极高精度',
      '因为对任意固定 $x > 0$，令项数 $N \\to \\infty$ 时级数发散，所以它完全无法用于数值逼近',
      '庞加莱意义下的渐近展开允许不同的解析函数共享同一渐近级数（相差如 $e^{-x}$ 的超指数小项）'
    ],
    answer: 2,
    hint: '收敛级数关注固定 $x$ 令 $N \\to \\infty$，而渐近级数关注固定 $N$ 令 $x \\to \\infty$；取 $x = 10$ 算前几项看看误差有多小！',
    explanation: '渐近级数虽然对固定 $x$ 当 $N \\to \\infty$ 时发散，但只要在最小项附近（$N \\approx x$）实行最优截断（superasymptotics），误差可小至 $O(e^{-x})$ 量级。斯特林公式、量子电动力学微扰展开皆是“虽发散却极其精确”的典范。',
    formulaLatex: '\\left|f(x) - \\sum_{n=0}^{N} a_n x^{-n}\\right| = O\\bigl(x^{-(N+1)}\\bigr) \\quad (x \\to \\infty)'
  },

  // ==================== 6. ana-measure (analysis, level 3) ====================
  {
    id: 'q-ana-measure-1',
    topicId: 'ana-measure',
    pillarId: 'analysis',
    level: 3,
    type: 'intuition',
    stem: '勒贝格积分相较于传统黎曼积分，能够轻松处理诸如狄利克雷函数（有理点取 $1$、无理点取 $0$）等剧烈震荡函数，其思想上的根本转换是？',
    options: [
      '黎曼积分只适用于多项式，勒贝格积分只适用于三角函数',
      '勒贝格积分把闭区间换成复平面上的围道积分',
      '黎曼积分划分定义域（$x$ 轴），而勒贝格积分划分值域（$y$ 轴）并用测度度量各水平原像集的大小',
      '勒贝格积分忽略了函数的所有正值部分'
    ],
    answer: 2,
    hint: '勒贝格本人曾用“数硬币”作比喻：按拿出的先后顺序逐枚累加（黎曼），还是先按面额分类再乘以各类枚数（勒贝格）？',
    explanation: '黎曼积分将定义域切分为小区间，要求函数在局部震荡受控；勒贝格积分按函数值分层，累加“高度 $\\times$ 原像可测集的测度”。对狄利克雷函数，取值 $1$ 的有理数集测度为 $0$，取值 $0$ 的无理数集测度为 $1$，勒贝格积分立得 $1\\cdot 0 + 0\\cdot 1 = 0$。',
    formulaLatex: '\\int_E f\\,d\\mu = \\sup \\left\\{ \\sum_{k=1}^m c_k \\mu(E_k) \\;\\middle|\\; 0 \\le \\sum c_k \\mathbf{1}_{E_k} \\le f \\right\\}'
  },
  {
    id: 'q-ana-measure-2',
    topicId: 'ana-measure',
    pillarId: 'analysis',
    level: 3,
    type: 'derivation',
    stem: '在区间 $(0, 1)$ 上考虑非负可测函数列 $f_n(x) = n \\cdot \\mathbf{1}_{(0, 1/n)}(x)$。比较极限与积分交换前后的两个量：$\\displaystyle \\lim_{n\\to\\infty} \\int_0^1 f_n(x)\\,dx$ 与 $\\displaystyle \\int_0^1 \\lim_{n\\to\\infty} f_n(x)\\,dx$，它们分别等于？',
    options: [
      '两者都等于 $0$',
      '前者等于 $1$，后者等于 $0$，恰为法图引理取严格不等号的经典例子',
      '前者等于 $0$，后者等于 $1$',
      '两者都等于 $+\\infty$'
    ],
    answer: 1,
    hint: '对任意固定的 $x \\in (0, 1)$，只要 $n > 1/x$，就有 $f_n(x) = 0$；而每一步矩形的面积（宽 $\\times$ 高）恒为多少？',
    explanation: '对任意 $n \\ge 1$，$\\int_0^1 f_n(x)\\,dx = n \\cdot \\frac{1}{n} = 1$，故极限为 $1$。然而对任意固定 $x \\in (0, 1)$，当 $n > 1/x$ 时 $f_n(x) = 0$，故逐点极限函数恒为 $0$，其积分为 $0$。这验证了法图引理 $\\int \\liminf f_n \\le \\liminf \\int f_n$ 的质量“逃逸至端点”现象。',
    formulaLatex: '0 = \\int_0^1 \\liminf_{n\\to\\infty} f_n\\,dx < \\liminf_{n\\to\\infty} \\int_0^1 f_n\\,dx = 1'
  },
  {
    id: 'q-ana-measure-3',
    topicId: 'ana-measure',
    pillarId: 'analysis',
    level: 3,
    type: 'modeling',
    stem: '在分析含参变量积分的连续性或偏微分方程弱解收敛性时，已知可测函数列 $f_n(x) \\to f(x)$ 几乎处处成立，且存在与 $n$ 无关的可积控制函数 $g \\in L^1(\\mu)$ 使 $|f_n(x)| \\le g(x)$ a.e.。最直接用于推出 $\\lim_{n\\to\\infty} \\int f_n\\,d\\mu = \\int f\\,d\\mu$ 的定理是？',
    options: [
      '勒贝格控制收敛定理（Dominated Convergence Theorem, DCT）',
      '微积分基本定理（Newton–Leibniz 公式）',
      '单调收敛定理（MCT），无需考虑 $f_n$ 是否单调或变号',
      '罗尔中值定理'
    ],
    answer: 0,
    hint: '函数列可能正负震荡且非单调，但所有函数都被同一个 $L^1$“屋顶”$g(x)$ 压住。',
    explanation: '单调收敛定理要求 $0 \\le f_1 \\le f_2 \\le \\dots$ 单调递增；而勒贝格控制收敛定理允许函数列任意变号或非单调震荡，只要存在统一的 $L^1$ 控制函数 $g$ 防止“质量逃逸”，即可同时保证 $f \\in L^1$ 且 $\\int |f_n - f|\\,d\\mu \\to 0$。',
    formulaLatex: '|f_n| \\le g \\in L^1,\\; f_n \\to f \\text{ a.e.} \\implies \\lim_{n\\to\\infty} \\int f_n\\,d\\mu = \\int f\\,d\\mu'
  },
  {
    id: 'q-ana-measure-4',
    topicId: 'ana-measure',
    pillarId: 'analysis',
    level: 3,
    type: 'pitfall',
    stem: '关于勒贝格测度与 $L^p$ 空间的性质，下列哪一项判断是**错误**的常见陷阱？',
    options: [
      '任意可数实数集的勒贝格测度均为 $0$',
      '若 $f \\in L^1(\\mathbb{R})$ 且改变其在零测集上的取值，其勒贝格积分值不变',
      '在有限测度空间 $[0, 1]$ 上，$L^2([0,1]) \\subsetneq L^1([0,1])$',
      '任何勒贝格测度为 $0$ 的实数子集必然是可数集'
    ],
    answer: 3,
    hint: '想一想从 $[0, 1]$ 中不断挖去中间三分之一开区间后剩下的康托尔三分集 $\\mathcal{C}$！',
    explanation: '康托尔三分集 $\\mathcal{C}$ 每次挖去的总长度为 $\\frac{1}{3} + \\frac{2}{9} + \\frac{4}{27} + \\dots = 1$，因此其勒贝格测度 $m(\\mathcal{C}) = 1 - 1 = 0$；但 $\\mathcal{C}$ 中的点可用仅含数字 $0$ 与 $2$ 的三进制小数唯一表示，与 $[0,1]$ 等势（不可数，基数为 $2^{\\aleph_0}$）。故“零测集”远比“可数集”更广泛。',
    formulaLatex: 'm(\\mathcal{C}) = 1 - \\sum_{k=0}^{\\infty} \\frac{2^k}{3^{k+1}} = 0,\\quad |\\mathcal{C}| = 2^{\\aleph_0}'
  },

  // ==================== 7. geo-projective (geometry, level 2) ====================
  {
    id: 'q-geo-projective-1',
    topicId: 'geo-projective',
    pillarId: 'geometry',
    level: 2,
    type: 'intuition',
    stem: '在实射影平面 $\\mathbb{RP}^2$ 中，将欧氏点 $(x, y)$ 嵌入齐次坐标 $[x : y : 1]$ 后，欧氏平面中所有斜率为 $k$ 的平行直线在射影平面中有何几何表现？',
    options: [
      '全部交于无穷远直线 $w = 0$ 上的同一个理想点 $[1 : k : 0]$',
      '仍然互不相交，因为平行性在射影几何中保持不变',
      '全部退化为原点 $[0 : 0 : 1]$',
      '交于不同的无穷远点，其位置取决于直线的截距 $b$'
    ],
    answer: 0,
    hint: '将直线方程 $y = kx + b$ 齐次化为 $y - kx - bw = 0$，再与无穷远直线 $w = 0$ 联立求解。',
    explanation: '直线族 $y - kx - bw = 0$ 与无穷远直线 $w = 0$ 联立得 $y = kx$ 且 $w = 0$，其非零齐次解唯一为 $[1 : k : 0]$，与截距 $b$ 无关。这正是透视绘画中平行铁轨汇聚于地平线“灭点（vanishing point）”的严格数学表述。',
    formulaLatex: '\\{y - kx - bw = 0\\} \\cap \\{w = 0\\} = [1 : k : 0] \\in \\mathbb{RP}^2'
  },
  {
    id: 'q-geo-projective-2',
    topicId: 'geo-projective',
    pillarId: 'geometry',
    level: 2,
    type: 'derivation',
    stem: '在射影直线上，四个共线点 $A, B, C, D$ 的一维仿射坐标依次为 $0, 1, 2, 4$。计算它们的交比 $(A, B; C, D) = \\dfrac{(x_C - x_A)(x_D - x_B)}{(x_C - x_B)(x_D - x_A)}$，结果为？',
    options: [
      '$\\dfrac{1}{2}$',
      '$2$',
      '$\\dfrac{4}{3}$',
      '$\\dfrac{3}{2}$'
    ],
    answer: 3,
    hint: '直接代入 $x_A=0, x_B=1, x_C=2, x_D=4$ 计算分子与分母之比。',
    explanation: '代入公式得 $(A, B; C, D) = \\frac{(2 - 0)(4 - 1)}{(2 - 1)(4 - 0)} = \\frac{2 \\times 3}{1 \\times 4} = \\frac{3}{2}$。交比是射影变换下的核心基本不变量：无论从何种透视角度拍摄这四个共线点，像点的交比恒为 $\\frac{3}{2}$。',
    formulaLatex: '(A, B; C, D) = \\frac{(2-0)(4-1)}{(2-1)(4-0)} = \\frac{3}{2}'
  },
  {
    id: 'q-geo-projective-3',
    topicId: 'geo-projective',
    pillarId: 'geometry',
    level: 2,
    type: 'modeling',
    stem: '在计算机视觉全景图像拼接与增强现实（AR）平面追踪中，需通过特征点匹配估计两幅图像间的 $3 \\times 3$ 平面单应矩阵 $H$（在齐次尺度等价意义下共有 $8$ 个自由度）。至少需要多少组一般位置的对应点对才能唯一线性确定 $H$？',
    options: [
      '$2$ 组对应点对',
      '$4$ 组任意三点不共线的对应点对（每对提供 $2$ 个独立线性方程）',
      '$3$ 组对应点对',
      '$9$ 组对应点对'
    ],
    answer: 1,
    hint: '每组二维点对应 $x\' \\times (H x) = 0$ 提供几个线性独立方程？共需要凑足 $8$ 个自由度。',
    explanation: '齐次关系 $x\' \\sim H x$ 展开后每组对应点提供 $2$ 个关于 $H$ 元素的独立齐次线性方程。因为 $H$ 有 $9 - 1 = 8$ 个自由度，故至少需要 $4$ 组无三点共线的对应点对，通过直接线性变换（DLT）与 SVD 求最小奇异值对应的右奇异向量解出 $H$。',
    formulaLatex: 'x\'_i \\times (H x_i) = \\mathbf{0},\\quad 4 \\times 2 = 8 \\text{ DOF}'
  },
  {
    id: 'q-geo-projective-4',
    topicId: 'geo-projective',
    pillarId: 'geometry',
    level: 2,
    type: 'pitfall',
    stem: '在一般二维射影变换（单应变换）下，下列哪一个几何性质**不再**保持不变，却常被误用为射影不变量？',
    options: [
      '直线的共线性（三点共线变换后仍共线）',
      '四共线点的交比',
      '线段的中点及三共线点的长度比',
      '二次曲线（椭圆、抛物线、双曲线）整体映射为二次曲线'
    ],
    answer: 2,
    hint: '想象铁轨枕木在透视照片中的间距：等距排列的枕木在远方越来越密，中点还在正中央吗？',
    explanation: '长度比与中点仅在仿射变换下保持不变；在一般射影变换下，由于存在透视除法 $w\' = h_{31}x + h_{32}y + h_{33}$，等距点列的像会呈现“近大远小”的压缩，中点不再映为中点。射影几何真正保持的是结合性（共线/共点）、交比与二次曲线族。',
    formulaLatex: '\\frac{AC}{CB} \\text{ (affine only)} \\quad \\text{vs.} \\quad (A,B;C,D) \\text{ (projective invariant)}'
  },

  // ==================== 8. geo-symplectic (geometry, level 4) ====================
  {
    id: 'q-geo-symplectic-1',
    topicId: 'geo-symplectic',
    pillarId: 'geometry',
    level: 4,
    type: 'intuition',
    stem: '达布定理（Darboux\'s Theorem）揭示了辛流形 $(M^{2n}, \\omega)$ 与黎曼流形 $(M, g)$ 在局部几何上的本质差异，其核心断言是？',
    options: [
      '辛流形上每一点的高斯曲率必然恒为正数',
      '任意奇数维微分流形都可以赋予非退化闭 $2$-形式 $\\omega$',
      '辛流形必然是紧致的且基本群平凡',
      '任意 $2n$ 维辛流形在每一点邻域内都局部辛同胚于标准辛空间 $(\\mathbb{R}^{2n}, \\sum_{i=1}^n dq^i \\wedge dp_i)$，即辛几何没有局部曲率不变量'
    ],
    answer: 3,
    hint: '黎曼度量的局部阻碍是黎曼曲率张量（曲率非零就不能局部等距于欧氏空间），而辛形式 $\\omega$ 是闭且非退化的，局部总能拉平！',
    explanation: '达布定理（常借助 Moser 技巧证明）表明所有同维辛流形局部完全相同，不存在类似黎曼曲率的局部不变量。因此辛几何的深刻结构几乎全是全局拓扑与刚性现象（如格罗莫夫非挤压定理、Floer 同调与 Arnold 猜想）。',
    formulaLatex: '\\omega\\big|_U = \\sum_{i=1}^n dq^i \\wedge dp_i \\quad (d\\omega = 0,\\; \\omega^n \\neq 0)'
  },
  {
    id: 'q-geo-symplectic-2',
    topicId: 'geo-symplectic',
    pillarId: 'geometry',
    level: 4,
    type: 'derivation',
    stem: '在二维标准相空间 $(\\mathbb{R}^2, dq \\wedge dp)$ 上，定义光滑可观测量的泊松括号为 $\\{f, g\\} = \\dfrac{\\partial f}{\\partial q}\\dfrac{\\partial g}{\\partial p} - \\dfrac{\\partial f}{\\partial p}\\dfrac{\\partial g}{\\partial q}$。计算 $\\{q^2, p^2\\}$ 的结果为？',
    options: [
      '$0$',
      '$2qp$',
      '$4qp$',
      '$-4qp$'
    ],
    answer: 2,
    hint: '直接代入偏导数 $\\frac{\\partial(q^2)}{\\partial q} = 2q$、$\\frac{\\partial(p^2)}{\\partial p} = 2p$，注意交叉偏导均为 $0$。',
    explanation: '计算得 $\\{q^2, p^2\\} = (2q)(2p) - (0)(0) = 4qp$。泊松括号赋予光滑函数空间 $C^\\infty(M)$ 以李代数结构（反对称且满足雅可比恒等式与莱布尼茨律），是经典力学通向正则量子化（$\\{\\cdot,\\cdot\\} \\mapsto \\frac{1}{i\\hbar}[\\cdot,\\cdot]$）的直接桥梁。',
    formulaLatex: '\\{q^2, p^2\\} = \\frac{\\partial(q^2)}{\\partial q}\\frac{\\partial(p^2)}{\\partial p} - \\frac{\\partial(q^2)}{\\partial p}\\frac{\\partial(p^2)}{\\partial q} = 4qp'
  },
  {
    id: 'q-geo-symplectic-3',
    topicId: 'geo-symplectic',
    pillarId: 'geometry',
    level: 4,
    type: 'modeling',
    stem: '在天体力学（如太阳系百万年轨道演化）或分子动力学长时程仿真中，使用经典显式欧拉法或标准四阶龙格-库塔法（RK4）往往会出现总能量单调漂移。为消除长期能量漂移，应优先选用？',
    options: [
      '辛几何积分器（如 Störmer–Verlet 蛙跳法或隐式中点法），它严格保持离散辛形式 $\\omega$，使能量误差仅作有界振荡',
      '将步长增大十倍以减少舍入误差',
      '在哈密顿方程中人为加入巨大黏性阻尼项',
      '每步用多项式插值强行平滑位置坐标'
    ],
    answer: 0,
    hint: '后向误差分析表明：辛积分器的数值轨迹精确对应一个与原哈密顿量 $H$ 相差 $O(h^p)$ 的“修正哈密顿量” $\\tilde{H}$ 的真实流！',
    explanation: '辛积分器每一步都是相空间上的辛映射，严格保持辛 $2$-形式与刘维尔体积。由后向误差分析，其数值解在指数长的时间内精确停留在影子哈密顿量 $\\tilde{H} = H + O(h^p)$ 的等能面上，从而避免能量长期系统性漂移。',
    formulaLatex: '\\Phi_h^* \\omega = \\omega,\\quad \\tilde{H}(q_n, p_n) = H(q_n, p_n) + O(h^p) \\approx \\text{const}'
  },
  {
    id: 'q-geo-symplectic-4',
    topicId: 'geo-symplectic',
    pillarId: 'geometry',
    level: 4,
    type: 'pitfall',
    stem: '刘维尔定理指出哈密顿流保持相空间 $2n$ 维体积。有人因此误以为“在 $2n \\ge 4$ 维空间中，保体积微分同胚就等价于辛微分同胚”。格罗莫夫非挤压定理（Gromov\'s Non-squeezing Theorem）如何给出决定性反驳？',
    options: [
      '辛映射并不保持 $2n$ 维体积，只有保体积映射才保体积',
      '保体积映射可将半径 $R$ 的 $2n$ 维球压入任意细的圆柱 $B^2(r) \\times \\mathbb{R}^{2n-2}$（$r < R$），但任何辛嵌入都严格要求 $r \\ge R$',
      '仅在 $2n = 2$ 维时辛映射强于保体积映射，高维二者等价',
      '非挤压定理仅对线性矩阵成立，对非线性哈密顿流不成立'
    ],
    answer: 1,
    hint: '回忆“辛骆驼（Symplectic Camel）”比喻：高维保体积映射可以把胖球拉成细长面条塞进小孔，但辛刚性不允许把 $(q_1, p_1)$ 投影截面积压得比球截面还小！',
    explanation: '在 $2n = 2$ 维时辛形式即面积形式，保辛等价于保定向面积；但当 $2n \\ge 4$ 时，辛刚性远强于保体积。格罗莫夫利用伪全纯曲线证明：半径为 $R$ 的球 $B^{2n}(R)$ 能辛嵌入到辛圆柱 $Z^{2n}(r) = B^2(r) \\times \\mathbb{R}^{2n-2}$ 中的充要条件是 $r \\ge R$，彻底区分了辛几何与保体积几何。',
    formulaLatex: 'B^{2n}(R) \\overset{\\text{symp}}{\\hookrightarrow} B^2(r) \\times \\mathbb{R}^{2n-2} \\iff r \\ge R'
  },

  // ==================== 9. dyn-transform (dynamics, level 1) ====================
  {
    id: 'q-dyn-transform-1',
    topicId: 'dyn-transform',
    pillarId: 'dynamics',
    level: 1,
    type: 'intuition',
    stem: '在信号处理与控制理论中，通过周期采样映射 $z = e^{sT}$（$T > 0$）将连续时间 $s$-平面映射到离散时间 $z$-平面。连续因果系统稳定的开左半平面 $\\mathrm{Re}(s) < 0$ 对应于 $z$-平面上的哪个区域？',
    options: [
      '单位圆外部 $|z| > 1$',
      '单位圆内部 $|z| < 1$',
      '右半平面 $\\mathrm{Re}(z) > 0$',
      '虚轴 $\\mathrm{Re}(z) = 0$'
    ],
    answer: 1,
    hint: '将 $s = \\sigma + j\\omega$ 代入 $|z| = |e^{(\\sigma + j\\omega)T}| = e^{\\sigma T}$，判断 $\\sigma < 0$ 时 $|z|$ 的范围。',
    explanation: '因为 $|z| = |e^{(\\sigma + j\\omega)T}| = e^{\\sigma T}$，当且仅当 $\\sigma = \\mathrm{Re}(s) < 0$ 时有 $|z| < 1$；虚轴 $\\sigma = 0$ 映射为单位圆周 $|z| = 1$；不稳定右半平面 $\\sigma > 0$ 映射为单位圆外 $|z| > 1$。因此离散因果 LTI 系统 BIBO 稳定的充要条件是全部极点严格位于单位圆内。',
    formulaLatex: 'z = e^{sT}:\\quad \\operatorname{Re}(s) < 0 \\iff |z| < 1'
  },
  {
    id: 'q-dyn-transform-2',
    topicId: 'dyn-transform',
    pillarId: 'dynamics',
    level: 1,
    type: 'derivation',
    stem: '某因果离散时间线性时不变系统由一阶差分方程 $y[n] - \\frac{1}{2} y[n-1] = x[n]$ 描述。对其两边取双边 Z 变换，求传递函数 $H(z) = \\dfrac{Y(z)}{X(z)}$ 及其收敛域（ROC），结果为？',
    options: [
      '$H(z) = \\dfrac{1}{1 - \\frac{1}{2}z^{-1}} = \\dfrac{z}{z - \\frac{1}{2}}$，收敛域 $|z| > \\dfrac{1}{2}$',
      '$H(z) = \\dfrac{1}{1 + \\frac{1}{2}z^{-1}}$，收敛域 $|z| < \\dfrac{1}{2}$',
      '$H(z) = 1 - \\dfrac{1}{2}z^{-1}$，收敛域为整个复平面',
      '$H(z) = \\dfrac{1}{1 - \\frac{1}{2}z^{-1}}$，收敛域 $|z| < \\dfrac{1}{2}$'
    ],
    answer: 0,
    hint: '利用 Z 变换的时移性质 $\\mathcal{Z}\\{y[n-1]\\} = z^{-1}Y(z)$，因果序列的收敛域位于最外层极点之外。',
    explanation: '由时移性质得 $Y(z) - \\frac{1}{2}z^{-1}Y(z) = X(z)$，即 $H(z) = \\frac{1}{1 - \\frac{1}{2}z^{-1}} = \\frac{z}{z - 1/2}$，其极点在 $z = \\frac{1}{2}$。因系统因果，单位脉冲响应 $h[n] = (1/2)^n u[n]$ 为右边序列，故收敛域为 $|z| > \\frac{1}{2}$（包含单位圆 $|z|=1$，系统稳定）。',
    formulaLatex: 'H(z) = \\frac{Y(z)}{X(z)} = \\frac{1}{1 - \\frac{1}{2}z^{-1}},\\quad \\text{ROC}: |z| > \\frac{1}{2}'
  },
  {
    id: 'q-dyn-transform-3',
    topicId: 'dyn-transform',
    pillarId: 'dynamics',
    level: 1,
    type: 'modeling',
    stem: '在航空航天与工业过程控制中，需在不显式求解高次特征方程全部根的情况下，直接利用开环频率响应曲线 $G(j\\omega)H(j\\omega)$ 判定闭环系统的稳定性，并同步量化系统的增益裕度与相位裕度（甚至适用于含纯时滞 $e^{-\\tau s}$ 的系统）。最契合的分析工具是？',
    options: [
      '仅计算稳态误差的终值定理',
      '欧拉折线数值积分',
      '拉格朗日多项式插值',
      '奈奎斯特稳定判据（Nyquist Stability Criterion）：基于辐角原理统计开环曲线包围临界点 $(-1, 0)$ 的圈数'
    ],
    answer: 3,
    hint: '劳斯判据难以直接处理纯时滞项 $e^{-\\tau s}$ 且不能直接给出相位裕度，而基于复变函数辐角原理的频域图解方法可以一举两得。',
    explanation: '奈奎斯特判据利用复分析中的柯西辐角原理，给出 $Z = N + P$（闭环右半平面极点数 $=$ 顺时针包围 $(-1,0)$ 的圈数 $+$ 开环右半平面极点数）。它不仅能精确处理含纯时滞 $e^{-\\tau s}$ 的无穷维系统，还通过曲线距 $(-1,0)$ 的距离直观提供增益裕度与相位裕度。',
    formulaLatex: 'Z = N + P \\quad (\\text{encirclements of } -1 + j0 \\text{ by } G(j\\omega)H(j\\omega))'
  },
  {
    id: 'q-dyn-transform-4',
    topicId: 'dyn-transform',
    pillarId: 'dynamics',
    level: 1,
    type: 'pitfall',
    stem: '某不稳定被控对象传递函数为 $G(s) = \\dfrac{1}{s - 1}$。有设计者试图串联控制器 $C(s) = s - 1$，通过“右半平面极零点对消”使总传递函数化简为 $C(s)G(s) = 1$ 以实现稳定控制。该方案在工程中必然失败的根本原因是？',
    options: [
      '拉普拉斯变换对 $s = 1$ 不存在定义',
      '控制器 $C(s)$ 无法改变系统的直流增益',
      '右半平面极零点对消仅从输入-输出传递函数中隐藏了不稳定模态，系统内部仍存在按 $e^t$ 指数发散的不可控/不可观状态，任何微小扰动或建模误差都会引爆内部失稳',
      '因为极点位于 $s = 1$ 时系统本来就是稳定的，无需控制'
    ],
    answer: 2,
    hint: '外部传递函数抵消了因子 $(s-1)$，但被控对象内部的物理状态（受初始条件或过程噪声激发）真的消失了吗？',
    explanation: '传递函数仅刻画零初始条件下系统的可控可观部分。右半平面极零点对消会造成系统丧失内部稳定性（Internal Stability）：即便外部名义输入输出看似有界，过程扰动或 $0.001$ 的参数漂移都会激发 $e^t$ 发散模态，导致执行器饱和与系统崩溃。',
    formulaLatex: 'C(s)G(s) = (s-1)\\cdot\\frac{1}{s-1} = 1 \\quad \\not\\Rightarrow \\quad \\text{Internal Stability}'
  },

  // ==================== 10. dyn-nonlinear-pde (dynamics, level 4) ====================
  {
    id: 'q-dyn-nonlinear-pde-1',
    topicId: 'dyn-nonlinear-pde',
    pillarId: 'dynamics',
    level: 4,
    type: 'intuition',
    stem: '科特韦格-德弗里斯（KdV）方程 $u_t + 6u u_x + u_{xxx} = 0$ 能够支持在长距离传播及彼此碰撞后仍保持波形与速度不变的孤立子（Soliton）。维持孤立子稳定形态的核心机制是？',
    options: [
      '强线性黏性耗散项 $u_{xx}$ 彻底抹平所有高频波动',
      '方程中不存在任何非线性项，满足线性叠加原理',
      '非线性对流项 $6u u_x$ 引起的波前变陡效应与色散项 $u_{xxx}$ 引起的波包展宽效应恰好精确平衡',
      '外部周期驱动力持续向波形注入能量'
    ],
    answer: 2,
    hint: '单独看 $u_t + 6uu_x = 0$ 会产生激波折断，单独看 $u_t + u_{xxx} = 0$ 会因不同波数相速不同而弥散扁平；二者联手会发生什么？',
    explanation: '在 KdV 方程中，非线性项 $6uu_x$ 使波峰比波谷移动更快从而压缩波前，而三阶色散项 $u_{xxx}$ 使不同频率成分以不同相速度传播从而展宽波包。当二者精确抗衡时，便形成稳恒行波孤立子 $u(x,t) = \\frac{c}{2}\\operatorname{sech}^2\\!\\left(\\frac{\\sqrt{c}}{2}(x - ct)\\right)$。',
    formulaLatex: 'u_t + 6u u_x + u_{xxx} = 0 \\implies u(x,t) = \\frac{c}{2}\\operatorname{sech}^2\\!\\left(\\frac{\\sqrt{c}}{2}(x - ct)\\right)'
  },
  {
    id: 'q-dyn-nonlinear-pde-2',
    topicId: 'dyn-nonlinear-pde',
    pillarId: 'dynamics',
    level: 4,
    type: 'derivation',
    stem: '对于一维无黏 Burgers 守恒律 $u_t + \\left(\\dfrac{1}{2}u^2\\right)_x = 0$，某处形成左状态 $u_L = 4$、右状态 $u_R = 2$ 的压缩激波间断。由朗金-雨果尼奥（Rankine–Hugoniot）跳跃条件，该激波的传播速度 $s$ 为？',
    options: [
      '$s = 2$',
      '$s = 4$',
      '$s = 6$',
      '$s = 3$'
    ],
    answer: 3,
    hint: '对通量 $f(u) = \\frac{1}{2}u^2$，跳跃条件给出 $s = \\frac{f(u_L) - f(u_R)}{u_L - u_R}$。',
    explanation: '由积分守恒律导出的 Rankine–Hugoniot 条件：$s = \\frac{f(u_L) - f(u_R)}{u_L - u_R} = \\frac{\\frac{1}{2}u_L^2 - \\frac{1}{2}u_R^2}{u_L - u_R} = \\frac{u_L + u_R}{2}$。代入 $u_L = 4, u_R = 2$ 得 $s = \\frac{4 + 2}{2} = 3$，且满足拉克斯熵条件 $u_L = 4 > s = 3 > u_R = 2$。',
    formulaLatex: 's = \\frac{f(u_L) - f(u_R)}{u_L - u_R} = \\frac{u_L + u_R}{2} = \\frac{4 + 2}{2} = 3'
  },
  {
    id: 'q-dyn-nonlinear-pde-3',
    topicId: 'dyn-nonlinear-pde',
    pillarId: 'dynamics',
    level: 4,
    type: 'modeling',
    stem: '阿兰·图灵（1952）提出用双组分反应-扩散方程组建模生物体表条纹与斑点的自发形态发生（图灵斑图）。要诱发“扩散驱动不稳定性（Turing Instability）”，激活子 $u$ 与抑制子 $v$ 的扩散系数 $D_u, D_v$ 必须满足的关键条件是？',
    options: [
      '两者扩散系数必须严格相等：$D_u = D_v$',
      '抑制子的扩散速率必须显著大于激活子（$D_v \\gg D_u$），实现“短程自激活 + 长程侧向抑制”',
      '激活子的扩散速率必须远大于抑制子（$D_u \\gg D_v$）',
      '两个扩散系数都必须取负值'
    ],
    answer: 1,
    hint: '通常认为扩散只会把浓度抹平，为何这里扩散反而能制造图案？因为抑制子跑得比激活子快得多，把局部峰值四周压低！',
    explanation: '图灵不稳定性要求系统在无扩散（$k = 0$）时对均匀稳态稳定，但加入扩散后，由于抑制子扩散远快于激活子（$D_v \\gg D_u$），局部涨落激发的激活子留在原地自放大，而同步产生的抑制子迅速向周围扩散抑制邻域，从而对特定非零波数 $k^*$ 的空间模态产生正增长率，自发涌现周期斑图。',
    formulaLatex: '\\det(J - k^2 D) < 0 \\text{ for some } k > 0 \\quad (D_v \\gg D_u)'
  },
  {
    id: 'q-dyn-nonlinear-pde-4',
    topicId: 'dyn-nonlinear-pde',
    pillarId: 'dynamics',
    level: 4,
    type: 'pitfall',
    stem: '对无黏 Burgers 方程 $u_t + (\\frac{1}{2}u^2)_x = 0$，给定阶跃初值 $u(x,0) = 0$（$x < 0$）与 $u(x,0) = 2$（$x > 0$）。函数 $u(x,t) = 0$（$x < t$）、$2$（$x > t$）同样满足 Rankine–Hugoniot 跳跃条件（$s = 1$），为何物理上必须淘汰这个“膨胀激波”弱解？',
    options: [
      '它违反拉克斯熵条件 $f\'(u_L) > s > f\'(u_R)$：特征线从间断线向外发散而非汇入，不可能是真实黏性极限 $\\varepsilon u_{xx} \\to 0^+$ 的解，物理唯一解应为连续稀疏波',
      '因为它的传播速度 $s = 1$ 是整数',
      '因为 Burgers 方程根本不存在弱解',
      '因为该初值不满足能量守恒'
    ],
    answer: 0,
    hint: '检查左特征速度 $f\'(u_L) = 0$、激波速度 $s = 1$ 与右特征速度 $f\'(u_R) = 2$ 的大小顺序！',
    explanation: '守恒律的弱解往往不唯一。这里 $f\'(u_L) = 0 < s = 1 < f\'(u_R) = 2$，特征线从间断处向外逃逸，信息凭空产生，违反热力学第二定律对应的 Lax 熵条件。加入微小黏性 $\\varepsilon u_{xx}$ 再令 $\\varepsilon \\to 0^+$ 选出的唯一物理熵解是连续的中心稀疏波 $u(x,t) = x/t$（$0 < x < 2t$）。',
    formulaLatex: 'f\'(u_L) > s > f\'(u_R) \\quad (\\text{Lax Entropy Condition violated when } u_L < u_R)'
  },

  // ==================== 11. prb-inference (probability, level 2) ====================
  {
    id: 'q-prb-inference-1',
    topicId: 'prb-inference',
    pillarId: 'probability',
    level: 2,
    type: 'intuition',
    stem: '在贝叶斯高维推断中，后验分布 $p(\\theta \\mid D) = \\dfrac{p(D \\mid \\theta)p(\\theta)}{Z}$ 的归一化常数 $Z = \\int p(D \\mid \\theta)p(\\theta)\\,d\\theta$ 通常因高维积分而无法解析计算。Metropolis–Hastings MCMC 算法巧妙绕开计算 $Z$ 的核心机制是？',
    options: [
      '直接假设归一化常数恒等于 $1$',
      '用正态分布强制替换所有后验分布',
      '把高维积分分解为网格均匀穷举求和',
      '在细致平衡接受率 $\\alpha(\\theta, \\theta\')$ 中仅涉及目标密度比值 $\\dfrac{\\tilde{\\pi}(\\theta\')}{\\tilde{\\pi}(\\theta)}$，未知常数 $Z$ 在分子分母中精确约去'
    ],
    answer: 3,
    hint: '写出两个状态后验密度的比值 $p(\\theta\' \\mid D) / p(\\theta \\mid D)$，观察分母 $Z$ 的命运。',
    explanation: 'Metropolis–Hastings 的接受概率为 $\\alpha(\\theta, \\theta\') = \\min\\!\\left(1, \\frac{p(\\theta\' \\mid D) q(\\theta \\mid \\theta\')}{p(\\theta \\mid D) q(\\theta\' \\mid \\theta)}\\right)$。由于 $p(\\theta \\mid D) = \\tilde{\\pi}(\\theta)/Z$，分子分母中的 $Z$ 严格消去，只需计算似然与先验之积 $\\tilde{\\pi}(\\theta)$ 即可构造以真实后验为平稳分布的马尔可夫链。',
    formulaLatex: '\\alpha(\\theta, \\theta\') = \\min\\!\\left(1,\\; \\frac{\\tilde{\\pi}(\\theta\')\\,q(\\theta \\mid \\theta\')}{\\tilde{\\pi}(\\theta)\\,q(\\theta\' \\mid \\theta)}\\right)'
  },
  {
    id: 'q-prb-inference-2',
    topicId: 'prb-inference',
    pillarId: 'probability',
    level: 2,
    type: 'derivation',
    stem: '设样本 $X_1, X_2, \\dots, X_n$ 独立同分布于指数分布 $\\mathrm{Exp}(\\lambda)$，其概率密度为 $f(x; \\lambda) = \\lambda e^{-\\lambda x}$（$x \\ge 0, \\lambda > 0$）。参数 $\\lambda$ 的极大似然估计量（MLE）$\\hat{\\lambda}_{\\mathrm{MLE}}$ 为？',
    options: [
      '$\\hat{\\lambda}_{\\mathrm{MLE}} = \\bar{X} = \\dfrac{1}{n}\\sum_{i=1}^n X_i$',
      '$\\hat{\\lambda}_{\\mathrm{MLE}} = \\dfrac{1}{\\bar{X}} = \\dfrac{n}{\\sum_{i=1}^n X_i}$',
      '$\\hat{\\lambda}_{\\mathrm{MLE}} = \\dfrac{n - 1}{\\sum_{i=1}^n X_i}$',
      '$\\hat{\\lambda}_{\\mathrm{MLE}} = \\sqrt{\\dfrac{1}{n}\\sum_{i=1}^n X_i^2}$'
    ],
    answer: 1,
    hint: '写出对数似然函数 $\\ell(\\lambda) = n \\ln \\lambda - \\lambda \\sum_{i=1}^n X_i$，对 $\\lambda$ 求导并令其等于 $0$。',
    explanation: '对数似然函数为 $\\ell(\\lambda) = \\sum_{i=1}^n (\\ln \\lambda - \\lambda X_i) = n\\ln\\lambda - \\lambda \\sum_{i=1}^n X_i$。求一阶导数 $\\ell\'(\\lambda) = \\frac{n}{\\lambda} - \\sum_{i=1}^n X_i = 0$，且 $\\ell\'\'(\\lambda) = -\\frac{n}{\\lambda^2} < 0$ 为严格极大值，故 $\\hat{\\lambda}_{\\mathrm{MLE}} = \\frac{n}{\\sum_{i=1}^n X_i} = \\frac{1}{\\bar{X}}$。',
    formulaLatex: '\\frac{d}{d\\lambda}\\left(n\\ln\\lambda - \\lambda\\sum_{i=1}^n X_i\\right) = 0 \\implies \\hat{\\lambda}_{\\mathrm{MLE}} = \\frac{1}{\\bar{X}}'
  },
  {
    id: 'q-prb-inference-3',
    topicId: 'prb-inference',
    pillarId: 'probability',
    level: 2,
    type: 'modeling',
    stem: '在多元线性回归建模中，自变量存在严重多重共线性导致 $X^T X$ 高度病态（最小特征值接近 $0$），普通最小二乘（OLS）估计量的方差急剧膨胀、泛化崩溃。若希望保留全部变量并稳定估计，最经典的偏差-方差权衡方案是？',
    options: [
      '岭回归（Ridge Regression）：加入 $L_2$ 惩罚项 $\\lambda \\|\\beta\\|_2^2$，将正规方程修正为 $(X^T X + \\lambda I)\\hat{\\beta} = X^T y$',
      '将所有样本标签乘以一个大常数',
      '直接丢弃截距项而不改变特征矩阵',
      '增加更多高度相关的冗余复制特征'
    ],
    answer: 0,
    hint: '给半正定矩阵 $X^T X$ 的对角线加上 $\\lambda I$（$\\lambda > 0$）会把所有特征值同时向右平移 $\\lambda$，瞬间改善条件数！',
    explanation: '岭回归最小化 $\\|y - X\\beta\\|_2^2 + \\lambda\\|\\beta\\|_2^2$，其解析解 $\\hat{\\beta}_{\\mathrm{ridge}} = (X^T X + \\lambda I)^{-1} X^T y$ 将奇异值平方 $\\sigma_i^2$ 提升为 $\\sigma_i^2 + \\lambda$，在引入微小可控收缩偏差的同时大幅压低估计方差（从贝叶斯视角看等价于对 $\\beta$ 施加零均值高斯先验）。',
    formulaLatex: '\\hat{\\beta}_{\\mathrm{ridge}} = (X^T X + \\lambda I)^{-1} X^T y'
  },
  {
    id: 'q-prb-inference-4',
    topicId: 'prb-inference',
    pillarId: 'probability',
    level: 2,
    type: 'pitfall',
    stem: '某临床双盲试验对新药疗效进行频率派假设检验，得出 $p\\text{-value} = 0.03 < 0.05$。下列关于该 $p$-值的解读中，哪一项属于**最典型的统计学概念谬误**？',
    options: [
      '在原假设 $H_0$（药物无效）成立的前提下，观察到当前样本统计量或更极端结果的概率为 $3\\%$',
      '若以 $\\alpha = 0.05$ 为显著性水平，当前证据支持拒绝原假设 $H_0$',
      '原假设 $H_0$ 为真的概率等于 $3\\%$，即新药有效的概率为 $97\\%$',
      '单靠 $p$-值无法直接衡量效应量（effect size）的临床实际重要性'
    ],
    answer: 2,
    hint: '仔细区分条件概率的方向：$P(\\text{数据极端} \\mid H_0)$ 与 $P(H_0 \\mid \\text{数据})$ 是一回事吗？',
    explanation: '频率派的 $p$-值定义是 $P(T \\ge t_{\\mathrm{obs}} \\mid H_0)$，绝不能反转为后验概率 $P(H_0 \\mid \\text{数据})$！要计算 $P(H_0 \\mid \\text{数据})$ 必须借助贝叶斯定理并结合先验概率 $P(H_0)$ 与检验功效；在先验极低时，即便 $p = 0.03$，假阳性率仍可能很高（检察官谬误）。',
    formulaLatex: 'p\\text{-value} = P(\\text{data as extreme} \\mid H_0) \\neq P(H_0 \\mid \\text{data})'
  },

  // ==================== 12. prb-causal (probability, level 4) ====================
  {
    id: 'q-prb-causal-1',
    topicId: 'prb-causal',
    pillarId: 'probability',
    level: 4,
    type: 'intuition',
    stem: '在 Judea Pearl 的结构因果模型（SCM）与因果阶梯中，干预分布 $P(Y \\mid \\mathrm{do}(X = x))$ 与传统观测条件分布 $P(Y \\mid X = x)$ 的本质差异在于？',
    options: [
      '$P(Y \\mid \\mathrm{do}(X=x))$ 通过切除因果图中所有指向 $X$ 的父边并将 $X$ 强制设为 $x$ 来度量主动干预效应，而 $P(Y \\mid X=x)$ 仅是被动筛选观测样本，混杂了共同原因带来的非因果关联',
      '二者在任何含混杂因子的图结构中都严格相等',
      '$P(Y \\mid \\mathrm{do}(X=x))$ 只能用于连续随机变量，不能用于离散变量',
      '$P(Y \\mid X=x)$ 总是大于 $P(Y \\mid \\mathrm{do}(X=x))$'
    ],
    answer: 0,
    hint: '观察到“气压计指针低”预测会下雨（$P(\\text{雨} \\mid \\text{指针低})$ 很高），但用手强行把指针拨低并不会降雨（$P(\\text{雨} \\mid \\mathrm{do}(\\text{指针低}))$ 不变）！',
    explanation: '观测条件化 $P(Y \\mid X=x)$ 沿着所有未阻断路径（包括指向 $X$ 的混杂后门路径）传播信息；而图手术 $\\mathrm{do}(X=x)$ 用常数赋值替换 $X$ 的结构方程，删除所有进入 $X$ 的箭头，从而隔离出纯粹的因果效应。',
    formulaLatex: 'P(Y \\mid \\mathrm{do}(X=x)) \\neq P(Y \\mid X=x) \\quad (\\text{unless no unblocked back-door paths})'
  },
  {
    id: 'q-prb-causal-2',
    topicId: 'prb-causal',
    pillarId: 'probability',
    level: 4,
    type: 'derivation',
    stem: '在统计学习理论（PAC 框架）中，设有限假设类 $\\mathcal{H}$ 满足可实现性（存在零真实误差假设）。利用不等式 $1 - \\varepsilon \\le e^{-\\varepsilon}$ 与并集界（Union Bound），要以至少 $1 - \\delta$ 的概率保证任意经验风险为零的假设泛化误差至多为 $\\varepsilon$，所需独立同分布样本数 $m$ 至少为？',
    options: [
      '$m \\ge \\dfrac{|\\mathcal{H}|}{\\varepsilon \\delta}$',
      '$m \\ge \\dfrac{1}{\\varepsilon^2} \\ln \\dfrac{1}{\\delta}$',
      '$m \\ge \\dfrac{1}{\\varepsilon} \\left( \\ln |\\mathcal{H}| + \\ln \\dfrac{1}{\\delta} \\right)$',
      '$m \\ge \\varepsilon \\ln(|\\mathcal{H}|\\delta)$'
    ],
    answer: 2,
    hint: '单个坏假设（真实误差 $> \\varepsilon$）在 $m$ 个样本上全对的概率至多为 $(1-\\varepsilon)^m \\le e^{-m\\varepsilon}$，再对最多 $|\\mathcal{H}|$ 个坏假设取并集界 $\\le \\delta$。',
    explanation: '若假设 $h$ 真实误差 $L(h) > \\varepsilon$，它在 $m$ 个独立样本上经验误差为 $0$ 的概率至多 $(1-\\varepsilon)^m \\le e^{-m\\varepsilon}$。由并集界，存在任一此类坏假设的概率不超过 $|\\mathcal{H}|e^{-m\\varepsilon}$。令 $|\\mathcal{H}|e^{-m\\varepsilon} \\le \\delta$ 解得 $m \\ge \\frac{1}{\\varepsilon}\\left(\\ln|\\mathcal{H}| + \\ln\\frac{1}{\\delta}\\right)$，样本复杂度仅对 $|\\mathcal{H}|$ 对数依赖。',
    formulaLatex: '|\\mathcal{H}|(1-\\varepsilon)^m \\le |\\mathcal{H}|e^{-m\\varepsilon} \\le \\delta \\implies m \\ge \\frac{1}{\\varepsilon}\\left(\\ln|\\mathcal{H}| + \\ln\\frac{1}{\\delta}\\right)'
  },
  {
    id: 'q-prb-causal-3',
    topicId: 'prb-causal',
    pillarId: 'probability',
    level: 4,
    type: 'modeling',
    stem: '在无法进行随机对照试验（RCT）的公共政策评估中，欲从观测数据估计政策干预 $X$ 对结果 $Y$ 的因果效应。若已通过因果有向无环图（DAG）找到满足“后门准则（Back-door Criterion）”的协变量集合 $Z$（不含 $X$ 后代且阻断所有 $X$ 到 $Y$ 的后门路径），正确的因果识别公式是？',
    options: [
      '直接比较未经调整的条件分布 $P(Y \\mid X = x)$',
      '后门调整公式：$P(Y \\mid \\mathrm{do}(X=x)) = \\sum_z P(Y \\mid X=x, Z=z)\\,P(Z=z)$',
      '按结果变量 $Y$ 分层后求 $P(X \\mid Y)$',
      '乘以条件概率 $P(Z \\mid X=x)$：$P(Y \\mid \\mathrm{do}(X=x)) = \\sum_z P(Y \\mid X=x, Z=z)\\,P(Z \\mid X=x)$'
    ],
    answer: 1,
    hint: '注意权重是 $Z$ 的边际分布 $P(Z=z)$，而不是条件分布 $P(Z \\mid X=x)$——后者加权求和后只会还原回观测分布 $P(Y \\mid X=x)$！',
    explanation: '当 $Z$ 满足后门准则时，按 $Z$ 分层后 $X$ 在每一层内近似等价于随机分配，再用总体边际分布 $P(Z=z)$ 加权平均即得干预分布 $P(Y \\mid \\mathrm{do}(X=x)) = \\sum_z P(Y \\mid X=x, Z=z)P(Z=z)$。若误用 $P(Z \\mid X=x)$ 作为权重，恒等式直接退化为混杂的 $P(Y \\mid X=x)$。',
    formulaLatex: 'P(Y \\mid \\mathrm{do}(X=x)) = \\sum_{z} P(Y \\mid X=x, Z=z)\\,P(Z=z)'
  },
  {
    id: 'q-prb-causal-4',
    topicId: 'prb-causal',
    pillarId: 'probability',
    level: 4,
    type: 'pitfall',
    stem: '在因果图 $X \\to C \\leftarrow Y$ 中，$X$（如才华）与 $Y$（如外貌）本身相互独立，但共同影响对撞节点 $C$（如被名校/演艺圈录取）。若研究者抱着“控制越多变量越保险”的心态在回归中控制了变量 $C$，将会触发什么反直觉陷阱？',
    options: [
      '完全消除所有混杂偏倚，得到更精确的零因果效应估计',
      '使样本量自动翻倍',
      '对结果没有任何影响，因为 $X$ 与 $Y$ 原本独立',
      '原本被对撞节点 $C$ 天然阻断的路径 $X \\to C \\leftarrow Y$ 会因条件化 $C$ 而被“打开”，在原本独立的 $X$ 与 $Y$ 间制造出虚假的统计相关（对撞偏倚 / Berkson 悖论）'
    ],
    answer: 3,
    hint: '在已知某人被录取（$C=1$）的前提下，如果你发现他外貌平平（$Y$ 低），那你对他的才华（$X$）推断会上升还是下降？',
    explanation: '根据 d-分离规则，链式（$A \\to B \\to C$）与叉式（$A \\leftarrow B \\to C$）路径在控制中间节点时被阻断，但对撞结构（$X \\to C \\leftarrow Y$）恰恰相反：不控制 $C$ 时路径天然阻断，一旦控制 $C$（或 $C$ 的后代）路径反被打开，导致“解释消除（explaining away）”效应，诱发严重的对撞偏倚。',
    formulaLatex: 'X \\perp Y,\\quad X \\not\\perp Y \\mid C \\quad \\text{for collider } X \\to C \\leftarrow Y'
  },

  // ==================== 13. dsc-algo (discrete, level 2) ====================
  {
    id: 'q-dsc-algo-1',
    topicId: 'dsc-algo',
    pillarId: 'discrete',
    level: 2,
    type: 'intuition',
    stem: '拟阵（Matroid）$M = (E, \\mathcal{I})$ 是刻画“贪心算法何时保证全局最优”的统一组合结构。除了非空性与遗传性（$B \\in \\mathcal{I}, A \\subseteq B \\implies A \\in \\mathcal{I}$）外，赋予拟阵全局贪心最优性的核心公理是？',
    options: [
      '独立集族 $\\mathcal{I}$ 必须包含基础集 $E$ 的全部子集',
      '交换公理（独立扩充公理）：若 $A, B \\in \\mathcal{I}$ 且 $|A| < |B|$，则必存在 $x \\in B \\setminus A$ 使得 $A \\cup \\{x\\} \\in \\mathcal{I}$',
      '独立集的大小不能超过 $2$',
      '任意两个独立集的并集仍必为独立集'
    ],
    answer: 1,
    hint: '回想线性代数中的施泰尼茨替换定理：如果线性无关向量组 $A$ 比线性无关组 $B$ 元素少，总能从 $B$ 中挑出一个向量补进 $A$ 仍保持线性无关！',
    explanation: '交换公理抽象自向量空间的线性无关组与图的无圈边集。它保证所有极大独立集（基）具有相同基数，并且由 Rado–Edmonds 定理，一个遗传集系对任意非负权重函数都能被贪心算法求得最大权独立集，当且仅当它是一个拟阵。',
    formulaLatex: 'A, B \\in \\mathcal{I},\\; |A| < |B| \\implies \\exists x \\in B \\setminus A,\\; A \\cup \\{x\\} \\in \\mathcal{I}'
  },
  {
    id: 'q-dsc-algo-2',
    topicId: 'dsc-algo',
    pillarId: 'discrete',
    level: 2,
    type: 'derivation',
    stem: '对含 $n$ 个互异元素的数组执行随机化快速排序（每次在当前子数组中均匀随机选一个枢轴）。记排序后第 $i$ 小元素为 $z_i$，第 $j$ 小元素为 $z_j$（$1 \\le i < j \\le n$）。在整个排序过程中，$z_i$ 与 $z_j$ 发生直接比较的概率为？',
    options: [
      '$\\dfrac{1}{n}$',
      '$\\dfrac{1}{j - i + 1}$',
      '$\\dfrac{2}{n}$',
      '$\\dfrac{2}{j - i + 1}$'
    ],
    answer: 3,
    hint: '考察区间集合 $Z_{ij} = \\{z_i, z_{i+1}, \\dots, z_j\\}$：只要第一个落入 $Z_{ij}$ 的枢轴不是 $z_i$ 也不是 $z_j$，它们就被永久分到左右两侧再也不会见面！',
    explanation: '集合 $Z_{ij} = \\{z_i, \\dots, z_j\\}$ 共有 $j - i + 1$ 个元素。在随机化快排中，$Z_{ij}$ 内每个元素成为其中第一个被选中枢轴的概率均等。当且仅当该首个枢轴恰好是 $z_i$ 或 $z_j$ 时二者才会比较（且至多比较一次），故概率为 $\\frac{2}{j - i + 1}$。由期望线性性立得总期望比较次数 $\\sum_{i<j}\\frac{2}{j-i+1} = O(n \\ln n)$。',
    formulaLatex: '\\mathbb{P}(z_i \\text{ compared with } z_j) = \\frac{2}{j - i + 1} \\implies \\mathbb{E}[C_n] \\le 2n\\ln n'
  },
  {
    id: 'q-dsc-algo-3',
    topicId: 'dsc-algo',
    pillarId: 'discrete',
    level: 2,
    type: 'modeling',
    stem: '在通信网络布线或电力网格规划中，Kruskal 算法按边权从小到大依次扫描并加入不形成环路的边，即可严格求出最小生成树（MST）。从组合优化结构上看，Kruskal 算法之所以无须回溯或动态规划就能全局最优，是因为无圈边集族构成了？',
    options: [
      'NP 完全集合覆盖系统',
      '欧拉回路子集族',
      '图拟阵（Graphic Matroid）：无环边集满足遗传性与交换公理，直接适用带权拟阵贪心最优定理',
      '二分图最大匹配多面体'
    ],
    answer: 2,
    hint: '生成树正是图拟阵中的“基（极大独立集）”。',
    explanation: '在图 $G = (V, E)$ 上，令 $\\mathcal{I}$ 为所有无圈边子集（森林）的集合，则 $(E, \\mathcal{I})$ 构成图拟阵。每棵生成树都是图拟阵的基（大小恒为 $|V| - 1$），因此按边权升序贪心选取独立边（Kruskal）天然保证求得最小权基。',
    formulaLatex: 'M(G) = (E, \\mathcal{I}_{\\text{acyclic}}),\\quad \\operatorname{rank}(M) = |V| - c(G)'
  },
  {
    id: 'q-dsc-algo-4',
    topicId: 'dsc-algo',
    pillarId: 'discrete',
    level: 2,
    type: 'pitfall',
    stem: '分数背包问题可用“按单位重量价值 $v_i / w_i$ 降序贪心”求得精确最优解，但 0-1 背包问题（物品不可分割）使用同一贪心策略为何会失败？以下哪组反例精确揭示了其非拟阵陷阱？',
    options: [
      '背包容量 $W = 50$，物品 $(w,v)$ 为 $(10,60), (20,100), (30,120)$：性价比贪心选前两件得价值 $160$，但最优解选后两件装满容量得 $220$',
      '背包容量 $W = 10$，只有一件物品 $(5, 20)$',
      '所有物品重量均为 $1$，价值各不相同',
      '所有物品的性价比 $v_i / w_i$ 全部相等且容量无穷大'
    ],
    answer: 0,
    hint: '计算三件物品的单位重量价值分别是 $6, 5, 4$，看看选了性价比最高的第一件后剩下了多少浪费的容量！',
    explanation: '三件物品性价比依次为 $6, 5, 4$。贪心策略先拿 $(10,60)$ 再拿 $(20,100)$，剩余容量 $20$ 放不下 $(30,120)$，总价值 $160$；而放弃第一件改拿 $(20,100)$ 与 $(30,120)$ 恰好装满 $50$，总价值 $220$。因为容量不等权导致可行集不满足拟阵交换公理，必须借助动态规划 $dp[i][w]$ 求解。',
    formulaLatex: 'dp[i][w] = \\max\\bigl(dp[i-1][w],\\; dp[i-1][w - w_i] + v_i\\bigr)'
  },

  // ==================== 14. dsc-quantum (discrete, level 4) ====================
  {
    id: 'q-dsc-quantum-1',
    topicId: 'dsc-quantum',
    pillarId: 'discrete',
    level: 4,
    type: 'intuition',
    stem: 'Shor 量子质因数分解算法能以多项式时间破解 RSA，其核心子程序是利用量子傅里叶变换（QFT）寻找模幂函数 $f(x) = a^x \\bmod N$ 的周期 $r$。QFT 在此过程中发挥的决定性量子机制是？',
    options: [
      '同时把所有 $2^n$ 个计算结果一次性经典读出到内存中',
      '通过量子隧穿直接把合数 $N$ 分裂为两个素数',
      '利用复概率幅的相干干涉：使与周期倒数整数倍 $s/r$ 对应的频率态发生相长干涉、其余频率相消干涉，从而高概率测得 $s/r$ 近似值并经连分数还原 $r$',
      '提高经典计算机 CPU 的时钟频率'
    ],
    answer: 2,
    hint: '量子并行计算虽能生成叠加态，但直接测量只能随机得到一个样本；必须通过干涉把概率幅集中到隐藏周期的频率峰值上！',
    explanation: '对周期态 $|\\psi\\rangle = \\frac{1}{\\sqrt{M}}\\sum_k |x_0 + kr\\rangle$ 施加 QFT 后，各周期点相位 $e^{2\\pi i (x_0 + kr)y/Q}$ 仅在 $y \\approx s \\cdot Q/r$ 附近同相叠加（相长干涉），在其余位置相互抵消。测量得到峰位 $y$ 后，利用经典连分数展开即可在多项式时间内提取周期 $r$。',
    formulaLatex: '\\mathrm{QFT}|x\\rangle = \\frac{1}{\\sqrt{N}} \\sum_{k=0}^{N-1} e^{2\\pi i xk / N} |k\\rangle'
  },
  {
    id: 'q-dsc-quantum-2',
    topicId: 'dsc-quantum',
    pillarId: 'discrete',
    level: 4,
    type: 'derivation',
    stem: '在代数纠错码理论中，设某 $[n, k, d]$ 二元线性分组码的最小汉明距离为 $d = 5$。该码能够保证**同时纠正**的随机比特翻转错误最大个数 $t$ 为？',
    options: [
      '$t = 2$',
      '$t = 4$',
      '$t = 3$',
      '$t = 5$'
    ],
    answer: 0,
    hint: '以每个合法码字为中心画半径为 $t$ 的汉明球，为使任意两球互不相交（唯一最近邻译码），需满足 $2t + 1 \\le d$。',
    explanation: '要保证发生至多 $t$ 处比特翻转后，接收向量与原码字的汉明距离严格小于它与任何其他合法码字的距离，必须满足 $2t < d$，即 $t = \\lfloor (d - 1)/2 \\rfloor$。代入 $d = 5$ 得 $t = \\lfloor 4/2 \\rfloor = 2$（而若仅用于检错不纠错，则最多可检测 $d - 1 = 4$ 个错误）。',
    formulaLatex: 't = \\left\\lfloor \\frac{d - 1}{2} \\right\\rfloor = \\left\\lfloor \\frac{5 - 1}{2} \\right\\rfloor = 2'
  },
  {
    id: 'q-dsc-quantum-3',
    topicId: 'dsc-quantum',
    pillarId: 'discrete',
    level: 4,
    type: 'modeling',
    stem: '针对未来容错量子计算机运行 Shor 算法攻破 RSA 与椭圆曲线密码（ECC）的威胁，NIST 标准化推广的后量子公钥加密与数字签名体系（如 ML-KEM/Kyber、ML-DSA/Dilithium）主要将安全性规约到哪类数学难题？',
    options: [
      '大整数质因数分解问题',
      '有限域上的离散对数问题',
      '一元二次方程求根问题',
      '高维格上的带误差学习问题（LWE / Module-LWE）与最短向量问题（SVP），具备从最坏情况格难题到平均情况的严格安全归约'
    ],
    answer: 3,
    hint: 'Shor 算法专克“阿贝尔群隐藏子群问题”（如整数分解与离散对数），但对高维几何格上的噪声线性方程组无能为力。',
    explanation: '基于格的密码学以带误差学习（LWE：已知矩阵 $A$ 与含噪向量 $b = As + e \\pmod q$ 恢复秘密 $s$）为核心。Regev 证明平均情况的 LWE 至少与最坏情况的高维格近似最短向量问题（GapSVP）同样困难，目前既无经典也无量子多项式时间算法能攻破。',
    formulaLatex: 'b = A s + e \\pmod q \\quad (\\text{LWE} \\overset{\\text{worst-to-avg}}{\\longleftarrow} \\text{GapSVP})'
  },
  {
    id: 'q-dsc-quantum-4',
    topicId: 'dsc-quantum',
    pillarId: 'discrete',
    level: 4,
    type: 'pitfall',
    stem: '关于量子纠缠与量子信息传输，下列哪项流传甚广的说法是**严格错误**的物理与数学误区？',
    options: [
      '贝尔不等式的实验违背排除了定域隐变量理论',
      '一对处于最大纠缠贝尔态 $|\\Phi^+\\rangle = \\frac{1}{\\sqrt{2}}(|00\\rangle + |11\\rangle)$ 的粒子，允许 Alice 仅通过局部操作立即向远方的 Bob 超光速传递经典比特信息',
      '量子隐形传态（Quantum Teleportation）必须配合至少 $2$ 比特经典信道通信才能恢复未知量子态',
      '不可克隆定理（No-Cloning Theorem）禁止存在幺正算符将任意未知量子态 $|\\psi\\rangle$ 精确复制为 $|\\psi\\rangle|\\psi\\rangle$'
    ],
    answer: 1,
    hint: '对 Alice 侧施加任意局部幺正变换 $U_A \\otimes I_B$ 后，计算 Bob 侧的约化密度矩阵 $\\rho_B = \\mathrm{Tr}_A(\\rho_{AB})$ 是否发生任何变化！',
    explanation: '由量子力学的不可通信定理（No-Communication Theorem），对 Alice 子系统施加任意局部幺正操作或测量并对其结果求平均后，Bob 的约化密度矩阵恒为 $\\rho_B = \\frac{1}{2}I$，统计分布毫无变化。因此纠缠提供非局域相关性，但绝不能脱离经典光速信道单独传递信息。',
    formulaLatex: '\\rho_B = \\operatorname{Tr}_A\\!\\bigl((U_A \\otimes I_B)\\rho_{AB}(U_A^\\dagger \\otimes I_B)\\bigr) = \\operatorname{Tr}_A(\\rho_{AB})'
  },

  // ==================== 15. opt-numerical (optimization, level 1) ====================
  {
    id: 'q-opt-numerical-1',
    topicId: 'opt-numerical',
    pillarId: 'optimization',
    level: 1,
    type: 'intuition',
    stem: '求解大型稀疏对称正定（SPD）线性方程组 $Ax = b$（等价于最小化二次型 $\\frac{1}{2}x^T A x - b^T x$）时，共轭梯度法（CG）远快于最速下降法的根本几何原因是？',
    options: [
      '共轭梯度法每一步都直接对矩阵 $A$ 求逆',
      '共轭梯度法忽略了矩阵 $A$ 的非对角元素',
      '最速下降法不能用于对称正定矩阵',
      '共轭梯度法强制搜索方向两两 $A$-共轭（$p_i^T A p_j = 0$），避免最速下降法在狭长椭球谷底反复“之字形”来回抵消，在精确算术下至多 $n$ 步必达精确解'
    ],
    answer: 3,
    hint: '沿着 $A$-共轭方向做一维精确线搜索后，后续步骤永远不会破坏前面方向上已经达到的最优性！',
    explanation: '最速下降法仅保证相邻两步方向欧氏正交，在病态椭球等高线中呈锯齿慢爬；共轭梯度法在 $A$-内积意义下构造正交基（展开克里洛夫子空间 $\\mathcal{K}_k(A, r_0)$），每步最小化能量范数误差 $\\|x_k - x^*\\|_A$，收敛率由 $\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}$ 控制，远优于最速下降法的 $\\frac{\\kappa-1}{\\kappa+1}$。',
    formulaLatex: 'p_i^T A p_j = 0 \\; (i \\neq j),\\quad \\|x_k - x^*\\|_A \\le 2\\left(\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}\\right)^k \\|x_0 - x^*\\|_A'
  },
  {
    id: 'q-opt-numerical-2',
    topicId: 'opt-numerical',
    pillarId: 'optimization',
    level: 1,
    type: 'derivation',
    stem: '在 IEEE 754 双精度浮点运算中求解二次方程 $x^2 - 10^8 x + 1 = 0$ 的较小实根 $x_2 = \\dfrac{10^8 - \\sqrt{10^{16} - 4}}{2}$ 时，直接相减会因两相近大数抵消导致有效数字暴跌（灾难性相消）。通过分子有理化得到的数值稳定等价公式为？',
    options: [
      '$x_2 = \\dfrac{10^8 - 10^8}{2}$',
      '$x_2 = \\dfrac{10^8 + \\sqrt{10^{16} - 4}}{2}$',
      '$x_2 = \\dfrac{2}{10^8 + \\sqrt{10^{16} - 4}}$',
      '$x_2 = \\dfrac{4}{10^8 - \\sqrt{10^{16} - 4}}$'
    ],
    answer: 2,
    hint: '将分子分母同乘共轭式 $10^8 + \\sqrt{10^{16} - 4}$，利用平方差公式把减法变成同号加法！',
    explanation: '分子分母同乘 $10^8 + \\sqrt{10^{16} - 4}$ 得：$x_2 = \\frac{10^{16} - (10^{16} - 4)}{2(10^8 + \\sqrt{10^{16} - 4})} = \\frac{2}{10^8 + \\sqrt{10^{16} - 4}} \\approx 10^{-8}$。改写后分母为两个正数相加，彻底消除有效数字抵消，保持全部约 $16$ 位十进制浮点精度。',
    formulaLatex: 'x_2 = \\frac{b - \\sqrt{b^2 - 4ac}}{2a} = \\frac{2c}{b + \\sqrt{b^2 - 4ac}}'
  },
  {
    id: 'q-opt-numerical-3',
    topicId: 'opt-numerical',
    pillarId: 'optimization',
    level: 1,
    type: 'modeling',
    stem: '在数值逼近中，对区间 $[-1, 1]$ 上的光滑函数（如龙格函数 $f(x) = \\dfrac{1}{1 + 25x^2}$）做高次全局多项式插值时，采用等距节点会在区间两端引发剧烈发散振荡（龙格现象）。为从根本上抑制该振荡，最优的插值节点选取策略是？',
    options: [
      '采用切比雪夫节点 $x_k = \\cos\\!\\left(\\dfrac{2k-1}{2n}\\pi\\right)$，在区间两端自然加密分布以最小化节点多项式上界',
      '继续增加等距节点的数量到 $n = 100$',
      '仅在区间中心 $[-0.1, 0.1]$ 内密集取点，两端完全不取点',
      '随机均匀撒点'
    ],
    answer: 0,
    hint: '多项式插值余项含因子 $\\prod_{k=1}^n (x - x_k)$，切比雪夫多项式 $T_n(x)$ 的零点恰使其在 $[-1, 1]$ 上的最大绝对值最小化为 $2^{1-n}$！',
    explanation: '等距节点的勒贝格常数随次数 $n$ 指数增长 $\\Lambda_n \\sim \\frac{2^n}{e n \\ln n}$，导致龙格现象；而切比雪夫节点使首一节点多项式 $\\max_{x\\in[-1,1]}|\\prod (x-x_k)|$ 达到理论最小值 $2^{1-n}$，且勒贝格常数仅按 $\\frac{2}{\\pi}\\ln n$ 极其缓慢增长，保证解析函数一致指数收敛。',
    formulaLatex: 'x_k = \\cos\\!\\left(\\frac{2k-1}{2n}\\pi\\right),\\quad \\max_{x \\in [-1,1]} \\left|\\prod_{k=1}^n (x - x_k)\\right| = 2^{1-n}'
  },
  {
    id: 'q-opt-numerical-4',
    topicId: 'opt-numerical',
    pillarId: 'optimization',
    level: 1,
    type: 'pitfall',
    stem: '用浮点数求解线性方程组 $Ax = b$ 得到数值解 $\\hat{x}$，检验发现相对残差极小：$\\dfrac{\\|b - A\\hat{x}\\|}{\\|b\\|} = 10^{-11}$。据此能否断定 $\\hat{x}$ 与真实解 $x^*$ 的相对误差 $\\dfrac{\\|\\hat{x} - x^*\\|}{\\|x^*\\|}$ 也一定小于 $10^{-10}$？',
    options: [
      '完全可以，残差小必然等价于解误差小',
      '不能；由误差界 $\\dfrac{\\|\\hat{x} - x^*\\|}{\\|x^*\\|} \\le \\kappa(A)\\dfrac{\\|b - A\\hat{x}\\|}{\\|b\\|}$，当 $A$ 严重病态（如希尔伯特矩阵 $\\kappa(A) \\sim 10^{12}$）时，极小残差仍可能隐藏着完全错误的解',
      '只有当矩阵 $A$ 是对角矩阵时才会出现残差小而误差大',
      '只要使用双精度浮点数就不会出现这种现象'
    ],
    answer: 1,
    hint: '记残差 $r = b - A\\hat{x} = A(x^* - \\hat{x})$，即误差 $x^* - \\hat{x} = A^{-1}r$。如果 $A^{-1}$ 范数极大，会如何放大微小残差 $r$？',
    explanation: '由 $x^* - \\hat{x} = A^{-1}r$ 与 $\\|b\\| \\le \\|A\\|\\|x^*\\|$ 可导出紧界 $\\frac{\\|\\hat{x} - x^*\\|}{\\|x^*\\|} \\le \\|A\\|\\|A^{-1}\\| \\frac{\\|r\\|}{\\|b\\|} = \\kappa(A)\\frac{\\|r\\|}{\\|b\\|}$。当条件数 $\\kappa(A)$ 很大时（病态矩阵），残差小仅说明“后向误差小”，前向解误差可能被放大 $\\kappa(A)$ 倍而完全失真。',
    formulaLatex: '\\frac{\\|\\hat{x} - x^*\\|}{\\|x^*\\|} \\le \\kappa(A)\\,\\frac{\\|b - A\\hat{x}\\|}{\\|b\\|},\\quad \\kappa(A) = \\|A\\|\\|A^{-1}\\|'
  },

  // ==================== 16. opt-sgd (optimization, level 4) ====================
  {
    id: 'q-opt-sgd-1',
    topicId: 'opt-sgd',
    pillarId: 'optimization',
    level: 4,
    type: 'intuition',
    stem: '在大规模深度神经网络的高维非凸损失地形中，驻点（$\\nabla f(x) = 0$）绝大多数并非糟糕的局部极小值，而是存在负曲率方向的严格鞍点。随机梯度下降（SGD）与动量法为何通常能高效逃离这些鞍点？',
    options: [
      '小批量采样的各向同性随机噪声与动量惯性会向负特征值方向注入微小扰动，随即沿负曲率不稳定流形指数级滚离鞍点',
      '因为神经网络的损失函数其实都是严格凸函数',
      '因为 SGD 每次迭代都会精确计算并求逆完整的 $d\\times d$ 黑塞矩阵',
      '因为鞍点处的梯度范数趋近于无穷大'
    ],
    answer: 0,
    hint: '严格鞍点在至少一个方向上像“倒扣的抛物线”（特征值 $\\lambda_{\\min}(\\nabla^2 f) < 0$），纯精确梯度可能恰好卡在稳定流形上，而微小随机扰动会怎样？',
    explanation: '在严格鞍点处，黑塞矩阵至少有一个负特征值。确定性梯度下降若从稳定流形出发可能停滞极久，而 SGD 固有的小批量梯度噪声（或显式扰动梯度下降 PGD）能以高概率打破对称性、把迭代点推入负曲率逃逸通道，在多项式时间内高效收敛至二阶稳定点。',
    formulaLatex: '\\nabla f(x^*) = 0,\\; \\lambda_{\\min}\\!\\bigl(\\nabla^2 f(x^*)\\bigr) < 0 \\implies \\text{strict saddle escaped by SGD noise}'
  },
  {
    id: 'q-opt-sgd-2',
    topicId: 'opt-sgd',
    pillarId: 'optimization',
    level: 4,
    type: 'derivation',
    stem: '对 $L$-光滑、$\\mu$-强凸目标函数（条件数 $\\kappa = L/\\mu \\gg 1$），比较标准梯度下降（GD）与 Nesterov 加速梯度法（NAG）达到 $\\varepsilon$-精度所需的一阶迭代步数复杂度，二者对条件数 $\\kappa$ 的依赖分别为？',
    options: [
      'GD 为 $O(\\sqrt{\\kappa} \\log(1/\\varepsilon))$，NAG 为 $O(\\kappa \\log(1/\\varepsilon))$',
      'GD 为 $O(\\kappa \\log(1/\\varepsilon))$，NAG 为 $O(\\sqrt{\\kappa} \\log(1/\\varepsilon))$（达到一阶黑盒方法信息论下界）',
      '两者均为 $O(\\kappa^2 \\log(1/\\varepsilon))$',
      'GD 为 $O(\\log(1/\\varepsilon))$ 与 $\\kappa$ 无关，NAG 为 $O(1/\\varepsilon)$'
    ],
    answer: 1,
    hint: '当 $\\kappa = 10^4$ 时，Nesterov 动量外推把每轮收缩因子从 $1 - 1/\\kappa$ 加速到了 $1 - 1/\\sqrt{\\kappa}$，速度提升约百倍！',
    explanation: '标准梯度下降在步长 $1/L$ 下满足 $f(x_k) - f^* \\le (1 - 1/\\kappa)^k (f(x_0) - f^*)$，需 $O(\\kappa \\log(1/\\varepsilon))$ 步；而 Nesterov 加速梯度先沿动量外推点 $y_k = x_k + \\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}(x_k - x_{k-1})$ 计算梯度再更新，收缩率提升至 $(1 - 1/\\sqrt{\\kappa})^k$，仅需 $O(\\sqrt{\\kappa}\\log(1/\\varepsilon))$ 步，匹配涅斯捷罗夫一阶下界。',
    formulaLatex: 'T_{\\mathrm{GD}} = O\\!\\left(\\kappa\\log\\frac{1}{\\varepsilon}\\right) \\quad \\text{vs.} \\quad T_{\\mathrm{NAG}} = O\\!\\left(\\sqrt{\\kappa}\\log\\frac{1}{\\varepsilon}\\right)'
  },
  {
    id: 'q-opt-sgd-3',
    topicId: 'opt-sgd',
    pillarId: 'optimization',
    level: 4,
    type: 'modeling',
    stem: '面对带有非光滑稀疏正则项与线性耦合约束的大规模可分优化问题 $\\min_{x,z} f(x) + g(z)\\; \\text{s.t. } Ax + Bz = c$（如分布式 LASSO、全变分图像去噪或联邦共识优化），其中 $f$ 与 $g$ 分别易于求解子问题或近端算子，最契合的分裂优化算法是？',
    options: [
      '无约束牛顿法直接求二阶导数',
      '朴素二分法一维搜索',
      '忽略约束 $Ax + Bz = c$ 单独优化 $f(x)$',
      '交替方向乘子法（ADMM）：基于增广拉格朗日函数交替更新原始变量 $x$、近端变量 $z$ 与对偶乘子 $u$，天然解耦非光滑项与分布式共识约束'
    ],
    answer: 3,
    hint: '将光滑数据拟合项 $f(x)$ 与不可微正则项 $g(z)$ 通过变量分裂 $x = z$ 拆开，再用增广拉格朗日交替最小化！',
    explanation: 'ADMM 构造增广拉格朗日函数 $\\mathcal{L}_\\rho(x,z,y) = f(x) + g(z) + y^T(Ax+Bz-c) + \\frac{\\rho}{2}\\|Ax+Bz-c\\|_2^2$，每轮按 $x$-步、$z$-步（常化为闭式软阈值等近端算子）与对偶上升步交替迭代，兼具强收敛鲁棒性与极佳的分布式并行扩展性。',
    formulaLatex: 'x^{k+1} = \\arg\\min_x \\mathcal{L}_\\rho(x, z^k, y^k),\\; z^{k+1} = \\arg\\min_z \\mathcal{L}_\\rho(x^{k+1}, z, y^k),\\; y^{k+1} = y^k + \\rho(Ax^{k+1} + Bz^{k+1} - c)'
  },
  {
    id: 'q-opt-sgd-4',
    topicId: 'opt-sgd',
    pillarId: 'optimization',
    level: 4,
    type: 'pitfall',
    stem: '自适应优化器 Adam 凭借一阶动量与二阶梯度平方指数滑动平均 $v_t$ 在深度学习中广受欢迎。关于原版 Adam 的理论收敛性，下列哪项说法是已被反例推翻的**常见误区**？',
    options: [
      'Adam 在早期训练阶段常比普通 SGD 更快降低训练损失',
      '通过引入历史最大二阶矩 $\\hat{v}_t = \\max(\\hat{v}_{t-1}, v_t)$ 的 AMSGrad 变体可修复指数衰减引发的收敛漏洞',
      '在任意凸优化问题上，只要学习率按 $1/\\sqrt{t}$ 衰减，原版固定 $(\\beta_1, \\beta_2)$ 的 Adam 必然收敛到全局最优解',
      'AdamW 将权重衰减与自适应梯度缩放解耦，通常比在梯度中直接加 $L_2$ 项泛化更好'
    ],
    answer: 2,
    hint: '回忆 Reddi 等人（ICLR 2018 Best Paper）构造的一维在线凸优化反例：偶尔出现的大梯度信息在 $v_t$ 指数滑动平均中被迅速遗忘！',
    explanation: 'Reddi 等人（2018）构造了极简的一维在线凸优化问题，证明对于任意固定的常见超参（如 $\\beta_1 < \\sqrt{\\beta_2}$），原版 Adam 由于 $v_t = \\beta_2 v_{t-1} + (1-\\beta_2)g_t^2$ 对罕见但关键的大梯度记忆衰减过快，导致有效步长非单调增大，甚至无法收敛到凸问题的最优解！',
    formulaLatex: 'v_t = \\beta_2 v_{t-1} + (1 - \\beta_2) g_t^2 \\;\\text{may violate}\\; \\frac{\\sqrt{v_t}}{\\alpha_t} \\ge \\frac{\\sqrt{v_{t-1}}}{\\alpha_{t-1}}'
  }
];
