// 数理经纬 · AxiomForge V4.0 — 全量 48 组仿真 Lab 第一性原理 POE 预测与反事实开关协议
// 严格核对 sandbox.js & curriculum-data.js：48/48 真实 labId <-> topicId 1:1 映射
// 其中 10 个核心标杆 Lab 含 mode: 'kernel-hook' 供内核级反事实分支挂接，其余 38 组为声明式 'preset-patch'

export const LAB_FP_PROTOCOLS = {
  // ==========================================================================
  // 1. FOUNDATIONS (6 Labs)
  // ==========================================================================
  logic_proof: {
    labId: 'logic_proof',
    topicId: 'fnd-logic',
    title: '公理演绎、多米诺归纳与鸽巢实验',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在 8 块多米诺骨牌的数学归纳演示中，若第 0 块正常推倒，但故意把第 4 块与第 5 块之间的传递链断开，结果会如何？',
      options: [
        { id: 'a', label: '全部 8 块依然倒下，因为绝大多数归纳步成立' },
        { id: 'b', label: '仅前 4 块（编号 0–3 或至断点）倒下，断点之后全部直立不倒' },
        { id: 'c', label: '一块都不会倒下，因为归纳公理整体失效' },
      ],
      correctId: 'b',
      revealExplanation: '数学归纳法要求对「一切」$k \\ge 0$ 都满足 $P(k) \\Rightarrow P(k+1)$。哪怕只有单一步骤 $k=4$ 断裂，演绎锁链就在此处截断，后续无穷多自然数全部失去证明保障。',
    },
    toggles: [
      {
        id: 'break-inductive-step',
        label: '破前提：切断第 k 步归纳传递链',
        mode: 'preset-patch',
        hint: '观察断开位置之后的骨牌是否全部停止倾倒',
        patch: [{ controlIndex: 1, value: 3 }],
        collapseNote: '归纳步只要存在单个反例断点，全称结论 $\\forall n\\, P(n)$ 即瞬间崩溃，仅能退化为有限区间内的局部真命题。',
      },
    ],
    coachingSeed: '如果数学归纳法缺少奠基步 $P(0)$ 却保留全部递推步 $P(k)\\Rightarrow P(k+1)$，你能构造出一个荒谬结论吗？',
  },

  euclidean_crt: {
    labId: 'euclidean_crt',
    topicId: 'fnd-number',
    title: '欧几里得辗转相除与中国剩余定理',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '将欧几里得矩形剖分的两整数设为相邻斐波那契数（如 $a=89, b=55$）与同量级一般合数相比，辗转相除的步数表现如何？',
      options: [
        { id: 'a', label: '步数最少，1 步即可除尽' },
        { id: 'b', label: '达到同量级下的最坏步数上界（拉梅定理 $O(\\log_\\varphi b)$），每步商恒为 1' },
        { id: 'c', label: '进入死循环无法终止' },
      ],
      correctId: 'b',
      revealExplanation: '拉梅（Lamé）定理指出：相邻斐波那契数使每步余数下降最慢（商全为 $1$），构成了欧几里得算法步数的精确最坏上界，且仍严格为对数级。',
    },
    toggles: [
      {
        id: 'worst-case-fib',
        label: '极限构造：载入最坏情况斐波那契对 (89, 55)',
        mode: 'preset-patch',
        hint: '观察每步剖分正方形的商几乎全为 1，步数拉满至拉梅上界',
        patch: [
          { controlIndex: 0, value: 89 },
          { controlIndex: 1, value: 55 },
        ],
        collapseNote: '即便在黄金分割最慢衰减边界上，带余除法仍保证余数指数级收缩，从而锁死 $\\gcd$ 的多项式时间复杂度与裴蜀组合存在性。',
      },
    ],
    coachingSeed: '为什么中国剩余定理要求模数两两互素？如果两个模数 $\\gcd(m_1, m_2) = d > 1$，同余方程组何时仍有解、何时彻底无解？',
  },

  set_ordinals: {
    labId: 'set_ordinals',
    topicId: 'fnd-set',
    title: '希尔伯特旅馆、幂集基数与超限序数',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '集合 $|A| = 6$ 时，其幂集基数满足 $|\\mathcal{P}(A)| = 2^{\\alpha}$，这里的指数 $\\alpha$ 等于多少？',
      expected: 6,
      tolerance: 0.5,
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 3,
      symbol: 'α',
      unit: '',
      revealExplanation: '每个元素有“选/不选”2 种独立状态，$|\\mathcal{P}(A)| = 2^6 = 64$（指数 $\\alpha=6$）。康托尔对角线证明严格不等式 $|A| < 2^{|A|}$ 在无穷集合上依然铁律般成立。',
    },
    toggles: [
      {
        id: 'max-ordinal-stretch',
        label: '边界放大：推高集合规模与超限展开阶',
        mode: 'preset-patch',
        hint: '观察幂集节点指数爆炸与 $\\omega \\cdot k$ 良序压缩结构',
        patch: [
          { controlIndex: 1, value: 6 },
          { controlIndex: 2, value: 5 },
        ],
        collapseNote: '无穷集合可与真子集一一对应（打破“整体大于部分”的有限直觉），而幂集跃升则永无止境地制造更高阶无穷基数。',
      },
    ],
    coachingSeed: '为什么在序数算术中 $1 + \\omega = \\omega$ 而 $\\omega + 1 > \\omega$（加法竟然不满足交换律）？请结合良序保序同构解释。',
  },

  rsa_ecc: {
    labId: 'rsa_ecc',
    topicId: 'fnd-primes',
    title: 'RSA 模幂陷门与椭圆曲线点加实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在 RSA 模数 $n = pq$ 下，若攻击者不知道 $p,q$ 但仅凭公钥 $(n,e)$ 与密文 $c = m^e \\bmod n$，为什么单靠“对 $c$ 开 $e$ 次方根”行不通？',
      options: [
        { id: 'a', label: '因为 $m^e$ 经模 $n$ 卷绕丢弃了商 $k$，离散空间无连续单调性，无法做实数开方' },
        { id: 'b', label: '因为模算术不允许乘方运算' },
        { id: 'c', label: '因为私钥 $d$ 是无理数' },
      ],
      correctId: 'a',
      revealExplanation: '模 $n$ 运算把单调增长的 $m^e$ 反复折叠进 $[0, n-1]$；唯有掌握 $\\varphi(n)=(p-1)(q-1)$ 才能算出模逆元 $d = e^{-1} \\bmod \\varphi(n)$ 直接解开卷绕。',
    },
    toggles: [
      {
        id: 'small-message-edge',
        label: '边界试探：明文退化至极小值 m=2（低指数攻击直觉）',
        mode: 'preset-patch',
        hint: '观察极小明文 $m=2$ 在未填充时的模幂折叠行为',
        patch: [{ controlIndex: 0, value: 2 }],
        collapseNote: '若明文过小满足 $m^e < n$，模 $n$ 根本没有发生卷绕！此时直接实数开 $e$ 次方即秒破密文，这就是实战 RSA 必须强制 OAEP 随机填充的原因。',
      },
    ],
    coachingSeed: '为什么椭圆曲线密码仅用 256 比特密钥就能达到 RSA-3072 比特的安全强度，二者背后的群结构差异在哪里？',
  },

  category_yoneda: {
    labId: 'category_yoneda',
    topicId: 'fnd-category',
    title: '自然变换交换方块与米田嵌入实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在自然变换交换方块 $\\eta_Y \\circ F(f) = G(f) \\circ \\eta_X$ 中，若把「自然性扰动 $\\delta$」从 $0$ 调大至非零，两条复合路径会发生什么？',
      options: [
        { id: 'a', label: '两条路径依然重合，只是整体平移' },
        { id: 'b', label: '右上路径与左下路径终点分裂，交换方块破裂，不再构成自然变换' },
        { id: 'c', label: '函子 $F$ 自动变成恒等函子' },
      ],
      correctId: 'b',
      revealExplanation: '自然变换的灵魂正是路径无关的交换方块 $\\eta_Y \\circ F(f) = G(f) \\circ \\eta_X$；一旦出现非零偏差 $\\delta$，米田双射 $\\alpha_B(f) = F(f)(\\alpha_A(\\mathrm{id}_A))$ 立刻失效。',
    },
    toggles: [
      {
        id: 'break-naturality',
        label: '删公理：破坏自然变换交换方块（注入非自然扰动）',
        mode: 'kernel-hook',
        hint: '开启后观察画布上方与下方复合箭头终点撕裂，米田对应失效',
        patch: [{ controlIndex: 1, value: 1.6 }],
        collapseNote: '失去自然性方块后，对象间同构退化为依赖人为选基的偶然映射族，米田引理“单点 $\\alpha_A(\\mathrm{id}_A)$ 锁死全局”的刚性彻底崩塌。',
      },
    ],
    coachingSeed: '请用米田引理的视角解释：为什么有限维向量空间 $V \\cong V^*$ 不是自然同构，而 $V \\cong V^{**}$ 却是自然同构？',
  },

  godel_diagonal: {
    labId: 'godel_diagonal',
    topicId: 'fnd-godel',
    title: '康托尔对角线构造与哥德尔自指悖论',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在康托尔二进制无限表格中，按对角线逐位取反构造出新实数 $d$（第 $k$ 位与第 $k$ 行第 $k$ 列相反）。当你扫描核验任意第 $r_k$ 行时，结果必然是？',
      options: [
        { id: 'a', label: '总能在足够靠后的某一行找到与 $d$ 完全相同的实数' },
        { id: 'b', label: '无论选哪一行 $r_k$，$d$ 至少在第 $k$ 位与该行严格不同，永远漏网' },
        { id: 'c', label: '仅对前 8 行不同，无穷远处可能重合' },
      ],
      correctId: 'b',
      revealExplanation: '对角线论证的致命一击在于显式给出冲突坐标：对任何宣称出现在第 $k$ 行的编号，位置 $k$ 上 $d_k = 1 - a_{kk} \\neq a_{kk}$，一步封死一切可数枚举企图。',
    },
    toggles: [
      {
        id: 'probe-row-conflict',
        label: '反证核验：扫描远端行 r₈ 检验对角冲突位',
        mode: 'preset-patch',
        hint: '观察无论拉到哪一行，主对角交叉格永远红框冲突',
        patch: [{ controlIndex: 0, value: 8 }],
        collapseNote: '同一把对角线利刃被图灵用来否定停机判定机，被哥德尔用来构造自指不可证句 $G \\leftrightarrow \\neg\\mathrm{Prov}_T(\\ulcorner G\\urcorner)$。',
      },
    ],
    coachingSeed: '为什么实数的一阶加乘法理论（RCF）完备且可判定，而自然数的一阶加乘法理论（PA）却必然触发哥德尔不完备定理？',
  },

  // ==========================================================================
  // 2. ALGEBRA (6 Labs)
  // ==========================================================================
  svd_geometry: {
    labId: 'svd_geometry',
    topicId: 'alg-linalg',
    title: 'SVD 几何变形与 LoRA 低秩逼近实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '把二维单位圆依次送入 $V^\\top$、$\\Sigma$、$U$ 三步分解（变形阶段 $s: 0 \\to 3$），单位圆最终变成的椭圆，其长短半轴长度精确等于矩阵 $A$ 的？',
      options: [
        { id: 'a', label: '矩阵 $A$ 的两个特征值绝对值 $|\\lambda_1|, |\\lambda_2|$' },
        { id: 'b', label: '矩阵 $A$ 的两个奇异值 $\\sigma_1, \\sigma_2$（即 $\\sqrt{\\lambda_i(A^\\top A)}$）' },
        { id: 'c', label: '矩阵 $A$ 的对角线元素 $|a_{11}|, |a_{22}|$' },
      ],
      correctId: 'b',
      revealExplanation: '$V^\\top$ 与 $U$ 都是刚体正交旋转/反射，不改变任何长度与夹角；全部形变由对角拉伸阵 $\\Sigma = \\mathrm{diag}(\\sigma_1, \\sigma_2)$ 承担，而特征值仅在对称矩阵时才与奇异值重合。',
    },
    toggles: [
      {
        id: 'rank1-collapse',
        label: '极限截断：将低秩逼近压至极端 Rank r=1',
        mode: 'preset-patch',
        hint: '观察秩-1 截断下的信息保留率与 Eckart-Young 最小截断误差',
        patch: [{ controlIndex: 1, value: 1 }],
        collapseNote: '当奇异值谱快速衰减时，仅需极低秩 $r=1$ 即可捕获主要 Frobenius 能量；反之若谱平坦，低秩压缩会剧烈失真。',
      },
    ],
    coachingSeed: '为什么对非对称矩阵 $A=[[1,2],[0,1]]$，最大拉伸倍数不等于最大特征值 $1$，而等于最大奇异值 $\\sigma_1 > 1$？',
  },

  matrix_jordan: {
    labId: 'matrix_jordan',
    topicId: 'alg-matrix',
    title: '二次型惯性、若尔当剪切块与指数演化',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对于特征值 $\\lambda = -0.5 < 0$ 的 $2\\times 2$ 若尔当块 $J_2(\\lambda) = \\begin{pmatrix}-0.5 & 1\\\\ 0 & -0.5\\end{pmatrix}$，其矩阵指数范数 $\\|e^{t J_2(\\lambda)}\\|$ 随时间 $t > 0$ 如何变化？',
      options: [
        { id: 'a', label: '从 $t=0$ 开始立即单调指数衰减' },
        { id: 'b', label: '因非对角剪切项带来 $t e^{-0.5 t}$ 因子，先经历“瞬态抬头放大”，随后才指数衰减归零' },
        { id: 'c', label: '永远发散到无穷大' },
      ],
      correctId: 'b',
      revealExplanation: '若尔当块指数精确为 $e^{tJ_2(\\lambda)} = e^{\\lambda t}\\begin{pmatrix}1 & t\\\\ 0 & 1\\end{pmatrix}$。尽管所有特征值实部为负保证渐近稳定，欠缺特征向量引发的线性因子 $t$ 会制造显著瞬态增长（流体亚临界转捩的数学机制）。',
    },
    toggles: [
      {
        id: 'unstable-eigen-flip',
        label: '破稳定边界：将若尔当特征值推过临界零点 λ=+0.35',
        mode: 'preset-patch',
        hint: '观察 $t^m e^{\\lambda t}$ 从瞬态回落翻转为超指数爆炸',
        patch: [{ controlIndex: 3, value: 0.35 }],
        collapseNote: '特征值实部跨越虚轴 $\\lambda=0$ 时系统丧失渐近稳定性；即便在临界点 $\\lambda=0$，由于若尔当剪切项 $t$ 存在，系统仍线性发散而非中性稳定！',
      },
    ],
    coachingSeed: '为什么 $2\\times 2$ 矩阵 $A=\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$ 的全部特征值都是 $0$，但施加微小扰动 $\\varepsilon$ 到左下角后它就突然变得可对角化了？',
  },

  group_symmetry: {
    labId: 'group_symmetry',
    topicId: 'alg-group',
    title: '二面体群 $D_n$ 凯莱表与伯恩赛德对称计数',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在正方形对称群 $D_4$ 中，比较「先翻转 $s$ 再逆时针旋转 $90^\\circ$ ($r$)」与「先旋转 $90^\\circ$ ($r$) 再翻转 $s$」两种操作，结果有何差异？',
      options: [
        { id: 'a', label: '结果完全相同，因为两者都是刚体保距对称变换' },
        { id: 'b', label: '结果不同，两者最终姿态相差一次 $180^\\circ$ 旋转（$rs = r^{-1}s = r^3 s \\neq sr$）' },
        { id: 'c', label: '两者互为逆操作，乘积等于单位元' },
      ],
      correctId: 'b',
      revealExplanation: '翻转把旋转的手性反转了，故 $r s = s r^{-1}$；在 $D_4$ 中 $r$ 与 $r^{-1}=r^3$ 相差 $180^\\circ$，深刻揭示了非阿贝尔对称群的几何本源。',
    },
    toggles: [
      {
        id: 'drop-inverse',
        label: '删公理：关闭逆元公理（退化为吸收幺半群，拉丁方崩塌）',
        mode: 'kernel-hook',
        hint: '开启后观察右侧凯莱表出现重复行/列，拉丁方性质与消去律瞬间破裂',
        collapseNote: '删去逆元后左乘 $L_g$ 不再是双射，陪集不再等大划分母群，拉格朗日定理 $|H|\\mid |G|$ 随之全面失效。',
      },
      {
        id: 'force-abelian',
        label: '强加公理：强制交换律 $rs = sr$（非阿贝尔对称坍缩）',
        mode: 'kernel-hook',
        hint: '观察强制交换后 $D_n$ 商去换位子群，丢失所有高阶旋转区分度',
        collapseNote: '若把交换律写进群公理，正方形对称群 $D_4$ 会被强行压扁为 4 阶阿贝尔群 $\\mathbb{Z}_2\\times\\mathbb{Z}_2$，连最基本的平面几何刚体都无法刻画。',
      },
    ],
    coachingSeed: '拉格朗日定理保证 $|H|$ 整除 $|G|$，为什么它的逆命题在 12 阶交错群 $A_4$（无 6 阶子群）上却彻底失败？',
  },

  galois_fields: {
    labId: 'galois_fields',
    topicId: 'alg-galois',
    title: '有限域 $\\mathbb{F}_{2^3}$ 商环算术与乘法循环结构',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在有限域 $\\mathbb{F}_8 = \\mathbb{F}_2[x]/(x^3 + x + 1)$ 中，任意非零元素 $\\alpha$ 的 7 次幂 $\\alpha^7$ 恒等于什么？',
      options: [
        { id: 'a', label: '恒等于 $0$，因为特征为 $2$' },
        { id: 'b', label: '恒等于乘法单位元 $1$（因为 $\\mathbb{F}_8^\\times \\cong \\mathbb{Z}_7$ 是 7 阶循环群）' },
        { id: 'c', label: '取决于 $\\alpha$ 是否为多项式 $x$' },
      ],
      correctId: 'b',
      revealExplanation: '有限域非零元素全体构成阶为 $q-1 = 7$ 的循环乘法群，由拉格朗日定理，任意非零元必满足 $\\alpha^{q-1} = 1$ 且乘法逆元直接等于 $\\alpha^{q-2}$！',
    },
    toggles: [
      {
        id: 'self-cancel-char2',
        label: '特征 2 奇观：令 α = β 观察异或加法自我归零',
        mode: 'preset-patch',
        hint: '在特征 2 域中观察 $\\alpha + \\alpha = 0$，加减法完全等价',
        patch: [
          { controlIndex: 0, value: 5 },
          { controlIndex: 1, value: 5 },
        ],
        collapseNote: '在特征 $p=2$ 的有限域上 $(a+b)^2 = a^2 + b^2$（弗罗贝尼乌斯自同态），这正是 AES 加密与 CRC/Reed-Solomon 硬件超高速电路的代数秘密。',
      },
    ],
    coachingSeed: '如果构造 $\\mathbb{F}_2[x]/(p(x))$ 时不小心选了一个可约三次多项式 $p(x) = x^3 + 1$，商环里哪条域公理会立刻崩塌？',
  },

  algebraic_variety: {
    labId: 'algebraic_variety',
    topicId: 'alg-geometry',
    title: '代数簇奇点、贝祖交点与 Gröbner 基消元',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '根据复射影平面上的贝祖定理，一条椭圆（2 次曲线）与一条抛物线（2 次曲线）计重数与复/无穷远交点后，交点总数 $N = \\deg(C_1)\\cdot\\deg(C_2)$ 恒等于多少？',
      expected: 4,
      tolerance: 0.25,
      min: 0,
      max: 8,
      step: 1,
      defaultValue: 2,
      symbol: 'N',
      unit: '个交点',
      revealExplanation: '贝祖定理锁死交点总数 $= \\deg(C_1)\\cdot\\deg(C_2) = 2 \\times 2 = 4$；在实平面上看似只有 2 个或 0 个交点，是因为其余交点成对躲进了复数共轭点或无穷远射影直线。',
    },
    toggles: [
      {
        id: 'cusp-singularity',
        label: '临界退化：把参数 p, q 归零诱发代数簇尖点奇点',
        mode: 'preset-patch',
        hint: '观察光滑椭圆曲线 $y^2 = x^3 + px + q$ 在判别式 $4p^3+27q^2=0$ 时收缩出尖点',
        patch: [
          { controlIndex: 0, value: 0 },
          { controlIndex: 1, value: 0 },
        ],
        collapseNote: '当 $p=q=0$ 时曲线退化为尖点曲线 $y^2=x^3$，原点处偏导同为零失去切线，椭圆曲线群律在奇异点处崩塌！',
      },
    ],
    coachingSeed: '为什么在实数域 $\\mathbb{R}$ 上不能直接套用希尔伯特零点定理 $I(V(J)) = \\sqrt{J}$？请用理想 $\\langle x^2 + 1 \\rangle$ 演示断裂过程。',
  },

  lie_so3: {
    labId: 'lie_so3',
    topicId: 'alg-tensor',
    title: '李群 $SO(3)$ 指数映射与张量旋转不变量',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '将二阶对称张量椭圆（主值 $\\lambda_1, \\lambda_2$）旋转任意观测坐标系角度 $\\theta$ 时，虽然矩阵四个分量剧烈变化，但哪组量严格纹丝不动？',
      options: [
        { id: 'a', label: '非对角分量 $T_{12}$ 恒保持不变' },
        { id: 'b', label: '迹 $\\mathrm{tr}(T)=\\lambda_1+\\lambda_2$ 与行列式 $\\det(T)=\\lambda_1\\lambda_2$ 严格守恒' },
        { id: 'c', label: '只有旋转 $90^\\circ$ 整数倍时才存在不变量' },
      ],
      correctId: 'b',
      revealExplanation: '正交相似变换 $T\' = R T R^\\top$ 严格保持特征多项式系数（迹、行列式与特征值）不变，这正是物理定律独立于观测者坐标系的张量保证。',
    },
    toggles: [
      {
        id: 'isotropic-degeneracy',
        label: '对称退化：令两主值相等 λ₁ = λ₂（各向同性退化）',
        mode: 'preset-patch',
        hint: '观察椭圆退化为圆，所有方向均成为特征主轴',
        patch: [
          { controlIndex: 5, value: 2.0 },
          { controlIndex: 6, value: 2.0 },
        ],
        collapseNote: '当 $\\lambda_1 = \\lambda_2$ 时张量在 $SO(2)$ 下完全各向同性不变（$T = \\lambda I$），特征方向失去唯一性，对应物理中的能级简并。',
      },
    ],
    coachingSeed: '在 $SO(3)$ 中为何不能直接把两个旋转矩阵相加取平均，而必须经由对数映射 $\\log(R_1^\\top R_2)$ 退回李代数切空间 $\\mathfrak{so}(3)$？',
  },

  // ==========================================================================
  // 3. ANALYSIS (6 Labs)
  // ==========================================================================
  calculus_ftc: {
    labId: 'calculus_ftc',
    topicId: 'ana-calculus',
    title: '微积分基本定理、割线极限与泰勒逼近',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '将变上限积分面积 $F(x) = \\int_a^x f(t)\\,\\mathrm{d}t$ 的增量比 $\\frac{F(x+h)-F(x)}{h}$ 中步长 $h$ 不断缩小趋近于 $0$，它会收敛到什么？',
      options: [
        { id: 'a', label: '收敛于 $0$，因为窄条宽度趋近于零' },
        { id: 'b', label: '精确收敛于右端点函数高度 $f(x)$（面积变化率即边界高度）' },
        { id: 'c', label: '收敛于 $f\'(x)$' },
      ],
      correctId: 'b',
      revealExplanation: '宽度为 $h$ 的极窄竖条面积约等于高度 $f(x)$ 乘以宽度 $h$，除以 $h$ 后即得 $F\'(x)=f(x)$，要求 $f$ 在 $x$ 处连续。',
    },
    toggles: [
      {
        id: 'coarse-secant-bias',
        label: '破极限条件：把步长 h 拉大至 1.20、分割数 N 压至 4',
        mode: 'preset-patch',
        hint: '观察粗分割黎曼和与大步长割线如何偏离真实微积分互逆关系',
        patch: [
          { controlIndex: 1, value: 1.2 },
          { controlIndex: 2, value: 4 },
        ],
        collapseNote: '有限差分只在 $h\\to 0$ 时逼近导数；在浮点计算中 $h$ 过小又会触发有效数字抵消，揭示了理论极限与数值求导的微妙权衡。',
      },
    ],
    coachingSeed: '康托尔阶梯函数处处连续、几乎处处导数为 $0$，为何它却打破了 $\\int_0^1 c\'(x)\\,\\mathrm{d}x = c(1)-c(0)$？',
  },

  series_asymptotics: {
    labId: 'series_asymptotics',
    topicId: 'ana-series',
    title: '一致收敛检验带与发散渐近级数最优截断',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对于发散渐近级数（如固定大参数 $x = 6$ 时的欧拉阶乘渐近展开），当你把截断阶数 $K$ 从 $0$ 一直拖高到 $16$ 时，逼近误差曲线会怎么走？',
      options: [
        { id: 'a', label: '阶数 $K$ 越高，误差单调严格趋近于 $0$' },
        { id: 'b', label: '先急剧下降至最优截断阶 $K^* \\approx \\lfloor x \\rfloor$ 达到极小误差，随后反而反弹爆炸发散' },
        { id: 'c', label: '从第 1 项起就单调发散，毫无精度' },
      ],
      correctId: 'b',
      revealExplanation: '渐近级数通项 $k!/x^k$ 在 $k < x$ 时递减、在 $k > x$ 后因阶乘跑赢幂次而反转暴增，最优截断点恰在最小项 $K^* \\approx x$ 处给出指数级精度 $O(e^{-x})$！',
    },
    toggles: [
      {
        id: 'over-truncation-blowup',
        label: '破最优截断：把渐近阶数 K 拉满至 16 触发发散反噬',
        mode: 'preset-patch',
        hint: '观察超过 $K^* \\approx x$ 后多加项数反而摧毁全部精度',
        patch: [
          { controlIndex: 2, value: 4.0 },
          { controlIndex: 3, value: 16 },
        ],
        collapseNote: '这彻底颠覆了“级数项数越多越准”的泰勒收敛思维：渐近展开要求在最优阶适可而止（Superasymptotics）。',
      },
    ],
    coachingSeed: '同样是函数列 $f_n(x) \\to f(x)$，为什么用 $\\varepsilon$-误差管道检验“一致收敛”时，只要能画出任意宽度的管道把整条曲线包住，极限函数就绝不会撕裂出间断点？',
  },

  ct_radon: {
    labId: 'ct_radon',
    topicId: 'ana-vector',
    title: 'CT 雷登变换、中心切片与多元反演',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在医疗 CT 线积分反演（滤波反投影）中，若把扫描投影角度数从 48 锐减到 8 个稀疏角度，重建图像会出现什么典型数学伪影？',
      options: [
        { id: 'a', label: '仅整体亮度变暗，轮廓依然绝对清晰' },
        { id: 'b', label: '出现显著星状条纹混叠伪影（违背角度采样奈奎斯特密度）' },
        { id: 'c', label: '图像自动旋转 $90^\\circ$' },
      ],
      correctId: 'b',
      revealExplanation: '傅里叶中心切片定理表明每个投影角仅填充二维频谱的一条径向切片；角度过稀在高频环带留下大块空白楔区，导致空间域强放射状条纹伪影。',
    },
    toggles: [
      {
        id: 'sparse-angle-artifact',
        label: '破采样充分性：将投影角度锐减至 6 并加高噪声',
        mode: 'preset-patch',
        hint: '观察极稀疏视角 + 噪声叠加如何放大切片反演不适定性',
        patch: [
          { controlIndex: 0, value: 6 },
          { controlIndex: 1, value: 0.1 },
        ],
        collapseNote: '雷登逆变换含高频斜坡滤波 $|\\omega|$，会显著放大测量噪声；稀疏视角 CT 必须引入总变分（TV）或稀疏正则化才能克服不适定性。',
      },
    ],
    coachingSeed: '广义斯托克斯公式把散度定理与旋度定理统一起来；在二维无源无旋场中，如果区域中心被挖掉一个洞，环路积分为什么可以非零？',
  },

  measure_lebesgue: {
    labId: 'measure_lebesgue',
    topicId: 'ana-measure',
    title: '黎曼竖切 vs 勒贝格横切与 $L^p$ 单位球实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对 $[0,1]$ 上的狄利克雷函数 $\\mathbf{1}_{\\mathbb{Q}}(x)$（有理点取 1、无理点取 0），当分割数 $N$ 从 $4$ 增至 $36$ 时，黎曼上下和之差 $U(f,P)-L(f,P)$ 与勒贝格积分分别等于多少？',
      options: [
        { id: 'a', label: '两者均趋近于 $0$' },
        { id: 'b', label: '黎曼上下和之差恒死锁在 $1$（不可积），而勒贝格积分严格恒等于 $0$' },
        { id: 'c', label: '两者均发散到无穷' },
      ],
      correctId: 'b',
      revealExplanation: '由于有理数与无理数在任意非空子区间内皆稠密，黎曼上和恒为 $1$、下和恒为 $0$；勒贝格按值域分层并由可数可加性得 $\\mu(\\mathbb{Q}\\cap[0,1]) = \\sum 0 = 0$，积分立得 $0$！',
    },
    toggles: [
      {
        id: 'drop-countable-additivity',
        label: '删公理：关闭测度可数可加性（仅留有限可加，横切失效）',
        mode: 'kernel-hook',
        hint: '开启后观察可数个零测有理点无法再合法求和归零，勒贝格积分与控制收敛同步崩塌',
        collapseNote: '有限可加测度无法保证单点零测推导出 $\\mu(\\mathbb{Q})=0$，这是勒贝格测度必须强求 $\\sigma$-可加性的根源。',
      },
      {
        id: 'drop-triangle-ineq',
        label: '破凸性：将 $L^p$ 指数降至 p = 0.5（三角不等式崩塌）',
        mode: 'preset-patch',
        hint: '切换至 Cantor/Lp 标签查看 $p=0.5$ 时单位球向内凹陷、失去范数结构',
        patch: [{ controlIndex: 2, value: 0.5 }],
        collapseNote: '当 $0 < p < 1$ 时闵可夫斯基三角不等式反向失效，$L^p$ 单位球不再是凸集，不再构成巴拿赫赋范空间。',
      },
    ],
    coachingSeed: '康托尔三分集是不可数集合，它的勒贝格测度为什么竟然严格等于 $0$？这说明“不可数”与“正测度”是什么关系？',
  },

  complex_residue: {
    labId: 'complex_residue',
    topicId: 'ana-complex',
    title: '复平面围道留数积分与 Joukowsky 共形映射',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在复平面上，若将解析函数 $f(z) = \\frac{1}{z - z_1}$ 的封闭逆时针围道圆半径 $R$ 持续扩大，只要圆始终把单极点 $z_1$ 稳稳包在内部且不跨过其他奇点，围道积分 $\\oint_\\gamma f(z)\\,\\mathrm{d}z$ 如何变化？',
      options: [
        { id: 'a', label: '随圆周长 $2\\pi R$ 线性增大' },
        { id: 'b', label: '严格保持为拓扑不变量 $2\\pi i \\cdot \\mathrm{Res}(f, z_1)$ 纹丝不动' },
        { id: 'c', label: '随 $1/R$ 衰减趋于 $0$' },
      ],
      correctId: 'b',
      revealExplanation: '柯西同伦变形定理保证：围道只要不扫过奇点，无论怎么变形拉大，积分值完全由内部极点的留数之和乘以 $2\\pi i$ 决定！',
    },
    toggles: [
      {
        id: 'shrink-contour-exclude',
        label: '拓扑穿越：缩小围道半径 R=0.35 移出极点',
        mode: 'preset-patch',
        hint: '观察极点滑出围道瞬间，积分值发生不连续跳变（归零）',
        patch: [
          { controlIndex: 0, value: 1.5 },
          { controlIndex: 2, value: 0.35 },
        ],
        collapseNote: '复围道积分对奇点位置呈现阶跃型拓扑灵敏度：围道内无奇点时由柯西定理恒为 $0$，每包进一个极点即发生 $2\\pi i\\,\\mathrm{Res}$ 的量子化跃迁。',
      },
    ],
    coachingSeed: '实函数可以构造出无穷次可微但支撑在有限区间上的“鼓包函数”，为什么复平面上绝不存在非零的紧支解析函数？',
  },

  hilbert_projection: {
    labId: 'hilbert_projection',
    topicId: 'ana-functional',
    title: '希尔伯特正交投影与巴拿赫压缩映射不动点',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在巴拿赫不动点迭代 $x_{n+1} = T(x_n)$ 中，当压缩因子（Lipschitz 常数）$\\alpha$ 从 $0.75$ 跨过 $1$ 增大到 $1.25$ 时，迭代轨道会发生什么定性相变？',
      options: [
        { id: 'a', label: '依然收敛，只是步数稍多' },
        { id: 'b', label: '压缩映射公理破裂，邻近误差逐次放大，不动点从吸引变为排斥发散' },
        { id: 'c', label: '自动跳转到另一个全局不动点' },
      ],
      correctId: 'b',
      revealExplanation: '巴拿赫不动点定理严格要求存在全局常数 $q < 1$ 使 $d(Tx,Ty) \\le q\\, d(x,y)$；跨过 $q=1$ 阈值后局部导数 $|T\'(x^*)| > 1$，微小偏差被几何级数放大。',
    },
    toggles: [
      {
        id: 'break-contraction',
        label: '破压缩条件：将 Lipschitz 因子 α 推高至 1.35 (> 1)',
        mode: 'preset-patch',
        hint: '切至压缩映射模式观察迭代蛛网从螺旋收敛反转为向外逃逸',
        patch: [{ controlIndex: 1, value: 1.35 }],
        collapseNote: '删去 $q < 1$（即便仅放宽到严格非扩张 $d(Tx,Ty) < d(x,y)$）也会让无界完备空间失去不动点（例如 $T(x) = x + e^{-x}$）。',
      },
    ],
    coachingSeed: '如果仅满足“严格缩小距离 $d(Tx,Ty) < d(x,y)$”但没有统一小于 $1$ 的压缩常数 $q$，为什么巴拿赫不动点定理会在实数轴 $\\mathbb{R}$ 上失效？',
  },

  // ==========================================================================
  // 4. GEOMETRY (6 Labs)
  // ==========================================================================
  noneuclid_poincare: {
    labId: 'noneuclid_poincare',
    topicId: 'geo-noneuclid',
    title: '庞加莱双曲圆盘与常曲率测地三角形实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在庞加莱双曲圆盘（$K = -1$）中，将测地三角形的三个顶点沿半径向外推近单位圆边界（增大顶点尺度 `spread`），三角形内角和 $\\alpha + \\beta + \\gamma$ 会如何变化？',
      options: [
        { id: 'a', label: '始终锁定在 $180^\\circ$ 不变' },
        { id: 'b', label: '不断缩小趋近于 $0^\\circ$，同时面积单调增并趋向有限上界 $\\pi$' },
        { id: 'c', label: '不断增大趋向 $540^\\circ$' },
      ],
      correctId: 'b',
      revealExplanation: '由高斯-博内公式 $\\mathrm{Area}(\\triangle) = \\pi - (\\alpha+\\beta+\\gamma)$，双曲顶点越逼近无穷远边界圆，正交圆弧夹角越逼近 $0^\\circ$，造就面积恒等于 $\\pi$ 的理想三角形！',
    },
    toggles: [
      {
        id: 'drop-fifth-postulate',
        label: '切换公理：恢复/关闭欧氏第五平行公设（$K=0 \\leftrightarrow K=-1$）',
        mode: 'kernel-hook',
        hint: '开启/切换后观察内角和从 $180^\\circ$ 跌破亏损，过直线外一点涌现无穷多条超平行测地线',
        patch: [
          { controlIndex: 0, value: 0.88 },
          { controlIndex: 1, value: -1 },
        ],
        collapseNote: '第五公设是平直欧氏几何的唯一开关：一旦松开，三角形相似性彻底消失，空间体积随半径指数膨胀。',
      },
    ],
    coachingSeed: '双曲平面中“三个内角分别相等的三角形必然全等”，为什么在欧氏平面里却可以存在任意放大缩小的相似三角形？',
  },

  projective_voronoi: {
    labId: 'projective_voronoi',
    topicId: 'geo-projective',
    title: '透视单应交比不变量与 Voronoi/Delaunay 对偶',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '当你剧烈拖动透视俯仰角 $\\theta$ 和偏航角 $\\varphi$ 扭曲平面铁轨时，共线四点 $A,B,C,D$ 的哪项数值竟然保持小数点后每一位纹丝不动？',
      options: [
        { id: 'a', label: '相邻两段的长度比 $AC / BC$' },
        { id: 'b', label: '四点交比 $(A,B;C,D) = \\frac{AC}{BC} / \\frac{AD}{BD}$' },
        { id: 'c', label: '两条平行铁轨在画面上的像素夹角' },
      ],
      correctId: 'b',
      revealExplanation: '透视投影属于射影变换群 $PGL(3)$，它同时破坏长度、角度、平行性和中点比，唯有共线四点的交比因为分子分母中单应行列式因子精确抵消而永恒守恒。',
    },
    toggles: [
      {
        id: 'extreme-perspective',
        label: '极限透视：把俯仰角拉满至 72° 压扁欧氏长度',
        mode: 'preset-patch',
        hint: '观察长度比剧烈失真但交比读数依然纹丝不动',
        patch: [
          { controlIndex: 0, value: 72 },
          { controlIndex: 1, value: 48 },
        ],
        collapseNote: '验证了克莱因爱尔兰根纲领的核心思想：几何即变换群下的不变量体系，射影几何的本质不变量就是交比。',
      },
    ],
    coachingSeed: '为什么说二维点集的 Delaunay 三角剖分等价于把所有点垂直提升到三维抛物面 $z = x^2 + y^2$ 后取下凸包再投影回平面？',
  },

  topology_euler: {
    labId: 'topology_euler',
    topicId: 'geo-topology',
    title: '多面体欧拉示性数 $\\chi$ 与穿孔平面基本群 $\\pi_1$',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '把一个带有一个贯穿孔洞的甜甜圈（亏格 $g = 1$ 环面）任意三角剖分并反复加密细分，其欧拉示性数 $\\chi = V - E + F = 2 - 2g$ 恒等于多少？',
      expected: 0,
      tolerance: 0.25,
      min: -4,
      max: 4,
      step: 1,
      defaultValue: 2,
      symbol: 'χ',
      unit: '',
      revealExplanation: '每一次边细分或面剖分都会成对增加顶点数、边数与面数，使交替和 $V - E + F$ 精确抵消不变；环面亏格 $g=1$，故 $\\chi = 2 - 2(1) = 0$。',
    },
    toggles: [
      {
        id: 'switch-genus-torus',
        label: '改拓扑亏格：从球面 (g=0, χ=2) 切换至环面 (g=1, χ=0)',
        mode: 'preset-patch',
        hint: '观察添加 1 个手柄孔洞后，欧拉示性数从 2 跳变为 0 且再怎么细分均保持为 0',
        patch: [{ selector: '[data-shape="torus"]', click: true }],
        collapseNote: '不同亏格的闭曲面绝不同胚，哪怕局部几何怎么拉伸弯曲，全局拓扑不变量 $\\chi = 2-2g$ 永不改变。',
      },
    ],
    coachingSeed: '在带两个穿孔 $p_1, p_2$ 的平面上，先绕 $p_1$ 再绕 $p_2$ 的闭路与先绕 $p_2$ 再绕 $p_1$ 的闭路能连续变形为同一条吗？为什么这说明 $\\pi_1$ 可以是非阿贝尔群？',
  },

  riemann_gps: {
    labId: 'riemann_gps',
    topicId: 'geo-riemann',
    title: '曲率平行移动和乐角与 GPS 相对论钟差实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在常正曲率球面（$K > 0$）上，把一支切向量从赤道沿经线平行移动到北极，拐 $90^\\circ$ 沿另一经线回赤道再沿赤道回到起点，向量回到原点时会发生什么？',
      options: [
        { id: 'a', label: '因为全程保持“不拐弯平行移动”，回到原点必与初始方向完全重合' },
        { id: 'b', label: '转过了一个非零的和乐角 $\\Delta\\theta = \\iint_\\Omega K\\,\\mathrm{d}A$，恰好等于环路所围曲面面积乘以曲率' },
        { id: 'c', label: '向量长度缩短了一半' },
      ],
      correctId: 'b',
      revealExplanation: 'Levi-Civita 联络严格保持向量长度（$\\nabla g = 0$），但在弯曲流形上沿闭合回路平行移动会产生非零转角（和乐 Holonomy），这正是黎曼曲率张量的内蕴几何本质！',
    },
    toggles: [
      {
        id: 'flatten-curvature',
        label: '归零曲率：将高斯曲率 K 调至 0（平直欧氏退化）',
        mode: 'preset-patch',
        hint: '观察 $K=0$ 时闭环平行移动的和乐角彻底归零，切向量完璧归赵',
        patch: [{ controlIndex: 2, value: 0 }],
        collapseNote: '平行移动路径无关 $\\iff$ 黎曼曲率张量处处为零 $\\iff$ 空间局部等距于平直欧氏空间。',
      },
    ],
    coachingSeed: '如果 GPS 卫星不扣除广义相对论（引力红移变快 $+45\\,\\mu\\text{s}/\\text{天}$）与狭义相对论（高速变慢 $-7\\,\\mu\\text{s}/\\text{天}$）的净钟差 $+38\\,\\mu\\text{s}/\\text{天}$，导航定位每天会漂移多少公里？',
  },

  symplectic_phase: {
    labId: 'symplectic_phase',
    topicId: 'geo-symplectic',
    title: '相空间保辛演化 vs 显式欧拉漂移与和乐曲率',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '用较大的时间步长 $\\Delta t = 0.28$ 长期演化简谐振子哈密顿系统时，「显式欧拉法」与「辛欧拉法（Symplectic Euler）」的能量与相空间面积表现有何本质差异？',
      options: [
        { id: 'a', label: '两者都因为截断误差而能量单调指数发散' },
        { id: 'b', label: '显式欧拉相空间面积步步膨胀、能量发散；辛欧拉严格保相空间面积，能量在真实值附近永久有界振荡' },
        { id: 'c', label: '显式欧拉更稳，辛欧拉会迅速衰减到原点' },
      ],
      correctId: 'b',
      revealExplanation: '显式欧拉雅可比行列式为 $1 + \\Delta t^2 > 1$（破坏刘维尔保辛定理）；辛欧拉雅可比行列式严格等于 $1$，它精确演化一个与原系统相差 $O(\\Delta t)$ 的“影子哈密顿量”，故无世俗能量漂移！',
    },
    toggles: [
      {
        id: 'large-dt-symplectic-contrast',
        label: '放大步长：将 Δt 推至 0.34 暴露非辛格式爆炸漂移',
        mode: 'preset-patch',
        hint: '对比蓝色/红色轨道：非辛格式迅速向外螺旋失控，辛格式依然闭环锁定',
        patch: [{ controlIndex: 0, value: 0.34 }],
        collapseNote: '几何数值积分的第一性原则：宁可阶数稍低，也要在离散层面死守连续系统的辛不变量 $\\omega = \\mathrm{d}q \\wedge \\mathrm{d}p$！',
      },
    ],
    coachingSeed: '既然辛积分器并不能严格守恒原始哈密顿量 $H$（它有微小振荡），为什么它在亿年太阳系模拟中依然完胜四阶 Runge-Kutta（RK4）？',
  },

  tda_rips: {
    labId: 'tda_rips',
    topicId: 'geo-tda',
    title: 'Vietoris-Rips 滤流复形与持续同调条码实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对环形含噪点云持续增大滤流半径 $\\varepsilon$ 从 $0$ 到 $1.6$，一维贝蒂数 $\\beta_1$（环洞个数）与零维贝蒂数 $\\beta_0$（连通分量数）会如何演变？',
      options: [
        { id: 'a', label: '$\\beta_0$ 与 $\\beta_1$ 同时单调递增' },
        { id: 'b', label: '$\\beta_0$ 单调递减直至归 1；$\\beta_1$ 先在点云连成圈时诞生跃升，在 $\\varepsilon$ 大到三角形填满环心时再次坍缩回 0' },
        { id: 'c', label: '$\\beta_1$ 一旦出现就永远保持为 1 不会消失' },
      ],
      correctId: 'b',
      revealExplanation: '随着球半径膨胀，孤立点逐步融合使连通分量 $\\beta_0 \\searrow 1$；环洞在边连成闭圈的出生时刻 $b$ 出现，并在 2-单形（实心三角形）横跨直径填实空洞的死亡时刻 $d$ 消失，寿命 $d-b$ 越长特征越真实！',
    },
    toggles: [
      {
        id: 'overfill-homology',
        label: '过饱和滤流：将半径 ε 拉满至 1.55 填死全部孔洞',
        mode: 'preset-patch',
        hint: '观察所有 1 维环洞被高维单形填满，$\\beta_1$ 退化归零',
        patch: [{ controlIndex: 0, value: 1.55 }],
        collapseNote: '单一固定阈值 $\\varepsilon$ 极易“太小连不上、太大全填死”，唯有追踪全尺度滤流条码才能提取稳健拓扑签名。',
      },
    ],
    coachingSeed: '如果环形点云的圆心恰好掉进了一个随机噪声野值点，主环的持续同调寿命 $d - b$ 会发生什么剧烈变化？如何防御？',
  },
  // ==========================================================================
  // 5. DYNAMICS (6 Labs)
  // ==========================================================================
  laplace_z_control: {
    labId: 'laplace_z_control',
    topicId: 'dyn-transform',
    title: '复平面极零点、阻尼响应与离散 Z 变换稳定性',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在二阶控制系统 $H(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}$ 中，当你把阻尼比 $\\zeta$ 从 $+0.30$ 拖过 $0$ 变为 $-0.15$ 时，极点位置与时域冲激响应发生何种相变？',
      options: [
        { id: 'a', label: '极点仍在左半平面，只是响应变慢' },
        { id: 'b', label: '共轭极点跨越虚轴进入开右半平面（$\\operatorname{Re}(s) > 0$），时域响应从阻尼衰减翻转为指数发散振荡' },
        { id: 'c', label: '系统变成无振荡单调收敛' },
      ],
      correctId: 'b',
      revealExplanation: '极点为 $s = (-\\zeta \\pm i\\sqrt{1-\\zeta^2})\\omega_n$；一旦 $\\zeta < 0$，实部 $-\\zeta\\omega_n > 0$，时间包络 $e^{-\\zeta\\omega_n t}$ 呈正指数爆炸，BIBO 稳定性彻底崩溃！',
    },
    toggles: [
      {
        id: 'push-pole-rhp',
        label: '破稳定边界：将阻尼比 ζ 拖入负区 (-0.16) 推极点越过虚轴',
        mode: 'preset-patch',
        hint: '观察极点跨入右半平面与离散极点冲出单位圆 $|z|>1$ 引发的发散爆振',
        patch: [
          { controlIndex: 0, value: -0.16 },
          { controlIndex: 2, value: 1.08 },
        ],
        collapseNote: '因果线性系统稳定的充要几何边界极其锐利：连续 $s$-平面虚轴 $\\operatorname{Re}(s)=0$ 与离散 $z$-平面单位圆 $|z|=1$。',
      },
    ],
    coachingSeed: '当采样周期 $T$ 过大时，一个本来稳定的连续闭环系统经前向欧拉离散化后为什么会突然失稳？请从 $z = 1 + sT$ 的映射几何分析。',
  },

  sir_epidemic: {
    labId: 'sir_epidemic',
    topicId: 'dyn-ode',
    title: 'SIR 传染病常微分方程相变与群体免疫实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '若传染率 $\\beta = 0.60$、康复率 $\\gamma = 0.15$（基本再生数 $R_0 = \\beta / \\gamma = 4$），要压住疫情使初始感染曲线立即单调下降（$R_0 S_0 \\le 1$），初始免疫比例 $v_0$ 至少需达到多少（%）？',
      expected: 75,
      tolerance: 5,
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 50,
      symbol: 'v₀',
      unit: '%',
      revealExplanation: '由 $\\frac{\\mathrm{d}I}{\\mathrm{d}t} = (\\beta S - \\gamma)I = \\gamma(R_0 S - 1)I$，当且仅当初始易感比例 $S_0 = 1 - v_0 \\le 1/R_0$ 即群体免疫阈值 $v_c = 1 - 1/R_0 = 1 - 1/4 = 75\\%$ 时，感染数不再起峰！',
    },
    toggles: [
      {
        id: 'threshold-immunity',
        label: '临界相变：拉满初始免疫 v₀=75% 压平感染曲线',
        mode: 'preset-patch',
        hint: '观察当 $R_0(1-v_0) \\le 1$ 时感染峰彻底消失',
        patch: [
          { controlIndex: 0, value: 0.6 },
          { controlIndex: 1, value: 0.15 },
          { controlIndex: 2, value: 75 },
        ],
        collapseNote: 'ODE 系统中的跨临界分岔：$R_0 S_0 = 1$ 是无病平衡点稳定性翻转的精确阈值，无需 100% 免疫即可保护全群。',
      },
    ],
    coachingSeed: '为什么即使疫情自然结束（$I(t)\\to 0$），最终易感者比例 $S_\\infty$ 也绝不会降到 $0$（总有一部分人从未被感染）？请从守恒律解释。',
  },

  fourier_fft: {
    labId: 'fourier_fft',
    topicId: 'dyn-fourier',
    title: '含噪载波 FFT 频域提纯与谱门限实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对于叠加了强宽带白噪声的双频正弦信号，当你把「频谱门限 $\\tau$」设置得过大（超过真实载波谱峰高度）时，逆变换回时域的信号会怎样？',
      options: [
        { id: 'a', label: '信噪比趋向无穷大，完美还原双频波形' },
        { id: 'b', label: '真实载波频谱主峰连同噪声一起被截断归零，重建信号坍缩为失真单频甚至全零直线' },
        { id: 'c', label: '噪声自动搬移到直流分量' },
      ],
      correctId: 'b',
      revealExplanation: '普朗歇尔等距保证白噪声能量均匀铺满全部 $N$ 个频点，而正弦载波能量高度集中在极少数窄谱峰；硬阈值 $\\tau$ 必须落在“噪声底噪”与“信号主峰”之间的窗口内。',
    },
    toggles: [
      {
        id: 'over-threshold-collapse',
        label: '破信噪窗口：将噪声 σ 拉满、频谱门限 τ 过高 (0.68)',
        mode: 'preset-patch',
        hint: '观察过激硬阈值把有效谐波一并抹除引发的信号失真',
        patch: [
          { controlIndex: 0, value: 1.35 },
          { controlIndex: 1, value: 0.68 },
        ],
        collapseNote: '频域滤波的根本权衡：门限太低漏过宽带噪声，门限太高伤及有效频谱支撑，本质是偏差-方差权衡在正交基上的映射。',
      },
    ],
    coachingSeed: '为什么宽带高斯白噪声在时域和频域里能量都是均匀铺开的，而周期信号在频域却极端稀疏？这与正交酉变换的几何性质有何关系？',
  },

  pde_trio: {
    labId: 'pde_trio',
    topicId: 'dyn-pde',
    title: '热传导、波动与拉普拉斯三大经典 PDE 实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在热传导方程（抛物型）与波动方程（双曲型）中输入相同的尖锐锯齿初始波形，演化一段时间后二者的高频毛刺命运有何截然不同？',
      options: [
        { id: 'a', label: '两者都迅速抹平高频锯齿' },
        { id: 'b', label: '热传导以 $e^{-\\alpha k^2 t}$ 瞬间抹平一切高频毛刺（强光滑化）；波动方程能量守恒，尖锐波包持续来回传播不衰减' },
        { id: 'c', label: '热传导永不衰减，波动方程迅速归零' },
      ],
      correctId: 'b',
      revealExplanation: '热方程色散关系 $\\lambda = -\\alpha k^2$ 对高频模式施以平方级指数斩杀（不可逆耗散）；波动方程色散关系 $\\omega = \\pm c k$ 为纯虚指数振荡（时间可逆、总能量守恒）。',
    },
    toggles: [
      {
        id: 'extreme-diffusivity',
        label: '放大耗散/边界：拉满扩散率 α=0.08 与拉普拉斯极端温差',
        mode: 'preset-patch',
        hint: '观察高频分量瞬间耗散抹平，以及拉普拉斯稳态内部绝不越界（极值原理）',
        patch: [
          { controlIndex: 0, value: 0.08 },
          { controlIndex: 2, value: 100 },
          { controlIndex: 3, value: 0 },
        ],
        collapseNote: '拉普拉斯方程满足强极值原理：只要边界温度介于 $0$ 与 $100$ 之间，区域内部任意一点稳态温度绝不可能超过 $100$ 或低于 $0$。',
      },
    ],
    coachingSeed: '为什么不能把热传导方程 $u_t = \\alpha u_{xx}$ 倒放时间来精确恢复一小时前的初始温度分布？请从特征模态衰减因子定量说明。',
  },

  chaos_lorenz: {
    labId: 'chaos_lorenz',
    topicId: 'dyn-chaos',
    title: '洛伦兹奇异吸引子、蝴蝶效应与 Logistic 分岔',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在洛伦兹混沌区（$\\rho = 28$），将两条完全相同方程轨迹的初始偏差从 $10^{-3}$ 狠狠缩小 100 倍至 $10^{-5}$，两条轨迹彻底分道扬镳前的可预测时间大约延长了多少？',
      options: [
        { id: 'a', label: '可预测时间整整延长 100 倍' },
        { id: 'b', label: '仅增加了一个很小的固定常数（$\\Delta T \\approx \\frac{\\ln 100}{\\lambda_{\\max}} \\approx 5$ 秒，对数增长而非线性增长）' },
        { id: 'c', label: '两者从此永远重合不再分离' },
      ],
      correctId: 'b',
      revealExplanation: '由于初值误差按 $\\delta(t) \\approx \\delta_0 e^{\\lambda_{\\max} t}$ 指数放大，可预测地平线 $T \\approx \\frac{1}{\\lambda}\\ln(\\Delta/\\delta_0)$ 仅对初始精度呈对数依赖——这是中期天气预报存在约两周绝对天花板的数学铁律！',
    },
    toggles: [
      {
        id: 'drop-3d-to-2d',
        label: '删维数前提：将 3D 洛伦兹流强制降维投影至 2D 自治平面流',
        mode: 'kernel-hook',
        hint: '开启后受庞加莱-本迪克松定理禁令，双翼奇异吸引子崩溃，轨线只能归于不动点或极限环',
        patch: [{ controlIndex: 0, value: 15 }],
        collapseNote: '三维相空间维度门槛是连续自治流产生混沌的硬性拓扑条件；降回二维或把瑞利数降至亚临界 $\\rho < 24.74$ 都会使正李雅普诺夫混沌彻底消失。',
      },
    ],
    coachingSeed: '既然庞加莱-本迪克松定理宣判二维连续自治流绝无混沌，为何同样在这个实验室里的 1 维 Logistic 映射 $x_{n+1}=rx_n(1-x_n)$ 却仅凭 1 维就能爆发混沌？',
  },

  nonlinear_pde: {
    labId: 'nonlinear_pde',
    topicId: 'dyn-nonlinear-pde',
    title: 'Burgers 激波、KdV 孤立子碰撞与 Gray-Scott 图灵斑图',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在无粘极限（$\\nu \\to 0$）的 Burgers 方程 $u_t + u u_x = \\nu u_{xx}$ 中，对于一段左高右低的平滑波形，波峰和波谷谁跑得更快？最终会演化出什么？',
      options: [
        { id: 'a', label: '所有高度以同一常数波速平移，波形永远保持光滑' },
        { id: 'b', label: '波峰（大 $u$）跑得比波谷（小 $u$）更快，后浪追上前浪在有限时间内陡化断裂成垂直激波' },
        { id: 'c', label: '波谷跑得比波峰更快，波形自然拉平' },
      ],
      correctId: 'b',
      revealExplanation: '特征速度 $\\mathrm{d}x/\\mathrm{d}t = u$ 严格等于波幅自身！高振幅区不断追赶前方低振幅区导致梯度 $|u_x| \\to \\infty$，在粘性 $\\nu=0$ 时有限时间撕裂成满足 Rankine-Hugoniot 与 Lax 熵条件的激波。',
    },
    toggles: [
      {
        id: 'drop-nonlinear-convection',
        label: '删非线性项：关闭对流项 $u u_x$（激波陡化与孤立子平衡瞬间瓦解）',
        mode: 'kernel-hook',
        hint: '开启后观察 Burgers 方程退化为普通热扩散，KdV 孤立子退化为纯色散弥散波列',
        patch: [{ controlIndex: 0, value: 0.012 }],
        collapseNote: '非线性项 $uu_x$ 既是激波爆破的元凶，也是与色散项 $u_{xxx}$ 达成绝妙平衡托起永不弥散孤立子的唯一支柱。',
      },
    ],
    coachingSeed: '为什么在 Gray-Scott 反应-扩散模型里，通常起“抹平浓度差”作用的扩散过程，竟然能从均匀灰白中雕琢出猎豹斑点？扩散系数 $D_u, D_v$ 必须满足什么不对称关系？',
  },

  // ==========================================================================
  // 6. PROBABILITY (6 Labs)
  // ==========================================================================
  kalman_filter: {
    labId: 'kalman_filter',
    topicId: 'prb-bayes',
    title: '卡尔曼滤波：动力学预测与含噪观测的贝叶斯融合',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '当传感器极度劣化（把观测噪声方差 $R$ 拉到最大 $2.4$）而动力学模型非常精准（过程噪声 $Q$ 压至极小 $0.002$）时，最优卡尔曼增益 $K_k$ 会趋向何值？',
      options: [
        { id: 'a', label: '$K_k \\to 1$，完全相信含噪传感器测量值' },
        { id: 'b', label: '$K_k \\to 0$，滤波器自动忽略烂传感器噪声，主要依赖先验动力学预测外推' },
        { id: 'c', label: '$K_k \\to 0.5$，永远对半加权' },
      ],
      correctId: 'b',
      revealExplanation: '标量卡尔曼增益 $K = \\frac{P^-}{P^- + R}$ 正是两高斯分布按精度（方差倒数）加权的贝叶斯后验权重：传感器方差 $R$ 越大，赋予它的权重 $K$ 越趋近于 $0$！',
    },
    toggles: [
      {
        id: 'blind-sensor-limit',
        label: '极限退化：传感器高噪声 R=2.40 + 模型高信任 Q=0.002',
        mode: 'preset-patch',
        hint: '观察卡尔曼增益骤降、滤波曲线平滑无视跳动红点',
        patch: [
          { controlIndex: 0, value: 2.4 },
          { controlIndex: 1, value: 0.002 },
        ],
        collapseNote: '卡尔曼滤波是高斯线性状态空间中严格的递归贝叶斯推断：若强行把 $Q$ 设成 $0$ 而真实系统有未建模机动，滤波器就会陷入“过度自信”而彻底脱靶！',
      },
    ],
    coachingSeed: '如果真实飞行器突然大幅机动转弯，而卡尔曼滤波器把过程噪声 $Q$ 错设成接近 $0$，滤波估计轨迹会发生什么危险现象？',
  },

  clt_galton: {
    labId: 'clt_galton',
    topicId: 'prb-clt',
    title: '中心极限定理抽样收敛与假设检验功效实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '将独立同分布双峰母体的每次抽样样本量 $n$ 从 $1$ 增大到 $36$，样本均值 $\\bar{X}_n$ 的标准误（标准差）按 $\\sigma / n^{\\alpha}$ 规律收缩，这里的标度指数 $\\alpha$ 等于多少？',
      expected: 0.5,
      tolerance: 0.1,
      min: 0,
      max: 2,
      step: 0.1,
      defaultValue: 1,
      symbol: 'α',
      unit: '',
      revealExplanation: '独立变量之和的方差线性相加 $\\mathrm{Var}(\\sum X_i) = n\\sigma^2$，除以 $n^2$ 得 $\\mathrm{Var}(\\bar{X}_n) = \\sigma^2/n$，开平方即得经典平方根律 $\\mathrm{SE} = \\sigma n^{-0.5}$（$n=36$ 时缩为 $1/6$）。',
    },
    toggles: [
      {
        id: 'drop-finite-variance',
        label: '删公理：关闭有限方差前提（切换为重尾柯西分布 $\\sigma^2 = \\infty$）',
        mode: 'kernel-hook',
        hint: '开启后拖动样本量 $n$ 从 1 到 40，见证直方图拒绝变正态、均值剧烈跳变永不收敛！',
        collapseNote: '柯西分布的特征函数为 $e^{-|t|}$，导致任意大样本均值 $\\bar{X}_n$ 与单样本 $X_1$ 同分布——一举击穿大数定律与标准中心极限定理！',
      },
    ],
    coachingSeed: '既然双峰母体在 $n=36$ 时样本均值就已高度逼近正态分布，为什么厚尾金融收益率（如帕累托指数 $\\alpha \\le 2$）即使采 10 万个样本也绝不能套用标准高斯置信区间？',
  },

  mcmc_inference: {
    labId: 'mcmc_inference',
    topicId: 'prb-inference',
    title: 'Metropolis-Hastings 随机游走与 EM 混合高斯推断',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在双峰后验分布上运行 Metropolis-Hastings 采样，若把提议步长 $\\sigma$ 调得极小（$\\sigma = 0.15$），接受率与真实采样质量会呈现什么反直觉组合？',
      options: [
        { id: 'a', label: '接受率极低，链完全不动' },
        { id: 'b', label: '接受率虚高（接近 95%+），但链像蜗牛一样困在单个山峰里无法跨谷，严重高自相关且漏掉另一座峰！' },
        { id: 'c', label: '接受率越高说明采样越完美独立' },
      ],
      correctId: 'b',
      revealExplanation: '高接受率不等于好混合！步长过小每步几乎原地踏步，无法跨越低概率山谷；步长过大又屡屡落入极低密度区被拒绝，最优随机游走接受率常在 23%–45% 黄金窗。',
    },
    toggles: [
      {
        id: 'trapped-small-step',
        label: '破遍历混合：将提议步长 σ 压至 0.15 诱发单峰亚稳态陷阱',
        mode: 'preset-patch',
        hint: '观察高接受率假象下，直方图严重遗漏另一半双峰后验质量',
        patch: [{ controlIndex: 0, value: 0.15 }],
        collapseNote: '理论遍历性（$N\\to\\infty$ 收敛）在有限步长下会被高能垒亚稳态打败，真实贝叶斯计算必须用多链 $\\hat{R}$ 诊断与有效样本量 ESS 核验。',
      },
    ],
    coachingSeed: '为什么 Metropolis-Hastings 接收概率公式里不需要计算棘手的高维后验分母积分 $Z = \\int p(x|\\theta)p(\\theta)\\,\\mathrm{d}\\theta$？',
  },

  ito_bs: {
    labId: 'ito_bs',
    topicId: 'prb-stochastic',
    title: '几何布朗运动、伊藤修正项与 Black-Scholes 定价',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对几何布朗运动 $\\mathrm{d}S_t = \\mu S_t\\,\\mathrm{d}t + \\sigma S_t\\,\\mathrm{d}W_t$，固定漂移率 $\\mu = +0.10$，若把波动率 $\\sigma$ 暴力推高到 $0.60$，绝大多数单条股价样本路径的长期中位数走势会怎样？',
      options: [
        { id: 'a', label: '因 $\\mu = +10\\% > 0$，绝大多数路径稳步指数上涨' },
        { id: 'b', label: '因伊藤二阶项 $-\\frac{1}{2}\\sigma^2 = -0.18$ 压过 $\\mu = 0.10$，中位数路径呈指数衰减趋近于 $0$，仅靠极少数暴富尾路径撑起上升的均值！' },
        { id: 'c', label: '中位数永远等于初始价格 $S_0$' },
      ],
      correctId: 'b',
      revealExplanation: '伊藤引理给出 $\\mathrm{d}(\\ln S_t) = (\\mu - \\frac{1}{2}\\sigma^2)\\,\\mathrm{d}t + \\sigma\\,\\mathrm{d}W_t$。当 $\\sigma=0.60$ 时有效对数增长率为 $0.10 - 0.18 = -0.08 < 0$，典型轨迹必然归零！',
    },
    toggles: [
      {
        id: 'volatility-drag-collapse',
        label: '触发波动率拖累：拉满波动率 σ=65% 压垮正期望漂移',
        mode: 'preset-patch',
        hint: '观察尽管期望均值曲线向上，但中位数与绝大多数样本轨道持续下沉归零',
        patch: [
          { controlIndex: 0, value: 0.65 },
          { controlIndex: 2, value: 0.1 },
        ],
        collapseNote: '这是 $(\\mathrm{d}W_t)^2 = \\mathrm{d}t$ 带来的最惊人量化金融现实：忽略伊藤修正项会把负复利资产误判为稳赚资产！',
      },
    ],
    coachingSeed: '为什么用中点规则计算随机积分（Stratonovich）能保留普通微积分链式法则，而金融定价却必须使用左端点规则（Itô）？',
  },

  shannon_polar: {
    labId: 'shannon_polar',
    topicId: 'prb-info',
    title: '信道极化码（Polar）与香农-哈特利容量红线',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在二元擦除信道（擦除率 $\\varepsilon = 0.35$，理论香农容量 $C = 1 - \\varepsilon = 0.65$）中，将极化码传输码率 $R = K/N$ 强行推高至 $0.80 > C$，会发生什么？',
      options: [
        { id: 'a', label: '只要把码长 $N = 2^n$ 无限加长，误块率依然能压到 $0$' },
        { id: 'b', label: '突破香农容量红线 $R > C$，被迫启用高噪声劣质子信道，码长越长可靠传输越彻底崩溃（误码率趋向 1）' },
        { id: 'c', label: '误码率恒定在 $35\\%$ 不变' },
      ],
      correctId: 'b',
      revealExplanation: '香农有噪信道编码定理及其强逆定理划定了不可逾越的信息论铁幕：极化后仅有比例为 $C = 1-\\varepsilon$ 的子信道趋于无噪，一旦 $R > C$ 必然塞入彻底损坏的噪声子信道！',
    },
    toggles: [
      {
        id: 'exceed-shannon-capacity',
        label: '突破香农红线：令擦除率 ε=0.50 (C=0.50) 而强设码率 R=0.84',
        mode: 'preset-patch',
        hint: '观察信息位被迫溢入高擦除劣质子信道，通信可靠性全面坍塌',
        patch: [
          { controlIndex: 1, value: 0.5 },
          { controlIndex: 2, value: 0.84 },
        ],
        collapseNote: '香农容量不是工程经验值，而是由渐近均分性（AEP）与球面打包体积锁死的绝对数学物理边界。',
      },
    ],
    coachingSeed: '香农-哈特利公式 $C = B\\log_2(1 + \\mathrm{SNR})$ 中，如果把带宽 $B$ 无限拉大而保持总发射功率 $P$ 固定，信道容量 $C$ 会趋向无穷大吗？',
  },

  causal_dag: {
    labId: 'causal_dag',
    topicId: 'prb-causal',
    title: '因果图 d-分离、后门/对撞偏倚与 VC 泛化界',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在因果图结构 $X \\to C \\leftarrow Y$（$C$ 为共同结果/对撞因子，$X$ 与 $Y$ 之间原本无任何因果边）中，如果分析师强行在回归里“控制变量 $C$”，观测到的 $X$ 与 $Y$ 相关性会怎样？',
      options: [
        { id: 'a', label: '保持为 $0$，控制更多变量永远更安全' },
        { id: 'b', label: '打开原本被对撞节点阻断的路径，凭空制造出虚假的非零相关性（对撞选择偏倚）' },
        { id: 'c', label: '精准估计出 $X$ 对 $Y$ 的直接因果效应' },
      ],
      correctId: 'b',
      revealExplanation: '依据 Pearl 的 d-分离公理，对撞结构 $X\\to C\\leftarrow Y$ 默认天然阻断；一旦对 $C$ 条件化（如仅统计住院患者或名校录取生），路径瞬间导通触发“解释消除”伪相关！',
    },
    toggles: [
      {
        id: 'overfit-complexity-spike',
        label: '破泛化复杂度：拉满模型复杂度 d=14 且压缩样本量 N=30',
        mode: 'preset-patch',
        hint: '在统计学习模式观察训练误差归零而泛化测试误差急剧抬头（高 VC 过拟合）',
        patch: [
          { controlIndex: 1, value: 14 },
          { controlIndex: 2, value: 30 },
        ],
        collapseNote: '当模型复杂度 $d$ 逼近样本量 $N$ 时，经验风险最小化退化为死记硬背随机噪声，必须受 VC/Rademacher 复杂度正则化约束。',
      },
    ],
    coachingSeed: '为什么说单靠再多的观测数据（哪怕有十亿行联合分布表），如果不借助 DAG 因果假设或随机干预，就永远解不开辛普森悖论？',
  },

  // ==========================================================================
  // 7. DISCRETE (6 Labs)
  // ==========================================================================
  pagerank_markov: {
    labId: 'pagerank_markov',
    topicId: 'dsc-graph',
    title: 'PageRank 谷歌矩阵、悬挂节点与马尔可夫稳态',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在含“蜘蛛陷阱（仅有入边、内部死循环出不去的子图）”的网页有向图中，若将阻尼因子 $\\alpha$ 从 $0.85$ 推向 $0.99$（几乎关闭随机跳转），网络中其他正常网页的 PageRank 权重会怎样？',
      options: [
        { id: 'a', label: '所有网页权重趋于均匀分布' },
        { id: 'b', label: '几乎全部概率质量被死循环蜘蛛陷阱吸干，外部权威节点权重趋于归零，且幂迭代收敛极慢' },
        { id: 'c', label: '蜘蛛陷阱的权重降为 $0$' },
      ],
      correctId: 'b',
      revealExplanation: '佩龙-弗罗贝尼乌斯定理依赖不可约性；当 $\\alpha\\to 1$ 时谷歌矩阵第二大特征值 $|\\lambda_2| \\le \\alpha \\to 1$，谱隙消失且质量全部坍缩至吸收强连通分量！',
    },
    toggles: [
      {
        id: 'remove-damping-trap',
        label: '破不可约性：将阻尼系数 α 推至 0.99 诱发蜘蛛陷阱吸干效应',
        mode: 'preset-patch',
        hint: '观察吸收环路独占绝大多数 PageRank 权重且谱隙收窄',
        patch: [{ controlIndex: 0, value: 0.99 }],
        collapseNote: '谷歌 $1-\\alpha = 0.15$ 随机跳转项本质是对原始病态转移矩阵做秩-1 正化微扰，一举确保唯一严格正平稳分布与几何收敛速率 $\\alpha^k$。',
      },
    ],
    coachingSeed: '如果把随机跳转率 $1-\\alpha$ 设得太大（如 $\\alpha = 0.1$），PageRank 会收敛极快，但为什么这样排序会失去网络拓扑意义？',
  },

  comb_genfunc: {
    labId: 'comb_genfunc',
    topicId: 'dsc-comb',
    title: '卡特兰反射路径与线性递推特征根实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '阶数 $n = 4$ 的卡特兰数 $C_4 = \\frac{1}{5}\\binom{8}{4}$（合法 4 对括号匹配数 / 网格不越对角线路径数）精确等于多少？',
      expected: 14,
      tolerance: 0.5,
      min: 2,
      max: 30,
      step: 1,
      defaultValue: 8,
      symbol: 'C₄',
      unit: '种',
      revealExplanation: '卡特兰数序列为 $C_0=1, C_1=1, C_2=2, C_3=5, C_4=14, C_5=42$；由反射原理，越过对角线的坏路径精确等于 $\\binom{2n}{n-1}$，作差立得 $C_n = \\binom{2n}{n} - \\binom{2n}{n-1} = \\frac{1}{n+1}\\binom{2n}{n}$。',
    },
    toggles: [
      {
        id: 'double-root-resonance',
        label: '特征重根临界：设递推系数 c₁=2, c₂=-1（r²-2r+1=0 二重根）',
        mode: 'preset-patch',
        hint: '在递推模式下观察特征方程出现二重根 $r=1$ 时的多项式增长模式',
        patch: [
          { controlIndex: 1, value: 2 },
          { controlIndex: 2, value: -1 },
        ],
        collapseNote: '判别式 $c_1^2 + 4c_2 = 0$ 时特征根重并，单一几何级数 $r^n$ 不再张成二维解空间，必须补入 $n\\cdot r^n$（对应生成函数二重极点 $(1-rx)^{-2}$）。',
      },
    ],
    coachingSeed: '为什么合法括号序列、满二叉树形态数、凸 $(n+2)$ 边形三角剖分数这三种看似毫不相干的组合对象，计数全都等于卡特兰数 $C_n$？',
  },

  algo_dp_matroid: {
    labId: 'algo_dp_matroid',
    topicId: 'dsc-algo',
    title: '拟阵 Kruskal 贪心 vs 0-1 背包动态规划对比',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '对比「图最小生成树（Kruskal 按边权贪心）」与「0-1 背包（按价值重量比贪心）」，为何前者永远保证全局最优，后者却常常算错？',
      options: [
        { id: 'a', label: '因为图算法比背包算法时间复杂度更高' },
        { id: 'b', label: '因为图的无环森林集合构成拟阵（满足遗传与交换公理），而 0-1 背包离散容量约束违背拟阵交换公理' },
        { id: 'c', label: '只要物品按重量排序，0-1 背包贪心也能全局最优' },
      ],
      correctId: 'b',
      revealExplanation: 'Rado-Edmonds 拟阵定理刻画了贪心算法正确的精确充要结构边界：一旦可行集不再满足拟阵交换公理（如 0-1 背包整数块冲突），必须靠动态规划遍历状态转移表！',
    },
    toggles: [
      {
        id: 'knapsack-greedy-trap',
        label: '触发贪心陷阱：切换背包容量 W=10 对比贪心次优与 DP 最优',
        mode: 'preset-patch',
        hint: '切至 0-1 背包标签观察高性价比大件挤占容量导致总价值严格劣于 DP',
        patch: [{ controlIndex: 2, value: 10 }],
        collapseNote: '只有当物品允许任意切割（分数背包，化为均匀拟阵加权）时，性价比贪心才重获全局最优性。',
      },
    ],
    coachingSeed: '若把 0-1 背包的所有物品重量限制为全部相等（$w_i = 1$），可行集就变成了均匀拟阵，此时按价值降序贪心为什么突然又全局最优了？',
  },

  complexity_pnp: {
    labId: 'complexity_pnp',
    topicId: 'dsc-complexity',
    title: '多项式 vs 指数增长悬崖与 SAT 归约验证',
    capabilityDim: 'prediction',
    prediction: {
      type: 'magnitude',
      prompt: '当问题规模 $n$ 从 $10$ 仅翻 3 倍增至 $30$ 时，多项式算法 $n^3$ 增长了 $27$ 倍；而指数穷举算法 $2^n$ 的计算量大约暴涨了 $10^k$ 倍，这里的数量级指数 $k$ 约等于多少？',
      expected: 6,
      tolerance: 0.6,
      min: 0,
      max: 12,
      step: 1,
      defaultValue: 3,
      symbol: '10^k',
      unit: '倍',
      revealExplanation: '$2^{30} / 2^{10} = 2^{20} = 1{,}048{,}576 \\approx 10^6$！规模仅仅多 20 个变量，暴力穷举耗时便从毫秒撞穿百万倍悬崖，这正是 $\\mathbf{P}$ 与指数级穷举之间的鸿沟。',
    },
    toggles: [
      {
        id: 'exponential-cliff',
        label: '触发指数悬崖：将输入规模 n 拉满至 40 对比 P vs EXP',
        mode: 'preset-patch',
        hint: '观察 $2^{40} \\approx 1.1\\times 10^{12}$ 彻底甩开 $n^2, n^3$ 多项式曲线',
        patch: [{ controlIndex: 0, value: 40 }],
        collapseNote: '摩尔定律硬件提速 1000 倍，对 $O(2^n)$ 算法仅仅多解 $10$ 个变量；唯有突破算法复杂度类才能从根本上征服高维组合爆炸。',
      },
    ],
    coachingSeed: '为什么说如果明天有人为任意一个 NP-完全问题（如 3-SAT 或旅行商判定）找到了 $O(n^{100})$ 算法，整个 $\\mathbf{P} = \\mathbf{NP}$ 就立刻被证明成立？',
  },

  vcg_auction: {
    labId: 'vcg_auction',
    topicId: 'dsc-game',
    title: 'VCG 激励相容拍卖 vs 第一价格压价博弈实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在单物品二价密封拍卖（VCG 特例）中，你的真实估值为 $v_1 = 75$，假设不知对手出价。相比“老实报 $b_1 = 75$”，如果你尝试“压价报 $b_1 = 60$”或“虚报 $b_1 = 95$”，期望收益会如何变化？',
      options: [
        { id: 'a', label: '压价报 $60$ 收益严格更高，因为中标后付得更少' },
        { id: 'b', label: '无论压价还是抬价，收益都不可能超过如实报价 $b_1 = 75$，且会在对手出价落于区间内时严格受损' },
        { id: 'c', label: '虚报 $95$ 收益更高，因为必能赢下拍品' },
      ],
      correctId: 'b',
      revealExplanation: '在 VCG 中你中标后的支付价完全由对手最高报价 $b_{-1}$ 决定，与你的 $b_1$ 无关！压价只在 $60 < b_{-1} < 75$ 时让你错失正利润；抬价只在 $75 < b_{-1} < 95$ 时让你高价接盘亏钱。',
    },
    toggles: [
      {
        id: 'switch-first-price',
        label: '删机制公理：关闭 VCG 外部性定价（切为第一价格拍卖，激励相容崩溃）',
        mode: 'kernel-hook',
        hint: '开启后观察如实报价 $b_1=v_1$ 净收益瞬间归零，压价报价反占上风引发策略内卷',
        patch: [
          { controlIndex: 0, value: 75 },
          { controlIndex: 1, value: 58 },
        ],
        collapseNote: '一旦支付价直接挂钩自身报价 $b_1$，玩家效用函数与社会总福利解耦，诚实不再是占优策略，市场退化为猜忌压价博弈！',
      },
    ],
    coachingSeed: '既然 VCG 拍卖能强迫所有理性参与者讲真话并实现社会总福利最大化，为什么现实中很多政府频谱或广告拍卖仍需防范“买家串谋虚报”？',
  },

  quantum_lattice: {
    labId: 'quantum_lattice',
    topicId: 'dsc-quantum',
    title: '量子 Bloch 干涉、Shor 周期与高维坏基格规约',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在二维格密码几何演示中，当你把格基倾斜度 $k$ 从正交好基（$k=1$）拖向高度狭长倾斜坏基（$k=7$）时，格点集合本身与最近向量搜索（Babai 舍入）精度如何变化？',
      options: [
        { id: 'a', label: '格点集合本身改变，变成更稀疏的网格' },
        { id: 'b', label: '由幺模变换生成的格点集合完全不变，但坏基下的基本平行四边形极度狭长，经典舍入译码大概率出错失效！' },
        { id: 'c', label: '倾斜度越大，最近向量越容易寻找' },
      ],
      correctId: 'b',
      revealExplanation: '乘以行列式 $\\pm 1$ 的整数幺模矩阵绝不改变格点集合 $\\Lambda(B)$，但极大恶化基向量正交性——这正是抗量子格密码“公钥给坏基、私钥藏好基”的几何陷门！',
    },
    toggles: [
      {
        id: 'extreme-skew-bad-basis',
        label: '恶化格基正交性：拉满坏基倾斜度 k=7 击穿朴素舍入译码',
        mode: 'preset-patch',
        hint: '在格密码模式下观察极度狭长基平行四边形导致目标点落入错误格点',
        patch: [{ controlIndex: 2, value: 7 }],
        collapseNote: '低维可用 LLL 算法快速把坏基规约回好基，但在 500+ 高维格上，寻找近似短基成为连 Shor 量子算法也束手无策的硬壁垒。',
      },
    ],
    coachingSeed: 'Shor 量子算法为什么能多项式时间破解 RSA 和椭圆曲线，却无法用来破解基于容错学习（LWE）的格密码？两者的代数群结构有何核心差异？',
  },

  // ==========================================================================
  // 8. OPTIMIZATION (6 Labs)
  // ==========================================================================
  numerical_krylov: {
    labId: 'numerical_krylov',
    topicId: 'opt-numerical',
    title: '龙格振荡 vs 切比雪夫插值与共轭梯度条件数',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '用高阶多项式对光滑函数 $f(x) = \\frac{1}{1+25x^2}$ 在 $[-1,1]$ 上做「等距节点插值」，把多项式阶数 $n$ 从 $4$ 暴力提高到 $18$ 时，区间两端的最大误差会？',
      options: [
        { id: 'a', label: '随阶数升高迅速指数收敛至 $0$' },
        { id: 'b', label: '在边界附近爆发剧烈龙格（Runge）振荡，阶数越高最大误差反而越大！' },
        { id: 'c', label: '误差停滞在一个固定小常数不再变化' },
      ],
      correctId: 'b',
      revealExplanation: '等距节点的勒贝格常数按 $O(2^n / (n\\ln n))$ 爆炸增长，且该函数在复平面 $\\pm 0.2i$ 处有极点落入等距收敛域内；改用边界加密的切比雪夫节点即可将勒贝格常数压到 $O(\\ln n)$ 彻底消除龙格现象！',
    },
    toggles: [
      {
        id: 'runge-and-illcond',
        label: '触发数值病态：阶数拉满 n=18（龙格爆炸）+ 条件数 κ=60',
        mode: 'preset-patch',
        hint: '观察等距插值边界飞出画布，以及狭长等高线下最速下降锯齿远慢于共轭梯度',
        patch: [
          { controlIndex: 0, value: 18 },
          { controlIndex: 1, value: 60 },
        ],
        collapseNote: '条件数 $\\kappa(A)$ 决定了梯度法的锯齿震荡程度：最速下降需 $O(\\kappa)$ 步，而共轭梯度凭借 $A$-正交性只需 $O(\\sqrt{\\kappa})$ 步（精确算术下至多 $d$ 步）。',
      },
    ],
    coachingSeed: '为什么共轭梯度法在 $d$ 维对称正定二次问题中，每步只记前一个搜索方向、无需保存历史所有方向，却能神奇地保证与之前所有搜索方向全 $A$-共轭？',
  },

  simplex_polytope: {
    labId: 'simplex_polytope',
    topicId: 'opt-convex',
    title: '线性规划多面体顶点、互补松弛与影子价格实验室',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在线性规划可行多面体中，若当前最优顶点处的某条资源约束 $g_1(x^*) < b_1$ 是**非激活（尚有富余）**的，此时微调提高该资源上限 $b_1$，最优目标值 $z^*$ 的边际变化率（影子价格 $\\lambda_1 = \\partial z^*/\\partial b_1$）等于多少？',
      options: [
        { id: 'a', label: '严格大于 $0$，资源越多利润必越高' },
        { id: 'b', label: '严格等于 $0$（KKT 互补松弛条件 $\\lambda_1(g_1(x^*)-b_1) = 0$）' },
        { id: 'c', label: '等于负的目标斜率' },
      ],
      correctId: 'b',
      revealExplanation: '互补松弛铁律：尚未用完的富余资源不是当前瓶颈，多买一单位该资源对最优利润的边际贡献（对偶变量 / 影子价格）精确为 $0$！',
    },
    toggles: [
      {
        id: 'break-convexity',
        label: '删公理：破坏凸性假设（注入非凸凹陷，局部极值与全局极值分裂）',
        mode: 'kernel-hook',
        hint: '开启后观察非凸可行域/目标催生虚假局部最优，KKT 与单纯形爬坡卡死在次优陷阱',
        patch: [{ controlIndex: 0, value: 14.5 }],
        collapseNote: '凸性是“局部最优即全局最优”与强对偶零间隙的基石；一旦破坏凸性，单纯形沿棱爬坡和一阶 KKT 判据全部失去全局保证。',
      },
    ],
    coachingSeed: '如果一个凸规划问题的所有目标与约束都是凸函数，为什么在缺少 Slater 严格内点条件时，仍然可能找不到任何 KKT 乘子？',
  },

  ot_flow: {
    labId: 'ot_flow',
    topicId: 'opt-variational',
    title: '变分最速路径、最优传输 Wasserstein 测地流',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在两个支撑集互不相交的高斯分布之间做插值（$t \\in [0,1]$），「线性欧氏概率混合 $(1-t)\\mu_0 + t\\mu_1$」与「Wasserstein 最优传输测地流」的视觉形态有何根本区别？',
      options: [
        { id: 'a', label: '两者完全重合，都是把一座山峰平滑平移过去' },
        { id: 'b', label: '欧氏混合是原地此消彼长（瞬间传质），而 Wasserstein 测地流把概率质量作为一个整体沿着最短几何路径连续滑动搬运' },
        { id: 'c', label: 'Wasserstein 流会让总概率质量中途大于 1' },
      ],
      correctId: 'b',
      revealExplanation: 'Wasserstein-2 距离的动态变分刻画（Benamou-Brenier 公式）最小化动能泛函 $\\int\\!\\int \\rho_t |v_t|^2$，天然产生保质量、沿测地线平滑搬移的输运流！',
    },
    toggles: [
      {
        id: 'high-entropy-blur',
        label: '过强熵正则：拉满 Sinkhorn 熵权重 ε=0.80 模糊最优传输计划',
        mode: 'preset-patch',
        hint: '观察大 $\\varepsilon$ 下稀疏确定的 Monge 映射退化为弥散模糊的独立乘积耦合',
        patch: [{ controlIndex: 0, value: 0.8 }],
        collapseNote: 'Sinkhorn 算法以 $O(\\varepsilon)$ 的传输模糊度偏差换取了指数级矩阵迭代加速，在生成模型与域适应中构成精度-算力核心权衡。',
      },
    ],
    coachingSeed: '为什么在生成模型训练中，当真实数据流形与生成分布支撑不重叠时，KL 散度会出现梯度爆炸或消失，而 Wasserstein 距离依然给出光滑有意义的梯度？',
  },

  fem_poisson: {
    labId: 'fem_poisson',
    topicId: 'opt-fem',
    title: '一维/二维泊松方程有限元弱形式与网格收敛阶',
    capabilityDim: 'prediction',
    prediction: {
      type: 'scale_exp',
      prompt: '使用连续分段线性单元（$P_1$ 帽子基函数）求解光滑泊松方程 $-u\'\' = f$，将网格单元数 $N$ 加倍（步长 $h$ 减半）时，解的 $L^2$ 均方误差按 $O(h^p)$ 缩小，这里的理论收敛阶 $p$ 等于多少？',
      expected: 2,
      tolerance: 0.25,
      min: 0,
      max: 4,
      step: 0.5,
      defaultValue: 1,
      symbol: 'p',
      unit: '阶 (hᵖ)',
      revealExplanation: '由 Céa 引理与 Aubin-Nitsche 对偶论证，线性 $P_1$ 有限元在能量范数（$H^1$）下收敛阶为 $O(h^1)$，在 $L^2$ 范数下收敛阶达到二阶 $O(h^2)$——网格加密 1 倍，误差骤降为 $1/4$！',
    },
    toggles: [
      {
        id: 'ultra-coarse-mesh',
        label: '极限粗网格：将单元数压低至 N=3 观察伽辽金正交投影误差',
        mode: 'preset-patch',
        hint: '观察仅用 3 个折线单元时，有限元解在节点处精确插值但在区间中部显著偏离光滑真解',
        patch: [{ controlIndex: 0, value: 3 }],
        collapseNote: '哪怕网格极粗，$P_1$ 伽辽金解依然严格满足能量正交性 $a(u-u_h, v_h)=0$，在 $H^1$ 能量意义下已经是该粗网格空间能做到的最优逼近！',
      },
    ],
    coachingSeed: '为什么有限元弱形式分部积分后，Dirichlet 固定位移边界条件必须强加在函数空间上（本质边界），而 Neumann 受力通量条件却自然出现在右端积分项里（自然边界）？',
  },

  nonconvex_admm: {
    labId: 'nonconvex_admm',
    topicId: 'opt-sgd',
    title: '非凸鞍点逃逸 SGD 与 ADMM 增广拉格朗日分裂',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '在随机梯度下降（SGD）以恒定正学习率 $\\eta$ 优化带噪目标时，如果学习率设得过大超过 $2/L$，或者一直保持恒定步长不衰减，分别会发生什么？',
      options: [
        { id: 'a', label: '无论步长多大，SGD 都能收敛到精确全局最小点' },
        { id: 'b', label: '超过 $2/L$ 直接剧烈震荡发散；恒定小步长虽不发散但会在极小点周围形成半径 $O(\\eta\\sigma^2)$ 的稳态噪声云团永不归零' },
        { id: 'c', label: '噪声越大会让恒定步长收敛越精确' },
      ],
      correctId: 'b',
      revealExplanation: '稳定上界 $\\eta < 2/L$ 控制确定性梯度不炸裂；而随机梯度噪声方差由步长平方和 $\\sum \\eta_t^2 < \\infty$ 控制，不衰减步长就无法把噪声稳态半径压为零！',
    },
    toggles: [
      {
        id: 'drop-augmented-rho',
        label: '删公理：关闭 ADMM 二次增广罚项（$\\rho \\to 0$，退化为普通对偶上升震荡）',
        mode: 'kernel-hook',
        hint: '开启后观察 ADMM 原始/对偶残差拒绝收敛、在约束边界来回剧烈震荡',
        patch: [
          { controlIndex: 0, value: 0.12 },
          { controlIndex: 1, value: 0.26 },
          { controlIndex: 2, value: 0.15 },
        ],
        collapseNote: '增广项 $\\frac{\\rho}{2}\\|Ax+Bz-c\\|^2$ 是 ADMM 对非严格凸（如 L1 稀疏）问题依然全局收敛的定海神针，删去它即退化为脆弱的普通拉格朗日对偶上升。',
      },
    ],
    coachingSeed: '为什么在高维非凸深度学习优化里，适度的随机小批量梯度噪声不仅不是障碍，反而能帮算法迅速滚离鞍点并偏爱更平坦的泛化谷地？',
  },

  sparse_l1: {
    labId: 'sparse_l1',
    topicId: 'opt-sparse',
    title: '压缩感知欠采样：$L_2$ 伪影 vs $L_1$ 稀疏精确重构',
    capabilityDim: 'prediction',
    prediction: {
      type: 'choice',
      prompt: '当观测方程数远少于信号维度（如欠采样率 $M/N = 35\\%$）但原信号仅含极少数尖峰（稀疏）时，对比最小能量 $L_2$ 解与稀疏 $L_1$（ISTA）解，哪一个能无伪影精确还原尖峰？',
      options: [
        { id: 'a', label: '$L_2$ 解更光滑准确，因为二次函数严格凸可微' },
        { id: 'b', label: '$L_2$ 把欠采样能量涂抹成满屏非零伪影波纹，而 $L_1$ 凭借菱形单位球尖角精准锁死坐标轴稀疏支撑！' },
        { id: 'c', label: '欠定线性方程组无穷多解，任何优化准则都绝不可能复原原信号' },
      ],
      correctId: 'b',
      revealExplanation: '在受限等距性质（RIP）成立下，凸 $\\ell_1$ 最小化以压倒性高概率等价于 NP-难的 $\\ell_0$ 最稀疏解；当采样率跌破相变门槛 $M < O(s\\log(N/s))$ 时才开始重构失败！',
    },
    toggles: [
      {
        id: 'below-rip-phase-transition',
        label: '跌破压缩感知相变阈值：将采样率 M/N 压低至 20%',
        mode: 'preset-patch',
        hint: '观察观测数低于 $O(s\\log(N/s))$ 信息论下界后，连 $\\ell_1$ 稀疏恢复也开始产生漏峰或假峰',
        patch: [
          { controlIndex: 0, value: 20 },
          { controlIndex: 1, value: 0.02 },
        ],
        collapseNote: 'Donoho-Tanner 相变曲线划定了稀疏恢复的精确边界：稀疏度 $s$ 与测量数 $M$ 必须匹配，过度欠采样会违反 RIP 导致原解与假解在测量空间不可区分。',
      },
    ],
    coachingSeed: '如果在 LASSO 稀疏恢复中把正则化系数 $\\lambda$ 调得极大，软阈值算子 $S_\\lambda(z)$ 会把所有分量压成 $0$；那么 $\\lambda$ 过小和过大分别对应哪两种失败模式？',
  },
};

// 首页 3 秒直觉 Hero 沙盒可选先验预测提示（供 Explore/Train 轻量引导，不污染 LAB_FP_PROTOCOLS 的 48 键集合）
export const HERO_FP_HINTS = {
  fourier: {
    tabId: 'fourier',
    title: '傅里叶方波合成 · Gibbs 过冲直觉',
    prompt: '把奇数谐波阶数 $N$ 从 $1$ 一直拖到 $21$ 甚至无穷大，方波跳变点旁的过冲尖峰高度会消失吗？',
    expectedHint: '不会消失！无论 $N$ 多大，间断点旁恒保留约 $9\\%$ 的 Gibbs 过冲，只是宽度向间断点压缩（$L^2$ 收敛但非一致收敛）。',
  },
  gd: {
    tabId: 'gd',
    title: '狭谷梯度下降 · 步长稳定界与动量加速',
    prompt: '在椭球狭谷 $f(x,y)=\\frac{1}{2}(0.4x^2 + 3.6y^2)$ 中，学习率 $\\eta$ 跨过临界阈值 $2/L = 2/3.6 \\approx 0.556$（无动量时）会发生什么？',
    expectedHint: '沿最陡曲率轴 $y$ 的迭代系数 $1 - 3.6\\eta < -1$，轨迹不再收敛而是撞墙锯齿式指数发散！',
  },
  robust: {
    tabId: 'robust',
    title: 'L2 vs L1 稳健回归 · 离群点杠杆崩塌',
    prompt: '把单个红色离群点垂直向下剧烈拖远时，$L_2$ 最小二乘直线与 $L_1$ 绝对值回归直线谁纹丝不动？',
    expectedHint: '$L_2$ 梯度正比于残差大小被单个野值疯狂拉偏；$L_1$ 梯度仅取符号 $\\pm 1$（有界影响函数），稳如泰山！',
  },
};

