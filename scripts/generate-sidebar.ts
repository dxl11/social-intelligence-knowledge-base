import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  indexScenarioArticles,
  resolveScenarioStatus,
  scenariosForArticle
} from './lib/catalog.ts'
import { stringifyFrontMatter } from './lib/frontmatter.ts'
import { generateGithubIndex } from './generate-github-index.ts'
import { rewriteKnowledgeLinksForSite } from './lib/github-links.ts'
import { generateAttachmentPages } from './lib/generate-attachment-pages.ts'
import { generateRootReadme } from './lib/generate-readme.ts'
import { buildScenarioSidebar, generateScenarioPages } from './lib/generate-scenario-pages.ts'
import {
  loadArticles,
  loadLifeStages,
  loadModules,
  loadProblemTypes,
  loadScenarioArticles,
  loadScenarioCatalog,
  loadTopics
} from './lib/load-knowledge.ts'
import { DOCS_DIR, VITEPRESS_DIR } from './lib/paths.ts'
import { STATUS_LABELS, articlePagePath, scenarioPagePath } from './lib/scenario-ids.ts'
import { writeUtf8File } from './lib/write-text-file.ts'
import type {
  ArticleMeta,
  KnowledgeModule,
  KnowledgeTopic,
  LifeStage,
  ParsedArticle,
  ProblemType,
  ScenarioCatalogItem,
  SidebarItem
} from './lib/types.ts'

/**
 * 根据模块、主题、人生阶段、问题方向和文章数据生成网站导航、阅读页和 GitHub 阅读索引。
 * 理论正文只从 knowledge/articles/ 读取，场景正文只从 knowledge/scenarios/ 读取。
 * GitHub 阅读索引写入 knowledge/，网站页面写入 docs/。
 * 仓库根目录 README 同步更新为可阅读条目目录。
 */
export function generateSidebar(): void {
  const modules = loadModules()
  const topics = loadTopics()
  const articles = loadArticles()
  const lifeStages = loadLifeStages()
  const problemTypes = loadProblemTypes()
  const scenarios = loadScenarioCatalog()
  const scenarioArticles = loadScenarioArticles()

  writeSidebarFile(modules, topics, articles, lifeStages, problemTypes, scenarios)
  writeTopicPages(modules, topics, articles, scenarios)
  writeArticlePages(modules, topics, articles, scenarios)
  writeArticleIndex(articles)
  generateScenarioPages(modules, lifeStages, problemTypes, scenarios, scenarioArticles, articles)
  const attachments = generateAttachmentPages()
  generateGithubIndex()
  generateRootReadme()

  console.log(
    `已生成侧边栏、${topics.length} 个主题导航页、${articles.length} 个理论文章阅读页、${lifeStages.length} 个人生阶段、${scenarios.length} 个场景阅读页、${attachments.cases} 个案例阅读页、${attachments.models} 个模型阅读页，以及 ${attachments.glossary} 个术语阅读页。`
  )
}

/**
 * 写出 VitePress 侧边栏配置。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 文章列表
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 */
function writeSidebarFile(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[]
): void {
  const sidebar: SidebarItem[] = [
    {
      text: '使用指南',
      items: [
        { text: '项目介绍', link: '/guide/introduction' },
        { text: '如何使用', link: '/guide/how-to-use' },
        { text: '知识研究方法', link: '/guide/knowledge-methodology' },
        { text: '证据标准', link: '/guide/evidence-standards' },
        { text: '内容建设规范', link: '/guide/content-construction' }
      ]
    },
    {
      text: '理论知识',
      items: [
        { text: '模块总览', link: '/modules/' },
        ...modules.map((moduleItem) => ({
          text: `${moduleItem.id} ${moduleItem.title}`,
          collapsed: true,
          items: [
            { text: '模块介绍', link: `/modules/${moduleItem.slug}/` },
            ...topics
              .filter((topic) => topic.moduleId === moduleItem.id)
              .map((topic) => ({
                text: topic.title,
                link: `/modules/${moduleItem.slug}/topics/${topic.id}`
              }))
          ]
        }))
      ]
    },
    ...buildScenarioSidebar(lifeStages, problemTypes),
    {
      text: '专题资料',
      items: [
        { text: '知识文章', link: '/articles/' },
        { text: '场景文章', link: '/scenarios/' },
        { text: '案例库', link: '/cases/' },
        { text: '分析模型库', link: '/models/' },
        { text: '术语词典', link: '/glossary/' },
        { text: '参考资料', link: '/references/' }
      ]
    },
    {
      text: '项目说明',
      items: [{ text: '关于本库', link: '/about/' }]
    }
  ]

  const publishedLinks = articles
    .filter((article) => typeof article.meta.id === 'string')
    .map((article) => `  '${String(article.meta.id)}': '${articlePagePath(String(article.meta.id))}'`)

  const scenarioLinks = scenarios.map(
    (item) => `  '${item.id}': '${scenarioPagePath(item.id)}'`
  )

  const fileContent = `/* 本文件由 scripts/generate-sidebar.ts 自动生成，请勿手工修改。 */
import type { DefaultTheme } from 'vitepress'

export const generatedSidebar: DefaultTheme.SidebarItem[] = ${JSON.stringify(sidebar, null, 2)}

export const generatedArticleRoutes: Record<string, string> = {
${publishedLinks.join(',\n')}
}

export const generatedScenarioRoutes: Record<string, string> = {
${scenarioLinks.join(',\n')}
}
`

  mkdirSync(VITEPRESS_DIR, { recursive: true })
  writeUtf8File(join(VITEPRESS_DIR, 'sidebar.generated.ts'), fileContent, 'utf8')
}

/**
 * 为主题生成导航页。页面只展示建设状态、已入库文章和关联场景，不编造正文。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 文章列表
 * @param scenarios 场景目录
 */
function writeTopicPages(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  scenarios: ScenarioCatalogItem[]
): void {
  const scenarioArticles = indexScenarioArticles(loadScenarioArticles())

  for (const moduleItem of modules) {
    const topicDir = join(DOCS_DIR, 'modules', moduleItem.slug, 'topics')
    rmSync(topicDir, { recursive: true, force: true })
    mkdirSync(topicDir, { recursive: true })

    const moduleTopics = topics.filter((topic) => topic.moduleId === moduleItem.id)
    for (const topic of moduleTopics) {
      const relatedArticles = articles.filter((article) => article.meta.topic === topic.id)
      const articleLines =
        relatedArticles.length === 0
          ? ['当前主题下还没有入库文章。网站不会用虚构正文填充空白。']
          : relatedArticles.map((article) => {
              const id = String(article.meta.id)
              const title = String(article.meta.title ?? id)
              const status = STATUS_LABELS[String(article.meta.status)] ?? String(article.meta.status)
              return `- [${title}](${articlePagePath(id)}) · ${status}`
            })

      const relatedScenarioIds = new Set<string>()
      for (const article of relatedArticles) {
        const relatedScenarios = Array.isArray(article.meta.related_scenarios)
          ? article.meta.related_scenarios.map(String)
          : []
        for (const scenarioId of relatedScenarios) {
          relatedScenarioIds.add(scenarioId)
        }
        for (const scenario of scenariosForArticle(scenarios, String(article.meta.id))) {
          relatedScenarioIds.add(scenario.id)
        }
      }

      const topicScenarios =
        relatedScenarioIds.size > 0
          ? scenarios.filter((item) => relatedScenarioIds.has(item.id))
          : []

      const scenarioLines =
        topicScenarios.length === 0
          ? ['当前主题还没有直接关联的场景文章。可从模块介绍页查看本模块相关场景。']
          : topicScenarios.map((item) => {
              const status = STATUS_LABELS[resolveScenarioStatus(item, scenarioArticles.get(item.id))] ?? item.status
              return `- [${item.title}](${scenarioPagePath(item.id)}) · ${status}`
            })

      const content = `---
title: ${topic.title}
description: ${moduleItem.title} / ${topic.title}
---

# ${topic.title}

- 所属模块：[${moduleItem.id} ${moduleItem.title}](/modules/${moduleItem.slug}/)
- 主题编号：\`${topic.id}\`
- 建设状态：**${STATUS_LABELS[topic.status] ?? topic.status}**

## 主题说明

本页是三级导航中的主题入口，用于组织后续知识文章。尚未完成研究的内容保持规划中，不会用虚构正文填充。

## 本主题文章

${articleLines.join('\n')}

## 关联现实场景

${scenarioLines.join('\n')}

## 阅读建议

1. 先阅读[模块介绍](/modules/${moduleItem.slug}/)，确认本主题在知识体系中的位置。
2. 再按文章状态判断内容是否可引用。只有 \`published\` 状态的文章适合作为正式参考。
3. 如需处理具体生活问题，可进入[人生阶段](/life-stages/)或[现实问题](/problems/)。
`

      writeUtf8File(join(topicDir, `${topic.id}.md`), content, 'utf8')
    }
  }
}

/**
 * 将 knowledge/articles 中的正文投影为网站阅读页，并补充反向关联场景。
 *
 * @param modules 模块列表
 * @param topics 主题列表
 * @param articles 文章列表
 * @param scenarios 场景目录
 */
function writeArticlePages(
  modules: KnowledgeModule[],
  topics: KnowledgeTopic[],
  articles: ParsedArticle[],
  scenarios: ScenarioCatalogItem[]
): void {
  const outputDir = join(DOCS_DIR, 'articles', 'generated')
  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  const moduleMap = new Map(modules.map((item) => [item.id, item]))
  const topicMap = new Map(topics.map((item) => [item.id, item]))
  const scenarioArticles = indexScenarioArticles(loadScenarioArticles())

  for (const article of articles) {
    const meta = normalizeArticleMeta(article)
    const moduleItem = moduleMap.get(meta.module)
    const topic = topicMap.get(meta.topic)
    const statusLabel = STATUS_LABELS[meta.status] ?? meta.status
    const reverseScenarios = collectRelatedScenarios(meta, scenarios)
    const scenarioLines =
      reverseScenarios.length === 0
        ? ['当前没有关联的现实场景文章。']
        : reverseScenarios.map((item) => {
            const status = STATUS_LABELS[resolveScenarioStatus(item, scenarioArticles.get(item.id))] ?? item.status
            return `- [${item.title}](${scenarioPagePath(item.id)}) · ${status}`
          })

    const header = [
      stringifyFrontMatter(meta).trimEnd(),
      '',
      `# ${meta.title}`,
      '',
      `> 本文正文的唯一来源是 \`knowledge/articles/${article.fileName}\`。网站页面由生成脚本投影，不另行保存第二份正文。`,
      '',
      `- 文章编号：\`${meta.id}\``,
      `- 所属模块：${moduleItem ? `[${moduleItem.id} ${moduleItem.title}](/modules/${moduleItem.slug}/)` : meta.module}`,
      `- 所属主题：${topic && moduleItem ? `[${topic.title}](/modules/${moduleItem.slug}/topics/${topic.id})` : meta.topic}`,
      `- 状态：${statusLabel}`,
      `- 证据级别：${meta.evidence_level}`,
      `- 适用地区：${meta.jurisdiction}`,
      `- 版本：${meta.version}`,
      '',
      rewriteKnowledgeLinksForSite(stripLeadingTitle(article.body, meta.title)),
      '',
      '## 关联现实场景',
      '',
      ...scenarioLines,
      ''
    ].join('\n')

    writeUtf8File(join(outputDir, `${meta.id}.md`), header, 'utf8')
  }
}

/**
 * 生成知识文章索引页。
 *
 * @param articles 文章列表
 */
function writeArticleIndex(articles: ParsedArticle[]): void {
  const lines =
    articles.length === 0
      ? [
          '当前还没有入库的知识文章。',
          '',
          '请从十二大模块进入对应主题。尚未编写的主题会明确标记为 **规划中**。'
        ]
      : articles.map((article) => {
          const id = String(article.meta.id)
          const title = String(article.meta.title ?? id)
          const status = STATUS_LABELS[String(article.meta.status)] ?? String(article.meta.status)
          return `- [${title}](${articlePagePath(id)}) · ${status}`
        })

  const content = `---
title: 知识文章
description: 知识库文章索引。正文统一存储于 knowledge/articles/。
---

# 知识文章

知识正文只保存在 \`knowledge/articles/\`。本页根据已入库文章自动生成索引。

${lines.join('\n')}
`

  mkdirSync(join(DOCS_DIR, 'articles'), { recursive: true })
  writeUtf8File(join(DOCS_DIR, 'articles', 'index.md'), content, 'utf8')
}

/**
 * 汇总理论文章显式关联和场景目录反向关联。
 *
 * @param meta 理论文章元数据
 * @param scenarios 场景目录
 * @returns 去重后的关联场景
 */
function collectRelatedScenarios(meta: ArticleMeta, scenarios: ScenarioCatalogItem[]): ScenarioCatalogItem[] {
  const ids = new Set<string>(meta.related_scenarios ?? [])
  for (const item of scenariosForArticle(scenarios, meta.id)) {
    ids.add(item.id)
  }
  return scenarios.filter((item) => ids.has(item.id))
}

/**
 * 去掉正文开头与页面标题重复的一级标题，避免阅读页出现两个相同标题。
 *
 * @param body 文章正文
 * @param title 页面标题
 * @returns 处理后的正文
 */
function stripLeadingTitle(body: string, title: string): string {
  const trimmed = body.trim()
  const heading = `# ${title}`
  if (trimmed.startsWith(heading)) {
    return trimmed.slice(heading.length).trim()
  }
  return trimmed
}

/**
 * 将宽松元数据整理为完整文章字段。
 *
 * @param article 已解析文章
 * @returns 完整元数据
 */
function normalizeArticleMeta(article: ParsedArticle): ArticleMeta {
  return {
    id: String(article.meta.id ?? article.fileName.replace(/\.md$/i, '')),
    title: String(article.meta.title ?? article.fileName),
    module: String(article.meta.module ?? ''),
    topic: String(article.meta.topic ?? ''),
    status: String(article.meta.status ?? 'draft'),
    version: String(article.meta.version ?? '0.2.0'),
    created: String(article.meta.created ?? ''),
    updated: String(article.meta.updated ?? ''),
    evidence_level: String(article.meta.evidence_level ?? 'E5'),
    jurisdiction: String(article.meta.jurisdiction ?? '未标注'),
    tags: Array.isArray(article.meta.tags) ? article.meta.tags.map(String) : [],
    related: Array.isArray(article.meta.related) ? article.meta.related.map(String) : [],
    sources: Array.isArray(article.meta.sources) ? article.meta.sources.map(String) : [],
    related_scenarios: Array.isArray(article.meta.related_scenarios)
      ? article.meta.related_scenarios.map(String)
      : []
  }
}

generateSidebar()
