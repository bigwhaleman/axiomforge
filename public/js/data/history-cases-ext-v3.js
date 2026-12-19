// 数理经纬 · AxiomForge V3.0 — 新增 6 座历史里程碑与 4 项跨学科案例
// 严格遵循 _spec/V3_CONTRACT.md 第 4、5 节 Schema 与全站 ID 字典

export const MILESTONES_V3 = [
  {
    id: 'his-liuhui-qin',
    eraId: 'medieval',
    year: 263,
    yearLabel: '263–1247 年',
    title: '《九章算术注》割圆术、方程消元与大衍求一术',
    figures: '刘徽、秦九韶',
    bottleneck: '古代天文历法推算、大型水利土木与田亩赋税亟需高精度圆周率、多元线性方程组机械化消元以及多周期同余历元同步算法，单靠经验试算既低效又难以控错。',
    breakthrough: '刘徽在《九章算术注》中以「割之弥细，所失弥少」的割圆术建立内接外切多边形极限逼近与误差界，并阐明「方程术」直除法（早于西方千年的高斯消元）；秦九韶在《数书九章》创立「大衍求一术」给出中国剩余定理通用算法与高次方程秦九韶-霍纳算法。',
    formulaLatex: 'S_{2n} < S_{\\circ} < S_{2n} + (S_{2n}-S_n), \\qquad x \\equiv \\sum_{i=1}^{k} r_i M_i y_i \\pmod{M}',
    newDiscipline: '构造性算法数学、线性消元法与同余数论',
    modernImpact: '刘徽的无穷细分逼近思想直通现代数值分析误差界理论；直除矩阵消元成为一切科学计算线性求解器的核心；大衍求一术（CRT）则直接用于当代 RSA 公钥密码解密加速、多频雷达解模糊与并行大数算术。',
    lagYears: '约 700–1700 年 → 现代数值线性代数、雷达测距与 RSA-CRT 密码加速',
    topicIds: ['fnd-number', 'alg-matrix', 'ana-series', 'opt-numerical'],
    caseIds: ['case-rsa-ecc', 'case-quantum-lattice'],
    researchPrompt: '请对比刘徽割圆术的「上下界夹逼 + 外推加速（理查森外推雏形）」与古希腊阿基米德穷竭法的异同，并展示秦九韶-霍纳法则如何将 $n$ 次多项式求值乘法次数从 $O(n^2)$ 降至 $n$ 次且提升浮点数值稳定性。',
    coords: { x: 148, y: 295 }
  },
  {
    id: 'his-pascal-bayes',
    eraId: 'early-modern',
    year: 1654,
    yearLabel: '1654–1763 年',
    title: '赌徒分金与贝叶斯定理：概率推断诞生',
    figures: '帕斯卡、费马、贝叶斯、拉普拉斯',
    bottleneck: '人类此前把偶然与随机视为命运不可测的神秘领域，既无法公平分配中途中断的赌局奖金，也缺乏从有限噪声观测中反向更新「原因成立概率」的定量法则。',
    breakthrough: '1654 年帕斯卡与费马通过书信求解「分点问题」，首次创立数学期望与组合概率论；一个世纪后，贝叶斯与拉普拉斯系统建立逆概率公式，将「先验信念」与「观测似然」精确融合为后验分布。',
    formulaLatex: 'P(H\\mid E) = \\frac{P(E\\mid H)\\,P(H)}{\\sum_k P(E\\mid H_k)\\,P(H_k)}',
    newDiscipline: '古典概率论、贝叶斯统计推断与决策期望论',
    modernImpact: '概率从赌场游戏跃升为科学归纳推理的通用逻辑引擎：从拉普拉斯反推土星质量，到二战图灵用贝叶斯权重破译恩尼格玛密码，再到当代垃圾邮件过滤、医疗诊断、自动驾驶感知融合与因果反事实推断。',
    lagYears: '约 180–350 年 → 现代贝叶斯统计、信号滤波、AI 概率图模型与因果推断',
    topicIds: ['prb-bayes', 'prb-clt', 'prb-inference', 'dsc-comb'],
    caseIds: ['case-kalman-apollo', 'case-causal-policy'],
    researchPrompt: '请复盘 1654 年帕斯卡与费马用「递归期望树」和「组合计数」两种截然不同的方法解决分点问题，并探讨贝叶斯学派（参数是随机变量）与频率学派（参数是固定真值）在现代小样本科研与 A/B 测试中的互补关系。',
    coords: { x: 258, y: 262 }
  },
  {
    id: 'his-lebesgue-kolmogorov',
    eraId: 'twentieth',
    year: 1902,
    yearLabel: '1902–1933 年',
    title: '勒贝格测度与柯尔莫哥洛夫概率公理化',
    figures: '勒贝格、柯尔莫哥洛夫',
    bottleneck: '19 世纪末的黎曼积分面对处处不连续函数（如狄利克雷函数）与函数列极限交换频频崩溃；同时希尔伯特第六问题悬而未决——概率论长期停留在直观组合层面，无法严密处理连续随机过程与无穷维采样。',
    breakthrough: '勒贝格颠覆黎曼「切定义域」思路，改为「按值域分层称重」建立勒贝格测度与完备 $L^p$ 空间，解锁控制收敛定理；1933 年柯尔莫哥洛夫一举将概率定义为满足三条公理的归一测度空间 $(\\Omega, \\mathcal{F}, \\mathbb{P})$。',
    formulaLatex: '\\int_E f\\,\\mathrm{d}\\mu = \\lim_{n\\to\\infty}\\sum_k y_k\\,\\mu(E_k), \\qquad \\mathbb{P}\\!\\left(\\bigsqcup_{n=1}^{\\infty} A_n\\right) = \\sum_{n=1}^{\\infty}\\mathbb{P}(A_n)',
    newDiscipline: '实变函数论、测度论与现代公理化概率论',
    modernImpact: '彻底打通了分析学与概率论的任督二脉：没有勒贝格测度与柯尔莫哥洛夫公理，就没有严谨的傅里叶 $L^2$ 理论、伊藤随机微积分、金融衍生品鞅定价、量子力学算子谱理论以及高维最优传输生成模型。',
    lagYears: '约 15–70 年 → 现代随机过程、量化金融定价、泛函 PDE 与扩散生成 AI',
    topicIds: ['ana-measure', 'ana-functional', 'prb-bayes', 'prb-stochastic', 'fnd-set'],
    caseIds: ['case-itos-risk', 'case-ot-gen'],
    researchPrompt: '请用「数硬币时按位置逐枚累加（黎曼）vs 按面值归堆再乘数量（勒贝格）」的直觉解释勒贝格积分为何更强大，并说明柯尔莫哥洛夫如何用 $\\sigma$-代数与条件期望的拉东-尼科迪姆导数统一离散与连续概率。',
    coords: { x: 682, y: 140 }
  },
  {
    id: 'his-grothendieck-category',
    eraId: 'twentieth',
    year: 1945,
    yearLabel: '1945–1960 年',
    title: '范畴论、层论与概形：现代数学语言大重构',
    figures: '艾伦伯格、麦克莱恩、格罗滕迪克',
    bottleneck: '20 世纪中叶代数拓扑、数论与代数几何各自发展出极度繁复的局部坐标工具，数学家隐约察觉不同分支存在深刻同构（如「自然同构」与韦伊猜想），却缺乏跨学科统一表述的元语言。',
    breakthrough: '艾伦伯格与麦克莱恩提炼出「对象—态射—函子—自然变换」的范畴论，用箭头关系而非内部元素定义数学结构；格罗滕迪克进一步以概形（Scheme）、层上同调与拓扑斯彻底重构代数几何，让数论与几何融为一体。',
    formulaLatex: '\\mathrm{Nat}(\\mathrm{Hom}_{\\mathcal{C}}(A, -),\\, F) \\cong F(A), \\qquad X = \\operatorname{Spec}(R)',
    newDiscipline: '范畴论、同调代数与现代概形代数几何',
    modernImpact: '不仅直接催生了韦伊猜想与费马大定理的终极攻克，更在半个世纪后深度渗透计算机科学：函数式编程（Haskell Monad）、类型论与 Lean 形式化证明、量子信息张量网络以及拓扑数据分析均以函子与自然变换为核心抽象。',
    lagYears: '约 30–60 年 → 函数式编程类型系统、形式化证明器、TDA 与量子电路语义',
    topicIds: ['fnd-category', 'alg-geometry', 'geo-topology', 'geo-symplectic'],
    caseIds: ['case-tda-protein', 'case-quantum-lattice'],
    researchPrompt: '请以米田引理「一个对象完全由它与其他所有对象之间的态射关系所决定」为核心，剖析这种从「内部集合元素论」转向「外部关系结构论」的哲学飞跃，如何启发软件接口抽象、知识图谱嵌入与物理规范场对偶。',
    coords: { x: 784, y: 110 }
  },
  {
    id: 'his-montecarlo-simplex',
    eraId: 'twentieth',
    year: 1947,
    yearLabel: '1947–1953 年',
    title: '蒙特卡洛 MCMC 与单纯形法：计算科学崛起',
    figures: '乌拉姆、冯·诺依曼、梅特罗波利斯、丹齐格',
    bottleneck: '核物理中子输运的高维积分与战后庞大军工物流调度同时撞上解析求解的绝对墙壁：维度超过 10 后经典网格积分遭遇指数级「维数灾难」，而数百约束的线性规划亦无系统寻优步骤。',
    breakthrough: '乌拉姆、冯·诺依曼与梅特罗波利斯等人反其道而行之，用伪随机抽样与细致平衡马尔可夫链（MCMC）将高维积分误差解耦于维度；同年丹齐格创立单纯形法，沿凸多面体顶点高效跃迁求解大规模线性规划。',
    formulaLatex: '\\alpha(x\\to x\') = \\min\\!\\left(1,\\,\\frac{\\pi(x\')q(x\\mid x\')}{\\pi(x)q(x\'\\mid x)}\\right), \\qquad \\min_{Ax=b,\\,x\\ge 0} c^\\top x',
    newDiscipline: '计算统计学、马尔可夫链蒙特卡洛（MCMC）与数学规划运筹学',
    modernImpact: '共同奠定了现代「计算科学」作为与理论、实验并列的第三科研范式：MCMC 成为贝叶斯统计、粒子物理格点模拟与蛋白分子采样的标配，单纯形法与后续随机梯度/内点法则驱动全球供应链、电力市场与大规模机器学习训练。',
    lagYears: '仅 5–20 年 → 全球航空能源优化调度、现代贝叶斯计算与大数据随机优化',
    topicIds: ['prb-inference', 'opt-convex', 'opt-numerical', 'opt-sgd', 'dsc-algo'],
    caseIds: ['case-simplex-logistics', 'case-causal-policy'],
    researchPrompt: '请从维数灾难的视角对比确定性网格积分（误差 $O(N^{-1/d})$）与蒙特卡洛随机采样（误差 $O(N^{-1/2})$ 与维度 $d$ 无关）的本质差异，并解释 Metropolis-Hastings 接收准则为何无需知道后验分布的归一化常数 $Z$ 就能精确采样。',
    coords: { x: 796, y: 245 }
  },
  {
    id: 'his-pearl-shor',
    eraId: 'contemporary',
    year: 1994,
    yearLabel: '1994–2000 年',
    title: 'Shor 量子算法与 Pearl 因果革命',
    figures: '彼得·肖尔、朱迪亚·珀尔',
    bottleneck: '经典计算时代两大根深蒂固的假设在世纪之交同时遭遇颠覆：其一认为大整数分解对一切物理计算设备都具指数难度；其二认为统计学只能量化观测相关性，无法用严格数学语言形式化「干预与反事实因果」。',
    breakthrough: '1994 年肖尔利用量子傅里叶变换提取模幂周期，提出多项式时间分解大整数的 Shor 算法，震动全球密码学界并引爆后量子格密码浪潮；同期珀尔创立结构因果模型（SCM）与 $do$-演算，建立「关联—干预—反事实」因果之梯。',
    formulaLatex: '\\mathrm{QFT}|x\\rangle = \\frac{1}{\\sqrt{N}}\\sum_{k=0}^{N-1} e^{2\\pi i xk/N}|k\\rangle, \\qquad P(Y\\mid do(X=x)) = \\sum_z P(Y\\mid X=x, Z=z)P(Z=z)',
    newDiscipline: '量子计算与后量子密码学、形式化因果推断科学',
    modernImpact: '推动 NIST 制定全球新一代后量子格密码标准（ML-KEM/ML-DSA）以重筑未来互联网安全底座；Pearl 因果推断则彻底革新流行病学、公共政策评估、精准医疗与可信赖 AI 的去偏泛化机制。',
    lagYears: '约 10–30 年 → 全球后量子密码迁移、因果 AI 与循证公共政策评估',
    topicIds: ['dsc-quantum', 'prb-causal', 'fnd-primes', 'dsc-complexity'],
    caseIds: ['case-quantum-lattice', 'case-causal-policy', 'case-rsa-ecc'],
    researchPrompt: '请结合 Shor 算法将「因数分解」归约到「量子周期寻找」的数学巧思，与 Pearl 因果图用「后门截断（图手术）」消除混杂偏倚的机制，探讨当代科研中「重塑计算物理载体」与「升级统计推理语言」两类范式革命。',
    coords: { x: 920, y: 125 }
  }
];

export const CASES_V3 = [
  {
    id: 'case-slam-projective',
    domainId: 'aero-nav',
    title: '射影单应变换与视觉 SLAM / 航天光学导航',
    subtitle: '用齐次坐标与对极几何从二维相机像素实时重建三维时空轨迹',
    impactMetric: '支撑火星探测光学着陆、无人机避障与 AR 厘米级实时空间建图',
    mathCore: '射影几何 · 齐次坐标 · 3×3 单应/本质矩阵 SVD · 李群非线性最小二乘',
    formulaLatex: '\\lambda\\tilde{\\mathbf{u}} = K[R\\mid\\mathbf{t}]\\tilde{\\mathbf{X}}, \\qquad \\tilde{\\mathbf{u}}_2^\\top F\\tilde{\\mathbf{u}}_1 = 0, \\qquad \\tilde{\\mathbf{u}}_2 \\sim H\\tilde{\\mathbf{u}}_1',
    painPoint: '火星着陆器或室内无人机在无 GPS 信号环境下仅靠单目/双目相机观察地面特征点：三维世界经针孔投影压缩到二维像平面后深度彻底丢失，平行线相交于灭点，如何在毫秒级同时算出相机自身六自由度位姿与环境三维地图？',
    mathAbstraction: '放弃欧氏空间中难以线性化的除法透视投影，将二维像素与三维点提升一维至射影空间齐次坐标 $\\tilde{\\mathbf{u}}=(u,v,1)^\\top$，把刚体旋转平移与相机透视统合为线性矩阵乘法；两帧视图间则由秩 2 的基础矩阵 $F$ 与平面单应矩阵 $H$ 锚定严格的对极几何约束。',
    variables: [
      { symbol: 'K \\in \\mathbb{R}^{3\\times 3}', meaning: '相机内参矩阵，编码焦距与光心像素坐标' },
      { symbol: 'R \\in SO(3),\\, \\mathbf{t} \\in \\mathbb{R}^3', meaning: '相机在世界坐标系中的三维旋转矩阵与平移向量' },
      { symbol: 'H \\in \\mathbb{P}GL(3)', meaning: '平面单应变换矩阵，保持共线与交比不变，由 4 对匹配点即可线性求解' },
      { symbol: 'E = [\\mathbf{t}]_\\times R', meaning: '本质矩阵，经奇异值分解 SVD 即可直接恢复两帧间相对旋转与平移方向' }
    ],
    breakthroughLever: '齐次坐标化繁为简，把透视除法变为射影线性变换；配合 RANSAC 剔除误匹配、SVD 分解本质/单应矩阵初值，再用稀疏光束法平差（Bundle Adjustment）在 $SE(3)$ 李代数切空间做数值高斯-牛顿迭代，实现了航天着陆器与消费级设备的实时高精度视觉导航。',
    researchTransferKey: '当观测模型包含「非线性除法透视」或「无穷远奇点」时，尝试升一维进入齐次射影空间将变换线性化，再利用 SVD 提取几何不变量初值，最后在流形切空间做稀疏数值精修。',
    transferExamples: [
      '卫星遥感影像多视角正射拼接与三维实景城市重建：基于单应变换与稀疏光束平差无缝配准万张航拍图',
      '自动驾驶多相机鸟瞰图（BEV）空间转换：利用内外参射影矩阵将环视像素精确反投至统一三维车体网格',
      '微创手术内窥镜实时三维定位：在弱纹理软组织环境中融合对极几何与光流追踪辅助外科医生精准导航'
    ],
    topicIds: ['geo-projective', 'alg-matrix', 'alg-tensor', 'opt-numerical'],
    milestoneIds: ['his-descartes', 'his-riemann', 'his-kalman-fft'],
    demoType: 'projective_voronoi',
    researchPrompt: '请结合射影几何齐次坐标、交比不变量与本质矩阵 SVD 分解的数学链条，帮我分析我的多视角三维重建、传感器外参标定或视觉定位课题中的退化构型问题，并给出数值稳健的估计流程。'
  },
  {
    id: 'case-turing-morphogenesis',
    domainId: 'med-bio',
    title: '图灵反应-扩散方程与生物斑图形态发生',
    subtitle: '以扩散驱动失稳揭秘胚胎发育与豹纹斑马纹的自组织数学密码',
    impactMetric: '开启数学生物学形态发生理论，并启发生物合成材料与类器官自组装设计',
    mathCore: '非线性耦合 PDE · 反应-扩散系统 · 线性化色散关系 · 图灵分岔不稳定性',
    formulaLatex: '\\frac{\\partial u}{\\partial t} = D_u \\nabla^2 u + f(u,v), \\qquad \\frac{\\partial v}{\\partial t} = D_v \\nabla^2 v + g(u,v) \\quad (D_v \\gg D_u)',
    painPoint: '受精卵最初是一团高度对称、化学成分几乎完全均匀的细胞球，而扩散按物理直觉本应把浓度差异抹平——那么生命体究竟是如何打破对称性，自发「长出」周期精准的斑马条纹、猎豹斑点、手指分叉与珊瑚褶皱的？',
    mathAbstraction: '1952 年图灵抛开具体基因细节，提出仅含两种形态发生素的非线性耦合偏微分方程：短程自激的「激活剂 $u$」与远程扩散的「抑制剂 $v$」。当 $D_v \\gg D_u$ 时，原本在无扩散均匀态下完全稳定的化学反应，竟会在某一特定空间波数 $k^*$ 处发生特征值穿越零点的「扩散驱动失稳」！',
    variables: [
      { symbol: 'u(\\mathbf{x},t),\\, v(\\mathbf{x},t)', meaning: '激活剂与抑制剂形态发生素在空间与时间上的浓度场' },
      { symbol: 'D_u, D_v', meaning: '两类分子的扩散系数，关键对称破缺条件为抑制剂扩散远快于激活剂' },
      { symbol: 'f(u,v),\\, g(u,v)', meaning: '局部非线性生化反应动力学项（如 Gray-Scott 催化消耗模型）' },
      { symbol: '\\lambda(k^2)', meaning: '傅里叶波数 k 对应的线性化增长率色散曲线，其正峰值决定斑图特征波长' }
    ],
    breakthroughLever: '对均匀稳态施以微小傅里叶扰动 $e^{\\lambda t + i\\mathbf{k}\\cdot\\mathbf{x}}$，即可解析算出存在唯一失稳波段 $k_1 < k < k_2$：局部激活放大微小涨落，而快速逃逸的抑制剂在周围筑起「隔离护城河」，非线性饱和后便自发锁死为稳定、抗扰动的斑点、迷宫或条纹！',
    researchTransferKey: '在研究多尺度自组织与对称破缺现象时，排查是否存在「局部正反馈激活 + 远距离负反馈抑制」的耦合机制，并通过对线性化算子做傅里叶色散分析预测涌现结构的特征尺度。',
    transferExamples: [
      '纳米多孔海水淡化反渗透膜制备：利用界面聚合反应-扩散图灵机制，精准生长出高通量纳米级褶皱膜结构',
      '半干旱生态系统植被条带与荒漠化预警：将水分快速扩散与植物局部固水建模为图灵方程，预测生态崩溃临界点',
      '人工组织工程与类器官空间分化诱导：通过合成生物学调控信号分子扩散比，编程细胞自发形成目标微结构'
    ],
    topicIds: ['dyn-nonlinear-pde', 'dyn-pde', 'dyn-ode', 'ana-series'],
    milestoneIds: ['his-godel-turing', 'his-fourier', 'his-newton-leibniz'],
    demoType: 'nonlinear_pde',
    researchPrompt: '请结合图灵反应-扩散方程的线性稳定性色散分析（雅可比矩阵 + 扩散对角项 $D k^2$），帮我为我的自组织、相分离或非线性时空演化课题推导发生对称破缺的参数临界条件与特征波长。'
  },
  {
    id: 'case-quantum-lattice',
    domainId: 'ai-compute',
    title: 'Shor 量子周期发现与后量子高维格密码防线',
    subtitle: '量子干涉击穿经典数论陷门，高维带噪格几何重建数字文明护盾',
    impactMetric: '驱动全球互联网向 NIST 后量子格密码标准（ML-KEM / ML-DSA）全面迁徙',
    mathCore: '量子叠加与 QFT 周期发现 · 高维格最短向量问题 SVP · 容错学习 LWE',
    formulaLatex: '\\mathbf{b} = A\\mathbf{s} + \\mathbf{e} \\pmod{q}, \\qquad \\lambda_1(\\mathcal{L}) = \\min_{\\mathbf{v}\\in\\mathcal{L}\\setminus\\{\\mathbf{0}\\}}\\|\\mathbf{v}\\|_2',
    painPoint: '现有互联网 RSA 与椭圆曲线密码的安全命脉系于大整数分解与离散对数难题，然而 Shor 算法利用量子叠加与量子傅里叶变换（QFT）可将模幂函数的隐藏周期在多项式时间内相干放大——一旦容错量子计算机实用化，今日加密通信将面临「先窃取、后解密」的系统性崩塌。',
    mathAbstraction: 'Shor 算法本质上把分解合数 $N$ 归约到有限阿贝尔群上的「隐藏子群/周期寻找」；为了对抗量子傅里叶干涉，密码学家彻底跳出循环群结构，转向数百维离散周期点阵——格 $\\mathcal{L}(B) = \\{B\\mathbf{z} : \\mathbf{z}\\in\\mathbb{Z}^n\\}$，利用含噪线性方程组 LWE（等价于高维格上的最近/最短向量几何难题）构造抗量子单向陷门。',
    variables: [
      { symbol: '\\mathrm{QFT}_Q', meaning: '量子傅里叶变换酉算子，在 O((log Q)²) 门内提取周期函数频谱峰' },
      { symbol: '\\mathcal{L}(B)', meaning: '由高维基矩阵 B 生成的离散格点空间，好基近正交、坏基极度倾斜' },
      { symbol: '\\mathbf{b} = A\\mathbf{s} + \\mathbf{e}', meaning: '容错学习（LWE）样本，微小高斯噪声 e 彻底摧毁高斯消元求逆能力' },
      { symbol: '\\mathrm{SVP}_\\gamma', meaning: '高维格近似最短向量难题，目前无已知多项式时间量子或经典算法可解' }
    ],
    breakthroughLever: '在 $n \\ge 512$ 维格空间中，给线性方程组注入区区几个比特的离散高斯噪声 $\\mathbf{e}$，就让经典高斯消元因误差指数放大而彻底失效，同时因缺乏全局周期隐藏子群结构使 QFT 无从下手；持有「短正交好基」的私钥方却可轻松四舍五入抹除噪声，且加解密速度反而比 RSA 快一个数量级！',
    researchTransferKey: '攻防博弈的终极升级往往在于「换赛道改底层几何结构」：当旧结构的代数对称性被新计算模型（如量子干涉）击穿时，引入高维几何非结构化噪声与最坏情况—平均情况规约即可筑起下一代安全堡垒。',
    transferExamples: [
      '全同态加密（FHE，如 CKKS/BFV）：基于带噪环上格密码（RLWE），实现云端在不解密状态下直接运行 AI 推理',
      '全球金融与 TLS 1.3 混合后量子密钥封装（ML-KEM / Kyber）：已被主流浏览器与云厂商部署抵御未来量子窃听',
      '量子纠错表面码（Surface Code）与 LDPC 编码：反向结合代数编码与拓扑同调保护脆弱量子比特相干时间'
    ],
    topicIds: ['dsc-quantum', 'fnd-primes', 'alg-linalg', 'dsc-complexity'],
    milestoneIds: ['his-pearl-shor', 'his-godel-turing', 'his-gauss'],
    demoType: 'quantum_lattice',
    researchPrompt: '请从「阿贝尔群周期对称性（易被量子 QFT 攻破）」与「高维带噪格几何（LWE/SVP 抗量子）」的本质对比出发，帮我剖析后量子密码或量子算法加速在我的信息安全/科学计算课题中的落地路径与复杂度边界。'
  },
  {
    id: 'case-causal-policy',
    domainId: 'econ-society',
    title: 'Pearl 因果图、do-演算与公共政策干预评估',
    subtitle: '以有向无环图截断混杂偏倚，从观测数据识别真实政策净效应',
    impactMetric: '重塑循证医学、数字经济定向补贴与公共政策评估，避免辛普森悖论误判',
    mathCore: '结构因果模型 SCM · DAG d-分离 · 后门准则与 do-演算 · 双重机器学习',
    formulaLatex: 'P(Y\\mid do(X=x)) = \\sum_{z} P(Y\\mid X=x, Z=z)\\,P(Z=z), \\qquad \\mathrm{ATE} = \\mathbb{E}[Y\\mid do(X=1)] - \\mathbb{E}[Y\\mid do(X=0)]',
    painPoint: '现实社会与临床医疗中往往无法做随机对照实验（RCT）：例如直接比较住院病人与未住院者的死亡率，会得出「住院反而提高死亡率」的荒谬结论（辛普森悖论）；公共补贴、教育改革或推荐算法上线后，如何剥离混杂因素干扰，准确评估主动干预的净因果效应？',
    mathAbstraction: '朱迪亚·珀尔区分了被动观察 $P(Y\\mid X=x)$ 与主动干预 $P(Y\\mid do(X=x))$：将变量间物理/社会生成机制刻画为有向无环图（DAG），一次 $do(X=x)$ 干预在数学上等价于对图执行「外科手术」——剪断所有指向 $X$ 的入边，切断混杂因子 $Z$ 通过后门路径向 $X$ 传导的伪相关！',
    variables: [
      { symbol: 'do(X=x)', meaning: '外部强行把处理变量 X 设定为 x 的干预算子，而非自然观测筛选' },
      { symbol: 'Z', meaning: '满足后门准则的混杂变量集合，需阻断全部非因果后门且不激活碰撞节点' },
      { symbol: '\\mathrm{ATE}', meaning: '平均处理效应，定量衡量政策或药物全面推行后的净期望收益' },
      { symbol: 'Y_x(u)', meaning: '个体反事实潜在结果：在背景 u 下“若当初选择 x 而非实际行动”的结局' }
    ],
    breakthroughLever: 'Pearl 证明了 $do$-演算的三条图变换公理对非参数因果识别具有完备性：只要通过 d-分离识别出合法的后门调整集（或前门中介/工具变量），就能无需昂贵随机实验、直接把不可观测的干预分布 $P(Y\\mid do(X))$ 精确化简为可由历史观测数据估计的统计表达式。',
    researchTransferKey: '永远警惕「相关不等于因果」与「盲目控制所有变量反而激活碰撞偏倚（Collider Bias）」：先显式画出领域机制 DAG，再借助后门/前门/工具变量做因果识别，最后才引入回归或机器学习估计效应量。',
    transferExamples: [
      '医疗真实世界研究（RWE）与精准用药：基于电子病历结合逆概率加权（IPW）与因果森林评估个体异质性疗效 CATE',
      '互联网平台优惠券与推荐策略增量评估（Uplift Modeling）：剥离自然复购人群，精准定位真正受激励转化的边际用户',
      '分布外泛化与因果表征学习（Invariant Risk Minimization）：剔除背景伪相关特征，让 AI 在跨医院/跨气候环境中稳健工作'
    ],
    topicIds: ['prb-causal', 'prb-inference', 'prb-bayes', 'dsc-graph'],
    milestoneIds: ['his-pearl-shor', 'his-pascal-bayes', 'his-montecarlo-simplex'],
    demoType: 'causal_dag',
    researchPrompt: '请结合 Pearl 结构因果模型（DAG、后门调整、碰撞节点警惕与反事实推理）的严谨框架，帮我为我的观测数据分析或 AI 泛化课题画出核心因果图，指出潜在混杂与选择偏倚，并设计因果效应识别与估计方案。'
  }
];
