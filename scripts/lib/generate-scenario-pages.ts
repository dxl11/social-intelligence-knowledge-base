import { mkdirSync, rmSync } from 'node:fs'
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
} from './catalog.ts'
import { stringifyScenarioFrontMatter } from './frontmatter.ts'
import { rewriteKnowledgeLinksForSite } from './github-links.ts'
import { DOCS_DIR } from './paths.ts'
import { writeUtf8File } from './write-text-file.ts'
import { articlePagePath, scenarioPagePath } from './scenario-ids.ts'
import type {
  KnowledgeModule,
  LifeStage,
  ParsedArticle,
  ParsedScenario,
  ProblemType,
  ScenarioCatalogItem,
  ScenarioMeta,
  SidebarItem
} from './types.ts'

/**
 * 生成人生阶段、问题方向和场景阅读页。
 * 页面内容全部来自统一 JSON 目录和 knowledge/scenarios 正文。
 *
 * @param modules 理论模块
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param scenarioArticles 已撰写场景文章
 * @param theoryArticles 理论文章
 */
export function generateScenarioPages(
  modules: KnowledgeModule[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  scenarioArticles: ParsedScenario[],
  theoryArticles: ParsedArticle[]
): void {
  const articleMap = indexScenarioArticles(scenarioArticles)
  const theoryIds = new Set(
    theoryArticles
      .map((article) => article.meta.id)
      .filter((id): id is string => typeof id === 'string' && id !== '')
  )

  writeLifeStageIndex(lifeStages)
  writeLifeStagePages(modules, lifeStages, problemTypes, scenarios, articleMap)
  writeProblemIndex(problemTypes)
  writeProblemTypePages(lifeStages, problemTypes, scenarios, articleMap)
  writeScenarioIndex(lifeStages, problemTypes, scenarios, articleMap)
  writeScenarioReadingPages(
    modules,
    lifeStages,
    problemTypes,
    scenarios,
    articleMap,
    theoryIds
  )
}

/**
 * 构建人生阶段与问题中心侧边栏。
 *
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @returns 侧边栏条目
 */
export function buildScenarioSidebar(
  lifeStages: LifeStage[],
  problemTypes: ProblemType[]
): SidebarItem[] {
  return [
    {
      text: '人生阶段',
      items: [
        { text: '阶段总览', link: '/life-stages/' },
        ...lifeStages.map((stage) => ({
          text: `${stage.id} ${stage.title}`,
          collapsed: true,
          items: [
            { text: '阶段介绍', link: `/life-stages/${stage.slug}/` },
            ...stage.categories.map((category) => ({
              text: category.title,
              link: `/life-stages/${stage.slug}/${category.slug}`
            }))
          ]
        }))
      ]
    },
    {
      text: '现实问题',
      items: [
        { text: '问题总览', link: '/problems/' },
        ...problemTypes.map((problemType) => ({
          text: `${problemType.id} ${problemType.title}`,
          link: `/problems/${problemType.slug}`
        })),
        { text: '场景文章索引', link: '/scenarios/' }
      ]
    }
  ]
}

/**
 * 写出人生阶段总览页。
 *
 * @param lifeStages 人生阶段
 */
function writeLifeStageIndex(lifeStages: LifeStage[]): void {
  const dir = join(DOCS_DIR, 'life-stages')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })

  const rows = lifeStages
    .map(
      (stage) =>
        `| ${stage.id} | [${stage.title}](/life-stages/${stage.slug}/) | ${stage.ageHint} | ${statusLabel(stage.status)} |`
    )
    .join('\n')

  const content = `---
title: 人生阶段
description: 八个人生阶段与真实生活场景入口。年龄只作为参考。
---

# 人生阶段

问题发生在某个生活阶段时，从这里进入。年龄只作为参考，不把所有人按年龄机械分类。同一个现实问题可以出现在多个阶段。尚未写成正文的场景会标记为规划中。

<LifeStageGrid />

## 阶段一览

| 编号 | 阶段 | 年龄参考 | 建设状态 |
| --- | --- | --- | --- |
${rows}

## 相关入口

- [理论知识](/modules/)
- [现实问题](/problems/)
`

  writeUtf8File(join(dir, 'index.md'), content, 'utf8')
}

/**
 * 为每个人生阶段生成介绍页和二级分类页。
 *
 * @param modules 理论模块
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 */
function writeLifeStagePages(
  modules: KnowledgeModule[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>
): void {
  for (const stage of lifeStages) {
    const stageDir = join(DOCS_DIR, 'life-stages', stage.slug)
    mkdirSync(stageDir, { recursive: true })

    const stageScenarios = scenariosForStage(scenarios, stage.id)
    const categoryLines = stage.categories
      .map((category) => {
        const count = stageScenarios.filter((item) => item.scenario_category === category.id).length
        return `- [${category.title}](/life-stages/${stage.slug}/${category.slug}) · ${count} 个目录条目`
      })
      .join('\n')

    const problemLines = stageScenarios
      .map((item) => formatScenarioListItem(item, lifeStages, problemTypes, articleMap))
      .join('\n')

    const moduleLines = stage.relatedModules
      .map((moduleId) => {
        const moduleItem = findModule(modules, moduleId)
        return moduleItem
          ? `- [${moduleItem.id} ${moduleItem.title}](/modules/${moduleItem.slug}/)`
          : `- ${moduleId}`
      })
      .join('\n')

    const relatedCaseIds = uniqueStrings(stageScenarios.flatMap((item) => item.related_cases))
    const caseLines =
      relatedCaseIds.length === 0
        ? '当前没有入库的关联案例。页面不会用虚构故事填充。'
        : relatedCaseIds.map((caseId) => `- ${caseId}`).join('\n')

    const statusSummary = summarizeStatuses(stageScenarios, articleMap)

    const content = `---
title: ${stage.title}
description: ${stage.summary}
---

# ${stage.id} ${stage.title}

${stage.englishTitle}

${stage.summary}

## 阶段介绍

${stage.ageHint}

建设状态：**${statusLabel(stage.status)}**

本阶段用于组织真实生活中的常见处境，不把年龄当作唯一分类标准。同一问题可以同时出现在其他人生阶段中。

## 二级场景分类

${categoryLines}

## 具体现实问题目录

${problemLines || '当前阶段还没有目录条目。'}

## 关联理论知识

${moduleLines}

## 关联案例

${caseLines}

## 文章建设状态

${statusSummary}

规划中的条目只表示已经立项，不代表正文已经完成。

## 相关入口

- [返回人生阶段总览](/life-stages/)
- [现实问题](/problems/)
- [理论知识](/modules/)
`

    writeUtf8File(join(stageDir, 'index.md'), content, 'utf8')

    for (const category of stage.categories) {
      const categoryScenarios = stageScenarios.filter((item) => item.scenario_category === category.id)
      const categoryProblemLines =
        categoryScenarios.length === 0
          ? '当前分类下还没有目录条目。'
          : categoryScenarios
              .map((item) => formatScenarioListItem(item, lifeStages, problemTypes, articleMap))
              .join('\n')

      const categoryContent = `---
title: ${category.title}
description: ${stage.title} / ${category.title}
---

# ${category.title}

- 所属阶段：[${stage.id} ${stage.title}](/life-stages/${stage.slug}/)
- 分类编号：\`${category.id}\`

## 现实问题目录

${categoryProblemLines}

## 相关入口

- [返回阶段介绍](/life-stages/${stage.slug}/)
- [现实问题](/problems/)
`

      writeUtf8File(join(stageDir, `${category.slug}.md`), categoryContent, 'utf8')
    }
  }
}

/**
 * 写出问题中心总览页。
 *
 * @param problemTypes 问题方向
 */
function writeProblemIndex(problemTypes: ProblemType[]): void {
  const dir = join(DOCS_DIR, 'problems')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })

  const rows = problemTypes
    .map(
      (item) =>
        `| ${item.id} | [${item.title}](/problems/${item.slug}) | ${item.summary} | ${statusLabel(item.status)} |`
    )
    .join('\n')

  const content = `---
title: 现实问题
description: 按问题方向、人生阶段和关键词查找具体场景。
---

# 现实问题

已经知道自己遇到哪类问题时，从这里进入。可以按问题方向、人生阶段或关键词查找具体场景。尚未写成正文的条目会标记为规划中。

<ProblemCenter />

## 七大问题方向

| 编号 | 方向 | 说明 | 建设状态 |
| --- | --- | --- | --- |
${rows}

## 相关入口

- [人生阶段](/life-stages/)
- [理论知识](/modules/)
- [场景文章索引](/scenarios/)
`

  writeUtf8File(join(dir, 'index.md'), content, 'utf8')
}

/**
 * 为每个问题方向生成浏览页。
 *
 * @param modules 理论模块
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 */
function writeProblemTypePages(
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>
): void {
  for (const problemType of problemTypes) {
    const related = scenarios.filter((item) => item.problem_type === problemType.id)
    const lines =
      related.length === 0
        ? '当前方向下还没有目录条目。'
        : related
            .map((item) => formatScenarioListItem(item, lifeStages, problemTypes, articleMap))
            .join('\n')

    const content = `---
title: ${problemType.title}
description: ${problemType.summary}
---

# ${problemType.id} ${problemType.title}

${problemType.summary}

建设状态：**${statusLabel(problemType.status)}**

## 本方向场景

${lines}

## 相关入口

- [返回现实问题](/problems/)
- [人生阶段](/life-stages/)
`

    writeUtf8File(join(DOCS_DIR, 'problems', `${problemType.slug}.md`), content, 'utf8')
  }
}

/**
 * 写出场景文章索引页。
 *
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 */
function writeScenarioIndex(
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>
): void {
  const lines = scenarios
    .map((item) => formatScenarioListItem(item, lifeStages, problemTypes, articleMap))
    .join('\n')

  const content = `---
title: 场景文章
description: 现实场景文章索引。正文统一存储于 knowledge/scenarios/。
---

# 场景文章

场景目录以 \`knowledge/scenarios.json\` 为准。已撰写正文只保存在 \`knowledge/scenarios/\`。尚未撰写的条目标记为规划中。

${lines}
`

  mkdirSync(join(DOCS_DIR, 'scenarios'), { recursive: true })
  writeUtf8File(join(DOCS_DIR, 'scenarios', 'index.md'), content, 'utf8')
}

/**
 * 将场景目录投影为网站阅读页。没有正文时只展示规划信息和关联，不编造正文。
 *
 * @param modules 理论模块
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param scenarios 场景目录
 * @param articleMap 场景文章索引
 * @param theoryIds 已入库理论文章编号
 */
function writeScenarioReadingPages(
  modules: KnowledgeModule[],
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>,
  theoryIds: Set<string>
): void {
  const outputDir = join(DOCS_DIR, 'scenarios', 'generated')
  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  for (const item of scenarios) {
    const article = articleMap.get(item.id)
    const meta = normalizeScenarioMeta(item, article)
    const status = resolveScenarioStatus(item, article)
    const location = findCategoryLocation(lifeStages, item.scenario_category)
    const problemType = findProblemType(problemTypes, item.problem_type)
    const stageLinks = item.life_stage
      .map((stageId) => {
        const stage = findLifeStage(lifeStages, stageId)
        return stage ? `[${stage.id} ${stage.title}](/life-stages/${stage.slug}/)` : stageId
      })
      .join('、')

    const moduleLinks =
      item.related_modules.length === 0
        ? '暂无'
        : item.related_modules
            .map((moduleId) => {
              const moduleItem = findModule(modules, moduleId)
              return moduleItem
                ? `[${moduleItem.id} ${moduleItem.title}](/modules/${moduleItem.slug}/)`
                : moduleId
            })
            .join('、')

    const articleLinks =
      item.related_articles.length === 0
        ? '暂无已关联理论文章'
        : item.related_articles
            .map((articleId) =>
              theoryIds.has(articleId)
                ? `[${articleId}](${articlePagePath(articleId)})`
                : `${articleId}（理论文章尚未入库）`
            )
            .join('、')

    const caseLinks =
      item.related_cases.length === 0
        ? '当前没有可引用的已核验案例。'
        : item.related_cases.map((caseId) => `- ${caseId}`).join('\n')

    const body = article
      ? rewriteKnowledgeLinksForSite(stripLeadingTitle(article.body, item.title))
      : [
          '## 建设状态',
          '',
          '本条目仍在 **规划中**。网站不会用虚构正文填充空白。',
          '',
          '后续撰写时，请使用 `templates/scenario-template.md`，并将正文保存到 `knowledge/scenarios/`。'
        ].join('\n')

    const sourceNote = article
      ? `> 本文正文的唯一来源是 \`knowledge/scenarios/${article.fileName}\`。网站页面由生成脚本投影，不另行保存第二份正文。`
      : '> 本页由 `knowledge/scenarios.json` 生成，用于展示目录、状态和关联。当前没有入库正文。'

    const header = [
      stringifyScenarioFrontMatter(meta).trimEnd(),
      '',
      `# ${item.title}`,
      '',
      sourceNote,
      '',
      `- 场景编号：\`${item.id}\``,
      `- 人生阶段：${stageLinks}`,
      `- 场景分类：${
        location
          ? `[${location.category.title}](/life-stages/${location.stage.slug}/${location.category.slug})`
          : item.scenario_category
      }`,
      `- 问题方向：${
        problemType ? `[${problemType.id} ${problemType.title}](/problems/${problemType.slug})` : item.problem_type
      }`,
      `- 状态：${statusLabel(status)}`,
      `- 适用地区：${item.jurisdiction}`,
      `- 标签：${item.tags.join('、') || '无'}`,
      '',
      '## 关联理论知识',
      '',
      `- 理论模块：${moduleLinks}`,
      `- 理论文章：${articleLinks}`,
      '',
      '## 关联案例',
      '',
      caseLinks,
      '',
      body,
      ''
    ].join('\n')

    writeUtf8File(join(outputDir, `${item.id}.md`), header, 'utf8')
  }
}

/**
 * 生成场景列表中的单条 Markdown。
 *
 * @param item 场景目录条目
 * @param lifeStages 人生阶段
 * @param problemTypes 问题方向
 * @param articleMap 场景文章索引
 * @returns Markdown 列表行
 */
function formatScenarioListItem(
  item: ScenarioCatalogItem,
  lifeStages: LifeStage[],
  problemTypes: ProblemType[],
  articleMap: Map<string, ParsedScenario>
): string {
  const status = statusLabel(resolveScenarioStatus(item, articleMap.get(item.id)))
  const stages = item.life_stage
    .map((stageId) => findLifeStage(lifeStages, stageId)?.title ?? stageId)
    .join('、')
  const problemType = findProblemType(problemTypes, item.problem_type)?.title ?? item.problem_type
  return `- [${item.title}](${scenarioPagePath(item.id)}) · ${item.id} · ${status} · ${stages} · ${problemType}`
}

/**
 * 汇总一组场景的建设状态。
 *
 * @param scenarios 场景列表
 * @param articleMap 场景文章索引
 * @returns Markdown 文本
 */
function summarizeStatuses(
  scenarios: ScenarioCatalogItem[],
  articleMap: Map<string, ParsedScenario>
): string {
  const counts = new Map<string, number>()
  for (const item of scenarios) {
    const status = resolveScenarioStatus(item, articleMap.get(item.id))
    counts.set(status, (counts.get(status) ?? 0) + 1)
  }

  if (counts.size === 0) {
    return '当前没有目录条目。'
  }

  return [...counts.entries()]
    .map(([status, count]) => `- ${statusLabel(status)}：${count}`)
    .join('\n')
}

/**
 * 将目录条目和可选正文整理为完整场景元数据。
 *
 * @param item 场景目录条目
 * @param article 对应正文；没有正文时传入 undefined
 * @returns 完整元数据
 */
function normalizeScenarioMeta(
  item: ScenarioCatalogItem,
  article: ParsedScenario | undefined
): ScenarioMeta {
  return {
    id: item.id,
    title: String(article?.meta.title ?? item.title),
    life_stage: Array.isArray(article?.meta.life_stage)
      ? article.meta.life_stage.map(String)
      : item.life_stage,
    scenario_category: String(article?.meta.scenario_category ?? item.scenario_category),
    problem_type: String(article?.meta.problem_type ?? item.problem_type),
    status: resolveScenarioStatus(item, article),
    version: String(article?.meta.version ?? '0.2.0'),
    created: String(article?.meta.created ?? '2026-12-29'),
    updated: String(article?.meta.updated ?? '2026-12-29'),
    tags: Array.isArray(article?.meta.tags) ? article.meta.tags.map(String) : item.tags,
    related_articles: Array.isArray(article?.meta.related_articles)
      ? article.meta.related_articles.map(String)
      : item.related_articles,
    related_modules: Array.isArray(article?.meta.related_modules)
      ? article.meta.related_modules.map(String)
      : item.related_modules,
    related_cases: Array.isArray(article?.meta.related_cases)
      ? article.meta.related_cases.map(String)
      : item.related_cases,
    sources: Array.isArray(article?.meta.sources) ? article.meta.sources.map(String) : item.sources,
    jurisdiction: String(article?.meta.jurisdiction ?? item.jurisdiction)
  }
}

/**
 * 对字符串数组去重并保持原有顺序。
 *
 * @param values 原始字符串
 * @returns 去重后的数组
 */
function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.filter((item) => item !== ''))]
}

/**
 * 去掉正文开头与页面标题重复的一级标题。
 *
 * @param body 场景正文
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
