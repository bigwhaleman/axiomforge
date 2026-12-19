// 数理经纬 · AxiomForge — 跨学科社会进步与科研启发案例库
// 严格遵循 _spec/V3_CONTRACT.md (5 大领域 × 4 案例 = 20 个跨学科案例，100% 绑定交互微实验)
import { CASES_V3 } from './history-cases-ext-v3.js';

export const CASE_DOMAINS = [
  {
    id: 'comm-crypto',
    name: '信息通信与密码',
    desc: '数论、群论、傅里叶分析与信息论如何支撑全球加密信任、5G 频谱通信与互联网信息检索'
  },
  {
    id: 'aero-nav',
    name: '航空航天与导航',
    desc: '贝叶斯递推滤波、黎曼时空度规与有限元弱解如何将噪声、引力曲率与气动流体驯服为精密工程'
  },
  {
    id: 'med-bio',
    name: '医学影像与生命',
    desc: '积分变换、房室微分方程与代数拓扑如何无创透视人体结构、量化疫情阈值与解析蛋白折叠'
  },
  {
    id: 'ai-compute',
    name: '人工智能与算力',
    desc: '矩阵微积分、低秩分解、稀疏凸松弛与最优传输如何驱动大模型微调、黑洞成像与生成式智能'
  },
  {
    id: 'econ-society',
    name: '金融能源与社会治理',
    desc: '凸多面体优化、激励相容博弈与伊藤随机微积分如何重塑全球供应链、数字竞价与系统性风控'
  }
];

const CASES_BASE = [
  {
    id: 'case-rsa-ecc',
    domainId: 'comm-crypto',
    title: 'RSA 与椭圆曲线密码',
    subtitle: '用大数分解与群上离散对数筑牢全球数字信任',
    impactMetric: '护航全球 95%+ HTTPS/TLS 加密流量与万亿级电子支付',
    mathCore: '初等数论 · 欧拉定理 · 有限域椭圆曲线群',
    formulaLatex: 'm^{ed} \\equiv m \\pmod{N}, \\quad y^2 \\equiv x^3 + ax + b \\pmod{p}',
    painPoint: '在公开且随时可能被窃听的互联网信道中，素未谋面的双方如何在从未线下交换密钥的前提下安全传递机密信息与数字签名？',
    mathAbstraction: '构造「正向计算极快、逆向求解在计算复杂性上不可行」的单向陷门函数：RSA 利用模合数 $N=pq$ 乘法群的阶 $\\varphi(N)=(p-1)(q-1)$ 作为陷门；ECC 将其抽象到有限域 $\\mathbb{F}_p$ 上的椭圆曲线阿贝尔群，使标量倍点 $Q=kP$ 极易计算而反推 $k$ 极难。',
    variables: [
      { symbol: 'N = pq', meaning: '两个千位级大素数的乘积，作为公开模数' },
      { symbol: '\\varphi(N)', meaning: '欧拉函数 (p−1)(q−1)，决定私钥逆元 d 的隐藏群阶' },
      { symbol: 'E(\\mathbb{F}_p)', meaning: '有限域上的椭圆曲线点群，定义几何弦切加法运算' },
      { symbol: 'Q = kP', meaning: '基点 P 经私钥标量 k 倍乘得到的公钥点' }
    ],
    breakthroughLever: '欧拉定理保证了模幂加密与解密的完美可逆性，而数论中大整数分解与椭圆曲线离散对数（ECDLP）的亚指数/指数级求解壁垒制造了巨大的攻防不对称：256 位 ECC 即可提供等价于 3072 位 RSA 的安全强度，大幅降低移动终端与物联网算力能耗。',
    researchTransferKey: '寻找「正向构造廉价、逆向反演困难，但持有结构化代数陷门即可线性/多项式求逆」的代数结构，是密码学、零知识证明与可验证计算的底层范式。',
    transferExamples: [
      '后量子格密码（LWE/MLWE）：将难解性迁移至高维格上的带噪线性方程组，抵御量子 Shor 算法',
      '零知识证明（zk-SNARKs）：结合有限域多项式承诺与双线性配对，实现隐私数据合规计算验证',
      '同态加密联邦学习：在代数环结构上直接对密文做加法与乘法，支撑医疗与金融跨机构联合建模'
    ],
    topicIds: ['fnd-number', 'fnd-primes', 'alg-group', 'alg-galois'],
    milestoneIds: ['his-euclid', 'his-gauss', 'his-galois'],
    demoType: 'rsa_ecc',
    researchPrompt: '请结合 RSA 与椭圆曲线密码的「单向陷门代数结构」思想，帮我分析如何在隐私计算或分布式可信验证课题中设计高效率的代数承诺或密码学原语，并对比数论群与高维格（Lattice）的安全性与计算开销。'
  },
  {
    id: 'case-fft-5g',
    domainId: 'comm-crypto',
    title: 'FFT 与 5G OFDM 频分复用',
    subtitle: '用 O(N log N) 蝶形分治释放现代无线频谱并发算力',
    impactMetric: '千点频谱算力开销直降 100 倍 / 支撑 5G 毫秒级千兆传输',
    mathCore: '离散傅里叶变换 · 单位根对称性 · 正交子载波复用',
    formulaLatex: 'X[k] = \\sum_{n=0}^{N-1} x[n] e^{-i \\frac{2\\pi}{N} kn}, \\quad \\mathcal{O}(N^2) \\to \\mathcal{O}(N \\log N)',
    painPoint: '高速无线信道存在严重的多径反射与码间串扰，传统单载波均衡极其昂贵；而若用离散傅里叶变换把信号拆成上千个正交子载波，直接矩阵乘法 $O(N^2)$ 会瞬间压垮基站与手机芯片的实时算力与功耗。',
    mathAbstraction: '将宽带频率选择性衰落信道在频域对角化：循环前缀把线性卷积化为循环卷积，而傅里叶矩阵恰好是所有循环矩阵的共同特征向量基！Cooley-Tukey FFT 则进一步利用复单位根 $\\omega_N^k = e^{-i2\\pi k/N}$ 的周期性与偶奇对称性递归分治。',
    variables: [
      { symbol: 'x[n]', meaning: '时域离散采样信号，长度 N = 2ᵐ' },
      { symbol: 'X[k]', meaning: '第 k 个正交子载波上的复数频域调制符号' },
      { symbol: '\\omega_N = e^{-i2\\pi/N}', meaning: '复平面 N 次本原单位根，承载对称折叠性质' },
      { symbol: 'H[k]', meaning: '频域对角化后的单抽头信道响应，大幅简化均衡' }
    ],
    breakthroughLever: '频域对角化让复杂的多径卷积退化为逐点复数除法 $Y[k]=H[k]X[k]$，而 FFT 把 $N=4096$ 点的复乘次数从 $1.67\\times 10^7$ 次压缩到约 $2.4\\times 10^4$ 次，让每个子载波毫秒级实时解调在消费级芯片上成为现实。',
    researchTransferKey: '当算子具备平移不变性或循环对称性时，切换到其特征基（如傅里叶基、切比雪夫基、图拉普拉斯特征基）可将稠密卷积对角化，并借助群对称分治把复杂度从二次降至准线性。',
    transferExamples: [
      '大整数与多项式快速乘法：将卷积转为 FFT 点乘，成为现代计算机代数与全同态加密核心引擎',
      '傅里叶神经算子（FNO）：在频域直接学习偏微分方程解算子，实现湍流与气象预测千倍加速',
      '长序列状态空间模型（SSM/Hyena）：用 FFT 加速长卷积核计算，突破注意力机制的 $O(L^2)$ 瓶颈'
    ],
    topicIds: ['dyn-fourier', 'ana-complex', 'alg-linalg', 'dsc-complexity'],
    milestoneIds: ['his-fourier', 'his-gauss', 'his-kalman-fft'],
    demoType: 'fourier_fft',
    researchPrompt: '请基于 FFT 对角化平移不变算子与分治加速的思想，分析我的科研课题中是否存在稠密卷积或核矩阵运算可以转换到频域/谱域进行准线性加速，并给出具体数学推导与误差边界。'
  },
  {
    id: 'case-shannon-polar',
    domainId: 'comm-crypto',
    title: '香农信道容量与 5G 极化码',
    subtitle: '从存在性极限到构造性信道极化，逼近物理传输天花板',
    impactMetric: '将 5G 控制信道误码率压至 10⁻⁵ 以下并首次在理论上可证明达到香农限',
    mathCore: '信息熵 · 互信息 · 信道编码定理 · 鞅收敛极化',
    formulaLatex: 'C = B \\log_2\\!\\left(1 + \\frac{S}{N}\\right), \\quad I(W_N^{(i)}) \\in (1-\\epsilon, 1] \\cup [0, \\epsilon)',
    painPoint: '一切物理信道都有热噪声，工程界曾长期以为要降低误码率就必须把传输速率降到趋近于零；而香农 1948 年虽证明存在可达容量 $C$ 的编码，却只用了随机编码存在性论证，未给出低复杂度可构造方案。',
    mathAbstraction: '香农将信息剥离语义，抽象为随机变量的概率不确定性（熵 $H$）与输入输出耦合度（互信息 $I(X;Y)$）。60 年后，Arikan 构造克罗内克矩阵 $G_2^{\\otimes n}$ 将 $N$ 个独立信道合并再拆分，使合成子信道容量作为有界鞅在 $N\\to\\infty$ 时两极分化为“完全无噪”与“完全纯噪”。',
    variables: [
      { symbol: 'C', meaning: '信道容量（bit/s），可靠通信速率的绝对物理上限' },
      { symbol: 'S/N', meaning: '信道信噪比，决定单位带宽可承载的比特密度' },
      { symbol: 'I(X;Y)', meaning: '发送端 X 与接收端 Y 的互信息，度量噪声吞噬后的净信息' },
      { symbol: 'W_N^{(i)}', meaning: '极化变换后第 i 个虚拟子信道，渐近趋向容量 1 或 0' }
    ],
    breakthroughLever: '只往容量趋近 1 的“好信道”发送信息比特，往容量趋近 0 的“坏信道”填入已知冻结比特，配合 $O(N\\log N)$ 串行抵消列表译码（SCL），人类历时 60 年终于在工程中用显式构造触及香农极限。',
    researchTransferKey: '先用信息论界定任何算法都无法突破的理论基本界（如香农限、Fano 下界、率失真函数），再通过递归变换将“均匀平庸的资源”极化为“极端优良+可舍弃”的两类子结构，是逼近极限的利器。',
    transferExamples: [
      'DNA 存储纠错编码：针对合成与测序中的插入/删除/替换错误，建立非对称信道容量与编码方案',
      '大模型 KV-Cache 与权重有损压缩：借助率失真理论（Rate-Distortion）在给定比特预算下最小化困惑度退化',
      '因果发现与特征选择：利用条件互信息与信息瓶颈（Information Bottleneck）剥离伪相关噪声'
    ],
    topicIds: ['prb-info', 'prb-clt', 'alg-galois', 'dsc-comb'],
    milestoneIds: ['his-shannon', 'his-boole', 'his-galois'],
    demoType: 'shannon_polar',
    researchPrompt: '请运用香农信息论与信道极化/率失真思想，帮我推导当前科研任务中的信息传输或表征压缩理论下界，并设计一种能将高噪维度与高信噪比维度分离的编码或压缩架构。'
  },
  {
    id: 'case-pagerank',
    domainId: 'comm-crypto',
    title: 'PageRank 与谱图马尔可夫链',
    subtitle: '把十亿网页超链接网络化为随机矩阵主特征向量',
    impactMetric: '以全局结构权威度替代关键词堆砌，奠定现代搜索引擎排序基石',
    mathCore: '图论 · 不可约马尔可夫链 · Perron-Frobenius 定理 · 幂迭代',
    formulaLatex: '\\pi^\\top = \\pi^\\top \\left(\\alpha P + (1-\\alpha)\\frac{\\mathbf{1}\\mathbf{1}^\\top}{n}\\right)',
    painPoint: '早期互联网按词频匹配排序极易被垃圾网页作弊；如何在没有人工编目、面对数十亿动态网页时，纯靠拓扑结构客观评估每个节点的重要性？',
    mathAbstraction: '将整个万维网抽象为有向图，把用户点击超链接建模为随机游走。为消除死胡同（悬挂节点）与孤立环（可约性），引入阻尼因子 $\\alpha \\approx 0.85$ 的随机跳转项，构造出严格正的随机矩阵 $G$（Google 矩阵）。',
    variables: [
      { symbol: '\\pi', meaning: '马尔可夫链唯一平稳分布向量，各分量即网页权威得分' },
      { symbol: 'P', meaning: '由超链接出度归一化的原始转移概率矩阵' },
      { symbol: '\\alpha', meaning: '阻尼系数（约 0.85），平衡沿链接游走与全局随机重启' },
      { symbol: '\\lambda_2', meaning: '次大特征值模长，决定幂迭代收敛速率（|λ₂| ≤ α）' }
    ],
    breakthroughLever: 'Perron-Frobenius 定理保证严格正随机矩阵存在唯一正的主特征向量，且谱隙至少为 $1-\\alpha$。这意味着无需对百亿阶矩阵求逆，仅需几十次稀疏矩阵-向量乘法（幂迭代）即可全局收敛！',
    researchTransferKey: '用「随机游走 + 微小正则化扰动」将病态或可约的离散关系图变为严格正的遍历算子，就能用谱理论与极廉价的幂迭代提取全网隐含中心性。',
    transferExamples: [
      '蛋白质相互作用网络与致病基因排序：用个性化 PageRank（PPR）在生物图谱中扩散定位核心靶点',
      '学术引文影响力评估（Eigenfactor）：消除自引与水刊刷量，衡量论文与期刊的递归学术权重',
      '图神经网络（APPNP/GDC）：将个性化 PageRank 扩散算子融入消息传递，缓解深层 GNN 过平滑'
    ],
    topicIds: ['alg-linalg', 'dsc-graph', 'prb-stochastic'],
    milestoneIds: ['his-euler', 'his-cantor-hilbert', 'his-shannon'],
    demoType: 'pagerank_markov',
    researchPrompt: '请将 PageRank 的「有向图随机游走 + 阻尼正则化 + 谱主特征向量」框架迁移到我的复杂网络分析课题中，帮我设计节点中心性或子图扩散指标，并分析收敛谱隙。'
  },
  {
    id: 'case-kalman-apollo',
    domainId: 'aero-nav',
    title: '卡尔曼滤波与阿波罗登月导航',
    subtitle: '用高斯递推最小方差估计在强噪声中锁定地月轨道',
    impactMetric: '以仅 72KB 内存实现 38 万公里地月轨道实时融合导航',
    mathCore: '线性状态空间 · 贝叶斯高斯更新 · 最小均方误差估计',
    formulaLatex: '\\hat{x}_{k|k} = \\hat{x}_{k|k-1} + K_k(z_k - H \\hat{x}_{k|k-1}), \\quad K_k = P_{k|k-1}H^\\top (H P_{k|k-1}H^\\top + R)^{-1}',
    painPoint: '阿波罗飞船的光学六分仪与地面雷达测量均含显著噪声，而机载计算机 AGC 内存极小，绝无可能存储历史全部观测数据再做全局最小二乘批处理。',
    mathAbstraction: '将飞船的位置与速度建模为满足线性动力学方程的隐状态 $x_k$，把含噪传感器读数建模为观测方程 $z_k = H x_k + v_k$。在马尔可夫与高斯噪声假设下，后验分布完全由均值 $\\hat{x}$ 与协方差矩阵 $P$ 两个充分统计量刻画。',
    variables: [
      { symbol: '\\hat{x}_{k|k}', meaning: '融合第 k 步观测后的最优后验状态估计' },
      { symbol: 'P_{k|k-1}', meaning: '动力学预测状态的误差协方差矩阵（度量先验不确定度）' },
      { symbol: 'K_k', meaning: '卡尔曼增益，动态权衡“相信物理模型”还是“相信传感器”' },
      { symbol: 'R', meaning: '观测噪声协方差矩阵，噪声越大则增益自动调小' }
    ],
    breakthroughLever: '把批处理 $O(k^3)$ 的全局最优化转化为“预测—校正”两步常数内存递推：卡尔曼增益 $K_k$ 精确最小化后验协方差的迹 $\\mathrm{tr}(P_{k|k})$，实现了物理先验动力学与实时观测数据的贝叶斯最优融合。',
    researchTransferKey: '每当观测有噪、系统按物理规律演化且算力受限时，不要只做数据平滑或只信仿真——构建「动力学预测 + 误差协方差传播 + 增益加权残差校正」的闭环同化框架。',
    transferExamples: [
      '自动驾驶多传感器融合（EKF/UKF）：融合激光雷达、IMU 与视觉里程计，实现厘米级定位',
      '数值天气预报四维变分/集合卡尔曼同化（EnKF）：将卫星与气象站散点观测实时同化进大气 PDE',
      '电池管理系统（BMS）荷电状态估计：在线融合电压电流测量与电化学等效模型，精确预测续航'
    ],
    topicIds: ['prb-bayes', 'alg-linalg', 'dyn-ode', 'opt-convex'],
    milestoneIds: ['his-gauss', 'his-newton-leibniz', 'his-kalman-fft'],
    demoType: 'kalman_filter',
    researchPrompt: '请帮我把「状态空间建模 + 协方差驱动的预测校正递推（卡尔曼/粒子滤波）」迁移到我的含噪时序观测或物理仿真数据同化课题中，明确状态向量、转移矩阵与噪声协方差设计。'
  },
  {
    id: 'case-riemann-gps',
    domainId: 'aero-nav',
    title: '黎曼时空度规与 GPS 精准授时',
    subtitle: '广义与狭义相对论时间校正避免每日 11 公里定位漂移',
    impactMetric: '每日精确校准 38 微秒原子钟差 / 避免 11.4 公里导航漂移',
    mathCore: '伪黎曼流形 · 史瓦西度规 · 固有时积分',
    formulaLatex: 'd\\tau^2 = \\left(1 - \\frac{2GM}{rc^2}\\right)dt^2 - \\frac{1}{c^2}\\left[\\left(1-\\frac{2GM}{rc^2}\\right)^{-1}dr^2 + r^2 d\\Omega^2\\right]',
    painPoint: '卫星导航依靠测量纳秒级无线电信号飞行时间乘以光速来反推距离：区区 1 微秒的时钟误差就会带来 300 米定位偏差。按照牛顿绝对时间设计的卫星原子钟在轨每天竟凭空快出约 38 微秒！',
    mathAbstraction: '放弃平直欧氏空间与绝对时间，将地球周围引力场抽象为由史瓦西度规 $g_{\\mu\\nu}$ 定义的四维弯曲伪黎曼流形。卫星与地面时钟走过的时间不是统一坐标时 $t$，而是各自世界线上的弧长（固有时 $\\tau$）。',
    variables: [
      { symbol: 'd\\tau', meaning: '时钟沿世界线实际记录的固有时微元' },
      { symbol: 'g_{\\mu\\nu}', meaning: '弯曲时空的度规张量，编码引力势与几何曲率' },
      { symbol: '2GM/(rc^2)', meaning: '无量纲引力势项，高轨卫星处引力更弱故时间更快（+45.9 μs/天）' },
      { symbol: 'v^2/(2c^2)', meaning: '狭义相对论速度膨胀项，高速运动使卫星钟略慢（−7.2 μs/天）' }
    ],
    breakthroughLever: '将两个相反方向的相对论几何效应合并计算（$+45.9 - 7.2 \\approx +38.7\\,\\mu\\mathrm{s/day}$），在发射前将卫星原子钟标称频率精准下调 $4.4647\\times 10^{-10}$ 并在接收端施加偏心率周期修正，使全球米级乃至厘米级定位成为日常基础设施。',
    researchTransferKey: '当系统误差呈现出无法靠随机滤波消除的系统性漂移时，往往说明底层「几何度规」设错了——重新定义空间的距离与内积（非欧流形度规）往往比打补丁更治本。',
    transferExamples: [
      '双曲神经网络（Hyperbolic GNN）：用负曲率庞加莱球度规嵌入树状层级知识图谱，极低维度即可零失真表征',
      '自然梯度优化（Natural Gradient）：用 Fisher 信息矩阵作为参数空间的黎曼度规，沿概率分布最速方向更新',
      '机器人运动规划与姿态控制：在李群 $SE(3)$ 黎曼流形上直接做测地线插值，避免欧拉角万向锁奇点'
    ],
    topicIds: ['geo-riemann', 'geo-noneuclid', 'alg-tensor', 'ana-calculus'],
    milestoneIds: ['his-riemann', 'his-gauss', 'his-euclid'],
    demoType: 'riemann_gps',
    researchPrompt: '请结合黎曼度规与流形测地线的思想，帮我审视我的高维数据表征或优化问题是否隐含非欧几何结构（如对称正定矩阵流形、双曲层级或球面约束），并给出对应的度规与梯度推导。'
  },
  {
    id: 'case-fem-aircraft',
    domainId: 'aero-nav',
    title: '有限元弱解与大飞机结构气动仿真',
    subtitle: '用变分弱形式与分段基函数把连续 PDE 变为数字风洞',
    impactMetric: '缩短大飞机与桥梁结构研发周期 60%+ / 减少数千小时昂贵风洞试验',
    mathCore: 'Sobolev 空间 · 分部积分弱形式 · Galerkin 投影 · 稀疏线性方程组',
    formulaLatex: 'a(u_h, v_h) = \\int_\\Omega \\nabla u_h \\cdot \\nabla v_h\\,dx = \\int_\\Omega f v_h\\,dx, \\quad \\forall v_h \\in V_h',
    painPoint: '真实机翼、发动机叶片与跨海大桥的几何边界极其复杂且材料各向异性，描述应力、热传导与流场的偏微分方程（PDE）根本不存在解析闭式解，传统规则网格有限差分在曲面上极难贴合。',
    mathAbstraction: '用测试函数 $v$ 乘以强形式 PDE 并作分部积分，将对二阶导数的苛刻要求降至一阶可积的弱形式（Sobolev 空间 $H^1(\\Omega)$）；再将复杂几何体剖分为微小三角形/四面体单元，在每个单元上用局部紧支的分段多项式基函数 $\\{\\phi_i\\}$ 构造有限维子空间 $V_h$。',
    variables: [
      { symbol: 'u_h = \\sum U_j \\phi_j', meaning: '由节点未知量与局部形函数线性组合出的离散近似解' },
      { symbol: 'a(u, v)', meaning: '双线性型（刚度内积），离散后生成高度稀疏的对称正定刚度矩阵 K' },
      { symbol: '\\phi_i(x)', meaning: '紧支集基函数，仅在相邻单元非零，保证矩阵稀疏性' },
      { symbol: 'C\\acute{e}a', meaning: 'Céa 引理保证有限元解在能量范数下是子空间 Vₕ 中的最佳逼近' }
    ],
    breakthroughLever: '弱形式放宽了光滑性要求（能处理尖角、裂纹与界面突变），局部基函数让百万自由度的刚度矩阵保持 $O(N)$ 稀疏度，配合共轭梯度/多重网格求解器，使虚拟风洞与碰撞仿真得以精准预测真实物理失效。',
    researchTransferKey: '面对无限维连续算子方程，将其投影到「变分弱形式 + 局部紧支基函数空间」，既保留守恒律与物理能量结构，又自动获得高度稀疏、易并行求解的代数系统。',
    transferExamples: [
      '芯片热力学与电磁多物理场仿真：在微米级复杂异质封装几何中联合求解麦克斯韦与热传导方程',
      '心血管血流动力学数字孪生：基于患者 CT 血管几何构建个性化有限元模型，无创评估支架植入风险',
      '物理信息神经网络与变分求解器（Deep Ritz / PINN）：借鉴变分能量泛函构建免网格高维 PDE 求解器'
    ],
    topicIds: ['opt-fem', 'dyn-pde', 'opt-variational', 'ana-functional'],
    milestoneIds: ['his-newton-leibniz', 'his-euler', 'his-cantor-hilbert'],
    demoType: 'fem_poisson',
    researchPrompt: '请基于有限元「强形式转弱形式 + Galerkin 子空间投影 + 误差后验估计」的方法论，帮我把我课题中的连续物理偏微分方程或守恒约束转化为数值稳定的离散求解框架。'
  },
  {
    id: 'case-ct-radon',
    domainId: 'med-bio',
    title: '拉东变换与医用 CT 无创三维重建',
    subtitle: '傅里叶投影切片定理把多角度 X 射线衰减还原为人体断层',
    impactMetric: '全球每年支撑超 3 亿次无创断层扫描，彻底改写现代临床诊断',
    mathCore: '拉东积分变换 · 中心切片定理 · 滤波反投影（FBP）',
    formulaLatex: '(\\mathcal{R}f)(\\theta, s) = \\int_{x\\cos\\theta + y\\sin\\theta = s} f(x,y)\\,dl, \\quad \\widehat{\\mathcal{R}f}(\\theta, \\omega) = \\hat{f}(\\omega\\cos\\theta, \\omega\\sin\\theta)',
    painPoint: '单束 X 射线穿过人体只能测得整条路径上组织衰减系数的总和（线积分），骨骼与软组织重叠在一起；如何在不开刀的情况下，仅从体外投影读数反演出体内每一点的三维密度分布 $f(x,y)$？',
    mathAbstraction: '将人体某断层的 X 射线线性衰减系数抽象为二维紧支函数 $f(x,y)$，探测器在角度 $\\theta$ 与偏移 $s$ 上测得的对数强度衰减即为拉东变换 $(\\mathcal{R}f)(\\theta, s)$。重建问题遂化为求解积分算子 $\\mathcal{R}$ 的逆问题。',
    variables: [
      { symbol: 'f(x,y)', meaning: '待重建的人体组织空间密度/衰减系数分布' },
      { symbol: '(\\mathcal{R}f)(\\theta, s)', meaning: '沿射线 x cos θ + y sin θ = s 的正弦图（Sinogram）线积分测量' },
      { symbol: '|\\omega|', meaning: '斜坡滤波器（Ramp Filter），补偿极坐标转直角坐标的雅可比权重' },
      { symbol: '\\hat{f}', meaning: '二维傅里叶频谱，借由一维投影频谱逐条拼接填满' }
    ],
    breakthroughLever: '拉东早在 1917 年便纯数学地给出了反演公式，50 余年后结合傅里叶中心切片定理——“投影的一维傅里叶变换等于原图二维傅里叶变换的一条中心切片”，导出极高效的滤波反投影（FBP）算法，让 CT 机在秒级完成亚毫米清晰成像。',
    researchTransferKey: '面对“只能观测宏观积分/投影，却想反演微观内部场”的逆问题，先写出正向观测算子，再寻找将其对角化的对偶变换域（如傅里叶域），并针对极坐标/采样雅可比畸变设计正则化滤波。',
    transferExamples: [
      '冷冻电镜（Cryo-EM）三维蛋白重构：从数万张随机朝向的二维极低信噪比投影中利用中心切片定理还原原子级结构',
      '地球物理地震层析成像：利用地震波走时线积分反演地幔速度异常与油气储层分布',
      '神经辐射场（NeRF）与可微体渲染：沿相机射线对密度与颜色场做积分，反向优化三维隐式场景'
    ],
    topicIds: ['dyn-fourier', 'ana-vector', 'ana-functional', 'alg-linalg'],
    milestoneIds: ['his-fourier', 'his-archimedes', 'his-kalman-fft'],
    demoType: 'ct_radon',
    researchPrompt: '请结合拉东变换与傅里叶中心切片定理解决断层逆问题的范式，帮我分析我的间接测量/反演课题中正向算子的病态性，并对比滤波反投影与迭代正则化重建的优劣。'
  },
  {
    id: 'case-sir-epidemic',
    domainId: 'med-bio',
    title: 'SIR 传染病动力学与 R₀ 阈值控制',
    subtitle: '房室非线性常微分方程刻画群体免疫与公共卫生干预窗口',
    impactMetric: '量化疫苗接种阈值 1 − 1/R₀，指导全球公共卫生应急与压平曲线决策',
    mathCore: '非线性常微分方程 · 相平面守恒量 · 基本再生数分岔阈值',
    formulaLatex: '\\frac{dS}{dt} = -\\beta SI, \\quad \\frac{dI}{dt} = \\beta SI - \\gamma I, \\quad \\frac{dR}{dt} = \\gamma I, \\quad R_0 = \\frac{\\beta S_0}{\\gamma}',
    painPoint: '流行病爆发初期感染人数呈指数激增，公共卫生决策面临严峻困境：疫情会感染所有人吗？医疗挤兑峰值何时到来？需要多大比例的疫苗免疫才能彻底阻断传播？',
    mathAbstraction: 'Kermack 与 McKendrick 抛弃个体微观细节，将总人口划分为易感者 $S(t)$、感染者 $I(t)$ 与康复/移除者 $R(t)$ 三个宏观房室，用化学质量作用定律建模接触传染速率 $\\beta SI$，得到耦合非线性 ODE 系统。',
    variables: [
      { symbol: 'S(t), I(t), R(t)', meaning: '时刻 t 的易感、感染、康复人群占比（满足 S + I + R = 1）' },
      { symbol: '\\beta', meaning: '有效接触传染率，受社交距离与戴口罩等非药物干预直接影响' },
      { symbol: '\\gamma', meaning: '平均康复/隔离移出率，1/γ 为平均传染期长度' },
      { symbol: 'R_0 = \\beta S_0 / \\gamma', meaning: '基本再生数，判断疫情爆发或自然消退的无量纲临界分岔参数' }
    ],
    breakthroughLever: '对 $dI/dt = (\\beta S - \\gamma)I$ 做简单定性分析即可揭示惊人的阈值定理：只有当 $R_0 > 1$ 时疫情才会爆发，且传染不会耗尽全部易感者而是在 $S(t) = \\gamma/\\beta$ 处达峰回落；更直接导出群体免疫接种门槛 $p_c = 1 - 1/R_0$。',
    researchTransferKey: '在复杂多主体演化系统中，通过粗粒化「房室守恒方程」提取控制全局相变的无量纲阈值数（如 $R_0$、雷诺数 $Re$），往往比盲目堆砌百万参数仿真更具决策洞察力。',
    transferExamples: [
      '社交网络舆情与谣言传播干预：将“接触—转发—澄清免疫”建模为网络 SIR/SEIR 方程，寻找最优辟谣节点',
      '金融系统流动性危机与银行挤兑传导：刻画机构间风险传染阈值，设计央行定向流动性注入门槛',
      '计算机蠕虫与零日漏洞扩散防御：结合无标度网络度分布修正 $R_0$，指导关键枢纽节点优先打补丁'
    ],
    topicIds: ['dyn-ode', 'dyn-chaos', 'ana-calculus', 'prb-bayes'],
    milestoneIds: ['his-newton-leibniz', 'his-euler'],
    demoType: 'sir_epidemic',
    researchPrompt: '请借鉴 SIR 房室动力学提取基本再生数 $R_0$ 分岔阈值的方法，帮我为我的演化传播、生态竞争或系统扩散课题建立简化常微分方程模型，并推导临界相变参数与稳定性条件。'
  },
  {
    id: 'case-tda-protein',
    domainId: 'med-bio',
    title: '持续同调与蛋白质构象拓扑解析',
    subtitle: '用多尺度单纯复形与 Betti 条形码捕捉高维生物大分子空腔',
    impactMetric: '在 D3R 国际药物设计大赛多项结合亲和力预测中斩获冠军',
    mathCore: '代数拓扑 · Vietoris-Rips 滤流 · 同调群 · 持续条形码',
    formulaLatex: 'H_k(K_\\epsilon) = \\ker(\\partial_k) / \\mathrm{im}(\\partial_{k+1}), \\quad \\beta_k = \\operatorname{rank}(H_k)',
    painPoint: '蛋白质-配体结合涉及成千上万个原子在三维空间中的柔性折叠，直接输入三维原子坐标对旋转和平移敏感、维度极高，且很难量化决定药效的“疏水口袋、隧道和空腔”等全局形状特征。',
    mathAbstraction: '将原子点云按不断增大的截断半径 $\\epsilon$ 连接成嵌套的单纯复形族（滤流 $K_{\\epsilon_1} \\subseteq K_{\\epsilon_2} \\subseteq \\cdots$），计算各阶同调群 $H_0$（连通分支）、$H_1$（环路隧道）、$H_2$（封闭空腔）的诞生与消亡尺度，生成平移旋转不变的持续图（Persistence Diagram）。',
    variables: [
      { symbol: 'K_\\epsilon', meaning: '尺度 ε 下由原子邻接关系构成的 Vietoris-Rips 单纯复形' },
      { symbol: '\\partial_k', meaning: '边界算子，满足代数拓扑核心恒等式 ∂ₖ₋₁ ∘ ∂ₖ = 0' },
      { symbol: '\\beta_0, \\beta_1, \\beta_2', meaning: '各阶 Betti 数，分别计数连通分量、一维孔洞与二维空腔' },
      { symbol: '(b_i, d_i)', meaning: '拓扑特征的诞生与消亡半径，寿命 dᵢ − bᵢ 长者代表真实结构而非噪声' }
    ],
    breakthroughLever: '持续同调稳定性定理保证：输入点云的微小热扰动只会引起持续图在瓶颈距离（Bottleneck Distance）下的同等微小偏移。这把杂乱的高维原子坐标压缩为极简、鲁棒且自带多尺度物理意义的拓扑指纹。',
    researchTransferKey: '当数据的关键信息藏在“多尺度连通性、环路与空腔”而非具体坐标位置时，用滤流（Filtration）配合持续同调提取跨尺度长寿命拓扑不变量，可天然免疫坐标旋转与局部测量噪声。',
    transferExamples: [
      '多孔材料与金属有机框架（MOF）气体吸附筛选：用 $\\beta_1, \\beta_2$ 条形码自动识别最优孔道拓扑，加速碳捕集材料发现',
      '神经科学大脑功能连接网络：捕捉 fMRI 高阶多脑区协同环路（超出两两相关的单纯复形结构）',
      '深度神经网络损失地形与表征流形诊断：追踪隐层激活点云的拓扑简化过程，评估模型泛化能力'
    ],
    topicIds: ['geo-tda', 'geo-topology', 'alg-linalg', 'dsc-graph'],
    milestoneIds: ['his-euler', 'his-riemann', 'his-noether', 'his-compressed-lean'],
    demoType: 'tda_rips',
    researchPrompt: '请结合代数拓扑与持续同调（TDA）的滤流与条形码方法，帮我分析我的高维点云、网络或时空场数据中可能存在哪些高阶形状/孔洞不变量，并设计可接入机器学习模型的拓扑特征工程方案。'
  },
  {
    id: 'case-backprop-lora',
    domainId: 'ai-compute',
    title: '反向传播链式法则与 LoRA 低秩微调',
    subtitle: '向量雅可比积与低秩流形假设撬动千亿参数大模型训练',
    impactMetric: '将大模型微调显存占用降低 70%–90% / 仅更新 0.1% 参数即逼近全量效果',
    mathCore: '多元链式法则 · 反向模式自动微分 · SVD 低秩矩阵分解',
    formulaLatex: '\\frac{\\partial \\mathcal{L}}{\\partial W} = \\delta_{\\mathrm{out}} h_{\\mathrm{in}}^\\top, \\quad W = W_0 + \\Delta W = W_0 + B A \\; (r \\ll \\min(d, k))',
    painPoint: '现代大语言模型拥有数百亿至万亿参数：一方面，如何对千万级复合函数在一次前向开销内精确算出所有参数的梯度？另一方面，全量微调需存储数倍于权重的优化器状态，令绝大多数实验室望而却步。',
    mathAbstraction: '反向传播将标量损失对百万参数的求导抽象为计算图上的反向模式自动微分（向量-雅可比积 VJP），复用中间激活将梯度计算复杂度锚定为与前向同阶；LoRA 则基于“微调增量矩阵 $\\Delta W$ 具有极低内在秩”的几何洞察，将其参数化为瘦长矩阵乘积 $BA$。',
    variables: [
      { symbol: '\\mathcal{L}', meaning: '标量目标损失函数，是多输入单输出反向微分的天然起点' },
      { symbol: 'W_0 \\in \\mathbb{R}^{d\\times k}', meaning: '冻结的预训练主干权重矩阵，保留通用世界知识' },
      { symbol: 'B \\in \\mathbb{R}^{d\\times r},\\, A \\in \\mathbb{R}^{r\\times k}', meaning: '极低秩（如 r = 8）可训练旁路矩阵，零初始化 B 保证起步无损' },
      { symbol: '\\Delta W = BA', meaning: '推理阶段可直接合并回 W₀，实现零额外推理延迟' }
    ],
    breakthroughLever: '反向自动微分打破了维度灾难对求导的封锁（单标量输出下计算全梯度只需一次反向扫描），而 Eckart-Young 最佳低秩逼近哲学启发了 LoRA，使单张消费级 GPU 即可微调百亿级专业科学大模型。',
    researchTransferKey: '面对超高维参数空间，先利用目标函数的标量性走「反向伴随求导」（Adjoint Method），再检验任务适配是否实际落在「极低维切空间/低秩流形」上，可获得数量级的算力解放。',
    transferExamples: [
      '气动外形与光子晶体逆向设计：利用伴随方程法（连续版反向传播）一次求解即可获得对上万几何控制点的灵敏度梯度',
      '高维科学张量场压缩（Tucker / Tensor Train 分解）：将量子多体波函数压缩数个数量级，突破指数维数墙',
      '多任务持续学习防遗忘：将不同垂直领域知识编码为正交低秩适配器子空间，按需动态组合'
    ],
    topicIds: ['ana-vector', 'alg-linalg', 'opt-convex', 'alg-tensor'],
    milestoneIds: ['his-newton-leibniz', 'his-descartes', 'his-gauss'],
    demoType: 'svd_geometry',
    researchPrompt: '请结合反向模式自动微分（伴随法）与低秩流形分解（SVD/LoRA）的数学原理，帮我诊断我的高维参数估计、反演或大模型适配课题能否通过低秩重参数化降低计算与显存瓶颈。'
  },
  {
    id: 'case-eht-sparse',
    domainId: 'ai-compute',
    title: '压缩感知与首张人类黑洞视界照片',
    subtitle: '用 ℓ₁ 稀疏凸松弛从欠采样干涉阵列重建 M87* 影像',
    impactMetric: '以不足 5% 地球口径采样率突破奈奎斯特极限，首次拍下 5500 万光年外黑洞',
    mathCore: '欠定线性系统 · 稀疏先验 · L1 凸松弛 · RIP 限制等距性质',
    formulaLatex: '\\min_{x \\in \\mathbb{R}^n} \\|x\\|_1 \\quad \\text{s.t.} \\quad \\|\\Phi x - y\\|_2 \\le \\varepsilon',
    painPoint: '事件视界望远镜（EHT）即使联动全球 8 座射电望远镜组成地球大小的虚拟干涉仪，在二维空间频域（$u$-$v$ 平面）上采集到的傅里叶样本依然极度稀疏残缺，远低于经典奈奎斯特采样定理的下限，反演方程存在无穷多解！',
    mathAbstraction: '自然图像在像素或小波/梯度域高度稀疏（绝大多数系数接近零）。本来应求解非零项最少的 $\\ell_0$ 最小化，但它是 NP-hard 组合难题；Candès、陶哲轩与 Donoho 证明：当测量矩阵 $\\Phi$ 满足限制等距性质（RIP）时，将其凸松弛为 $\\ell_1$ 范数最小化，即可高概率精确恢复原始稀疏信号！',
    variables: [
      { symbol: 'x \\in \\mathbb{R}^n', meaning: '待重建的黑洞视界图像向量（或其在小波/梯度基下的稀疏系数）' },
      { symbol: 'y \\in \\mathbb{R}^m', meaning: '望远镜基线测得的复数可见度数据，维度远小于像素数（m ≪ n）' },
      { symbol: '\\Phi \\in \\mathbb{R}^{m\\times n}', meaning: '欠采样部分傅里叶测量算子，非相干采样避免结构性混叠' },
      { symbol: '\\|x\\|_1', meaning: 'ℓ₁ 交叉多胞体几何尖角天然促使解落在坐标轴的稀疏交点上' }
    ],
    breakthroughLever: '用几何直觉看：$\\ell_1$ 球在高维空间布满尖锐的坐标轴顶点，当欠定超平面 $\\Phi x = y$ 首次触碰扩张的 $\\ell_1$ 球时，极大概率精准撞在稀疏顶点上，从而用凸优化多项式算法破解了欠定逆问题的“无中生有”。',
    researchTransferKey: '当实验采样成本极高导致方程严重欠定（未知数远多于观测数）时，发掘目标在某种变换基下的「稀疏性/低秩性」，用 $\\ell_1$ 范数或核范数做凸松弛，往往能以极低采样率实现精确重构。',
    transferExamples: [
      '临床快速核磁共振（Compressed Sensing MRI）：将 k 空间扫描时间缩短 4–8 倍，大幅减轻儿童与危重患者检查痛苦',
      '单像素相机与太赫兹计算成像：用随机编码掩膜配合单光电探测器实现低成本红外/宽光谱成像',
      '基因调控网络稀疏推断（LASSO / 图形 LASSO）：从极少样本的表达谱中筛选出真正起作用的少数关键基因边'
    ],
    topicIds: ['opt-sparse', 'opt-convex', 'dyn-fourier', 'alg-linalg'],
    milestoneIds: ['his-fourier', 'his-compressed-lean', 'his-kalman-fft'],
    demoType: 'sparse_l1',
    researchPrompt: '请结合压缩感知「非相干采样 + 变换域稀疏先验 + $\\ell_1$ 凸松弛」的理论框架，帮我评估我的实验测量课题能否大幅削减采样次数，并设计合适的稀疏基与迭代重构算法（如 ISTA/ADMM）。'
  },
  {
    id: 'case-ot-gen',
    domainId: 'ai-compute',
    title: '最优传输与流匹配生成式 AI',
    subtitle: '用 Wasserstein 测地线拉直高维概率分布迁移路径',
    impactMetric: '将图像/视频与分子生成推理步数从 1000 步压缩至 10–20 步且画质更稳',
    mathCore: 'Monge-Kantorovich 最优传输 · Wasserstein 距离 · 连续性方程',
    formulaLatex: 'W_2^2(\\mu, \\nu) = \\inf_{\\pi \\in \\Pi(\\mu,\\nu)} \\int \\|x-y\\|^2\\,d\\pi(x,y) = \\inf_{v_t} \\int_0^1 \\mathbb{E}\\|v_t(X_t)\\|^2\\,dt',
    painPoint: '生成模型的核心是从简单高斯噪声分布 $\\mu$ 变换到复杂自然数据分布 $\\nu$。传统的 KL 散度或 JS 散度在两个分布支撑集不重叠时梯度会彻底消失（导致 GAN 崩溃）；而早期扩散模型路径高度弯曲，生成一张图需串行迭代数百上千步。',
    mathAbstraction: '借鉴 1781 年 Monge 搬运土堆的最小做功问题与 Benamou-Brenier 流体动力学表述，把概率分布演化抽象为满足连续性方程 $\\partial_t \\rho_t + \\nabla \\cdot (\\rho_t v_t) = 0$ 的质量输运，寻找动能最小的直线速度场 $v_t$（Wasserstein-2 空间测地线）。',
    variables: [
      { symbol: 'W_2(\\mu, \\nu)', meaning: '2-Wasserstein 推土机距离，即便支撑集无交集也能提供平滑几何梯度' },
      { symbol: '\\Pi(\\mu, \\nu)', meaning: '所有以 μ, ν 为边缘分布的联合传输耦合计划集合' },
      { symbol: 'v_t(x)', meaning: '神经常微分方程学习的时变速度场，引导噪声粒子沿近似直线滑向数据流形' },
      { symbol: '\\varepsilon H(\\pi)', meaning: 'Sinkhorn 熵正则项，将最优传输计算复杂度降至 GPU 友好的矩阵迭代' }
    ],
    breakthroughLever: 'Wasserstein 几何赋予概率分布空间清晰的度量结构，而流匹配（Flow Matching / Rectified Flow）直接回归最优传输近似直线路径，彻底消除多余的随机绕路，让 Stable Diffusion 3、Flux 与生物分子结构生成实现数量级提速。',
    researchTransferKey: '当需要比较或对齐两个支撑集错位的高维分布时，用具备底层空间几何感知的「Wasserstein 最优传输」替代纯信息论散度，并用熵正则化（Sinkhorn）或连续流场实现高效求解。',
    transferExamples: [
      '单细胞发育轨迹重构（Waddington-OT）：仅靠离散时间点快照，推断干细胞分化为成熟细胞的连续命运流向',
      '跨域医学影像与遥感风格对齐：在保持病灶几何拓扑不变的前提下对齐不同医院设备的分布偏移',
      '多模态图文/分子表征对齐：利用 Gromov-Wasserstein 距离在无监督条件下对齐不同维度的度量空间'
    ],
    topicIds: ['opt-sparse', 'opt-variational', 'prb-info', 'dyn-pde'],
    milestoneIds: ['his-euler', 'his-riemann', 'his-shannon', 'his-compressed-lean'],
    demoType: 'ot_flow',
    researchPrompt: '请结合最优传输（Wasserstein 距离、Sinkhorn 迭代与流匹配连续速度场）的数学框架，帮我设计针对我的跨分布对齐、轨迹推断或科学生成建模课题的具体损失函数与求解流程。'
  },
  {
    id: 'case-simplex-logistics',
    domainId: 'econ-society',
    title: '线性规划单纯形法与全球航空电网调度',
    subtitle: '在百万维凸多面体顶点间跃迁，实现大规模资源最优配置',
    impactMetric: '每年为全球航空、物流与电力调度节省数百亿美元能耗与碳排放',
    mathCore: '凸多面体几何 · 单纯形法 · 拉格朗日强对偶与影子价格',
    formulaLatex: '\\min_{x \\ge 0} c^\\top x \\;\\text{ s.t. }\\; Ax = b \\quad \\Longleftrightarrow \\quad \\max_{y} b^\\top y \\;\\text{ s.t. }\\; A^\\top y \\le c',
    painPoint: '一家大型航空公司每天需统筹上千架飞机、数万名机组人员、维修窗口与机场时刻；国家电网每 15 分钟需在新能源波动下平衡数千座电站与输电通道约束——约束交织如麻，凭人工经验调度往往浪费巨大。',
    mathAbstraction: '将资源分配量设为非负决策向量 $x$，把容量、流量守恒与安全限制抽象为线性不等式组 $Ax=b, x\\ge 0$。所有可行解共同围成一个高维凸多面体，而线性目标函数 $c^\\top x$ 的极值必定在多面体的某个极点（顶点）处取得！',
    variables: [
      { symbol: 'x \\in \\mathbb{R}^n_{\\ge 0}', meaning: '航线运力、发电出力或仓储调拨等海量资源决策变量' },
      { symbol: 'Ax = b', meaning: '供需平衡、网络流守恒与物理安全边界构成的约束超平面' },
      { symbol: 'y', meaning: '对偶变量（影子价格），精确量化每放宽 1 单位瓶颈约束能带来的边际收益' },
      { symbol: 'c^\\top x^* = b^\\top y^*', meaning: '强对偶定理，同时提供最优解与无可辩驳的最优性证书' }
    ],
    breakthroughLever: 'Dantzig 的单纯形法沿凸多面体棱边单调改善目标值，配合现代内点法与整数分支定界，可在秒级求解百万变量规划；更具经济学魔力的是对偶变量 $y^*$——它直接计算出电网节点电价（LMP）与稀缺航权的内在影子价格。',
    researchTransferKey: '面对复杂多约束资源分配问题，先提炼线性/凸约束多面体，并务必解读「对偶变量（拉格朗日乘子）」：原问题告诉你怎么做，对偶问题告诉你系统的真实瓶颈与定价信号。',
    transferExamples: [
      '数据中心 GPU 集群弹性调度与碳感知算力路由：结合电价与算力队列构建混合整数线性规划',
      '医院手术室排程与急诊床位分配：纳入随机时长鲁棒约束，显著缩短危重患者等待时间',
      '绿色氢能与风光储微电网规划：利用强对偶与 Benders 分解协同优化投资建设与全年小时级运行'
    ],
    topicIds: ['opt-convex', 'alg-linalg', 'dsc-graph', 'dsc-complexity'],
    milestoneIds: ['his-descartes', 'his-gauss', 'his-godel-turing'],
    demoType: 'simplex_polytope',
    researchPrompt: '请帮我把我的复杂约束调度或资源分配课题建模为线性/凸优化问题（含目标函数、松弛变量与可行域），并推导其拉格朗日对偶形式，解释对偶变量在本场景中的物理或经济含义。'
  },
  {
    id: 'case-vcg-auction',
    domainId: 'econ-society',
    title: 'VCG 拍卖与互联网广告激励相容机制',
    subtitle: '用外部性定价让“说真话”成为占优策略，构建万亿级数字市场',
    impactMetric: '支撑万亿级搜索/信息流广告与 5G 国家频谱拍卖的高效公平配置',
    mathCore: '博弈论 · 占优策略激励相容（DSIC） · VCG 外部性定价',
    formulaLatex: 'p_i(b) = \\max_{a \\in A} \\sum_{j \\ne i} b_j(a) - \\sum_{j \\ne i} b_j(a^*), \\quad u_i = v_i(a^*) - p_i',
    painPoint: '在实时广告位竞价或国家无线频谱拍卖中，平台不知道竞标者的真实心理估值 $v_i$。若按第一价格（出最高价且付自己所出价）拍卖，竞标者会疯狂虚报试探、引发剧烈“锯齿式出价震荡”，降低全社会资源配置效率。',
    mathAbstraction: '机制设计将博弈论倒过来用（逆向博弈论）：不再给定规则预测均衡，而是先锁定目标——让“如实上报真实估值 $b_i = v_i$”成为每个参与者的弱占优策略，并最大化全社会总福利 $\\sum v_i(a)$，再去反推支付规则 $p_i(b)$。',
    variables: [
      { symbol: 'v_i(a)', meaning: '参与者 i 在分配结果 a 下获得的真实私有价值' },
      { symbol: 'a^*', meaning: '基于所有报价 b 选出的社会总估值最大化分配方案' },
      { symbol: 'p_i(b)', meaning: 'VCG 支付额：等于“参与者 i 的存在给其他所有人带来的总福利损失（外部性）”' },
      { symbol: 'u_i', meaning: '参与者净效用；经代入化简恰好与社会总福利同向，消除撒谎动机' }
    ],
    breakthroughLever: 'Vickrey-Clarke-Groves 定理将个体支付与自身报价脱钩、而锚定于“给他人造成的社会外部性”，使每个自私理性的竞标者在追求自身效用最大化时，不自觉地与社会总福利最大化完全对齐。',
    researchTransferKey: '在多智能体协作、联邦激励或公共资源分配中，不要指望参与者无私奉献——用「外部性内化定价」设计激励相容规则，让诚实行为成为个体数学上的最优解。',
    transferExamples: [
      '联邦学习数据贡献定价与防搭便车机制：按边际模型精度增益（Shapley/VCG 思想）分配激励，防止节点注入低质数据',
      '云计算弹性算力现货市场与边缘卸载拍卖：动态匹配异构算力供需并抑制恶意虚报抢占',
      '碳排放配额拍卖与交通拥堵定价：精准量化个体排放/通行对系统的负外部性，引导低碳均衡'
    ],
    topicIds: ['dsc-game', 'opt-convex', 'dsc-comb'],
    milestoneIds: ['his-nash', 'his-boole'],
    demoType: 'vcg_auction',
    researchPrompt: '请结合 VCG 激励相容机制设计与外部性定价的数学思想，帮我分析我的多主体博弈、平台撮合或分布式协作课题中存在哪些信息不对称与搭便车风险，并设计占优策略诚实机制。'
  },
  {
    id: 'case-itos-risk',
    domainId: 'econ-society',
    title: '伊藤微积分与 Black-Scholes 风险对冲',
    subtitle: '布朗运动二次变差改写链式法则，以动态对冲剥离市场不确定性',
    impactMetric: '催生现代数百万亿美元级衍生品风险对冲体系与量化金融工程',
    mathCore: '布朗运动 · 伊藤引理 · 无套利测度变换 · 抛物型偏微分方程',
    formulaLatex: '\\frac{\\partial V}{\\partial t} + \\frac{1}{2}\\sigma^2 S^2 \\frac{\\partial^2 V}{\\partial S^2} + rS\\frac{\\partial V}{\\partial S} - rV = 0',
    painPoint: '期权赋予持有者在未来以约定价格买入或卖出资产的权利，其盈亏高度非线性，而标的资产价格充满不可预测的随机波动：在无法预知未来涨跌方向的情况下，如何给出公平且无套利的价格与风险对冲比例？',
    mathAbstraction: '用几何布朗运动 $dS_t = \\mu S_t dt + \\sigma S_t dW_t$ 刻画资产价格。由于布朗运动路径处处不可微且二次变差 $(dW_t)^2 = dt$ 不再是高阶无穷小，必须用伊藤引理展开到二阶项；接着构造“1 份期权减去 $\\Delta = \\partial V/\\partial S$ 份标的资产”的瞬时组合，竟神奇地将随机项 $dW_t$ 精确抵消！',
    variables: [
      { symbol: 'V(S, t)', meaning: '标的价为 S、时刻为 t 时的期权公允价值函数' },
      { symbol: 'dW_t', meaning: '标准布朗运动增量，满足关键随机规则 (dWₜ)² = dt' },
      { symbol: '\\sigma', meaning: '标的资产波动率，通过二阶扩散项 (1/2)σ²S²V_SS 主导期权时间价值' },
      { symbol: '\\Delta = \\partial V / \\partial S', meaning: '动态对冲比率，持续微调持仓即可复制期权收益并消除方向性风险' }
    ],
    breakthroughLever: '伊藤引理把看似无解的随机定价问题，精准转化为物理界熟悉的热传导偏微分方程，并且惊人地消除了主观预期收益率 $\\mu$——无论市场看涨还是看跌，只要波动率 $\\sigma$ 已知，就能通过无套利动态复制精确量化与对冲风险。',
    researchTransferKey: '在受持续随机噪声驱动的非线性系统中，切记不可直接套用经典微积分链式法则——必须核算由噪声方差激发的「二阶伊藤漂移项」，同时可利用反向敏感度组合实现局部风险抵消。',
    transferExamples: [
      '扩散生成模型（Score-Based SDE）：运用反向时间伊藤随机微分方程将噪声逐步去噪生成高保真图像与蛋白质结构',
      '新能源电力场站与大宗商品实物期权估值：在电价与风速随机波动下评估储能扩建的最优投资时机',
      '随机控制与鲁棒金融风控（HJB 方程）：在尾部跳跃风险下优化养老金与保险资本金的动态资产配置'
    ],
    topicIds: ['prb-stochastic', 'dyn-pde', 'prb-clt', 'ana-calculus'],
    milestoneIds: ['his-newton-leibniz', 'his-fourier', 'his-cantor-hilbert'],
    demoType: 'ito_bs',
    researchPrompt: '请结合伊藤引理的二次变差规则与随机微分方程（SDE）转偏微分方程（Fokker-Planck / Kolmogorov 方程）的思路，帮我分析我的含随机扰动非线性动力学或不确定性决策课题。'
  }
];

const DOMAIN_ORDER = new Map(CASE_DOMAINS.map((d, idx) => [d.id, idx]));

export const CASES = [...CASES_BASE, ...CASES_V3].sort((a, b) => {
  const da = DOMAIN_ORDER.get(a.domainId) ?? 99;
  const db = DOMAIN_ORDER.get(b.domainId) ?? 99;
  return da - db;
});
