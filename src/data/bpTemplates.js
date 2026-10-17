export const EMPTY_BP = {
  projectName: '',
  competition: '互联网+',
  teamName: '',
  slogan: '',
  executiveSummary: '',
  background: '',
  policySupport: '',
  productDesc: '',
  coreFunction: '',
  techAdvantage: '',
  marketSize: '',
  targetUsers: '',
  competitor: '',
  swot: '',
  businessModel: '',
  revenueStream: '',
  marketingStrategy: '',
  teamIntro: '',
  teamAdvantage: '',
  financialYear1: '',
  financialYear3: '',
  financialYear5: '',
  fundingNeed: '',
  riskAnalysis: '',
  socialValue: '',
  personalGrowth: '',
};

export const BP_STEPS = [
  { title: '项目概要', desc: '项目名称、团队、口号' },
  { title: '执行摘要', desc: '一页纸概括全盘' },
  { title: '背景与政策', desc: '行业背景+政策支持' },
  { title: '产品与服务', desc: '产品描述+核心功能+技术优势' },
  { title: '市场分析', desc: '市场规模+目标用户+竞品+SWOT' },
  { title: '商业模式', desc: '商业模式+盈利方式+营销策略' },
  { title: '团队介绍', desc: '团队简介+核心优势' },
  { title: '财务预测', desc: '1/3/5年预测+融资需求' },
  { title: '风险与价值', desc: '风险分析+社会价值+个人成长' },
];

export const bpRubricDimensions = [
  { key: 'personalGrowth', label: '个人成长', weight: 0.30, desc: '创业者个人成长与能力提升' },
  { key: 'innovation', label: '项目创新', weight: 0.30, desc: '技术创新+模式创新+应用创新' },
  { key: 'industryValue', label: '产业价值', weight: 0.25, desc: '对产业的推动作用和商业可行性' },
  { key: 'teamCollab', label: '团队协作', weight: 0.15, desc: '团队结构合理性和协作能力' },
];

export function templateGenerateBP(fieldKey, data) {
  const name = data.projectName || '本项目';
  const team = data.teamName || '本团队';

  const templates = {
    executiveSummary: `${name}是一个面向${data.targetUsers || '目标用户'}的创新项目，通过${data.coreFunction || '核心技术'}解决行业痛点。项目已完成原型验证，计划通过${data.revenueStream || '商业模式'}实现盈利。团队由${team}组成，具备丰富的行业经验和技术能力。寻求融资用于产品迭代和市场推广。`,
    background: `随着数字经济快速发展，${name}所在行业面临转型升级需求。当前市场存在效率低、成本高、用户体验差等痛点，亟需创新方案。本项目正是在此背景下应运而生，旨在通过技术驱动行业变革。`,
    policySupport: `国家"十四五"规划明确支持数字经济发展和创新创业，《关于推动互联网+行动的指导意见》鼓励传统行业与互联网深度融合。教育部"互联网+"大学生创新创业大赛为高校项目提供展示和落地平台。`,
    productDesc: `${name}是一款面向${data.targetUsers || '目标用户'}的${data.coreFunction || '智能产品'}，通过${data.techAdvantage || '创新技术'}提供高效便捷的服务。产品已开发核心功能模块，完成MVP验证。`,
    coreFunction: `核心功能包括：1) 智能识别与分析；2) 数据可视化与决策支持；3) 用户管理与个性化推荐。各功能模块已完成开发并通过测试。`,
    techAdvantage: `技术优势：1) 基于深度学习的智能算法，精度领先；2) 轻量化部署，支持边缘设备；3) 微服务架构，高可用可扩展。已申请相关软件著作权。`,
    marketSize: `根据行业报告，目标市场规模约500亿元，年增长率15%。随着政策推动和技术成熟，预计未来3年市场将进入快速增长期。`,
    targetUsers: `目标用户主要为18-35岁的年轻群体和中小型企业用户，他们对新技术接受度高，有明确的效率提升和成本节约需求。`,
    competitor: `现有竞品主要分为两类：传统方案效率低、体验差；互联网方案功能单一、价格高。${name}通过技术创新实现"高效率+低成本+好体验"的差异化定位。`,
    swot: `优势(S)：技术领先、团队经验丰富、已验证MVP\n劣势(W)：品牌知名度低、资金有限\n机会(O)：政策支持、市场增长快、用户需求强\n威胁(T)：竞品跟进、技术迭代快`,
    businessModel: `采用B2C+B2B双轮驱动模式：C端通过SaaS订阅收费，B端通过定制化解决方案收费。前期以C端积累用户和数据，后期拓展B端高价值客户。`,
    revenueStream: `盈利方式：1) SaaS订阅费（主力）；2) 增值服务费；3) 企业定制费；4) 数据服务费。预计第2年实现盈亏平衡。`,
    marketingStrategy: `营销策略：1) 内容营销建立专业品牌；2) 社交媒体获客；3) 校园合作种子用户；4) 行业展会拓展B端。获客成本目标<50元/人。`,
    teamIntro: `${team}由${name}核心成员组成，涵盖技术、产品、运营等关键角色。团队成员具有相关领域实践经验，互补性强。`,
    teamAdvantage: `团队核心优势：1) 技术能力扎实，有实际项目开发经验；2) 行业理解深入，能准确把握用户需求；3) 执行力强，已完成产品原型开发。`,
    financialYear1: `第一年：研发投入为主，预计收入10万元，支出50万元（研发30万+运营20万），净亏损40万元。完成产品迭代和种子用户积累。`,
    financialYear3: `第三年：规模化推广，预计收入500万元，支出350万元（研发100万+营销150万+运营100万），净利润150万元。用户规模达10万+。`,
    financialYear5: `第五年：成熟运营，预计收入2000万元，支出1200万元，净利润800万元。考虑拓展新业务线或寻求并购。`,
    fundingNeed: `寻求天使轮融资100-200万元，出让10-15%股权。资金用途：研发40%、市场推广30%、团队扩充20%、运营储备10%。`,
    riskAnalysis: `主要风险：1) 市场竞争加剧——通过持续创新和差异化定位应对；2) 技术迭代快——建立敏捷开发流程；3) 资金压力——合理控制烧钱节奏，尽早实现盈亏平衡。`,
    socialValue: `${name}的社会价值：1) 提升行业效率，降低用户成本；2) 创造就业机会，带动产业发展；3) 推动技术创新，形成可复用的技术方案。`,
    personalGrowth: `通过本项目创业实践，团队成员在技术能力、商业思维、团队协作和抗压能力等方面获得显著提升，为未来职业发展奠定坚实基础。`,
  };

  return templates[fieldKey] || templates.executiveSummary;
}

export function calculateBPScore(data) {
  const scores = {};

  let pg = 40;
  if (data.personalGrowth && data.personalGrowth.length > 50) pg += 30;
  if (data.teamAdvantage && data.teamAdvantage.length > 30) pg += 20;
  if (data.fundingNeed) pg += 10;
  scores.personalGrowth = Math.min(100, pg);

  let inn = 40;
  if (data.techAdvantage && data.techAdvantage.length > 50) inn += 30;
  if (data.coreFunction && data.coreFunction.length > 30) inn += 15;
  if (data.swot && data.swot.length > 30) inn += 15;
  scores.innovation = Math.min(100, inn);

  let iv = 40;
  if (data.marketSize && data.marketSize.length > 30) iv += 20;
  if (data.businessModel && data.businessModel.length > 30) iv += 20;
  if (data.revenueStream && data.revenueStream.length > 20) iv += 20;
  scores.industryValue = Math.min(100, iv);

  let tc = 40;
  if (data.teamIntro && data.teamIntro.length > 30) tc += 30;
  if (data.teamAdvantage && data.teamAdvantage.length > 30) tc += 30;
  scores.teamCollab = Math.min(100, tc);

  const total = Math.round(
    scores.personalGrowth * 0.30 +
    scores.innovation * 0.30 +
    scores.industryValue * 0.25 +
    scores.teamCollab * 0.15
  );

  return { scores, total };
}