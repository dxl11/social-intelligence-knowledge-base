import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  findCategoryLocation,
  findLifeStage,
  findModule,
  findProblemType,
  indexScenarioArticles,
  resolveScenarioStatus,
  scenariosForStage,
  statusLabel
} from './lib/catalog.ts'
import { parseFrontMatter } from './lib/frontmatter.ts'
import {
  loadArticles,
  loadKnowledgeAttachments,
  loadLifeStages,
  loadModules,
  loadProblemTypes,
  loadScenarioArticles,
  loadScenarioCatalog,
  loadTopics
} from './lib/load-knowledge.ts'
import { KNOWLEDGE_DIR } from './lib/paths.ts'
import { writeUtf8File } from './lib/write-text-file.ts'
import type {
  KnowledgeModule,
  KnowledgeTopic,
  LifeStage,
  ParsedArticle,
  ParsedScenario,
  ProblemType,
  ScenarioCatalogItem
} from './lib/types.ts'

/** 模块定位与阅读提醒。保存在生成页中，避免这些说明只存在于网站展示层。 */
const MODULE_NOTES: Record<string, { positioning: string; caution: string }> = {
  '01': {
    positioning: '本模块关注行为背后的心理机制，包括欲望、自尊、恐惧、比较、信任、认知偏差和群体影响。',
    caution: '阅读时请把机制解释与对具体个人的诊断区分开。模块内容用于理解可能的心理过程，不用于给人贴人格标签。'
  },
  '02': {
    positioning: '本模块关注关系如何建立、维持、划界、冲突和结束，以及熟人社会与陌生人社会中的互动差异。',
    caution: '人际关系同时包含情感、规范、互惠和利益，不能被简化成单一交换公式。'
  },
  '03': {
    positioning: '本模块关注利益结构、资源交换、合作竞争、谈判、信用和议价能力。',
    caution: '博弈思维用于识别激励和约束，不用于鼓励欺骗或把所有合作都解释成算计。'
  },
  '04': {
    positioning: '本模块关注正式规则、非正式规范、权力来源、组织层级、社会资本和制度边界。',
    caution: '涉及具体制度和法律时，必须以条目中标注的适用地区为准。'
  },
  '05': {
    positioning: '本模块关注表达组织、倾听提问、说服、拒绝、反馈和非语言沟通。',
    caution: '沟通策略服务于澄清信息和维护边界，不提供操控话术。'
  },
  '06': {
    positioning: '本模块关注如何观察行为、核对言行、识别操纵和验证信息，同时避免错误归因。',
    caution: '识人判断必须保留不确定性。单一行为不足以支持稳定的人格结论。'
  },
  '07': {
    positioning: '本模块关注职场中的组织规则、协作汇报、绩效交换、权力关系、权益保护和职业选择。',
    caution: '劳动与雇佣相关内容具有地区差异，阅读时请核对其适用法域。'
  },
  '08': {
    positioning: '本模块关注亲密关系、依恋与情感需求、婚姻分工、家庭冲突、亲子关系和代际影响。',
    caution: '家庭议题高度依赖具体情境。文章应避免把一种家庭经验写成所有家庭的标准答案。'
  },
  '09': {
    positioning: '本模块关注财富认知、消费与配置、信用债务、资源不平等以及金钱与关系的相互影响。',
    caution: '财务建议不能替代持牌专业意见。涉及产品、税务和法律时，需另行核对当地规则。'
  },
  '10': {
    positioning: '本模块关注决策质量、不确定性、机会成本、系统思维、问题拆解和复盘学习。',
    caution: '决策工具用于提高判断质量，不承诺消除不确定性。'
  },
  '11': {
    positioning: '本模块关注诈骗、隐私、交易、合同、关系操纵、劳动与家庭风险以及危机应对。',
    caution: '自我保护内容以识别风险和降低伤害为目标，不提供违法操作方法。'
  },
  '12': {
    positioning: '本模块关注自我认知、情绪调节、习惯、独立判断、价值观、韧性和人格发展。',
    caution: '个人成长内容强调可实践的修养，不把复杂人生问题简化成口号。'
  }
}

/**
 * 根据统一 JSON 目录生成可供 GitHub 直接阅读的 Markdown 索引。
 * 普通读者只需打开这些 Markdown 文件，不需要安装依赖或运行命令。
 *
 * @returns 无返回值
 * @throws 当知识 JSON 无法读取或 Markdown 写入失败时抛出异常
 */
export function generateGithubIndex(): void {
  const modules = loadModules()
  const topics = loadTopics()
  const articles = loadArticles()
  const lifeStages = loadLifeStages()
  const problemTypes = loadProblemTypes()
  const scenarios = loadScenarioCatalog()
  const scenarioArticles = loadScenarioArticles()
  const articleMap = indexScenarioArticles(scenarioArticles)

  mkdirSync(join(KNOWLEDGE_DIR, 'modules'), { recursive: true })
  mkdirSync(join(KNOWLEDGE_DIR, 'life-stages'), { recursive: true })

  writeModulesIndex(modules, topics, articles, scenarios)
  writeModulePages(modules, topics, articles, scenarios, articleMap)
  writeLifeStagesIndex(lifeStages)
  writeLifeStagePages(lifeStages, problemTypes, scenarios, articleMap, modules)
  writeProblemsIndex(problemTypes, scenarios, lifeStages, articleMap)
  writeScenarioCatalog(scenarios, lifeStages, problemTypes, articleMap)
  writeCasesIndex()
  writeSourcesIndex()
  writeUnifiedIndex(modules, topics, articles, lifeStages, problemTypes, scenarios, scenarioArticles)

  console.log('已生成 GitHub 阅读索引：模块、人生阶段、问题方向、场景目录、案例、资料和统一索引。')
}

/**
 * 写出十二大模块总览。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 理论文章
 * @param scenarios 场景目录
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeModulesIndex(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  scenarios: ScenarioCatalogItem[]
): void {
  const rows = modules
    .map((moduleItem) => {
      const topicCount = topics.filter((topic) => topic.moduleId === moduleItem.id).length
      const articleCount = articles.filter((article) => article.meta.module === moduleItem.id).length
      const scenarioCount = scenarios.filter((item) => item.related_modules.includes(moduleItem.id)).length
      return `| ${moduleItem.id} | [${moduleItem.title}](modules/${moduleItem.slug}.md) | ${moduleItem.summary} | ${topicCount} | ${articleCount} | ${scenarioCount} |`
    })
    .join('\n')

  const content = `# 十二大理论知识模块

本页是 GitHub 阅读入口。打开对应模块页，即可查看二级主题、已入库文章和关联场景。

网站中的模块页位于 \`docs/modules/\`，只用于增强阅读，不是知识内容的唯一来源。

| 编号 | 模块 | 说明 | 主题数 | 已入库文章 | 关联场景 |
| --- | --- | --- | --- | --- | --- |
${rows}

## 相关入口

- [返回知识库首页](README.md)
- [人生阶段](life-stages.md)
- [现实问题](problems.md)
- [理论文章目录](articles/README.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'modules.md'), content, 'utf8')
}

/**
 * 为每个模块写出 GitHub 可读介绍页。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 理论文章
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeModulePages(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>
): void {
  for (const moduleItem of modules) {
    const notes = MODULE_NOTES[moduleItem.id]
    const moduleTopics = topics.filter((topic) => topic.moduleId === moduleItem.id)
    const topicLines = moduleTopics.map((topic) => formatTopicLine(topic, articles)).join('\n')

    const relatedScenarios = scenarios.filter((item) => item.related_modules.includes(moduleItem.id))
    const scenarioLines =
      relatedScenarios.length === 0
        ? '当前没有关联场景。'
        : relatedScenarios
            .map((item) => formatScenarioGithubLink(item, articleMap, '../scenarios/'))
            .join('\n')

    const content = `# ${moduleItem.id} ${moduleItem.title}

${moduleItem.englishTitle}

${moduleItem.summary}

## 模块定位

${notes?.positioning ?? moduleItem.summary}

${notes?.caution ?? '阅读时请区分事实、解释和建议。'}

## 阅读说明

- 本页根据 \`knowledge/modules.json\` 和 \`knowledge/topics.json\` 生成，可直接在 GitHub 阅读。
- 理论正文只保存在 \`knowledge/articles/\`。
- 已入库主题目前均为草稿，不会用虚构正文填充尚未写成的条目。
- 建设状态：**${statusLabel(moduleItem.status)}**

## 二级主题

${topicLines}

## 关联现实场景

${scenarioLines}

## 相关入口

- [返回模块总览](../modules.md)
- [人生阶段](../life-stages.md)
- [现实问题](../problems.md)
- [知识研究方法](../guide/knowledge-methodology.md)
- [证据和资料分级标准](../guide/evidence-standards.md)
`

    writeUtf8File(join(KNOWLEDGE_DIR, 'modules', `${moduleItem.slug}.md`), content, 'utf8')
  }
}

/**
 * 写出人生阶段总览。
 *
 * @param lifeStages 人生阶段
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeLifeStagesIndex(lifeStages: LifeStage[]): void {
  const rows = lifeStages
    .map(
      (stage) =>
        `| ${stage.id} | [${stage.title}](life-stages/${stage.slug}.md) | ${stage.ageHint} | ${statusLabel(stage.status)} |`
    )
    .join('\n')

  const content = `# 人生阶段

本页按人生阶段组织真实生活场景。年龄范围只作为参考，不得把所有人机械地按年龄分类。同一个现实问题可以关联多个阶段。

| 编号 | 阶段 | 年龄参考 | 建设状态 |
| --- | --- | --- | --- |
${rows}

## 相关入口

- [返回知识库首页](README.md)
- [理论知识](modules.md)
- [现实问题](problems.md)
- [场景目录](scenarios.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'life-stages.md'), content, 'utf8')
}

/**
 * 为每个人生阶段写出 GitHub 可读介绍页。
 *
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 * @param modules 理论模块
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeLifeStagePages(
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>,
  modules: KnowledgeModule[]
): void {
  for (const stage of lifeStages) {
    const stageScenarios = scenariosForStage(scenarios, stage.id)
    const categoryLines = stage.categories
      .map((category) => {
        const count = stageScenarios.filter((item) => item.scenario_category === category.id).length
        return `- ${category.title} · ${count} 个目录条目`
      })
      .join('\n')

    const problemLines =
      stageScenarios.length === 0
        ? '当前阶段还没有目录条目。'
        : stageScenarios
            .map((item) => {
              const problemType = findProblemType(problemTypes, item.problem_type)?.title ?? item.problem_type
              return `${formatScenarioGithubLink(item, articleMap, '../scenarios/')} · ${problemType}`
            })
            .join('\n')

    const moduleLines = stage.relatedModules
      .map((moduleId) => {
        const moduleItem = findModule(modules, moduleId)
        return moduleItem
          ? `- [${moduleItem.id} ${moduleItem.title}](../modules/${moduleItem.slug}.md)`
          : `- ${moduleId}`
      })
      .join('\n')

    const content = `# ${stage.id} ${stage.title}

${stage.englishTitle}

${stage.summary}

## 阶段介绍

${stage.ageHint}

建设状态：**${statusLabel(stage.status)}**

本阶段用于组织真实生活中的常见处境，不把年龄当作唯一分类标准。同一问题可以同时出现在其他人生阶段中。

## 二级场景分类

${categoryLines}

## 具体现实问题目录

${problemLines}

## 关联理论知识

${moduleLines}

## 关联案例

当前没有入库的关联案例。页面不会用虚构故事填充。

## 相关入口

- [返回人生阶段总览](../life-stages.md)
- [场景目录](../scenarios.md)
- [现实问题](../problems.md)
`

    writeUtf8File(join(KNOWLEDGE_DIR, 'life-stages', `${stage.slug}.md`), content, 'utf8')
  }
}

/**
 * 写出七大问题方向索引。
 *
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param lifeStages 人生阶段
 * @param articleMap 场景文章索引
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeProblemsIndex(
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  lifeStages: LifeStage[],
  articleMap: Map<string, ParsedScenario>
): void {
  const sections = problemTypes
    .map((problemType) => {
      const related = scenarios.filter((item) => item.problem_type === problemType.id)
      const lines =
        related.length === 0
          ? '当前方向下还没有目录条目。'
          : related
              .map((item) => {
                const stages = item.life_stage
                  .map((stageId) => findLifeStage(lifeStages, stageId)?.title ?? stageId)
                  .join('、')
                return `${formatScenarioGithubLink(item, articleMap, 'scenarios/')} · ${stages}`
              })
              .join('\n')

      return `## ${problemType.id} ${problemType.title}

${problemType.summary}

建设状态：**${statusLabel(problemType.status)}**

${lines}`
    })
    .join('\n\n')

  const content = `# 现实问题

本页按七大跨阶段问题方向列出场景目录。同一篇场景文章可以属于一个主要方向，并拥有多个关联标签。

${sections}

## 相关入口

- [返回知识库首页](README.md)
- [人生阶段](life-stages.md)
- [场景目录](scenarios.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'problems.md'), content, 'utf8')
}

/**
 * 写出场景目录。已撰写正文链接到 knowledge/scenarios/ 中的 Markdown。
 *
 * @param scenarios 场景目录
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param articleMap 场景文章索引
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeScenarioCatalog(
  scenarios: ScenarioCatalogItem[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  articleMap: Map<string, ParsedScenario>
): void {
  const lines = scenarios
    .map((item) => {
      const location = findCategoryLocation(lifeStages, item.scenario_category)
      const problemType = findProblemType(problemTypes, item.problem_type)?.title ?? item.problem_type
      const stages = item.life_stage
        .map((stageId) => findLifeStage(lifeStages, stageId)?.title ?? stageId)
        .join('、')
      const category = location?.category.title ?? item.scenario_category
      return `${formatScenarioGithubLink(item, articleMap, 'scenarios/')} · ${stages} · ${category} · ${problemType}`
    })
    .join('\n')

  const content = `# 场景目录

场景目录以 \`knowledge/scenarios.json\` 为准。已撰写正文只保存在 \`knowledge/scenarios/\`。当前已入库场景均为草稿。

${lines}

## 相关入口

- [返回知识库首页](README.md)
- [场景正文目录](scenarios/README.md)
- [人生阶段](life-stages.md)
- [现实问题](problems.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'scenarios.md'), content, 'utf8')
}

/**
 * 写出案例索引。没有入库案例时明确说明，不生成虚构条目。
 *
 * @returns 无返回值
 * @throws 当案例文件无法读取或 Markdown 写入失败时抛出异常
 */
function writeCasesIndex(): void {
  const files = loadKnowledgeAttachments().cases
  const lines =
    files.length === 0
      ? '当前没有入库的已核验案例。页面不会用虚构故事填充。'
      : files
          .map((filePath) => formatAttachmentLine(filePath, 'cases'))
          .join('\n')

  const content = `# 案例索引

案例正文只保存在 \`knowledge/cases/\`。案例用于说明情境，不能单独当作普遍规律。

${lines}

## 相关入口

- [返回知识库首页](README.md)
- [案例目录说明](cases/README.md)
- [统一知识索引](index.md)
- [内容建设规范](guide/content-construction.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'cases.md'), content, 'utf8')
}

/**
 * 写出参考资料索引。没有入库资料时明确说明，不预填未经核实的书目。
 *
 * @returns 无返回值
 * @throws 当资料文件无法读取或 Markdown 写入失败时抛出异常
 */
function writeSourcesIndex(): void {
  const files = loadKnowledgeAttachments().sources
  const lines =
    files.length === 0
      ? '当前没有入库的参考资料。找不到可靠出处时，不得编造书目。'
      : files
          .map((filePath) => formatAttachmentLine(filePath, 'sources'))
          .join('\n')

  const content = `# 参考资料索引

可追溯资料只保存在 \`knowledge/sources/\`。文章通过资料 ID 引用，不在多处维护互相冲突的书目。

${lines}

## 相关入口

- [返回知识库首页](README.md)
- [资料目录说明](sources/README.md)
- [统一知识索引](index.md)
- [证据和资料分级标准](guide/evidence-standards.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'sources.md'), content, 'utf8')
}

/**
 * 写出统一知识索引，便于按模块、主题、阶段、问题方向和关联字段查找条目。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 理论文章
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param scenarioArticles 场景文章
 * @returns 无返回值
 * @throws 当 Markdown 写入失败时抛出异常
 */
function writeUnifiedIndex(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: ParsedScenario[]
): void {
  const topicMap = new Map(topics.map((topic) => [topic.id, topic]))
  const moduleMap = new Map(modules.map((moduleItem) => [moduleItem.id, moduleItem]))
  const articleMap = indexScenarioArticles(scenarioArticles)

  const theoryRows =
    articles.length === 0
      ? '| 无 | 当前没有入库理论文章 |  |  |  |  |  |  |'
      : articles
          .map((article) => {
            const id = String(article.meta.id ?? article.fileName)
            const title = String(article.meta.title ?? id)
            const moduleId = String(article.meta.module ?? '')
            const topicId = String(article.meta.topic ?? '')
            const moduleTitle = moduleMap.get(moduleId)?.title ?? moduleId
            const topicTitle = topicMap.get(topicId)?.title ?? topicId
            const related = formatIdList(article.meta.related)
            const relatedScenarios = formatIdList(article.meta.related_scenarios)
            const sources = formatIdList(article.meta.sources)
            return `| [${id}](articles/${article.fileName}) | ${title} | ${moduleId} ${moduleTitle} | ${topicId} ${topicTitle} | ${statusLabel(String(article.meta.status ?? 'draft'))} | ${related} | ${relatedScenarios} | ${sources} |`
          })
          .join('\n')

  const scenarioRows = scenarios
    .map((item) => {
      const article = articleMap.get(item.id)
      const title = article
        ? `[${item.title}](scenarios/${article.fileName})`
        : item.title
      const stages = item.life_stage
        .map((stageId) => findLifeStage(lifeStages, stageId)?.title ?? stageId)
        .join('、')
      const category = findCategoryLocation(lifeStages, item.scenario_category)?.category.title ?? item.scenario_category
      const problemType = findProblemType(problemTypes, item.problem_type)?.title ?? item.problem_type
      const status = statusLabel(resolveScenarioStatus(item, article))
      return `| ${item.id} | ${title} | ${stages} | ${item.scenario_category} ${category} | ${item.problem_type} ${problemType} | ${status} | ${formatIdList(item.related_articles)} | ${formatIdList(item.related_cases)} | ${formatIdList(item.sources)} |`
    })
    .join('\n')

  const content = `# 统一知识索引

本页汇总理论文章和场景目录的检索字段。新增文章后，由维护者重新生成索引，读者仍可直接在 GitHub 打开本页查找。

已入库条目目前均为草稿。早期任务清单见 [第一批文章任务清单](content-plan.md)。

## 理论文章

| ID | 标题 | 所属模块 | 所属主题 | 状态 | 关联文章 | 关联场景 | 参考资料 |
| --- | --- | --- | --- | --- | --- | --- | --- |
${theoryRows}

## 现实场景

| ID | 标题 | 所属人生阶段 | 场景分类 | 现实问题分类 | 状态 | 关联文章 | 关联案例 | 参考资料 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${scenarioRows}

## 案例与资料

- [案例索引](cases.md)
- [参考资料索引](sources.md)

## 相关入口

- [返回知识库首页](README.md)
- [十二大模块](modules.md)
- [人生阶段](life-stages.md)
- [现实问题](problems.md)
- [场景目录](scenarios.md)
`

  writeUtf8File(join(KNOWLEDGE_DIR, 'index.md'), content, 'utf8')
}

/**
 * 将附件 Markdown 格式化为索引行。
 *
 * @param filePath 附件绝对路径
 * @param folder 相对 knowledge/ 的目录名
 * @returns Markdown 列表行
 * @throws 当附件无法读取或 Front Matter 非法时抛出异常
 */
function formatAttachmentLine(filePath: string, folder: string): string {
  const raw = readFileSync(filePath, 'utf8')
  const parsed = parseFrontMatter(raw)
  const fileName = filePath.split(/[\\/]/).pop() ?? filePath
  const id = String(parsed.data.id ?? fileName.replace(/\.md$/i, ''))
  const title = String(parsed.data.title ?? id)
  const status = typeof parsed.data.status === 'string' ? statusLabel(parsed.data.status) : '未标注状态'
  return `- [${id} ${title}](${folder}/${fileName}) · ${status}`
}

/**
 * 将 ID 数组格式化为可读文本。
 *
 * @param value 元数据中的数组字段
 * @returns 以顿号连接的 ID；空值时返回“无”
 * @throws 本函数不主动抛出异常
 */
function formatIdList(value: unknown): string {
  if (!Array.isArray(value) || value.length === 0) {
    return '无'
  }
  return value.map(String).join('、')
}

/**
 * 生成主题行，并在已有文章时链接到正文。
 *
 * @param topic 主题
 * @param articles 理论文章
 * @returns Markdown 列表行
 * @throws 本函数不主动抛出异常
 */
function formatTopicLine(topic: KnowledgeTopic, articles: ParsedArticle[]): string {
  const related = articles.filter((article) => article.meta.topic === topic.id)
  const articleLinks =
    related.length === 0
      ? '尚无入库文章'
      : related
          .map((article) => {
            const id = String(article.meta.id)
            const title = String(article.meta.title ?? id)
            return `[${title}](../articles/${article.fileName})`
          })
          .join('、')

  return `- ${topic.id} ${topic.title} · ${statusLabel(topic.status)} · ${articleLinks}`
}

/**
 * 生成场景的 GitHub 阅读链接。有正文时打开文章，否则只显示规划条目。
 *
 * @param item 场景目录条目
 * @param articleMap 场景文章索引
 * @param scenarioDirPrefix 从当前 Markdown 指向 knowledge/scenarios/ 的相对前缀
 * @returns Markdown 列表行
 * @throws 本函数不主动抛出异常
 */
function formatScenarioGithubLink(
  item: ScenarioCatalogItem,
  articleMap: Map<string, ParsedScenario>,
  scenarioDirPrefix: string
): string {
  const article = articleMap.get(item.id)
  const status = statusLabel(resolveScenarioStatus(item, article))
  if (article) {
    return `- [${item.title}](${scenarioDirPrefix}${article.fileName}) · ${item.id} · ${status}`
  }
  return `- ${item.title} · ${item.id} · ${status}`
}
