import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontMatter } from './frontmatter.ts'
import {
  indexScenarioArticles,
  scenariosForStage
} from './catalog.ts'
import {
  loadArticles,
  loadLifeStages,
  loadModules,
  loadProblemTypes,
  loadScenarioArticles,
  loadScenarioCatalog,
  loadTopics,
  listMarkdownFiles
} from './load-knowledge.ts'
import {
  CASES_DIR,
  GLOSSARY_DIR,
  MODELS_DIR,
  ROOT_DIR,
  SOURCES_DIR
} from './paths.ts'
import { writeUtf8File } from './write-text-file.ts'
import type {
  KnowledgeModule,
  KnowledgeTopic,
  LifeStage,
  ParsedArticle,
  ParsedScenario,
  ProblemType,
  ScenarioCatalogItem
} from './types.ts'

/** 理论模块在首页目录中的阅读说明，保持图书总目录语气。 */
const MODULE_BLURBS: Record<string, string> = {
  '01': '研究欲望、动机、情绪、认知偏差与群体行为。',
  '02': '研究关系建立、维护、边界、冲突与终止。',
  '03': '研究利益结构、合作竞争、谈判激励与议价能力。',
  '04': '研究正式与非正式规则、权力结构、组织行为与社会资本。',
  '05': '研究表达、倾听、说服、拒绝与冲突沟通。',
  '06': '研究行为观察、可信度判断、操纵识别与错误归因。',
  '07': '研究组织规则、协作汇报、绩效交换、职业风险与长期发展。',
  '08': '研究亲密关系、婚姻分工、家庭冲突、亲子与代际影响。',
  '09': '研究财富认知、消费决策、信用债务、资源分配与金钱关系。',
  '10': '研究决策质量、概率思维、机会成本、系统分析与复盘学习。',
  '11': '研究诈骗、隐私、交易、合同、关系操纵与危机应对。',
  '12': '研究自我认知、情绪调节、独立判断、边界意识与人格发展。'
}

/** 首页资料条目的中文说明。英文题名仍取资料正文中的原标题。 */
const SOURCE_ZH_TITLES: Record<string, string> = {
  'SRC-01-001': '马斯洛需求层次理论的原始提出文献',
  'SRC-01-002': '自我决定理论关于基本心理需求的重要论述',
  'SRC-01-003': '自我决定理论的概览文献',
  'SRC-01-004': '从进化视角修订马斯洛需求金字塔',
  'SRC-01-005': '需要满足与主观幸福感的多国调查',
  'SRC-01-006': '归属需要是否构成基本动机',
  'SRC-01-007': '前景理论与风险决策',
  'SRC-01-008': '损失厌恶与无风险选择',
  'SRC-01-009': '社会比较过程理论',
  'SRC-01-010': '社会认同与群际冲突',
  'SRC-01-011': '依恋理论第一卷',
  'SRC-01-012': '情绪与决策研究回顾',
  'SRC-01-013': '不公平厌恶与公平偏好',
  'SRC-01-014': '自我决定理论的系统总结'
}

const CHAPTER_NUMBERS = [
  '',
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
  '十一',
  '十二'
]

/** 首页附件条目。 */
interface ReadmeAttachment {
  id: string
  title: string
  fileName: string
}

/**
 * 根据知识正文和目录数据生成仓库根目录 README。
 * 有正文的条目写成可点击链接；没有正文的条目保持纯文本。
 *
 * @returns 无返回值
 * @throws 当目录数据无法读取，或 README 写入失败时抛出异常
 */
export function generateRootReadme(): void {
  const modules = loadModules()
  const topics = loadTopics()
  const articles = loadArticles()
  const lifeStages = loadLifeStages()
  const problemTypes = loadProblemTypes()
  const scenarios = loadScenarioCatalog()
  const scenarioArticles = indexScenarioArticles(loadScenarioArticles())
  const articlesByTopic = indexArticlesByTopic(articles)
  const cases = loadAttachmentItems(CASES_DIR)
  const models = loadAttachmentItems(MODELS_DIR)
  const glossary = loadAttachmentItems(GLOSSARY_DIR)
  const sources = loadAttachmentItems(SOURCES_DIR)

  const content = [
    renderIntro(),
    renderTheoryCatalog(modules, topics, articlesByTopic),
    renderLifeStageCatalog(lifeStages, scenarios, scenarioArticles),
    renderProblemCatalog(problemTypes, scenarios, scenarioArticles),
    renderAttachmentCatalog(cases, models, glossary, sources),
    '本知识库使用 [MIT License](LICENSE)。',
    ''
  ].join('\n')

  writeUtf8File(join(ROOT_DIR, 'README.md'), content, 'utf8')
}

/**
 * 生成首页导读。
 *
 * @returns 导读 Markdown
 */
function renderIntro(): string {
  return `# 社会生存与人际认知知识库

Social Intelligence & Life Navigation Knowledge Base

这套知识库整理普通人在真实生活中需要理解的社会认知问题：人为什么会这样想、这样做，人与人如何形成、维持和改变关系，以及利益、规则、组织和具体处境如何共同影响选择。

阅读时把心理过程和社会运行放在一起看。欲望、情绪、自尊、比较与信任，会与当时的关系、资源和规范交织。先分清可以核对的事实、对动机的推测，以及仍缺少依据的部分。理解人性，是为了把行为和处境看清楚；理解社会，是为了看见规则与约束如何限制选择。

本库同时保留理论知识、人生阶段和生活场景、跨阶段现实问题三条线索。目录中可以点击的条目已经有可阅读内容；暂时不能点击的条目还没有写成正文。当前已入库正文多为草稿，适合直接阅读，尚未作为正式发布稿。
`
}

/**
 * 生成理论分册目录。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articlesByTopic 主题到文章的映射
 * @returns 理论目录 Markdown
 */
function renderTheoryCatalog(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articlesByTopic: Map<string, ParsedArticle>
): string {
  const chapters = [...modules]
    .sort((a, b) => a.order - b.order)
    .map((moduleItem) => renderTheoryChapter(moduleItem, topics, articlesByTopic))
    .join('\n')

  return `---

# 第一编　理论知识体系

本编按十二个理论模块编排。每个模块列出十个二级主题。可以点击的主题已经有可阅读文章。

${chapters}`
}

/**
 * 生成单个理论模块章节。
 *
 * @param moduleItem 模块
 * @param topics 主题列表
 * @param articlesByTopic 主题到文章的映射
 * @returns 模块章节 Markdown
 */
function renderTheoryChapter(
  moduleItem: KnowledgeModule,
  topics: KnowledgeTopic[],
  articlesByTopic: Map<string, ParsedArticle>
): string {
  const moduleTopics = topics
    .filter((topic) => topic.moduleId === moduleItem.id)
    .sort((a, b) => a.order - b.order)
  const items = moduleTopics
    .map((topic) => {
      const label = `${topic.id}　${topic.title}`
      const article = articlesByTopic.get(topic.id)
      const articleId = typeof article?.meta.id === 'string' ? article.meta.id : ''
      const text = articleId
        ? `[${label}](knowledge/articles/${articleId}.md)`
        : label
      return `${topic.order}. ${text}`
    })
    .join('\n')

  return `## 第${chapterNumber(moduleItem.order)}章　${moduleItem.title}

${MODULE_BLURBS[moduleItem.id] ?? moduleItem.summary}  
[${moduleItem.title}](knowledge/modules/${moduleItem.slug}.md)

${items}
`
}

/**
 * 生成人生阶段分册目录。
 *
 * @param lifeStages 人生阶段
 * @param scenarios 场景目录
 * @param scenarioArticles 已有场景正文
 * @returns 人生阶段目录 Markdown
 */
function renderLifeStageCatalog(
  lifeStages: LifeStage[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: Map<string, ParsedScenario>
): string {
  const chapters = [...lifeStages]
    .sort((a, b) => a.order - b.order)
    .map((stage) => renderLifeStageChapter(stage, scenarios, scenarioArticles))
    .join('\n')

  return `---

# 第二编　人生阶段与生活场景

本编按八个人生阶段编排。年龄只作为参考。可以点击的场景已经有可阅读文章。

${chapters}`
}

/**
 * 生成单个人生阶段章节。
 *
 * @param stage 人生阶段
 * @param scenarios 场景目录
 * @param scenarioArticles 已有场景正文
 * @returns 阶段章节 Markdown
 */
function renderLifeStageChapter(
  stage: LifeStage,
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: Map<string, ParsedScenario>
): string {
  const stageScenarios = scenariosForStage(scenarios, stage.id)
  const items = [...stage.categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => {
      const categoryScenarios = stageScenarios.filter(
        (item) => item.scenario_category === category.id
      )
      if (categoryScenarios.length === 0) {
        return `${category.order}. ${category.title}`
      }
      if (categoryScenarios.length === 1) {
        const item = categoryScenarios[0]
        return `${category.order}. ${category.title}：${formatScenarioEntry(item, scenarioArticles)}`
      }
      const nested = categoryScenarios
        .map((item) => `   - ${formatScenarioEntry(item, scenarioArticles)}`)
        .join('\n')
      return `${category.order}. ${category.title}\n${nested}`
    })
    .join('\n')

  return `## 第${chapterNumber(stage.order)}章　${stage.title}

${stage.summary}  
[${stage.title}](knowledge/life-stages/${stage.slug}.md)

${items}
`
}

/**
 * 生成跨阶段问题分册目录。
 *
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param scenarioArticles 已有场景正文
 * @returns 问题目录 Markdown
 */
function renderProblemCatalog(
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: Map<string, ParsedScenario>
): string {
  const chapters = [...problemTypes]
    .sort((a, b) => a.order - b.order)
    .map((problemType) => {
      const items = scenarios
        .filter((item) => item.problem_type === problemType.id)
        .map((item, index) => `${index + 1}. ${formatScenarioEntry(item, scenarioArticles)}`)
        .join('\n')
      return `## 第${chapterNumber(problemType.order)}章　${problemType.title}

${problemType.summary}

${items}
`
    })
    .join('\n')

  return `---

# 第三编　现实问题与解决方法

本编按七个跨阶段问题方向编排，便于按困扰查找。可以点击的场景已经有可阅读文章。

问题总览：[现实问题](knowledge/problems.md)

${chapters}`
}

/**
 * 生成案例、资料、术语和模型分册。
 *
 * @param cases 案例
 * @param models 模型
 * @param glossary 术语
 * @param sources 资料
 * @returns 拓展分册 Markdown
 */
function renderAttachmentCatalog(
  cases: ReadmeAttachment[],
  models: ReadmeAttachment[],
  glossary: ReadmeAttachment[],
  sources: ReadmeAttachment[]
): string {
  const caseLines =
    cases.length === 0
      ? '- 当前没有已核验案例。'
      : cases
          .map((item) => `- [${item.id} ${item.title}](knowledge/cases/${item.fileName})`)
          .join('\n')
  const sourceLines =
    sources.length === 0
      ? '当前没有入库的参考资料。'
      : sources
          .map((item, index) => {
            const zhTitle = SOURCE_ZH_TITLES[item.id] ?? item.title
            return `${index + 1}. [${item.id}　${zhTitle}](knowledge/sources/${item.fileName})  \n   ${item.title}`
          })
          .join('\n')
  const glossaryLines =
    glossary.length === 0
      ? '- 术语条目尚未批量编写。'
      : glossary
          .map((item) => `- [${item.id} ${item.title}](knowledge/glossary/${item.fileName})`)
          .join('\n')
  const modelLines =
    models.length === 0
      ? '- 正式模型条目尚未发布。'
      : models
          .map((item) => `- [${item.id} ${item.title}](knowledge/models/${item.fileName})`)
          .join('\n')

  return `---

# 第四编　知识拓展与研究资料

本编收录案例、研究资料、术语和分析模型。它们用于支撑正文阅读，不单独替代理论和场景文章。可以点击的条目已经有可阅读内容。

## 第一章　案例库

案例用于说明情境，不能单独当作普遍规律。

- [案例索引](knowledge/cases.md)
- [案例库导读](knowledge/cases/README.md)
${caseLines}

## 第二章　研究资料库

研究资料用于追溯文章中的概念、研究和公开文献。下列条目均为已入库资料。中文说明取自各条资料页，英文题名为原文标题。

资料总览：[参考资料索引](knowledge/sources.md)

${sourceLines}

## 第三章　术语词典

术语词典用于统一关键概念，减少同一词语在不同文章中的含义漂移。

- [术语词典导读](knowledge/glossary/README.md)
- [术语索引](knowledge/glossary.md)
${glossaryLines}

## 第四章　分析模型库

分析模型是辅助观察和决策的框架，必须同时看到适用条件和误用风险。

- [分析模型库导读](knowledge/models/README.md)
- [分析模型索引](knowledge/models.md)
${modelLines}

---
`
}

/**
 * 格式化场景目录条目。有正文时写成链接。
 *
 * @param item 场景目录条目
 * @param scenarioArticles 已有场景正文
 * @returns 目录文本
 */
function formatScenarioEntry(
  item: ScenarioCatalogItem,
  scenarioArticles: Map<string, ParsedScenario>
): string {
  const title = scenarioArticles.has(item.id)
    ? `[${item.title}](knowledge/scenarios/${item.id}.md)`
    : item.title
  return `${title}　${item.id}`
}

/**
 * 按主题编号索引理论文章。
 *
 * @param articles 理论文章
 * @returns 主题编号到文章的映射
 */
function indexArticlesByTopic(articles: ParsedArticle[]): Map<string, ParsedArticle> {
  const map = new Map<string, ParsedArticle>()
  for (const article of articles) {
    const topic = typeof article.meta.topic === 'string' ? article.meta.topic : ''
    if (topic) {
      map.set(topic, article)
    }
  }
  return map
}

/**
 * 读取附件目录中的编号和标题。
 *
 * @param dirPath 附件目录绝对路径
 * @returns 附件条目
 * @throws 当附件无法读取或 Front Matter 非法时抛出异常
 */
function loadAttachmentItems(dirPath: string): ReadmeAttachment[] {
  return listMarkdownFiles(dirPath)
    .map((filePath) => {
      const raw = readFileSync(filePath, 'utf8')
      const parsed = parseFrontMatter(raw)
      const fileName = filePath.split(/[\\/]/).pop() ?? filePath
      const id = typeof parsed.data.id === 'string' ? parsed.data.id : fileName.replace(/\.md$/i, '')
      const title = typeof parsed.data.title === 'string' ? parsed.data.title : id
      return { id, title, fileName }
    })
    .sort((a, b) => a.id.localeCompare(b.id, 'zh-CN'))
}

/**
 * 将章节序号转为中文数字。
 *
 * @param order 从 1 开始的章节序号
 * @returns 中文数字
 */
function chapterNumber(order: number): string {
  return CHAPTER_NUMBERS[order] ?? String(order)
}
