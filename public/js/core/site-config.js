// 数理经纬 · AxiomForge — Site-Specific Core Configuration

export const RADAR_DIM_IDS = [
  'prediction',
  'counterfactual',
  'falsification',
  'scaling',
  'socratic',
  'retention',
];

export const SITE_CONFIG = {
  slug: 'axiomforge',
  title: '数理经纬 · AxiomForge',
  domain: 'math',
  eventPrefix: 'axiomforge',
  storagePrefix: 'axiomforge',
  apiBase: '/api',
  radarDims: [
    {
      id: 'prediction',
      label: '先验猜想力',
      shortLabel: '先验预测',
      desc: '仿真实验前 POE 押注命中率与直觉残差校准',
    },
    {
      id: 'counterfactual',
      label: '公理敏感度',
      shortLabel: '公理剥离',
      desc: '反事实公理开关探索与公理依赖剥离判别',
    },
    {
      id: 'falsification',
      label: '反例与抓虫力',
      shortLabel: '证伪审计',
      desc: '伪证明逐行抓虫与最小反例构造精度',
    },
    {
      id: 'scaling',
      label: '渐近与收敛直觉',
      shortLabel: '标度误差',
      desc: '渐近阶、收敛速率与误差界标度直觉',
    },
    {
      id: 'socratic',
      label: '独立推演深度',
      shortLabel: '苏格拉底',
      desc: '苏格拉底教练多轮自主推演与草稿逐行审计',
    },
    {
      id: 'retention',
      label: '长时稳态巩固',
      shortLabel: '长时留存',
      desc: '艾宾浩斯记忆稳定性与错题熔炉清零率',
    },
  ],
};

export default SITE_CONFIG;
