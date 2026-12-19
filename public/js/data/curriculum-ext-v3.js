// 数理经纬 · AxiomForge V3.0 — 课程体系扩展数据
// 严格遵循 _spec/V3_CONTRACT.md 第 2、3 节：16 新专题、4 学习路线与 32 旧专题重排/关联补丁

export const TOPICS_V3 = [
  // ==================== 1. FOUNDATIONS (NEW: 2) ====================
  {
    id: 'fnd-set',
    pillarId: 'foundations',
    level: 2,
    code: 'FND-03',
    title: '集合公理 ZFC、序关系与超限归纳',
    subtitle: 'ZFC Axiomatic Set Theory, Order Structures & Transfinite Induction',
    tagline: '绕开罗素悖论的逻辑雷区，用良序与超限序数把数学归纳法推向无穷彼岸',
    formulaLatex: '\\alpha < \\beta \\iff \\alpha \\in \\beta, \\qquad \\forall S \\neq \\varnothing,\\; (\\text{AC}) \\iff (\\text{Zorn}) \\iff (\\text{WO})',
    keyEquations: [
      { label: '冯·诺依曼序数递推', latex: '0 = \\varnothing,\\quad \\alpha + 1 = \\alpha \\cup \\{\\alpha\\},\\quad \\lambda = \\bigcup_{\\beta < \\lambda} \\beta' },
      { label: '佐恩引理 (Zorn Lemma)', latex: '\\forall \\text{链 } C \\subseteq P \\text{ 有上界} \\implies P \\text{ 存在极大元}' },
      { label: '基数算术与连续统', latex: '\\aleph_0 + \\aleph_0 = \\aleph_0 \\cdot \\aleph_0 = \\aleph_0 < 2^{\\aleph_0} = \\mathfrak{c}' }
    ],
    intuition: '朴素集合论曾以为「随便说个性质就能圈出一个集合」，结果罗素一句话「所有不包含自身的集合组成的集合是否包含自身」直接引爆第三次数学危机。ZFC 公理化集合论像给无穷世界装上防爆仓壁：不允许凭空造出过大的集合，而只能从空集出发，用幂集、并集、分离与替换公理像搭积木一样层层向上建构宇宙。在此基础上，序数把「第一、第二、第无穷个、第无穷加一个」排成清晰阶梯，让我们能在超越自然数的浩瀚结构上继续使用超限归纳法。',
    theoremSkeleton: [
      {
        name: '罗素悖论与分离公理消解',
        statement: '在无限制概括公理下，$R = \\{x : x \\notin x\\}$ 导出 $R \\in R \\iff R \\notin R$ 矛盾；ZFC 仅允许从已有集合 $A$ 中分离出子集 $\\{x \\in A : \\varphi(x)\\}$。',
        proofIdea: '在分离公理下构造 $R_A = \\{x \\in A : x \\notin x\\}$，推演只得出 $R_A \\notin A$，从而安全证明「不存在包含一切集合的万有集」而非系统崩溃。'
      },
      {
        name: '选择公理、佐恩引理与良序定理等价性',
        statement: '在 ZF 公理体系下，选择公理（AC）、佐恩引理（偏序链有上界则存极大元）与策梅洛良序定理（任一集合皆可良序化）三者互为充要条件。',
        proofIdea: '由 AC 构造选择函数并沿超限序数递归生成递增链导出佐恩引理；利用佐恩引理对「部分良序对」的偏序集取极大元得良序定理；对非空族取良序最小元即返证 AC。'
      },
      {
        name: '康托尔-伯恩斯坦-施罗德定理',
        statement: '若存在单射 $f: A \\to B$ 与单射 $g: B \\to A$，则必存在双射 $h: A \\to B$，从而基数大小满足反对称性。',
        proofIdea: '用 $f$ 与 $g$ 将 $A, B$ 分解为双无穷交替轨道、起于 $A\\setminus g(B)$ 的轨道与起于 $B\\setminus f(A)$ 的轨道，分别按 $f$ 或 $g^{-1}$ 拼接即得精确双射（全程无需选择公理）。'
      }
    ],
    prerequisites: ['fnd-logic', 'fnd-number'],
    nextTopics: ['fnd-category', 'fnd-godel', 'ana-measure', 'geo-topology'],
    milestoneIds: ['his-cantor-hilbert', 'his-lebesgue-kolmogorov', 'his-godel-turing'],
    caseIds: ['case-tda-protein', 'case-vcg-auction'],
    labId: 'set_ordinals',
    researchPrompt: '请结合佐恩引理（选择公理）在「无穷维向量空间基的存在性」「哈恩-巴拿赫延拓定理」与「巴拿赫-塔斯基分球悖论」中的双重作用，分析非构造性存在证明在现代泛函分析与测度论中的深远影响。',
    mapPos: { x: 535, y: 70 }
  },
  {
    id: 'fnd-category',
    pillarId: 'foundations',
    level: 3,
    code: 'FND-05',
    title: '范畴论、函子、自然变换与米田引理',
    subtitle: 'Category Theory, Functors, Natural Transformations & Yoneda Lemma',
    tagline: '忘掉对象的内部元素，用态射箭头网络与泛性质俯瞰整个现代数学的统一蓝图',
    formulaLatex: '\\mathrm{Nat}(\\mathrm{Hom}_{\\mathcal{C}}(A, -),\\, F) \\cong F(A), \\qquad F \\dashv G \\iff \\mathrm{Hom}(FX, Y) \\cong \\mathrm{Hom}(X, GY)',
    keyEquations: [
      { label: '自然变换交换方块', latex: '\\eta_Y \\circ F(f) = G(f) \\circ \\eta_X \\quad (\\forall f: X \\to Y)' },
      { label: '米田嵌入全忠实性', latex: '\\mathrm{Hom}_{\\mathcal{C}}(A, B) \\cong \\mathrm{Nat}(\\mathrm{Hom}_{\\mathcal{C}}(-, A),\\, \\mathrm{Hom}_{\\mathcal{C}}(-, B))' },
      { label: '伴随函子与单子 (Monad)', latex: 'T = G \\circ F, \\quad \\eta: \\mathrm{Id} \\Rightarrow T, \\quad \\mu: T^2 \\Rightarrow T' }
    ],
    intuition: '传统数学像拆开手表看齿轮（研究集合里有什么元素），范畴论则像站在高空看交通枢纽的航线图——只关心对象之间怎么用保持结构的「箭头（态射）」相连。米田引理道破了结构主义的终极奥秘：你完全不需要剖开一个数学对象看它的肚子里装了什么，只要知道它与其他所有对象之间的全部映射关系，这个对象在同构意义下就被唯一锁定了！这种「接口即本质」的哲学，恰好也是代数拓扑、概形几何与现代函数式编程的共同灵魂。',
    theoremSkeleton: [
      {
        name: '米田引理（Yoneda Lemma）',
        statement: '对任意局部小范畴 $\\mathcal{C}$、对象 $A \\in \\mathcal{C}$ 及函子 $F: \\mathcal{C} \\to \\mathbf{Set}$，自然变换集合 $\\mathrm{Nat}(\\mathrm{Hom}_{\\mathcal{C}}(A,-), F)$ 与集合 $F(A)$ 存在自然双射。',
        proofIdea: '将自然变换 $\\alpha$ 映至 $\\alpha_A(\\mathrm{id}_A) \\in F(A)$；反之给定 $x \\in F(A)$，由自然性方块唯一逼出 $\\alpha_B(f) = F(f)(x)$，验证二者互逆且关于 $A, F$ 皆自然。'
      },
      {
        name: '泛性质同构唯一性定理',
        statement: '若某范畴中的积、余积、自由对象或张量积满足同一泛性质（即表示为特定函子的始对象或终对象），则它们在唯一同构意义下必然唯一。',
        proofIdea: '若 $I_1, I_2$ 均为始对象，则存在唯一态射 $u: I_1\\to I_2$ 与 $v: I_2\\to I_1$；复合 $v\\circ u$ 必等于 $\\mathrm{id}_{I_1}$（因自态射唯一），同理 $u\\circ v = \\mathrm{id}_{I_2}$。'
      },
      {
        name: '右伴随保持极限（RAPL 定理）',
        statement: '若函子 $F \\dashv G$ 构成伴随对，则右伴随函子 $G$ 保持所有存在的极限（如积、核与拉回），左伴随 $F$ 保持所有余极限。',
        proofIdea: '对任意图 $D$ 与测试对象 $X$，联用伴随同构与 $\\mathrm{Hom}$ 函子保极限性，得 $\\mathrm{Hom}(X, G(\\lim D)) \\cong \\lim \\mathrm{Hom}(X, G(D))$，由米田引理立得 $G(\\lim D) \\cong \\lim G(D)$。'
      }
    ],
    prerequisites: ['fnd-set', 'alg-group'],
    nextTopics: ['fnd-godel', 'alg-geometry', 'geo-tda'],
    milestoneIds: ['his-grothendieck-category', 'his-noether', 'his-compressed-lean'],
    caseIds: ['case-tda-protein', 'case-backprop-lora'],
    labId: 'category_yoneda',
    researchPrompt: '请结合伴随函子 $F \\dashv G$ 统一「自由群与遗忘函子」「柯里化与笛卡尔积」「张量积与内 Hom」三大经典案例，并解释范畴论的 Monad 与对称幺半范畴如何用于建模量子电路与深度学习可微计算图。',
    mapPos: { x: 895, y: 70 }
  },

  // ==================== 2. ALGEBRA (NEW: 2) ====================
  {
    id: 'alg-matrix',
    pillarId: 'algebra',
    level: 2,
    code: 'ALG-02',
    title: '二次型、若尔当标准型与矩阵分解体系',
    subtitle: 'Quadratic Forms, Jordan Canonical Form & Matrix Factorizations',
    tagline: '超越可对角化的理想乌托邦，用 QR、Cholesky、Schur 与若尔当块驯服任意矩阵',
    formulaLatex: 'A = P J P^{-1}, \\qquad J_k(\\lambda) = \\lambda I_k + N_k, \\qquad A = Q R = L L^\\top',
    keyEquations: [
      { label: '若尔当块幂次与指数演化', latex: 'e^{t J_k(\\lambda)} = e^{\\lambda t}\\sum_{m=0}^{k-1} \\frac{t^m}{m!} N_k^m' },
      { label: '西尔维斯特惯性定理', latex: '\\mathbf{x}^\\top A \\mathbf{x} = \\sum_{i=1}^{p} y_i^2 - \\sum_{j=p+1}^{p+q} y_j^2 \\quad (p,q \\text{ 为合同不变量})' },
      { label: '舒尔酉三角化定理', latex: 'A = Q T Q^* \\quad (Q^* Q = I,\\; T \\text{ 为上三角矩阵})' }
    ],
    intuition: '现实中的矩阵并非总是「温顺可对角化」的对称矩阵：当特征向量数量不足（几何重数小于代数重数）时，矩阵不仅会拉伸空间，还会在同一不变子空间内施加「剪切滑移」，这就是若尔当块上对角线那些 $1$ 的几何真相——在动力系统里它会把纯指数衰减变成带多项式抬头 $t^m e^{\\lambda t}$ 的瞬态共振。而在数值计算中，直接求若尔当型对微小扰动极度敏感，因此工程师打造了一整套矩阵分解军火库：正交稳定的 QR 解决最小二乘，对称正定专属的 Cholesky 将算力减半，酉不变的 Schur 分解则为特征值算法铺平道路。',
    theoremSkeleton: [
      {
        name: '若尔当标准型存在唯一性定理',
        statement: '复数域上任意 $n\\times n$ 矩阵 $A$ 均相似于由若干若尔当块 $J_k(\\lambda)$ 拼成的分块对角矩阵 $J$，且不计块排列顺序时 $J$ 唯一。',
        proofIdea: '按特征值分解为广义特征子空间直和 $\\bigoplus \\ker(A-\\lambda I)^{m_\\lambda}$，在每个幂零算子 $N=A-\\lambda I$ 上构建循环子空间链（或对主理想整环 $\\mathbb{C}[x]$-模应用不变因子分解）。'
      },
      {
        name: '西尔维斯特惯性定理与正定判据',
        statement: '实对称二次型在任意可逆线性变量替换（合同变换 $C^\\top A C$）下，其正惯性指数 $p$ 与负惯性指数 $q$ 保持不变；$A$ 正定当且仅当各阶顺序主子式全大于 $0$。',
        proofIdea: '若存在两组变换给出不同正惯性指数 $p_1 > p_2$，则维度计算保证 $p_1$ 维正定子空间与 $(n-p_2)$ 维半负定子空间有非零交集，导致 $\\mathbf{x}^\\top A\\mathbf{x}$ 既正又非正的矛盾。'
      },
      {
        name: '舒尔分解与 QR 存在性定理',
        statement: '任意复矩阵 $A$ 酉相似于上三角矩阵 $Q T Q^*$；任意满列秩矩阵 $M$ 均可唯一分解为列正交 $Q$ 与主对角元为正的上三角 $R$ 之积。',
        proofIdea: '对 $A$ 取单位特征向量 $\\mathbf{q}_1$ 扩充为酉矩阵 $Q_1$，将第一列化简后对右下 $(n-1)$ 阶子块施归纳即得舒尔分解；QR 由 Gram-Schmidt 或数值更稳的 Householder 镜面反射构造。'
      }
    ],
    prerequisites: ['alg-linalg'],
    nextTopics: ['alg-group', 'alg-tensor', 'dyn-ode', 'opt-numerical', 'prb-inference'],
    milestoneIds: ['his-liuhui-qin', 'his-gauss', 'his-cantor-hilbert'],
    caseIds: ['case-slam-projective', 'case-backprop-lora', 'case-pagerank'],
    labId: 'matrix_jordan',
    researchPrompt: '请从数值稳定性与条件数角度，对比若尔当标准型（理论极美但数值病态）与舒尔酉分解（条件数为 1、实际软件 LAPACK 核心）的差异，并讨论 Cholesky 分解在卡尔曼滤波协方差更新与高斯过程推断中的应用。',
    mapPos: { x: 365, y: 160 }
  },
  {
    id: 'alg-geometry',
    pillarId: 'algebra',
    level: 3,
    code: 'ALG-05',
    title: '多项式理想、Gröbner 基与代数几何初阶',
    subtitle: 'Polynomial Ideals, Gröbner Bases & Introduction to Algebraic Geometry',
    tagline: '在多项式环理想与几何代数簇之间架起双向词典，用机械化消元破解非线性方程组',
    formulaLatex: 'I(V(J)) = \\sqrt{J}, \\qquad \\langle \\mathrm{LT}(G) \\rangle = \\langle \\mathrm{LT}(I) \\rangle, \\qquad \\mathbb{V}(I) \\longleftrightarrow \\operatorname{Spec}(k[\\mathbf{x}]/I)',
    keyEquations: [
      { label: '希尔伯特零点定理', latex: 'f \\in I(V(J)) \\iff \\exists m \\ge 1,\\; f^m \\in J \\quad (\\text{在代数闭域 } \\bar{k} \\text{ 上})' },
      { label: 'Buchberger S-多项式判据', latex: 'S(f, g) = \\frac{\\operatorname{lcm}(\\mathrm{LM}(f), \\mathrm{LM}(g))}{\\mathrm{LT}(f)}f - \\frac{\\operatorname{lcm}(\\mathrm{LM}(f), \\mathrm{LM}(g))}{\\mathrm{LT}(g)}g \\xrightarrow{G} 0' },
      { label: '贝祖定理 (射影曲线交点数)', latex: '\\sum_{P \\in C_1 \\cap C_2} I_P(C_1, C_2) = \\deg(C_1)\\cdot\\deg(C_2)' }
    ],
    intuition: '线性代数把一次方程组变成矩阵行化简（高斯消元），可一旦方程里出现 $x^2y - z^3 = 0$ 这样的高次多项式，传统消元瞬间失灵。代数几何建立了「多项式理想 $\\leftrightarrow$ 几何代数簇」的对偶翻译辞典：方程越多（理想越大），交出的几何曲面越小；而 Gröbner 基就是高次多项式世界的「高斯消元行阶梯形 + 欧几里得最大公因式」大统一！通过设定单项式序并反复消去首项生成 S-多项式，计算机得以机械化判定理想隶属、自动消元并证明平面几何定理。',
    theoremSkeleton: [
      {
        name: '希尔伯特基定理（Hilbert Basis Theorem）',
        statement: '若 $R$ 为诺特环（特别地任意域 $k$），则多元多项式环 $R[x_1,\\dots,x_n]$ 也是诺特环，即其任一理想均由有限个多项式生成。',
        proofIdea: '反设存在不可有限生成的理想 $I$，按次数最小逐个挑出不在前项生成理想中的多项式 $f_1, f_2, \\dots$；其首项系数在诺特环 $R$ 中生成的理想必有限平稳，构造更低次矛盾项。'
      },
      {
        name: '希尔伯特零点定理（Nullstellensatz）',
        statement: '在代数闭域 $k$ 上，多项式理想 $J \\subseteq k[x_1,\\dots,x_n]$ 的零点集 $V(J)$ 对应的全体消失多项式理想恰好等于其根理想 $\\sqrt{J}$。',
        proofIdea: '先由扎里斯基引理证明极大理想必形如 $\\langle x_1-a_1,\\dots,x_n-a_n\\rangle$（弱零点定理）；再用拉宾诺维奇技巧引入新变元 $t$ 考虑理想 $\\langle J, 1-tf\\rangle$ 导出 $f^m \\in J$。'
      },
      {
        name: 'Buchberger 判据与消元定理',
        statement: '理想 $I$ 的生成组 $G$ 是 Gröbner 基当且仅当所有 $S(g_i, g_j)$ 模 $G$ 约化余式为 $0$；在字典序下 $G \\cap k[x_{l+1},\\dots,x_n]$ 即为第 $l$ 消元理想的 Gröbner 基。',
        proofIdea: '任何首项抵消组合均可表为 S-多项式的线性叠加；一旦所有 S-多项式余式归零，则任一 $f\\in I$ 的首项必被某 $\\mathrm{LT}(g_i)$ 整除，从而字典序自然将高序变元彻底剥离。'
      }
    ],
    prerequisites: ['alg-galois', 'geo-projective', 'fnd-category'],
    nextTopics: ['alg-tensor', 'dsc-quantum'],
    milestoneIds: ['his-descartes', 'his-noether', 'his-grothendieck-category'],
    caseIds: ['case-rsa-ecc', 'case-slam-projective'],
    labId: 'algebraic_variety',
    researchPrompt: '请展示如何用字典序 Gröbner 基求解机械臂逆运动学的多项式方程组或计算机视觉五点法本质矩阵求解，并对比符号消元（Gröbner 基）与数值同伦延拓法（Homotopy Continuation）的计算复杂度权衡。',
    mapPos: { x: 905, y: 160 }
  },

  // ==================== 3. ANALYSIS (NEW: 2) ====================
  {
    id: 'ana-series',
    pillarId: 'analysis',
    level: 2,
    code: 'ANA-02',
    title: '无穷级数、一致收敛与渐近摄动分析',
    subtitle: 'Infinite Series, Uniform Convergence & Asymptotic Perturbation Analysis',
    tagline: '厘清逐点与一致收敛的生死界线，并用发散渐近级数精准撬动奇异摄动难题',
    formulaLatex: '\\sup_{x \\in D} |f_n(x) - f(x)| \\to 0, \\qquad n! \\sim \\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^n',
    keyEquations: [
      { label: '魏尔斯特拉斯 M-判别法', latex: '|u_n(x)| \\le M_n \\text{ 且 } \\sum_{n=1}^{\\infty} M_n < \\infty \\implies \\sum u_n(x) \\text{ 一致收敛}' },
      { label: '拉普拉斯方法渐近积分', latex: '\\int_a^b g(t)e^{\\lambda h(t)}\\,\\mathrm{d}t \\sim g(t_0)e^{\\lambda h(t_0)}\\sqrt{\\frac{2\\pi}{-\\lambda h\'\'(t_0)}} \\quad (\\lambda \\to \\infty)' },
      { label: '边界层匹配渐近展开', latex: '\\varepsilon y\'\' + y\' + y = 0 \\implies y(x;\\varepsilon) \\approx y_{\\text{outer}}(x) + y_{\\text{inner}}(x/\\varepsilon) - y_{\\text{match}}' }
    ],
    intuition: '把无穷多项加在一起绝不只是「做很多次加法」：条件收敛级数随便调换一下求和次序就能拼出任何你想要的实数（黎曼重排定理）；而一列极其光滑的连续函数，如果只是「逐点各自慢吞吞收敛」而非「齐步一致收敛」，极限瞬间就会裂开断崖，积分与极限再也不能互换。更反直觉的是物理与工程中的渐近级数（如斯特林公式）：哪怕级数加到无穷项其实是发散的，但只取前 3 到 5 项在最优截断点停手，精度竟能秒杀收敛极慢的泰勒级数！',
    theoremSkeleton: [
      {
        name: '一致收敛保连续与可积性定理',
        statement: '若闭区间 $[a,b]$ 上连续函数列 $f_n$ 一致收敛于 $f$，则 $f$ 必连续且 $\\lim_{n\\to\\infty}\\int_a^b f_n(x)\\,\\mathrm{d}x = \\int_a^b f(x)\\,\\mathrm{d}x$。',
        proofIdea: '利用三角不等式把 $|f(x)-f(x_0)|$ 拆为 $|f(x)-f_n(x)| + |f_n(x)-f_n(x_0)| + |f_n(x_0)-f(x_0)|$，由一致收敛先锁死首尾两项 $<\\varepsilon/3$，再由 $f_n$ 连续控制中间项。'
      },
      {
        name: '黎曼条件收敛级数重排定理',
        statement: '若实数级数 $\\sum a_n$ 条件收敛（收敛但不绝对收敛），则对任意给定目标 $L \\in [-\\infty, +\\infty]$，存在重排使其和恰好等于 $L$。',
        proofIdea: '条件收敛蕴含正项子级数与负项子级数均发散到无穷且通项趋零；贪心地交替累加正项刚好跨过 $L$、再补负项刚跌破 $L$，振幅受通项控制必然收敛于 $L$。'
      },
      {
        name: '阿贝尔幂级数收敛半径与斯特林渐近原理',
        statement: '幂级数 $\\sum c_n z^n$ 在收敛圆盘内部任意闭子集上一致收敛且可逐项无穷次求导；对大参数积分，贡献高度集中在指数相位函数的极大点邻域。',
        proofIdea: '由柯西-阿达马公式确定收敛半径 $R=1/\\limsup |c_n|^{1/n}$ 并套用 M-判别法；将 $h(t)$ 在极大点 $t_0$ 泰勒展开至二阶，高斯积分即给出斯特林公式主项。'
      }
    ],
    prerequisites: ['ana-calculus'],
    nextTopics: ['ana-measure', 'ana-complex', 'dyn-fourier', 'dyn-nonlinear-pde'],
    milestoneIds: ['his-liuhui-qin', 'his-euler', 'his-fourier'],
    caseIds: ['case-turing-morphogenesis', 'case-fft-5g'],
    labId: 'series_asymptotics',
    researchPrompt: '请结合飞机机翼高速气流的「普朗特粘性边界层（奇异摄动 $\\varepsilon u\'\' + u\' = 0$）」与统计物理中的「鞍点/拉普拉斯渐近逼近」，解释为何发散渐近级数在最优截断阶处常常比传统收敛幂级数更具科学计算威力。',
    mapPos: { x: 355, y: 250 }
  },
  {
    id: 'ana-measure',
    pillarId: 'analysis',
    level: 3,
    code: 'ANA-04',
    title: '实分析、勒贝格测度与 Lᵖ 积分理论',
    subtitle: 'Real Analysis, Lebesgue Measure & Lᵖ Integration Theory',
    tagline: '改按值域分层称重，赋予积分极限交换铁律与完备函数空间的坚实底座',
    formulaLatex: '\\|f\\|_{L^p} = \\left(\\int_X |f|^p\\,\\mathrm{d}\\mu\\right)^{1/p}, \\qquad \\lim_{n\\to\\infty}\\int f_n\\,\\mathrm{d}\\mu = \\int \\lim_{n\\to\\infty} f_n\\,\\mathrm{d}\\mu',
    keyEquations: [
      { label: '勒贝格控制收敛定理 (DCT)', latex: '|f_n| \\le g \\in L^1 \\text{ 且 } f_n \\to f \\text{ a.e.} \\implies \\int |f_n - f|\\,\\mathrm{d}\\mu \\to 0' },
      { label: '赫尔德与闵可夫斯基不等式', latex: '\\int |fg|\\,\\mathrm{d}\\mu \\le \\|f\\|_p \\|g\\|_q \\quad \\left(\\frac{1}{p}+\\frac{1}{q}=1\\right)' },
      { label: '拉东-尼科迪姆导数', latex: '\\nu \\ll \\mu \\implies \\exists!\\, f \\ge 0:\\; \\nu(E) = \\int_E f\\,\\mathrm{d}\\mu \\quad \\left(f = \\frac{\\mathrm{d}\\nu}{\\mathrm{d}\\mu}\\right)' }
    ],
    intuition: '想象桌上散落着一堆硬币要算总金额：黎曼积分像按桌面网格从左到右逐枚数过去，一旦硬币摆成处处断裂的「有理数尘埃（狄利克雷函数）」，网格法立刻卡死；勒贝格积分则把所有 1 元、5 角、1 角硬币按面值（值域）分堆称重，再把面值乘以该集合的「测度」相加。哪怕一个函数在零测集上肆意发疯，积分值纹丝不动！正是这场视角倒置，让 $L^p$ 空间变成无漏洞的完备巴拿赫空间，并为现代概率论铺设了严格的 $\\sigma$-代数公理地基。',
    theoremSkeleton: [
      {
        name: '单调收敛定理（MCT）与法图引理',
        statement: '若非负可测函数列 $0 \\le f_1 \\le f_2 \\le \\cdots$ 逐点趋于 $f$，则 $\\int f_n\\,\\mathrm{d}\\mu \\to \\int f\\,\\mathrm{d}\\mu$；对一般非负列有 $\\int \\liminf f_n \\le \\liminf \\int f_n$。',
        proofIdea: '对任意低于 $f$ 的简单函数 $\\varphi$ 与缩放因子 $c\\in(0,1)$，构造递增可测集 $E_n = \\{f_n \\ge c\\varphi\\}$，由测度下连续性得 $c\\int\\varphi \\le \\lim\\int f_n$，令 $c\\to 1$ 并对 $\\varphi$ 取上确界。'
      },
      {
        name: '勒贝格控制收敛定理（DCT）',
        statement: '若可测函数列 $f_n \\to f$ 几乎处处成立，且存在可积控制函数 $g \\in L^1$ 使 $|f_n| \\le g$，则 $f \\in L^1$ 且极限与积分可自由交换。',
        proofIdea: '对非负函数列 $g + f_n$ 与 $g - f_n$ 分别应用法图引理，同时夹逼出 $\\limsup \\int f_n \\le \\int f \\le \\liminf \\int f_n$。'
      },
      {
        name: 'Riesz-Fischer 完备性定理',
        statement: '对任意 $1 \\le p \\le \\infty$，空间 $L^p(X,\\mu)$ 在范数 $\\|\\cdot\\|_p$ 下构成完备赋范空间（巴拿赫空间），且每个柯西列必有几乎处处收敛的子列。',
        proofIdea: '抽出满足 $\\|f_{n_{k+1}} - f_{n_k}\\|_p < 2^{-k}$ 的快速子列，利用闵可夫斯基不等式与单调收敛定理证明绝对级数几乎处处有限，再借控制收敛确立 $L^p$ 范数收敛。'
      }
    ],
    prerequisites: ['ana-series', 'ana-vector', 'fnd-set'],
    nextTopics: ['ana-functional', 'prb-stochastic'],
    milestoneIds: ['his-lebesgue-kolmogorov', 'his-cantor-hilbert', 'his-fourier'],
    caseIds: ['case-itos-risk', 'case-ot-gen'],
    labId: 'measure_lebesgue',
    researchPrompt: '请通过构造「康托尔三分集（不可数但勒贝格测度为零）」与「逃逸鼓包函数列（法图引理严格不等号成立）」，深入阐明为何实分析几乎处处（a.e.）等价类是建立傅里叶 $L^2$ 同构与概率测度转换（Girsanov 定理）的必经之路。',
    mapPos: { x: 715, y: 250 }
  },

  // ==================== 4. GEOMETRY (NEW: 2) ====================
  {
    id: 'geo-projective',
    pillarId: 'geometry',
    level: 2,
    code: 'GEO-02',
    title: '射影几何、齐次坐标与计算几何',
    subtitle: 'Projective Geometry, Homogeneous Coordinates & Computational Geometry',
    tagline: '给欧氏平面补上无穷远地平线，用交比、单应矩阵与 Voronoi 对偶统领视觉与空间剖分',
    formulaLatex: '(A, B; C, D) = \\frac{AC}{BC} \\bigg/ \\frac{AD}{BD}, \\qquad \\tilde{\\mathbf{x}}\' \\sim H \\tilde{\\mathbf{x}}, \\qquad V(p_i) \\longleftrightarrow \\mathcal{D}(P)',
    keyEquations: [
      { label: '齐次坐标下点线完全对偶', latex: '\\mathbf{l}^\\top \\mathbf{x} = 0,\\quad \\mathbf{l} = \\mathbf{x}_1 \\times \\mathbf{x}_2,\\quad \\mathbf{x} = \\mathbf{l}_1 \\times \\mathbf{l}_2' },
      { label: '交比射影不变量', latex: '\\mathrm{CR}(H\\mathbf{x}_1, H\\mathbf{x}_2; H\\mathbf{x}_3, H\\mathbf{x}_4) = \\mathrm{CR}(\\mathbf{x}_1, \\mathbf{x}_2; \\mathbf{x}_3, \\mathbf{x}_4)' },
      { label: 'Delaunay 空圆与平面图欧拉界', latex: 'V - E + F = 2 \\implies E \\le 3n - 6,\\quad \\text{Voronoi 与 Delaunay 互为对偶}' }
    ],
    intuition: '站在铁轨中央望向远方，明明平行的两条钢轨竟在地平线上相交于一点——欧氏几何把「平行不相交」当成特殊例外，而射影几何干脆把整个地平线上的「无穷远点」正式招安进空间！只需给二维点 $(x,y)$ 添一个齐次坐标 $(x,y,1)^\\top$，两条直线求交和两点连线竟然都退化成同一条三维叉乘公式，平移、旋转与透视变形全部融为单个 $3\\times 3$ 矩阵乘法。配合凸包、Voronoi 势力范围图及其对偶 Delaunay 三角剖分，这正是 3D 渲染管线、SLAM 相机定位与有限元网格生成的几何心脏。',
    theoremSkeleton: [
      {
        name: '德萨格定理与射影对偶原理',
        statement: '若两个三角形对应顶点的连线共点，则对应边的交点必共线；且在射影平面 $\\mathbb{RP}^2$ 中将任意真命题里的「点」与「线」互换后命题依然成立。',
        proofIdea: '在 $\\mathbb{R}^3$ 中将射影点视为过原点直线、射影线视为过原点平面，借由线性代数内积正交补实现点与超平面的完全对称，并直接在三维空间通过平面相交证出德萨格构型。'
      },
      {
        name: '交比不变性与四点定单应定理',
        statement: '射影变换不保持长度和角度，但严格保持共线四点的交比不变；平面上任意一般位置四点对唯一确定一个 $3\\times 3$ 射影单应矩阵 $H$（差一非零标量）。',
        proofIdea: '交比可写成四组二维行列式之比，线性变换 $H$ 使分子分母同时乘以 $(\\det H)^2$ 而精确约去；四对点提供 $8$ 个独立齐次线性方程，唯一锁定 $H$ 的 $8$ 个自由度。'
      },
      {
        name: 'Delaunay 三角剖分极大最小角定理',
        statement: '平面点集的 Delaunay 三角剖分（每个三角形外接圆内部不含其他点）在所有合法三角剖分中最大化最小内角，且其对偶图精确为 Voronoi 图。',
        proofIdea: '任取不满足空圆条件的共享边四边形，执行局部对角线翻转（Edge Flip）必严格增大最小角并单调提升三维抛物面 $z=x^2+y^2$ 提升凸壳体积，有限步后必收敛至唯一极值。'
      }
    ],
    prerequisites: ['geo-noneuclid', 'alg-linalg'],
    nextTopics: ['geo-topology', 'alg-geometry', 'geo-tda'],
    milestoneIds: ['his-descartes', 'his-riemann'],
    caseIds: ['case-slam-projective', 'case-fem-aircraft'],
    labId: 'projective_voronoi',
    researchPrompt: '请结合「三维抛物面 $z = x^2 + y^2$ 凸包投影等价于二维 Delaunay 三角剖分」的经典几何提升技巧，说明计算几何算法如何将最近邻搜索、传感器覆盖优化与计算机视觉单应拼接转化为高效 $O(n\\log n)$ 算法。',
    mapPos: { x: 365, y: 340 }
  },
  {
    id: 'geo-symplectic',
    pillarId: 'geometry',
    level: 4,
    code: 'GEO-05',
    title: '微分流形、辛几何与纤维丛规范场',
    subtitle: 'Smooth Manifolds, Symplectic Geometry & Fiber Bundle Gauge Fields',
    tagline: '相空间面积永不坍缩的辛结构与纤维丛联络，共同写就经典力学与规范场物理的几何法典',
    formulaLatex: '\\omega = \\sum_{i=1}^{n} \\mathrm{d}q^i \\wedge \\mathrm{d}p_i, \\qquad \\iota_{X_H}\\omega = \\mathrm{d}H, \\qquad F = \\mathrm{d}A + A \\wedge A',
    keyEquations: [
      { label: '哈密顿流保辛与刘维尔定理', latex: '\\mathcal{L}_{X_H}\\omega = 0 \\implies \\mathcal{L}_{X_H}(\\omega^n) = 0' },
      { label: '泊松括号与守恒律', latex: '\\{f, g\\} = \\omega(X_f, X_g) = \\sum_i\\left(\\frac{\\partial f}{\\partial q^i}\\frac{\\partial g}{\\partial p_i} - \\frac{\\partial f}{\\partial p_i}\\frac{\\partial g}{\\partial q^i}\\right)' },
      { label: '主纤维丛杨-米尔斯曲率', latex: 'D_A F = \\mathrm{d}F + [A, F] = 0 \\quad (\\text{比安基恒等式})' }
    ],
    intuition: '黎曼几何靠对称度规 $g$ 测量「长度与角度」，而经典力学相空间（位置 $q$ 与动量 $p$ 构成的偶数维流形）由反对称闭 2-形式 $\\omega$ 主导，它测量的不是长度，而是「有向相空间面积」——这就是辛几何！当你把一团粒子放进哈密顿系统中演化，它可以像拉面一样被拉成细丝，但总面积（及更高阶辛容量）绝对守恒，这正是为何辛积分算法模拟太阳系亿年轨道都不会出现能量漂移。再进一步，把内部对称群像一根根光纤插在时空流形每一点上就成了「纤维丛」：电磁势 $A$ 就是纤维丛联络，电磁场 $F$ 正是它的几何曲率！',
    theoremSkeleton: [
      {
        name: '达布定理（Darboux Theorem）',
        statement: '任意 $2n$ 维辛流形 $(M, \\omega)$ 在每一点邻域内总存在局部坐标 $(q^1,\\dots,q^n, p_1,\\dots,p_n)$ 使 $\\omega = \\sum \\mathrm{d}q^i \\wedge \\mathrm{d}p_i$，即辛几何无局部曲率不变量。',
        proofIdea: '采用 Moser 路径技巧：将 $\\omega$ 与标准辛形式 $\\omega_0$ 线性插值为 $\\omega_t$，由庞加莱引理找局部 1-形式使 $\\mathrm{d}\\alpha = \\omega_0 - \\omega$，解时变向量场流 $\\psi_t$ 即把 $\\omega$ 拉回为标准型。'
      },
      {
        name: '刘维尔定理与格罗莫夫非挤压定理',
        statement: '哈密顿流严格保持辛形式 $\\omega$ 与相空间体积 $\\omega^n$；更深刻地，半径为 $R$ 的辛球无法经辛嵌入塞入半径 $r < R$ 的辛圆柱中。',
        proofIdea: '由嘉当魔术公式 $\\mathcal{L}_{X_H}\\omega = \\mathrm{d}(\\iota_{X_H}\\omega) + \\iota_{X_H}\\mathrm{d}\\omega = \\mathrm{d}^2 H + 0 = 0$ 立证保辛与保体积；非挤压定理则由格罗莫夫伪全纯曲线拓扑不变量确立。'
      },
      {
        name: '规范不变性与主丛联络曲率公式',
        statement: '主 $G$-丛上的联络 1-形式 $A$ 在局部规范变换 $g(x)$ 下按 $A\' = g^{-1}Ag + g^{-1}\\mathrm{d}g$ 变换，而曲率 2-形式 $F = \\mathrm{d}A + A\\wedge A$ 严格协变为 $F\' = g^{-1}Fg$。',
        proofIdea: '将局部规范变换代入外微分 $\\mathrm{d}A\'$ 与外积 $A\'\\wedge A\'$，利用 $\\mathrm{d}(g^{-1}) = -g^{-1}(\\mathrm{d}g)g^{-1}$ 精确抵消所有非齐次导数项，凸显物理可观测量对规范选取的无关性。'
      }
    ],
    prerequisites: ['geo-riemann', 'opt-variational', 'alg-tensor'],
    nextTopics: ['geo-tda', 'dyn-nonlinear-pde'],
    milestoneIds: ['his-riemann', 'his-noether', 'his-grothendieck-category'],
    caseIds: ['case-riemann-gps', 'case-ot-gen'],
    labId: 'symplectic_phase',
    researchPrompt: '请从相空间保辛结构与修正哈密顿量（后向误差分析）的角度，解释为何速度 Verlet / 辛欧拉算法在分子动力学与天体长时程仿真中远胜高阶非辛 Runge-Kutta（RK4），并探讨哈密顿神经网络（HNN）的设计哲学。',
    mapPos: { x: 905, y: 340 }
  },

  // ==================== 5. DYNAMICS (NEW: 2) ====================
  {
    id: 'dyn-transform',
    pillarId: 'dynamics',
    level: 1,
    code: 'DYN-01',
    title: '差分方程、拉普拉斯/Z 变换与传递函数',
    subtitle: 'Difference Equations, Laplace / Z-Transforms & Transfer Functions',
    tagline: '把难缠的微积分与时域卷积翻译成复平面极零点代数，一眼看穿系统稳定与共振',
    formulaLatex: '\\mathcal{L}\\{f\\}(s) = \\int_0^{\\infty} f(t)e^{-st}\\,\\mathrm{d}t, \\qquad \\mathcal{Z}\\{x\\}(z) = \\sum_{n=0}^{\\infty} x[n]z^{-n}, \\qquad H(s) = \\frac{Y(s)}{U(s)}',
    keyEquations: [
      { label: '微分/移位算子代数化', latex: '\\mathcal{L}\\{f\'(t)\\} = sF(s) - f(0^-), \\qquad \\mathcal{Z}\\{x[n-1]\\} = z^{-1}X(z)' },
      { label: '卷积定理 (时域卷积 ↔ 复频域乘积)', latex: '\\mathcal{L}\\{(h * u)(t)\\} = H(s)U(s), \\qquad \\mathcal{Z}\\{(h * u)[n]\\} = H(z)U(z)' },
      { label: '双线性连续-离散稳定映射', latex: '\\operatorname{Re}(s) < 0 \\;\\xleftrightarrow{\\; z = e^{sT} \\;}\\; |z| < 1' }
    ],
    intuition: '直接在时间轴上求解高阶微分或差分方程，就像在泥潭里拖着带初始条件的卷积积分前行。拉普拉斯变换与离散版的 Z 变换发明了一台「复频域翻译机」：求导瞬间变成乘以 $s$，延迟一步变成乘以 $z^{-1}$，复杂的输入-输出卷积化作小学乘法 $Y=HU$！更绝妙的是，系统会不会发散失控、振荡多快、衰减多稳，全都明明白白刻在传递函数分母的「极点」位置上——连续系统只要极点全落在左半复平面、离散系统只要全落在单位圆内，系统就稳如泰山。',
    theoremSkeleton: [
      {
        name: '拉普拉斯与 Z 变换卷积定理',
        statement: '线性时不变（LTI）因果系统的零状态输出等于输入与脉冲响应的卷积，经拉普拉斯（或 Z）变换后精确化为频域代数乘积 $Y = H \\cdot U$。',
        proofIdea: '将卷积积分 $\\int_0^\\infty \\left(\\int_0^t h(t-\\tau)u(\\tau)\\,\\mathrm{d}\\tau\\right)e^{-st}\\,\\mathrm{d}t$ 交换积分次序并令 $\\sigma = t-\\tau$，二重积分立即分离为 $H(s)$ 与 $U(s)$ 的乘积。'
      },
      {
        name: 'BIBO 稳定性与复平面极点判据',
        statement: '有理因果传递函数 $H(s)$（或 $H(z)$）有界输入有界输出（BIBO）稳定，当且仅当全部极点严格位于开左半平面 $\\operatorname{Re}(p_i) < 0$（或开单位圆 $|p_i| < 1$）。',
        proofIdea: 'BIBO 稳定等价于脉冲响应绝对可积 $\\int_0^\\infty |h(t)|\\,\\mathrm{d}t < \\infty$（或 $\\sum |h[n]| < \\infty$）；经部分分式展开，$h(t)$ 为 $t^k e^{p_i t}$ 线性组合，其绝对可积当且仅当各极点实部严格为负。'
      },
      {
        name: '终值定理与劳斯-赫尔维茨代数判据',
        statement: '若 $sF(s)$ 的全部极点位于开左半平面，则稳态极限 $\\lim_{t\\to\\infty} f(t) = \\lim_{s\\to 0} sF(s)$；且无需显式求根即可由特征多项式系数构成的劳斯表首列符号判断稳定性。',
        proofIdea: '对微分性质 $\\int_0^\\infty f\'(t)e^{-st}\\,\\mathrm{d}t = sF(s)-f(0^-)$ 令 $s\\to 0^+$ 得终值定理；劳斯表则等价于沿虚轴应用柯西幅角原理统计右半平面零点数。'
      }
    ],
    prerequisites: ['ana-calculus', 'alg-linalg'],
    nextTopics: ['dyn-ode', 'dyn-fourier', 'opt-variational'],
    milestoneIds: ['his-euler', 'his-fourier', 'his-kalman-fft'],
    caseIds: ['case-kalman-apollo', 'case-fft-5g'],
    labId: 'laplace_z_control',
    researchPrompt: '请结合无人机姿态 PID 闭环控制与数字音频 IIR 滤波器设计，说明如何通过配置传递函数极零点平衡「超调量、调节时间与抗高频噪声能力」，并分析采样周期 $T$ 过大时离散化如何把稳定连续极点甩出单位圆。',
    mapPos: { x: 175, y: 430 }
  },
  {
    id: 'dyn-nonlinear-pde',
    pillarId: 'dynamics',
    level: 4,
    code: 'DYN-06',
    title: '非线性 PDE、激波、孤立子与图灵斑图',
    subtitle: 'Nonlinear PDEs, Shock Waves, Solitons & Turing Pattern Formation',
    tagline: '当线性叠加律彻底失效：见证波峰陡峭断裂、孤立波穿行不散与生命斑图自发破缺',
    formulaLatex: 'u_t + u u_x = \\nu u_{xx}, \\qquad u_t + 6 u u_x + u_{xxx} = 0, \\qquad \\mathbf{u}_t = D\\nabla^2\\mathbf{u} + \\mathbf{R}(\\mathbf{u})',
    keyEquations: [
      { label: 'Rankine-Hugoniot 激波波速公式', latex: 's = \\frac{f(u_R) - f(u_L)}{u_R - u_L} \\quad (u_t + f(u)_x = 0)' },
      { label: 'KdV 单孤立子精确解析解', latex: 'u(x,t) = \\frac{c}{2}\\operatorname{sech}^2\\!\\left(\\frac{\\sqrt{c}}{2}(x - ct - x_0)\\right)' },
      { label: '图灵扩散失稳临界条件', latex: '\\mathrm{tr}(J) < 0,\\; \\det(J) > 0,\\; D_v f_u + D_u g_v > 2\\sqrt{D_u D_v \\det(J)}' }
    ],
    intuition: '线性世界里两个波相遇只是互相穿过、简单相加；一旦进入非线性偏微分方程的狂野领域，波幅越高跑得越快，后浪疯狂追上前浪，光滑波形在有限时间内「折断」成陡峭激波（就像高速公路车流骤停与超音速音爆）！神奇的是，在 KdV 方程里非线性陡化与三阶色散恰好达成绝妙休战，催生出永不变形、相撞后还能完好穿过的「孤立子」；而在生物化学反应-扩散方程中，本来起抹平作用的扩散一旦快慢失衡，竟能从死寂均匀态里自发雕琢出猎豹斑点与斑马条纹！',
    theoremSkeleton: [
      {
        name: '特征线交叉与激波弱解熵条件',
        statement: '对无粘伯格斯方程 $u_t + u u_x = 0$，若初值存在 $u_0\'(x) < 0$，则经典光滑解在有限时间 $t^* = -1/\\min u_0\'(x)$ 内发生梯度爆破形成激波；物理唯一弱解须满足 Lax 熵条件 $u_L > s > u_R$。',
        proofIdea: '沿特征线 $\\mathrm{d}x/\\mathrm{d}t = u$ 解保持常数，斜率差导致特征线相交产生多值崩溃；通过积分守恒律推导间断跃变 Rankine-Hugoniot 速度 $s$，并由粘性消失极限 $\\nu\\to 0^+$ 排除非物理稀疏激波。'
      },
      {
        name: 'KdV 方程孤立子平衡与无穷守恒律',
        statement: 'Korteweg-de Vries 方程 $u_t + 6uu_x + u_{xxx} = 0$ 存在行波孤立子解，且具有无穷多独立守恒量并可通过逆散射变换完全可积。',
        proofIdea: '代入行波变量 $\\xi = x - ct$ 将 PDE 化为三阶 ODE，积分两次得势阱能量方程 $(u\')^2 = u^2(c - 2u)$，解出双曲正割平方解，可见波速 $c$ 严格正比于振幅。'
      },
      {
        name: '图灵反应-扩散线性稳定性分岔定理',
        statement: '双组分反应-扩散系统在均匀稳态满足无扩散稳定（$\\mathrm{tr}(J)<0, \\det(J)>0$）时，若扩散比 $D_v/D_u$ 超过临界阈值，则存在非零空间波数段 $k\\in(k_1,k_2)$ 使线性增长率 $\\operatorname{Re}\\lambda(k^2) > 0$。',
        proofIdea: '将扰动按拉普拉斯特征模 $e^{\\lambda t + i\\mathbf{k}\\cdot\\mathbf{x}}$ 展开，得到含波数矩阵 $J - k^2 D$；其迹始终为负但行列式 $h(k^2) = D_u D_v k^4 - (D_v f_u + D_u g_v)k^2 + \\det(J)$ 在判别式为正时跌破零点。'
      }
    ],
    prerequisites: ['dyn-pde', 'dyn-chaos', 'ana-series', 'geo-symplectic'],
    nextTopics: ['opt-fem'],
    milestoneIds: ['his-fourier', 'his-godel-turing', 'his-newton-leibniz'],
    caseIds: ['case-turing-morphogenesis', 'case-fem-aircraft'],
    labId: 'nonlinear_pde',
    researchPrompt: '请剖析非线性项 $u u_x$ 与耗散项 $\\nu u_{xx}$（Burgers 激波）、色散项 $u_{xxx}$（KdV 孤立子）以及双扩散反应项（Gray-Scott 图灵斑图）三种竞争平衡的普适物理机制，并讨论迎风格式与谱方法在数值求解激波时的吉布斯振荡对策。',
    mapPos: { x: 1085, y: 430 }
  },

  // ==================== 6. PROBABILITY (NEW: 2) ====================
  {
    id: 'prb-inference',
    pillarId: 'probability',
    level: 2,
    code: 'PRB-03',
    title: '数理统计、回归推断与蒙特卡洛 MCMC',
    subtitle: 'Mathematical Statistics, Regression Inference & Monte Carlo MCMC',
    tagline: '从有限含噪样本反推未知参数极限，用马尔可夫链随机游走攻克高维贝叶斯后验积分',
    formulaLatex: '\\hat{\\theta}_{\\mathrm{MLE}} = \\arg\\max_\\theta \\sum_{i=1}^n \\log p(x_i\\mid\\theta), \\qquad \\mathrm{Var}(\\hat{\\theta}) \\ge \\frac{1}{I(\\theta)}',
    keyEquations: [
      { label: '克拉美-罗信息下界 (CRLB)', latex: '\\mathrm{Var}(\\hat{\\theta}) \\ge \\frac{1}{n\\, I(\\theta)}, \\qquad I(\\theta) = -\\mathbb{E}\\!\\left[\\frac{\\partial^2 \\log p(X\\mid\\theta)}{\\partial\\theta^2}\\right]' },
      { label: '广义线性回归与岭正则闭式解', latex: '\\hat{\\boldsymbol{\\beta}}_{\\mathrm{Ridge}} = (X^\\top X + \\lambda I)^{-1} X^\\top \\mathbf{y}' },
      { label: 'Metropolis-Hastings 细致平衡准则', latex: '\\pi(x)q(x\'\\mid x)\\alpha(x\\to x\') = \\pi(x\')q(x\\mid x\')\\alpha(x\'\\to x)' }
    ],
    intuition: '概率论是「已知硬币偏心程度，预测抛 100 次的结果」，数理统计则完全反过来——「只看到 100 次含噪观测，如何最精准地反推未知规律并给出置信区间」？极大似然估计（MLE）帮我们找到让已发生数据最合情理的参数，而 Fisher 信息划出了任何无偏估计都绝不可能突破的精度天花板（克拉美-罗下界）。可一旦进入高维贝叶斯推断，后验分布的分母积分维度高达成百上千，直接算根本不可能；MCMC 算法天才地派出一位带「接收-拒绝准则」的随机游走探险家，无需知道分母归一化常数，走久了脚印密度就自动严丝合缝地拼出真实后验分布！',
    theoremSkeleton: [
      {
        name: '克拉美-罗不等式与充分统计量（Rao-Blackwell）',
        statement: '任意无偏估计量的方差不小于 Fisher 信息量的倒数 $I(\\theta)^{-1}$；若对任一无偏估计量关于充分统计量 $T(X)$ 取条件期望，则均方误差严格不增。',
        proofIdea: '对无偏性恒等式 $\\int \\hat{\\theta} p_\\theta = \\theta$ 两端求导并应用柯西-施瓦茨不等式即得 CRLB；Rao-Blackwell 则直接由全方差分解公式 $\\mathrm{Var}(\\hat{\\theta}) = \\mathrm{Var}(\\mathbb{E}[\\hat{\\theta}\\mid T]) + \\mathbb{E}[\\mathrm{Var}(\\hat{\\theta}\\mid T)]$ 证出。'
      },
      {
        name: '高斯-马尔可夫最优线性无偏定理（BLUE）',
        statement: '在线性回归 $\\mathbf{y} = X\\boldsymbol{\\beta} + \\boldsymbol{\\varepsilon}$ 满足零均值、同方差且不相关误差假设下，普通最小二乘估计 $\\hat{\\boldsymbol{\\beta}}_{\\mathrm{OLS}}$ 在所有线性无偏估计中具有最小协方差矩阵。',
        proofIdea: '任取线性无偏估计 $\\tilde{\\boldsymbol{\\beta}} = ((X^\\top X)^{-1}X^\\top + D)\\mathbf{y}$，由无偏性得 $DX = 0$，展开方差即见 $\\mathrm{Cov}(\\tilde{\\boldsymbol{\\beta}}) = \\mathrm{Cov}(\\hat{\\boldsymbol{\\beta}}_{\\mathrm{OLS}}) + \\sigma^2 DD^\\top \\succeq \\mathrm{Cov}(\\hat{\\boldsymbol{\\beta}}_{\\mathrm{OLS}})$。'
      },
      {
        name: 'Metropolis-Hastings 细致平衡与遍历收敛定理',
        statement: '取接受率 $\\alpha(x\\to x\') = \\min\\!\\left(1, \\frac{\\tilde{\\pi}(x\')q(x\\mid x\')}{\\tilde{\\pi}(x)q(x\'\\mid x)}\\right)$，则目标分布 $\\pi \\propto \\tilde{\\pi}$ 必为该不可约非周期马尔可夫链的唯一平稳分布。',
        proofIdea: '直接验证 $\\pi(x)q(x\'\\mid x)\\alpha(x\\to x\')$ 关于 $(x,x\')$ 完全对称（归一化常数 $Z$ 在比值中消去），对 $x$ 积分即得 $\\int \\pi(x)P(x,x\')\\,\\mathrm{d}x = \\pi(x\')$，再由遍历定理保证样本均值几乎必然收敛于真实期望。'
      }
    ],
    prerequisites: ['prb-bayes', 'prb-clt', 'alg-matrix'],
    nextTopics: ['prb-stochastic', 'prb-causal', 'opt-sgd'],
    milestoneIds: ['his-pascal-bayes', 'his-gauss', 'his-montecarlo-simplex'],
    caseIds: ['case-causal-policy', 'case-kalman-apollo'],
    labId: 'mcmc_inference',
    researchPrompt: '请对比频率派岭回归（L2 正则）与贝叶斯高斯先验 MAP 估计的数学等价性，并说明当目标后验呈高维狭窄弯曲峡谷分布时，哈密顿蒙特卡洛（HMC / NUTS）如何利用梯度动量克服传统随机游走 Metropolis 的缓慢混合困境。',
    mapPos: { x: 545, y: 520 }
  },
  {
    id: 'prb-causal',
    pillarId: 'probability',
    level: 4,
    code: 'PRB-06',
    title: '因果推断、do-演算与统计学习泛化理论',
    subtitle: 'Causal Inference, do-Calculus & Statistical Learning Generalization',
    tagline: '跃升因果之梯剥离混杂伪相关，用 VC 维与 Rademacher 复杂度锚定机器学习泛化边界',
    formulaLatex: 'P(Y\\mid do(X=x)) = \\sum_z P(Y\\mid X=x, Z=z)P(Z=z), \\qquad R(h) \\le \\hat{R}_n(h) + 2\\mathfrak{R}_n(\\mathcal{H}) + \\sqrt{\\frac{\\ln(1/\\delta)}{2n}}',
    keyEquations: [
      { label: 'Pearl 后门调整与逆概率加权', latex: '\\mathbb{E}[Y\\mid do(X=x)] = \\mathbb{E}\\!\\left[\\frac{\\mathbb{I}(X=x)\\,Y}{P(X=x\\mid Z)}\\right]' },
      { label: 'VC 维 PAC 泛化上界', latex: 'R(h) \\le \\hat{R}_n(h) + \\sqrt{\\frac{8 d_{\\mathrm{VC}}\\ln(2en/d_{\\mathrm{VC}}) + 8\\ln(4/\\delta)}{n}}' },
      { label: '因果反事实三步法 (SCM)', latex: '\\text{溯因 } P(u\\mid e) \\;\\longrightarrow\\; \\text{干预 } M_x \\;\\longrightarrow\\; \\text{预测 } Y_x(u)' }
    ],
    intuition: '冰淇淋销量和溺水人数高度正相关，但这绝不意味着禁止卖冰淇淋就能挽救生命——背后是「夏季高温」这个混杂变量在同时推动两者！传统统计和深度学习只停留在因果之梯最底层的「关联预测」：一旦环境分布变化或我们采取主动干预，依赖伪相关的模型立刻崩溃。Pearl 因果图用有向无环图上的「剪边手术」把被动观察 $P(Y\\mid X)$ 升级为主动干预 $P(Y\\mid do(X))$；与此同时，统计学习理论用 VC 维与 Rademacher 复杂度精准量化「假设空间拟合随机噪声的能力」，为有限样本泛化误差套上严格概率锁链。',
    theoremSkeleton: [
      {
        name: 'Pearl 后门调整识别定理',
        statement: '在结构因果图 $G$ 中，若变量集 $Z$ 不含 $X$ 的后代且阻断了 $X$ 与 $Y$ 之间的全部后门路径（含 $X \\leftarrow \\cdots$ 的路径），则干预分布可非参数识别为 $P(y\\mid do(x)) = \\sum_z P(y\\mid x,z)P(z)$。',
        proofIdea: '在剪断 $X$ 入边的干预图 $G_{\\bar{X}}$ 中，$Z$ 分布不变且 $Y$ 在给定 $(X,Z)$ 时条件分布不变；由截断因子分解式对 $z$ 边缘化，利用 $d$-分离消去干预记号。'
      },
      {
        name: 'Sauer-Shelah 引理与 VC 维一致收敛定理',
        statement: '若二分类假设类 $\\mathcal{H}$ 的 VC 维为 $d < \\infty$，则其在 $n$ 个样本上最多打散出 $\\Pi_{\\mathcal{H}}(n) \\le \\sum_{i=0}^d \\binom{n}{i} \\le (en/d)^d$ 种标签组合，从而经验风险以 $O(\\sqrt{d\\log n / n})$ 一致收敛于真实风险。',
        proofIdea: '对样本数 $n$ 施数学归纳法证出多项式增长函数上界，再结合对称化双样本技巧与 Hoeffding 联合界，用有限有效假设数替代无穷集完成一致收敛证明。'
      },
      {
        name: 'Rademacher 复杂度泛化界定理',
        statement: '对有界损失函数类，真实期望风险与经验风险之差以至少 $1-\\delta$ 概率被两倍经验 Rademacher 复杂度加 $O(\\sqrt{\\log(1/\\delta)/n})$ 所控制。',
        proofIdea: '先用 McDiarmid 有界差分不等式证明上确界偏差高度集中在期望附近，再引入独立对称随机符号 $\\sigma_i \\in \\{\\pm 1\\}$ 执行对称化，将幽灵样本上界转为拟合纯噪声的相关度。'
      }
    ],
    prerequisites: ['prb-inference', 'prb-info', 'dsc-graph'],
    nextTopics: [],
    milestoneIds: ['his-pearl-shor', 'his-pascal-bayes', 'his-shannon'],
    caseIds: ['case-causal-policy', 'case-sir-epidemic'],
    labId: 'causal_dag',
    researchPrompt: '请结合「碰撞偏倚（Berkson 医院样本悖论）」与「现代过参数化深度神经网络的双下降（Double Descent）现象」，探讨为何经典 VC 维上界在深度学习中过于宽松，以及因果不变表征如何提升大模型在分布外（OOD）场景的鲁棒性。',
    mapPos: { x: 1095, y: 520 }
  },

  // ==================== 7. DISCRETE (NEW: 2) ====================
  {
    id: 'dsc-algo',
    pillarId: 'discrete',
    level: 2,
    code: 'DSC-03',
    title: '动态规划、拟阵贪心与随机化算法数学',
    subtitle: 'Dynamic Programming, Matroid Greedy Theory & Randomized Algorithms',
    tagline: '用贝尔曼最优原理拆解指数搜索，以拟阵交换公理与切尔诺夫界刻画贪心与随机的确定威力',
    formulaLatex: 'V(s) = \\max_{a} \\left[r(s,a) + \\gamma\\, V(s\')\\right], \\qquad \\mathbb{P}(X \\ge (1+\\delta)\\mu) \\le e^{-\\frac{\\delta^2\\mu}{2+\\delta}}',
    keyEquations: [
      { label: '拟阵遗传与交换公理', latex: 'A, B \\in \\mathcal{I},\\; |A| < |B| \\implies \\exists x \\in B \\setminus A:\\; A \\cup \\{x\\} \\in \\mathcal{I}' },
      { label: '主定理 (分治递归复杂度)', latex: 'T(n) = aT(n/b) + f(n) \\implies \\Theta(n^{\\log_b a}) \\;/\\; \\Theta(n^{\\log_b a}\\log n) \\;/\\; \\Theta(f(n))' },
      { label: '概率法与随机快排期望界', latex: '\\mathbb{E}[C_n] = 2(n+1)H_n - 4n \\approx 2n\\ln n' }
    ],
    intuition: '面对 $2^n$ 种组合决策，暴力穷举注定撞墙，而算法数学提供了三把绝世解剖刀：当问题存在重叠子问题与无后效性时，动态规划用「贝尔曼最优方程」把指数决策树折叠成多项式表格；当每一步只看眼前局部最优竟能直达全局最优时，背后往往藏着「拟阵（Matroid）」的交换对称性（最小生成树 Kruskal 与线性无关基同出一源）；而当确定性最坏输入难以防范时，主动抛一枚硬币引入随机性（随机快排、布隆过滤器、哈希素性测试），反而能借切尔诺夫指数集中界把灾难概率压到比宇宙射线击中芯片还低！',
    theoremSkeleton: [
      {
        name: '贝尔曼最优性原理与 DAG 最短路等价性',
        statement: '若多阶段决策问题满足最优子结构且状态转移图无正环（DAG），则全局最优策略的任意后缀子策略必为对应子问题的最优解，且可按拓扑序递推求解。',
        proofIdea: '用剪切-粘贴反证法：若存在更优子策略，替换原方案对应片段将严格改进全局目标值，与全局最优性矛盾；记忆化或自底向上填表保证每个状态仅计算一次。'
      },
      {
        name: 'Rado-Edmonds 拟阵贪心充要定理',
        statement: '设 $\\mathcal{F}$ 为集合 $E$ 上非空遗传子集族，则对任意正权重函数 $w: E \\to \\mathbb{R}_+$，贪心算法总能输出最大权独立集，当且仅当 $(E, \\mathcal{F})$ 构成一个拟阵。',
        proofIdea: '充分性：若贪心解 $A$ 逊于最优解 $B$，利用拟阵交换公理反复从 $B$ 向 $A$ 补入更高权元素导出与贪心选取顺序的矛盾；必要性：若交换公理对某对 $A,B$ 失效，构造三值权重函数立即令贪心落败。'
      },
      {
        name: '乘法切尔诺夫浓度界（Chernoff Bound）',
        statement: '设 $X = \\sum_{i=1}^n X_i$ 为独立伯努利随机变量之和且 $\\mu = \\mathbb{E}[X]$，则对任意 $\\delta > 0$，上尾偏离概率呈指数衰减 $\\mathbb{P}(X \\ge (1+\\delta)\\mu) \\le \\left(\\frac{e^\\delta}{(1+\\delta)^{1+\\delta}}\\right)^\\mu$。',
        proofIdea: '对非负变量 $e^{tX}$ 应用马尔可夫不等式，借助独立性把矩母函数拆为乘积 $\\prod(1 + p_i(e^t-1)) \\le \\exp(\\mu(e^t-1))$，对参数 $t = \\ln(1+\\delta)$ 求导最小化即得紧凑指数界。'
      }
    ],
    prerequisites: ['dsc-graph', 'dsc-comb', 'prb-bayes'],
    nextTopics: ['dsc-complexity', 'dsc-game', 'opt-convex'],
    milestoneIds: ['his-alkhwarizmi', 'his-montecarlo-simplex', 'his-godel-turing'],
    caseIds: ['case-simplex-logistics', 'case-pagerank'],
    labId: 'algo_dp_matroid',
    researchPrompt: '请从拟阵理论的统一视角解释为何 Kruskal 最小生成树（图拟阵）与线性代数最大权基选取（线性拟阵）都能用完全相同的贪心算法求得精确全局最优，而 0-1 背包问题却破坏了拟阵交换公理只能转用动态规划或 FPTAS 近似算法。',
    mapPos: { x: 535, y: 610 }
  },
  {
    id: 'dsc-quantum',
    pillarId: 'discrete',
    level: 4,
    code: 'DSC-06',
    title: '代数编码、高维格密码与量子计算数学',
    subtitle: 'Algebraic Coding, Lattice Cryptography & Quantum Computing Mathematics',
    tagline: '在有限域汉明空间筑起纠错防线，于复希尔伯特酉演化与高维格几何间展开后量子攻防',
    formulaLatex: '|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle,\\quad |\\alpha|^2+|\\beta|^2=1, \\qquad \\mathbf{b} = A\\mathbf{s} + \\mathbf{e} \\pmod{q}',
    keyEquations: [
      { label: '线性码校验与辛格尔顿界', latex: 'H\\mathbf{c}^\\top = \\mathbf{0}, \\qquad d_{\\min} \\le n - k + 1 \\quad (\\text{Reed-Solomon 码取等})' },
      { label: '量子傅里叶变换酉算子', latex: '\\mathrm{QFT}|x\\rangle = \\frac{1}{\\sqrt{N}}\\sum_{y=0}^{N-1} e^{2\\pi i x y / N}|y\\rangle' },
      { label: '闵可夫斯基格最短向量上界', latex: '\\lambda_1(\\mathcal{L}) \\le \\sqrt{n}\\,(\\det\\mathcal{L})^{1/n}, \\qquad \\|\\mathbf{b}_1\\| \\le 2^{(n-1)/2}\\lambda_1(\\mathcal{L}) \\;(\\text{LLL})' }
    ],
    intuition: '数字世界的三重硬核护盾同根同源：在有限域里，线性纠错码把合法信息拉开足够远的汉明距离，即便噪声翻错若干比特也能靠伴随式 $H\\mathbf{r}$ 精准拉回原点；而量子计算跳进复数希尔伯特空间，不再用非负概率相加，而是用复数概率幅让错误答案相消干涉、让正确答案（如模幂周期或目标态）相干放大——Shor 算法借此击穿 RSA；于是密码学反手升维至数百维离散格 $\\mathcal{L}$，给线性方程加上微不可察的噪声 $\\mathbf{e}$（LWE），让经典消元与量子傅里叶双双迷失在高维几何迷宫中！',
    theoremSkeleton: [
      {
        name: '线性码最小距离与纠错能力定理',
        statement: '有限域上线性分组码 $[n,k,d]$ 的最小汉明距离 $d$ 等于非零码字的最小汉明重量，亦等于校验矩阵 $H$ 线性相关列的最少列数；其可精确纠正多达 $t = \\lfloor (d-1)/2 \\rfloor$ 个错误。',
        proofIdea: '线性性保证 $d(\\mathbf{c}_1, \\mathbf{c}_2) = w(\\mathbf{c}_1 - \\mathbf{c}_2)$；以各码字为中心、半径 $t$ 的汉明球彼此互不相交，故任何不超过 $t$ 比特翻转均有唯一最近码字译码。'
      },
      {
        name: 'Shor 周期发现与量子相位估计定理',
        statement: '对模 $N$ 阶为 $r$ 的周期函数 $f(x) = a^x \\bmod N$，制备叠加态并施加量子傅里叶变换后，以高概率测得接近 $kQ/r$ 的整数，再借连分数展开在 $O((\\log N)^3)$ 门内恢复周期 $r$。',
        proofIdea: '测得第二个寄存器塌缩为等距周期叠加态 $\\sum_j |x_0 + jr\\rangle$，经 QFT 后等比级数干涉在频率 $y \\approx kQ/r$ 处形成尖锐主峰；当 $r$ 为偶数且 $a^{r/2} \\not\\equiv -1 \\pmod{N}$ 时，$\\gcd(a^{r/2}\\pm 1, N)$ 即分解出非平凡因子。'
      },
      {
        name: '闵可夫斯基凸体定理与 Regev 格密码规约',
        statement: '任意 $n$ 维满秩格 $\\mathcal{L}$ 必含非零向量满足 $\\|\\mathbf{v}\\|_2 \\le \\sqrt{n}(\\det\\mathcal{L})^{1/n}$；Regev 证明求解平均情况容错学习（LWE）问题至少与量子求解最坏情况高维格近似最短向量难题（GapSVP）一样困难。',
        proofIdea: '对原点对称凸体体积大于 $2^n\\det\\mathcal{L}$ 时，由鸽巢原理的连续推广必存在两点差落入格中证出闵可夫斯基界；Regev 通过迭代量子离散高斯采样将 LWE 谕示机转化为格短基生成算法。'
      }
    ],
    prerequisites: ['fnd-primes', 'alg-galois', 'alg-geometry', 'dsc-complexity', 'ana-functional'],
    nextTopics: [],
    milestoneIds: ['his-pearl-shor', 'his-shannon', 'his-galois'],
    caseIds: ['case-quantum-lattice', 'case-rsa-ecc', 'case-shannon-polar'],
    labId: 'quantum_lattice',
    researchPrompt: '请深入比较 Grover 量子搜索（提供普适二次加速 $O(\\sqrt{N})$，对对称加密 AES 只需密钥翻倍即可抵御）与 Shor 量子周期算法（提供指数级加速，直接摧毁 RSA/ECC），并阐明为何格基约简算法 LLL 在高维下仍无法攻破 ML-KEM（Kyber）参数。',
    mapPos: { x: 1085, y: 610 }
  },

  // ==================== 8. OPTIMIZATION (NEW: 2) ====================
  {
    id: 'opt-numerical',
    pillarId: 'optimization',
    level: 1,
    code: 'OPT-01',
    title: '数值分析、浮点误差、插值与共轭梯度',
    subtitle: 'Numerical Analysis, Floating-Point Stability, Interpolation & Conjugate Gradient',
    tagline: '直面有限精度计算机的舍入陷阱，用条件数、切比雪夫节点与 Krylov 子空间驯服千万阶方程',
    formulaLatex: '\\frac{\\|\\Delta\\mathbf{x}\\|}{\\|\\mathbf{x}\\|} \\le \\kappa(A)\\frac{\\|\\Delta\\mathbf{b}\\|}{\\|\\mathbf{b}\\|}, \\qquad \\|\\mathbf{e}_k\\|_A \\le 2\\left(\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}\\right)^k \\|\\mathbf{e}_0\\|_A',
    keyEquations: [
      { label: 'IEEE-754 浮点相对误差与大数吃小数', latex: '\\mathrm{fl}(x \\circ y) = (x \\circ y)(1 + \\delta), \\qquad |\\delta| \\le \\varepsilon_{\\mathrm{mach}} \\approx 1.11\\times 10^{-16}' },
      { label: '切比雪夫节点最小化龙格振荡', latex: 'x_k = \\cos\\!\\left(\\frac{2k+1}{2n}\\pi\\right), \\qquad \\max_{[-1,1]}\\prod_{k=0}^{n-1}|x-x_k| = 2^{1-n}' },
      { label: '共轭梯度法 A-共轭方向递推', latex: '\\mathbf{p}_{k+1} = \\mathbf{r}_{k+1} + \\beta_k \\mathbf{p}_k, \\quad \\beta_k = \\frac{\\mathbf{r}_{k+1}^\\top\\mathbf{r}_{k+1}}{\\mathbf{r}_k^\\top\\mathbf{r}_k}, \\quad \\mathbf{p}_i^\\top A \\mathbf{p}_j = 0' }
    ],
    intuition: '在纸上完全等价的数学公式，搬进 64 位浮点计算机可能瞬间变成灾难：两个几乎相等的数相减会导致有效数字雪崩式蒸发，而在等距节点上做高次多项式插值更是会在区间两端剧烈甩尾爆炸（龙格现象）！数值分析教会我们用「条件数 $\\kappa(A)$」给问题本身做体检、用切比雪夫节点把插值误差均匀压平；面对百万阶稀疏对称正定线性方程组时，直接求逆的 $O(n^3)$ 算力无异于天方夜谭，而共轭梯度法（CG）巧妙地在能量内积下构造彼此 $A$-正交的搜索方向，不走任何回头路，短短几十步就能将误差压缩十几个数量级！',
    theoremSkeleton: [
      {
        name: '线性系统条件数敏感度定理',
        statement: '对可逆线性系统 $A\\mathbf{x} = \\mathbf{b}$，右端扰动 $\\Delta\\mathbf{b}$ 引起解的相对误差受矩阵条件数 $\\kappa(A) = \\|A\\|\\|A^{-1}\\|$ 严格上界控制，且该上界对特定右端项可精确取等。',
        proofIdea: '由 $A\\Delta\\mathbf{x} = \\Delta\\mathbf{b}$ 得 $\\|\\Delta\\mathbf{x}\\| \\le \\|A^{-1}\\|\\|\\Delta\\mathbf{b}\\|$，与 $\\|\\mathbf{b}\\| \\le \\|A\\|\\|\\mathbf{x}\\|$ 相乘整理即证；取 $\\mathbf{b}, \\Delta\\mathbf{b}$ 分别沿最大与最小奇异向量方向即达到紧界。'
      },
      {
        name: '切比雪夫极小极大逼近与龙格现象消解',
        statement: '在 $[-1,1]$ 上所有 $n$ 次首一多项式中，归一化切比雪夫多项式 $2^{1-n}T_n(x)$ 具有最小一致范数，因此以 $T_n$ 零点作插值节点可最小化插值余项因子 $\\prod(x-x_k)$。',
        proofIdea: '反设存在首一多项式 $p_n$ 使 $\\|p_n\\|_\\infty < 2^{1-n}$，则差值 $q = 2^{1-n}T_n - p_n$ 至多 $n-1$ 次却在 $T_n$ 的 $n+1$ 个交替极值点严格变号，必有至少 $n$ 个零点，导出矛盾。'
      },
      {
        name: '共轭梯度法 Krylov 最优性与收敛率定理',
        statement: '对对称正定矩阵 $A$，第 $k$ 步共轭梯度解 $\\mathbf{x}_k$ 是在平移 Krylov 子空间 $\\mathbf{x}_0 + \\mathcal{K}_k(A, \\mathbf{r}_0)$ 中唯一最小化 $A$-能量误差 $\\|\\mathbf{x}-\\mathbf{x}^*\\|_A$ 的向量，精确算术下至多 $n$ 步收敛，且误差按 $\\left(\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}\\right)^k$ 指数衰减。',
        proofIdea: '利用残差正交与搜索方向 $A$-共轭归纳证明能量最小性，从而转化为在特征值区间 $[\\lambda_{\\min}, \\lambda_{\\max}]$ 上求满足 $p(0)=1$ 的极小极大 $k$ 次多项式，代入平移切比雪夫多项式即得收敛速率界。'
      }
    ],
    prerequisites: ['alg-linalg', 'alg-matrix', 'ana-calculus'],
    nextTopics: ['opt-convex', 'opt-fem', 'opt-sgd'],
    milestoneIds: ['his-liuhui-qin', 'his-gauss', 'his-montecarlo-simplex', 'his-kalman-fft'],
    caseIds: ['case-slam-projective', 'case-fem-aircraft', 'case-kalman-apollo'],
    labId: 'numerical_krylov',
    researchPrompt: '请通过比较「最速下降法在狭长椭球谷底锯齿震荡（收敛率 $\\frac{\\kappa-1}{\\kappa+1}$）」与「共轭梯度法（收敛率 $\\frac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}$）」的几何轨迹，说明预处理矩阵（Preconditioner，如不完全 Cholesky / 多重网格）为何是超大规模工程 PDE 求解提速的核心杠杆。',
    mapPos: { x: 185, y: 700 }
  },
  {
    id: 'opt-sgd',
    pillarId: 'optimization',
    level: 4,
    code: 'OPT-05',
    title: '随机非凸优化、动量加速与 ADMM 分裂',
    subtitle: 'Stochastic Non-Convex Optimization, Momentum Acceleration & ADMM Splitting',
    tagline: '在亿维非凸鞍点地形中借动量与随机噪声突围，用交替方向乘子法拆分巨型结构化约束',
    formulaLatex: '\\mathbf{x}_{k+1} = \\mathbf{x}_k - \\eta_k \\tilde{\\nabla} f(\\mathbf{x}_k), \\qquad \\mathcal{L}_\\rho(x,z,u) = f(x) + g(z) + \\frac{\\rho}{2}\\|Ax+Bz-c+u\\|_2^2',
    keyEquations: [
      { label: 'Nesterov 加速动量最优率', latex: '\\mathbf{y}_k = \\mathbf{x}_k + \\beta_k(\\mathbf{x}_k - \\mathbf{x}_{k-1}), \\qquad f(\\mathbf{x}_k) - f^* = O\\!\\left(\\frac{L}{k^2}\\right)' },
      { label: 'Adam 自适应一/二阶矩更新', latex: '\\theta_{t+1} = \\theta_t - \\frac{\\eta}{\\sqrt{\\hat{v}_t}+\\epsilon}\\hat{m}_t \\quad (m_t \\text{ 动量},\\; v_t \\text{ 曲率预条件})' },
      { label: 'ADMM 三步交替分裂迭代', latex: 'x^{k+1} = \\arg\\min_x \\mathcal{L}_\\rho(x,z^k,u^k),\\; z^{k+1} = \\arg\\min_z \\mathcal{L}_\\rho(x^{k+1},z,u^k),\\; u^{k+1} = u^k + r^{k+1}' }
    ],
    intuition: '现代深度学习与大数据科学彻底改写了优化规则：目标函数不再是光滑碗状凸面，而是布满亿级参数、无数鞍点与狭长峡谷的非凸山脉，而且计算一次全量梯度贵到无法承受！随机梯度下降（SGD）每次只抽一小批样本估出带噪方向，这团噪声反而神奇地帮参数弹离尖锐局部极小与鞍点；Nesterov 动量像给滚球装上「提前看一眼前方坡度再刹车的惯性」把收敛速度从 $O(1/k)$ 拔高到一阶信息论极限 $O(1/k^2)$；而面对带复杂不可微正则项（如 $\\ell_1$、低秩、物理约束）的大规模问题，ADMM 用增广拉格朗日将耦合难题优雅拆分为多个可并行求解的极简子问题。',
    theoremSkeleton: [
      {
        name: 'Nesterov 加速一阶最优复杂度定理',
        statement: '对 $L$-光滑凸函数，传统梯度下降收敛率为 $O(L/k)$，而 Nesterov 加速梯度法达到 $O(L/k^2)$，且与一阶黑箱谕示机下界精确匹配。',
        proofIdea: '构造带权重序列的估计序列（Estimate Sequence）或连续时间二阶阻尼 ODE $\\ddot{X} + \\frac{3}{t}\\dot{X} + \\nabla f(X) = 0$ 的李雅普诺夫能量泛函，证出能量单调不增即得 $O(1/k^2)$ 速率。'
      },
      {
        name: '随机梯度下降（SGD）非凸平稳点收敛定理',
        statement: '对 $L$-光滑有下界非凸函数与有界方差无偏随机梯度 $\\mathbb{E}\\|\\tilde{g}-\\nabla f\\|^2 \\le \\sigma^2$，取步长 $\\eta_k = O(1/\\sqrt{T})$，SGD 在 $T$ 步内以 $O(1/\\sqrt{T})$ 找到期望近似平稳点 $\\min_k \\mathbb{E}\\|\\nabla f(\\mathbf{x}_k)\\|^2 \\le \\varepsilon$。',
        proofIdea: '由 $L$-光滑下降引理展开 $\\mathbb{E}[f(\\mathbf{x}_{k+1})] \\le \\mathbb{E}[f(\\mathbf{x}_k)] - \\eta_k\\|\\nabla f\\|^2 + \\frac{L\\eta_k^2}{2}(\\|\\nabla f\\|^2 + \\sigma^2)$，对 $k=0\\dots T-1$ 望远镜求和并优化 $\\eta_k$ 平衡漂移与方差项。'
      },
      {
        name: 'ADMM 增广拉格朗日全局收敛定理',
        statement: '对闭恰当凸函数 $f(x) + g(z)$ 约束于 $Ax + Bz = c$，对任意罚参数 $\\rho > 0$，ADMM 迭代生成的原始残差 $r^k \\to 0$、对偶残差 $s^k \\to 0$ 且目标值收敛于全局最优 $p^*$。',
        proofIdea: '定义二次李雅普诺夫势函数 $V^k = \\frac{1}{\\rho}\\|y^k - y^*\\|_2^2 + \\rho\\|B(z^k - z^*)\\|_2^2$，联立 $x,z$ 两步一阶最优性变分不等式证出 $V^{k+1} \\le V^k - \\rho\\|r^{k+1}\\|_2^2 - \\rho\\|B(z^{k+1}-z^k)\\|_2^2$，故残差平方和有限必然归零。'
      }
    ],
    prerequisites: ['opt-convex', 'opt-numerical', 'prb-inference'],
    nextTopics: ['opt-sparse'],
    milestoneIds: ['his-montecarlo-simplex', 'his-compressed-lean', 'his-gauss'],
    caseIds: ['case-backprop-lora', 'case-eht-sparse', 'case-ot-gen'],
    labId: 'nonconvex_admm',
    researchPrompt: '请从隐式正则化（Implicit Regularization）与平坦极小值（Flat Minima）的视角，探讨为何小批量 SGD 与带解耦权重衰减的 AdamW 在训练大语言模型时展现出截然不同的泛化行为，以及 ADMM 如何用于分布式联邦学习与压缩感知大规模重构。',
    mapPos: { x: 905, y: 700 }
  }
];

export const LEARNING_TRACKS = [
  {
    id: 'track-undergrad',
    name: '本科数理核心主干',
    icon: '🎓',
    desc: '串联现代理工科大学最具决定性的 12 门数学基石：从公理逻辑、微积分、线性代数、矩阵分解、多元分析、概率统计与图论出发，一路跃迁至常微分方程、数值分析、复变函数与实分析测度。',
    topicIds: [
      'fnd-logic',
      'ana-calculus',
      'alg-linalg',
      'alg-matrix',
      'ana-vector',
      'prb-bayes',
      'prb-clt',
      'dsc-graph',
      'dyn-ode',
      'opt-numerical',
      'ana-complex',
      'ana-measure'
    ]
  },
  {
    id: 'track-ai-data',
    name: 'AI、大模型与数据科学引擎',
    icon: '🤖',
    desc: '直击深度学习、大模型训练与高维数据推断的底层数学引擎：贯通线性代数 SVD、矩阵分解、贝叶斯、MCMC 统计、信息论与因果泛化，配合谱图、傅里叶、凸优化、非凸 SGD/ADMM、稀疏最优传输与 TDA。',
    topicIds: [
      'alg-linalg',
      'alg-matrix',
      'prb-bayes',
      'prb-inference',
      'prb-info',
      'prb-causal',
      'dsc-graph',
      'dyn-fourier',
      'opt-convex',
      'opt-sgd',
      'opt-sparse',
      'geo-tda'
    ]
  },
  {
    id: 'track-phys-eng',
    name: '物理建模、控制与工程仿真',
    icon: '🚀',
    desc: '面向航空航天、控制工程、计算物理与机器人建模的硬核数理路线：融合多元微积分、级数渐近、射影计算几何、拉普拉斯/Z 变换、PDE 与非线性孤立子/混沌、黎曼与辛几何规范场、数值线性代数、变分控制与有限元 FEM。',
    topicIds: [
      'ana-vector',
      'ana-series',
      'geo-projective',
      'dyn-transform',
      'dyn-pde',
      'dyn-chaos',
      'dyn-nonlinear-pde',
      'geo-riemann',
      'geo-symplectic',
      'opt-numerical',
      'opt-variational',
      'opt-fem'
    ]
  },
  {
    id: 'track-pure-math',
    name: '纯数学公理与高维结构跃迁',
    icon: '🏛️',
    desc: '踏上纯数学抽象统一的巅峰之旅：从公理逻辑、初等数论与 ZFC 集合出发，横跨群论、伽罗瓦理论、代数几何、实分析测度、泛函希尔伯特空间、点集拓扑、张量李群、范畴论米田引理直至哥德尔不完备边界。',
    topicIds: [
      'fnd-logic',
      'fnd-number',
      'fnd-set',
      'alg-group',
      'alg-galois',
      'alg-geometry',
      'ana-measure',
      'ana-functional',
      'geo-topology',
      'alg-tensor',
      'fnd-category',
      'fnd-godel'
    ]
  }
];

export const V3_TOPIC_PATCHES = {
  // ==================== Row 1 (y=70, foundations) ====================
  'fnd-logic': {
    code: 'FND-01',
    mapPos: { x: 175, y: 70 },
    addNextTopics: ['fnd-set']
  },
  'fnd-number': {
    code: 'FND-02',
    mapPos: { x: 355, y: 70 },
    addNextTopics: ['fnd-set'],
    addMilestoneIds: ['his-liuhui-qin']
  },
  'fnd-primes': {
    code: 'FND-04',
    mapPos: { x: 715, y: 70 },
    addNextTopics: ['dsc-quantum'],
    addMilestoneIds: ['his-pearl-shor'],
    addCaseIds: ['case-quantum-lattice']
  },
  'fnd-godel': {
    code: 'FND-06',
    mapPos: { x: 1085, y: 70 },
    addPrerequisites: ['fnd-set', 'fnd-category']
  },

  // ==================== Row 2 (y=160, algebra) ====================
  'alg-linalg': {
    code: 'ALG-01',
    mapPos: { x: 185, y: 160 },
    addNextTopics: ['alg-matrix', 'geo-projective', 'dyn-transform', 'opt-numerical'],
    addCaseIds: ['case-quantum-lattice']
  },
  'alg-group': {
    code: 'ALG-03',
    mapPos: { x: 545, y: 160 },
    addPrerequisites: ['alg-matrix'],
    addNextTopics: ['fnd-category']
  },
  'alg-galois': {
    code: 'ALG-04',
    mapPos: { x: 725, y: 160 },
    addNextTopics: ['alg-geometry', 'dsc-quantum']
  },
  'alg-tensor': {
    code: 'ALG-06',
    mapPos: { x: 1095, y: 160 },
    addPrerequisites: ['alg-matrix', 'alg-geometry'],
    addNextTopics: ['geo-symplectic'],
    addCaseIds: ['case-slam-projective']
  },

  // ==================== Row 3 (y=250, analysis) ====================
  'ana-calculus': {
    code: 'ANA-01',
    mapPos: { x: 175, y: 250 },
    addNextTopics: ['ana-series', 'dyn-transform', 'opt-numerical']
  },
  'ana-vector': {
    code: 'ANA-03',
    mapPos: { x: 535, y: 250 },
    addNextTopics: ['ana-measure']
  },
  'ana-complex': {
    code: 'ANA-05',
    mapPos: { x: 895, y: 250 },
    addPrerequisites: ['ana-series']
  },
  'ana-functional': {
    code: 'ANA-06',
    mapPos: { x: 1085, y: 250 },
    addPrerequisites: ['ana-measure'],
    addNextTopics: ['dsc-quantum'],
    addMilestoneIds: ['his-lebesgue-kolmogorov']
  },

  // ==================== Row 4 (y=340, geometry) ====================
  'geo-noneuclid': {
    code: 'GEO-01',
    mapPos: { x: 185, y: 340 },
    addNextTopics: ['geo-projective']
  },
  'geo-topology': {
    code: 'GEO-03',
    mapPos: { x: 545, y: 340 },
    addPrerequisites: ['fnd-set', 'geo-projective'],
    addMilestoneIds: ['his-grothendieck-category']
  },
  'geo-riemann': {
    code: 'GEO-04',
    mapPos: { x: 725, y: 340 },
    addNextTopics: ['geo-symplectic']
  },
  'geo-tda': {
    code: 'GEO-06',
    mapPos: { x: 1095, y: 340 },
    addPrerequisites: ['fnd-category', 'geo-projective', 'geo-symplectic']
  },

  // ==================== Row 5 (y=430, dynamics) ====================
  'dyn-ode': {
    code: 'DYN-02',
    mapPos: { x: 355, y: 430 },
    addPrerequisites: ['dyn-transform', 'alg-matrix'],
    addCaseIds: ['case-turing-morphogenesis']
  },
  'dyn-fourier': {
    code: 'DYN-03',
    mapPos: { x: 535, y: 430 },
    addPrerequisites: ['ana-series', 'dyn-transform']
  },
  'dyn-pde': {
    code: 'DYN-04',
    mapPos: { x: 715, y: 430 },
    addNextTopics: ['dyn-nonlinear-pde'],
    addCaseIds: ['case-turing-morphogenesis']
  },
  'dyn-chaos': {
    code: 'DYN-05',
    mapPos: { x: 895, y: 430 },
    addNextTopics: ['dyn-nonlinear-pde']
  },

  // ==================== Row 6 (y=520, probability) ====================
  'prb-bayes': {
    code: 'PRB-01',
    mapPos: { x: 185, y: 520 },
    addNextTopics: ['prb-inference', 'dsc-algo'],
    addMilestoneIds: ['his-pascal-bayes', 'his-lebesgue-kolmogorov'],
    addCaseIds: ['case-causal-policy']
  },
  'prb-clt': {
    code: 'PRB-02',
    mapPos: { x: 365, y: 520 },
    addNextTopics: ['prb-inference'],
    addMilestoneIds: ['his-pascal-bayes']
  },
  'prb-stochastic': {
    code: 'PRB-04',
    mapPos: { x: 725, y: 520 },
    addPrerequisites: ['ana-measure', 'prb-inference'],
    addMilestoneIds: ['his-lebesgue-kolmogorov']
  },
  'prb-info': {
    code: 'PRB-05',
    mapPos: { x: 905, y: 520 },
    addNextTopics: ['prb-causal']
  },

  // ==================== Row 7 (y=610, discrete) ====================
  'dsc-graph': {
    code: 'DSC-01',
    mapPos: { x: 175, y: 610 },
    addNextTopics: ['dsc-algo', 'prb-causal'],
    addCaseIds: ['case-causal-policy']
  },
  'dsc-comb': {
    code: 'DSC-02',
    mapPos: { x: 355, y: 610 },
    addNextTopics: ['dsc-algo'],
    addMilestoneIds: ['his-pascal-bayes']
  },
  'dsc-complexity': {
    code: 'DSC-04',
    mapPos: { x: 715, y: 610 },
    addPrerequisites: ['dsc-algo'],
    addNextTopics: ['dsc-quantum'],
    addMilestoneIds: ['his-pearl-shor'],
    addCaseIds: ['case-quantum-lattice']
  },
  'dsc-game': {
    code: 'DSC-05',
    mapPos: { x: 895, y: 610 },
    addPrerequisites: ['dsc-algo']
  },

  // ==================== Row 8 (y=700, optimization) ====================
  'opt-convex': {
    code: 'OPT-02',
    mapPos: { x: 365, y: 700 },
    addPrerequisites: ['opt-numerical', 'dsc-algo'],
    addNextTopics: ['opt-sgd'],
    addMilestoneIds: ['his-montecarlo-simplex']
  },
  'opt-variational': {
    code: 'OPT-03',
    mapPos: { x: 545, y: 700 },
    addPrerequisites: ['dyn-transform'],
    addNextTopics: ['geo-symplectic']
  },
  'opt-fem': {
    code: 'OPT-04',
    mapPos: { x: 725, y: 700 },
    addPrerequisites: ['opt-numerical', 'dyn-nonlinear-pde']
  },
  'opt-sparse': {
    code: 'OPT-06',
    mapPos: { x: 1095, y: 700 },
    addPrerequisites: ['opt-sgd']
  }
};
