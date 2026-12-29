import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { findCategoryLocation } from './lib/catalog.ts'
import {
  loadArticles,
  loadLifeStages,
  loadModules,
  loadProblemTypes,
  loadScenarioArticles,
  loadScenarioCatalog,
  loadTopics
} from './lib/load-knowledge.ts'
import { KNOWLEDGE_DIR, SCENARIOS_DIR } from './lib/paths.ts'
import { getScenarioIdPrefix, SCENARIO_ID_PATTERN, SCENARIO_ID_PREFIX_STAGE } from './lib/scenario-ids.ts'
import {
  ARTICLE_STATUSES,
  EVIDENCE_LEVELS,
  type ArticleMeta,
  type LifeStage,
  type ParsedArticle,
  type ParsedScenario,
  type ProblemType,
  type ScenarioCatalogItem,
  type ScenarioMeta
} from './lib/types.ts'

const REQUIRED_ARTICLE_FIELDS: Array<keyof ArticleMeta> = [
  'id',
  'title',
  'module',
  'topic',
  'status',
  'version',
  'created',
  'updated',
  'evidence_level',
  'jurisdiction',
  'tags',
  'related',
  'sources'
]

const REQUIRED_SCENARIO_FIELDS: Array<keyof ScenarioMeta> = [
  'id',
  'title',
  'life_stage',
  'scenario_category',
  'problem_type',
  'status',
  'version',
  'created',
  'updated',
  'tags',
  'related_articles',
  'related_modules',
  'related_cases',
  'sources',
  'jurisdiction'
]

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const EXPECTED_LIFE_STAGES: Array<{ id: string; title: string; categoryTitles: string[] }> = [
  {
    id: '01',
    title: '青少年与学生阶段',
    categoryTitles: ['同学关系', '校园交往', '师生关系', '家庭关系', '青少年情感', '自我成长', '网络社交']
  },
  {
    id: '02',
    title: '大学生与校园生活阶段',
    categoryTitles: [
      '宿舍与室友关系',
      '朋友与校园社交',
      '校园恋爱与情感',
      '学习与校园合作',
      '社团与学生组织',
      '师生与导师关系',
      '兼职、实习与求职',
      '金钱与消费问题',
      '个人成长与校园适应',
      '校园安全与风险'
    ]
  },
  {
    id: '03',
    title: '毕业生与初入职场阶段',
    categoryTitles: [
      '职场适应',
      '上下级关系',
      '同事关系',
      '工作分配',
      '职场沟通',
      '职业发展',
      '劳动权益',
      '人际边界',
      '职场风险',
      '经济独立与生活适应'
    ]
  },
  {
    id: '04',
    title: '成年人日常社会生活阶段',
    categoryTitles: [
      '朋友关系',
      '社会交往',
      '金钱往来',
      '邻里关系',
      '租房生活',
      '人情往来',
      '消费生活',
      '社会安全',
      '自我成长'
    ]
  },
  {
    id: '05',
    title: '恋爱、婚姻与伴侣关系阶段',
    categoryTitles: [
      '恋爱选择',
      '恋爱相处',
      '婚前问题',
      '婚后生活',
      '夫妻沟通',
      '家庭边界',
      '忠诚与信任',
      '子女问题',
      '婚姻危机',
      '家庭财务与财产'
    ]
  },
  {
    id: '06',
    title: '家庭关系与代际关系阶段',
    categoryTitles: [
      '亲子关系',
      '父母养老',
      '兄弟姐妹关系',
      '家庭财务',
      '亲属交往',
      '亲家关系',
      '家庭责任分配'
    ]
  },
  {
    id: '07',
    title: '中年生活阶段',
    categoryTitles: [
      '事业压力',
      '夫妻关系',
      '子女教育',
      '父母养老',
      '家庭财务',
      '人际关系',
      '人生选择',
      '健康与生活'
    ]
  },
  {
    id: '08',
    title: '老年生活与晚年阶段',
    categoryTitles: [
      '养老生活',
      '子女关系',
      '财产保护',
      '亲密关系',
      '社会交往',
      '健康照护',
      '社会风险',
      '晚年规划'
    ]
  }
]

const EXPECTED_PROBLEM_TYPES = [
  '人际关系困境',
  '利益与金钱纠纷',
  '欺骗与操纵',
  '冲突与矛盾',
  '自我保护',
  '重大人生选择',
  '心理与情绪困境'
]

/**
 * 校验知识库结构、场景体系和文章元数据。
 *
 * @returns 进程退出码，0 表示通过
 */
export function validateKnowledge(): number {
  const errors: string[] = []
  const warnings: string[] = []

  for (const fileName of [
    'modules.json',
    'topics.json',
    'life-stages.json',
    'scenario-categories.json',
    'scenarios.json'
  ]) {
    if (!existsSync(join(KNOWLEDGE_DIR, fileName))) {
      errors.push(`缺少 knowledge/${fileName}`)
    }
  }

  if (!existsSync(SCENARIOS_DIR)) {
    errors.push('缺少 knowledge/scenarios/ 目录')
  }

  if (errors.length > 0) {
    return report(errors, warnings)
  }

  const modules = loadModules()
  const topics = loadTopics()
  const articles = loadArticles()
  const lifeStages = loadLifeStages()
  const problemTypes = loadProblemTypes()
  const scenarios = loadScenarioCatalog()
  const scenarioArticles = loadScenarioArticles()

  validateModules(modules, errors)
  validateTopics(modules, topics, errors)
  validateLifeStages(modules, lifeStages, errors)
  validateProblemTypes(problemTypes, errors)
  validateScenarioCatalog(modules, lifeStages, problemTypes, scenarios, scenarioArticles, errors, warnings)
  validateArticles(modules, topics, articles, scenarios, errors, warnings)
  validateScenarioArticles(modules, lifeStages, problemTypes, scenarios, scenarioArticles, articles, errors)

  return report(errors, warnings)
}

/**
 * 校验十二大模块配置。
 *
 * @param modules 模块列表
 * @param errors 错误收集器
 */
function validateModules(modules: ReturnType<typeof loadModules>, errors: string[]): void {
  if (modules.length !== 12) {
    errors.push(`模块数量必须为 12，当前为 ${modules.length}`)
  }

  const ids = new Set<string>()
  const slugs = new Set<string>()

  modules.forEach((moduleItem, index) => {
    const expectedId = String(index + 1).padStart(2, '0')
    if (moduleItem.id !== expectedId) {
      errors.push(`模块顺序或编号不正确：期望 ${expectedId}，实际 ${moduleItem.id}`)
    }
    if (ids.has(moduleItem.id)) {
      errors.push(`模块编号重复：${moduleItem.id}`)
    }
    if (slugs.has(moduleItem.slug)) {
      errors.push(`模块 slug 重复：${moduleItem.slug}`)
    }
    ids.add(moduleItem.id)
    slugs.add(moduleItem.slug)

    if (!ARTICLE_STATUSES.includes(moduleItem.status)) {
      errors.push(`模块 ${moduleItem.id} 的状态非法：${moduleItem.status}`)
    }
  })
}

/**
 * 校验一百二十个二级主题。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param errors 错误收集器
 */
function validateTopics(
  modules: ReturnType<typeof loadModules>,
  topics: ReturnType<typeof loadTopics>,
  errors: string[]
): void {
  if (topics.length !== 120) {
    errors.push(`二级主题数量必须为 120，当前为 ${topics.length}`)
  }

  const moduleIds = new Set(modules.map((item) => item.id))
  const topicIds = new Set<string>()

  for (const moduleItem of modules) {
    const moduleTopics = topics.filter((topic) => topic.moduleId === moduleItem.id)
    if (moduleTopics.length !== 10) {
      errors.push(`模块 ${moduleItem.id} 必须包含 10 个主题，当前为 ${moduleTopics.length}`)
    }
  }

  for (const topic of topics) {
    if (topicIds.has(topic.id)) {
      errors.push(`主题编号重复：${topic.id}`)
    }
    topicIds.add(topic.id)

    if (!moduleIds.has(topic.moduleId)) {
      errors.push(`主题 ${topic.id} 引用了无效模块编号：${topic.moduleId}`)
    }
    if (!topic.id.startsWith(`${topic.moduleId}-`)) {
      errors.push(`主题编号 ${topic.id} 与模块编号 ${topic.moduleId} 不一致`)
    }
    if (!ARTICLE_STATUSES.includes(topic.status)) {
      errors.push(`主题 ${topic.id} 的状态非法：${topic.status}`)
    }
  }
}

/**
 * 校验八个人生阶段及其二级分类。
 *
 * @param modules 模块列表
 * @param lifeStages 人生阶段列表
 * @param errors 错误收集器
 */
function validateLifeStages(
  modules: ReturnType<typeof loadModules>,
  lifeStages: LifeStage[],
  errors: string[]
): void {
  if (lifeStages.length !== 8) {
    errors.push(`人生阶段数量必须为 8，当前为 ${lifeStages.length}`)
  }

  const moduleIds = new Set(modules.map((item) => item.id))
  const stageIds = new Set<string>()
  const slugs = new Set<string>()
  const categoryIds = new Set<string>()

  lifeStages.forEach((stage, index) => {
    const expected = EXPECTED_LIFE_STAGES[index]
    if (!expected) {
      errors.push(`出现了未规划的人生阶段：${stage.id} ${stage.title}`)
      return
    }
    if (stage.id !== expected.id) {
      errors.push(`人生阶段顺序或编号不正确：期望 ${expected.id}，实际 ${stage.id}`)
    }
    if (stage.title !== expected.title) {
      errors.push(`人生阶段 ${stage.id} 的名称必须为“${expected.title}”，当前为“${stage.title}”`)
    }
    if (stageIds.has(stage.id)) {
      errors.push(`人生阶段编号重复：${stage.id}`)
    }
    if (slugs.has(stage.slug)) {
      errors.push(`人生阶段 slug 重复：${stage.slug}`)
    }
    stageIds.add(stage.id)
    slugs.add(stage.slug)

    if (!ARTICLE_STATUSES.includes(stage.status)) {
      errors.push(`人生阶段 ${stage.id} 的状态非法：${stage.status}`)
    }

    const actualTitles = stage.categories.map((item) => item.title)
    if (actualTitles.join('|') !== expected.categoryTitles.join('|')) {
      errors.push(`人生阶段 ${stage.id} 的二级分类与规划不一致`)
    }

    for (const moduleId of stage.relatedModules) {
      if (!moduleIds.has(moduleId)) {
        errors.push(`人生阶段 ${stage.id} 引用了无效模块编号：${moduleId}`)
      }
    }

    for (const category of stage.categories) {
      if (categoryIds.has(category.id)) {
        errors.push(`场景分类编号重复：${category.id}`)
      }
      categoryIds.add(category.id)
      if (!category.id.startsWith(`${stage.id}-`)) {
        errors.push(`场景分类 ${category.id} 与阶段编号 ${stage.id} 不一致`)
      }
    }
  })
}

/**
 * 校验七大跨阶段问题方向。
 *
 * @param problemTypes 问题方向列表
 * @param errors 错误收集器
 */
function validateProblemTypes(problemTypes: ProblemType[], errors: string[]): void {
  if (problemTypes.length !== 7) {
    errors.push(`问题方向数量必须为 7，当前为 ${problemTypes.length}`)
  }

  const ids = new Set<string>()
  const slugs = new Set<string>()

  problemTypes.forEach((item, index) => {
    const expectedId = String(index + 1).padStart(2, '0')
    if (item.id !== expectedId) {
      errors.push(`问题方向顺序或编号不正确：期望 ${expectedId}，实际 ${item.id}`)
    }
    if (item.title !== EXPECTED_PROBLEM_TYPES[index]) {
      errors.push(`问题方向 ${item.id} 的名称必须为“${EXPECTED_PROBLEM_TYPES[index]}”，当前为“${item.title}”`)
    }
    if (ids.has(item.id)) {
      errors.push(`问题方向编号重复：${item.id}`)
    }
    if (slugs.has(item.slug)) {
      errors.push(`问题方向 slug 重复：${item.slug}`)
    }
    ids.add(item.id)
    slugs.add(item.slug)
    if (!ARTICLE_STATUSES.includes(item.status)) {
      errors.push(`问题方向 ${item.id} 的状态非法：${item.status}`)
    }
  })
}

/**
 * 校验场景目录。
 *
 * @param modules 模块列表
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param scenarioArticles 已撰写场景文章
 * @param errors 错误收集器
 * @param warnings 警告收集器
 */
function validateScenarioCatalog(
  modules: ReturnType<typeof loadModules>,
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: ParsedScenario[],
  errors: string[],
  warnings: string[]
): void {
  if (scenarios.length === 0) {
    errors.push('knowledge/scenarios.json 不能为空')
  }

  const moduleIds = new Set(modules.map((item) => item.id))
  const stageIds = new Set(lifeStages.map((item) => item.id))
  const problemTypeIds = new Set(problemTypes.map((item) => item.id))
  const ids = new Set<string>()
  const articleMap = new Map(
    scenarioArticles
      .filter((article) => typeof article.meta.id === 'string')
      .map((article) => [String(article.meta.id), article])
  )

  const coveredCategories = new Set(scenarios.map((item) => item.scenario_category))
  for (const stage of lifeStages) {
    for (const category of stage.categories) {
      if (!coveredCategories.has(category.id)) {
        errors.push(`场景分类 ${category.id} ${category.title} 还没有目录条目`)
      }
    }
  }

  for (const item of scenarios) {
    if (ids.has(item.id)) {
      errors.push(`场景 ID 重复：${item.id}`)
    }
    ids.add(item.id)

    if (!SCENARIO_ID_PATTERN.test(item.id)) {
      errors.push(`场景 ID 格式非法：${item.id}`)
    }

    const prefix = getScenarioIdPrefix(item.id)
    const expectedStage = prefix ? SCENARIO_ID_PREFIX_STAGE[prefix] : null
    if (prefix !== 'CRO' && expectedStage && !item.life_stage.includes(expectedStage)) {
      errors.push(`场景 ${item.id} 的前缀与人生阶段不一致`)
    }
    if (prefix === 'CRO' && item.life_stage.length < 2) {
      errors.push(`跨阶段场景 ${item.id} 必须关联至少两个阶段`)
    }

    if (!Array.isArray(item.life_stage) || item.life_stage.length === 0) {
      errors.push(`场景 ${item.id} 的 life_stage 必须是非空数组`)
    } else {
      for (const stageId of item.life_stage) {
        if (!stageIds.has(stageId)) {
          errors.push(`场景 ${item.id} 引用了无效人生阶段：${stageId}`)
        }
      }
    }

    const location = findCategoryLocation(lifeStages, item.scenario_category)
    if (!location) {
      errors.push(`场景 ${item.id} 引用了无效分类：${item.scenario_category}`)
    } else if (!item.life_stage.includes(location.stage.id) && prefix !== 'CRO') {
      errors.push(`场景 ${item.id} 的分类 ${item.scenario_category} 不属于其人生阶段`)
    }

    if (!problemTypeIds.has(item.problem_type)) {
      errors.push(`场景 ${item.id} 引用了无效问题方向：${item.problem_type}`)
    }

    if (!ARTICLE_STATUSES.includes(item.status)) {
      errors.push(`场景 ${item.id} 的状态非法：${item.status}`)
    }

    const article = articleMap.get(item.id)
    if (!article && item.status !== 'planned') {
      errors.push(`场景 ${item.id} 尚无正文，目录状态必须为 planned，当前为 ${item.status}`)
    }
    if (article && String(article.meta.status ?? '') !== item.status) {
      errors.push(`场景 ${item.id} 的目录状态与文章元数据不一致`)
    }
    if (item.status === 'published' && (!article || article.meta.sources?.length === 0)) {
      warnings.push(`场景 ${item.id} 标记为 published，但仍缺少可核对来源或正文`)
    }

    for (const moduleId of item.related_modules) {
      if (!moduleIds.has(moduleId)) {
        errors.push(`场景 ${item.id} 引用了无效模块编号：${moduleId}`)
      }
    }
  }
}

/**
 * 校验知识文章元数据。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 文章列表
 * @param scenarios 场景目录
 * @param errors 错误收集器
 * @param warnings 警告收集器
 */
function validateArticles(
  modules: ReturnType<typeof loadModules>,
  topics: ReturnType<typeof loadTopics>,
  articles: ParsedArticle[],
  scenarios: ScenarioCatalogItem[],
  errors: string[],
  warnings: string[]
): void {
  const moduleIds = new Set(modules.map((item) => item.id))
  const topicIds = new Set(topics.map((item) => item.id))
  const articleIds = new Set<string>()
  const scenarioIds = new Set(scenarios.map((item) => item.id))

  if (articles.length === 0) {
    warnings.push('knowledge/articles/ 目前没有知识文章。')
  }

  for (const article of articles) {
    const label = article.fileName

    for (const field of REQUIRED_ARTICLE_FIELDS) {
      if (article.meta[field] === undefined || article.meta[field] === '') {
        errors.push(`${label} 缺少必填字段：${field}`)
      }
    }

    const id = String(article.meta.id ?? '')
    if (id) {
      if (articleIds.has(id)) {
        errors.push(`文章 ID 重复：${id}`)
      }
      articleIds.add(id)
    }

    const moduleId = String(article.meta.module ?? '')
    if (moduleId && !moduleIds.has(moduleId)) {
      errors.push(`${label} 的模块编号无效：${moduleId}`)
    }

    const topicId = String(article.meta.topic ?? '')
    if (topicId && !topicIds.has(topicId)) {
      errors.push(`${label} 的主题编号无效：${topicId}`)
    }
    if (moduleId && topicId && !topicId.startsWith(`${moduleId}-`)) {
      errors.push(`${label} 的主题 ${topicId} 不属于模块 ${moduleId}`)
    }

    const status = String(article.meta.status ?? '')
    if (status && !ARTICLE_STATUSES.includes(status as (typeof ARTICLE_STATUSES)[number])) {
      errors.push(`${label} 的文章状态非法：${status}`)
    }

    const evidence = String(article.meta.evidence_level ?? '')
    if (evidence && !EVIDENCE_LEVELS.includes(evidence as (typeof EVIDENCE_LEVELS)[number])) {
      errors.push(`${label} 的证据等级非法：${evidence}`)
    }

    for (const dateField of ['created', 'updated'] as const) {
      const value = String(article.meta[dateField] ?? '')
      if (value && !DATE_PATTERN.test(value)) {
        errors.push(`${label} 的 ${dateField} 必须使用 YYYY-MM-DD，当前为 ${value}`)
      }
    }

    for (const arrayField of ['tags', 'related', 'sources'] as const) {
      const value = article.meta[arrayField]
      if (value !== undefined && !Array.isArray(value)) {
        errors.push(`${label} 的 ${arrayField} 必须是数组`)
      }
    }

    if (article.meta.related_scenarios !== undefined && !Array.isArray(article.meta.related_scenarios)) {
      errors.push(`${label} 的 related_scenarios 必须是数组`)
    } else {
      const relatedScenarios = Array.isArray(article.meta.related_scenarios)
        ? article.meta.related_scenarios
        : []
      for (const scenarioId of relatedScenarios) {
        if (!scenarioIds.has(String(scenarioId))) {
          errors.push(`${label} 引用了不存在的场景 ID：${scenarioId}`)
        }
      }
    }
  }

  for (const article of articles) {
    const related = Array.isArray(article.meta.related) ? article.meta.related : []
    for (const relatedId of related) {
      if (!articleIds.has(String(relatedId))) {
        warnings.push(`${article.fileName} 引用了尚未入库的相关文章：${relatedId}`)
      }
    }
  }
}

/**
 * 校验场景文章元数据，并核对与目录、理论文章的一致性。
 *
 * @param modules 模块列表
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param scenarioArticles 场景文章
 * @param theoryArticles 理论文章
 * @param errors 错误收集器
 */
function validateScenarioArticles(
  modules: ReturnType<typeof loadModules>,
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: ParsedScenario[],
  theoryArticles: ParsedArticle[],
  errors: string[]
): void {
  const catalogMap = new Map(scenarios.map((item) => [item.id, item]))
  const moduleIds = new Set(modules.map((item) => item.id))
  const problemTypeIds = new Set(problemTypes.map((item) => item.id))
  const theoryIds = new Set(
    theoryArticles
      .map((article) => article.meta.id)
      .filter((id): id is string => typeof id === 'string' && id !== '')
  )
  const articleIds = new Set<string>()

  for (const article of scenarioArticles) {
    const label = article.fileName

    for (const field of REQUIRED_SCENARIO_FIELDS) {
      if (article.meta[field] === undefined || article.meta[field] === '') {
        errors.push(`${label} 缺少必填字段：${field}`)
      }
    }

    const id = String(article.meta.id ?? '')
    if (id) {
      if (articleIds.has(id)) {
        errors.push(`场景文章 ID 重复：${id}`)
      }
      articleIds.add(id)
      if (!catalogMap.has(id)) {
        errors.push(`${label} 的 ID 未写入 knowledge/scenarios.json：${id}`)
      }
    }

    const catalogItem = catalogMap.get(id)
    if (catalogItem) {
      if (String(article.meta.title ?? '') !== catalogItem.title) {
        errors.push(`${label} 的标题与场景目录不一致`)
      }
      if (String(article.meta.scenario_category ?? '') !== catalogItem.scenario_category) {
        errors.push(`${label} 的场景分类与目录不一致`)
      }
      if (String(article.meta.problem_type ?? '') !== catalogItem.problem_type) {
        errors.push(`${label} 的问题方向与目录不一致`)
      }
    }

    if (!Array.isArray(article.meta.life_stage) || article.meta.life_stage.length === 0) {
      errors.push(`${label} 的 life_stage 必须是非空数组`)
    }

    const categoryId = String(article.meta.scenario_category ?? '')
    if (categoryId && !findCategoryLocation(lifeStages, categoryId)) {
      errors.push(`${label} 的场景分类无效：${categoryId}`)
    }

    const problemType = String(article.meta.problem_type ?? '')
    if (problemType && !problemTypeIds.has(problemType)) {
      errors.push(`${label} 的问题方向无效：${problemType}`)
    }

    const status = String(article.meta.status ?? '')
    if (status && !ARTICLE_STATUSES.includes(status as (typeof ARTICLE_STATUSES)[number])) {
      errors.push(`${label} 的文章状态非法：${status}`)
    }

    for (const dateField of ['created', 'updated'] as const) {
      const value = String(article.meta[dateField] ?? '')
      if (value && !DATE_PATTERN.test(value)) {
        errors.push(`${label} 的 ${dateField} 必须使用 YYYY-MM-DD，当前为 ${value}`)
      }
    }

    for (const arrayField of [
      'tags',
      'related_articles',
      'related_modules',
      'related_cases',
      'sources'
    ] as const) {
      const value = article.meta[arrayField]
      if (value !== undefined && !Array.isArray(value)) {
        errors.push(`${label} 的 ${arrayField} 必须是数组`)
      }
    }

    const relatedModules = Array.isArray(article.meta.related_modules) ? article.meta.related_modules : []
    for (const moduleId of relatedModules) {
      if (!moduleIds.has(String(moduleId))) {
        errors.push(`${label} 引用了无效模块编号：${moduleId}`)
      }
    }

    const relatedArticles = Array.isArray(article.meta.related_articles) ? article.meta.related_articles : []
    for (const articleId of relatedArticles) {
      if (!theoryIds.has(String(articleId))) {
        errors.push(`${label} 引用了尚未入库的理论文章：${articleId}`)
      }
    }
  }

  for (const item of scenarios) {
    for (const articleId of item.related_articles) {
      if (!theoryIds.has(articleId)) {
        errors.push(`场景目录 ${item.id} 引用了尚未入库的理论文章：${articleId}`)
      }
    }
  }
}

/**
 * 输出校验结果。
 *
 * @param errors 错误列表
 * @param warnings 警告列表
 * @returns 进程退出码
 */
function report(errors: string[], warnings: string[]): number {
  for (const warning of warnings) {
    console.warn(`警告: ${warning}`)
  }

  if (errors.length > 0) {
    console.error('知识库校验失败：')
    for (const error of errors) {
      console.error(`- ${error}`)
    }
    return 1
  }

  console.log('知识库校验通过。')
  return 0
}

const exitCode = validateKnowledge()
process.exit(exitCode)
