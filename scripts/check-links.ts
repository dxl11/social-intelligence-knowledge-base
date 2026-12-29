import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import {
  loadArticles,
  loadModules,
  loadScenarioArticles,
  loadScenarioCatalog
} from './lib/load-knowledge.ts'
import { ARTICLES_DIR, DOCS_DIR, ROOT_DIR, SCENARIOS_DIR } from './lib/paths.ts'

const MARKDOWN_LINK = /\[([^\]]*)\]\(([^)]+)\)/g
const SKIP_PREFIXES = ['http://', 'https://', 'mailto:', 'tel:', '#']

/**
 * 检查项目内部 Markdown 链接和知识文章引用关系。
 *
 * @returns 进程退出码，0 表示通过
 */
export function checkLinks(): number {
  const errors: string[] = []
  const markdownFiles = [
    ...collectMarkdownFiles(ROOT_DIR, [
      'node_modules',
      '.git',
      '.vitepress/dist',
      '.vitepress/cache'
    ])
  ]

  for (const filePath of markdownFiles) {
    const raw = readFileSync(filePath, 'utf8')
    const links = extractLinks(raw)
    for (const link of links) {
      const problem = validateLink(filePath, link)
      if (problem) {
        errors.push(problem)
      }
    }
  }

  checkArticleRelations(errors)
  checkScenarioRelations(errors)

  if (errors.length > 0) {
    console.error('链接检查失败：')
    for (const error of errors) {
      console.error(`- ${error}`)
    }
    return 1
  }

  console.log(`链接检查通过，共扫描 ${markdownFiles.length} 个 Markdown 文件。`)
  return 0
}

/**
 * 递归收集 Markdown 文件。
 *
 * @param dirPath 起始目录
 * @param skipNames 需要跳过的目录名或相对片段
 * @returns Markdown 文件路径
 */
function collectMarkdownFiles(dirPath: string, skipNames: string[]): string[] {
  const results: string[] = []
  if (!existsSync(dirPath)) {
    return results
  }

  for (const entry of readdirSync(dirPath)) {
    const fullPath = join(dirPath, entry)
    const relativePath = fullPath.slice(ROOT_DIR.length + 1).replace(/\\/g, '/')
    if (skipNames.some((name) => entry === name || relativePath.startsWith(`${name}/`) || relativePath.includes(`/${name}/`))) {
      continue
    }

    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath, skipNames))
      continue
    }

    if (extname(entry).toLowerCase() === '.md') {
      results.push(fullPath)
    }
  }

  return results
}

/**
 * 提取 Markdown 链接目标。
 *
 * @param raw Markdown 原文
 * @returns 链接地址列表
 */
function extractLinks(raw: string): string[] {
  const links: string[] = []
  for (const match of raw.matchAll(MARKDOWN_LINK)) {
    const target = match[2].trim().replace(/^<|>$/g, '')
    if (target) {
      links.push(target)
    }
  }
  return links
}

/**
 * 校验单个内部链接。
 *
 * @param fromFile 来源文件
 * @param link 链接地址
 * @returns 错误信息；合法时返回 null
 */
function validateLink(fromFile: string, link: string): string | null {
  if (SKIP_PREFIXES.some((prefix) => link.startsWith(prefix))) {
    return null
  }

  const [pathname] = link.split('#')
  if (!pathname) {
    return null
  }

  if (pathname.startsWith('/')) {
    const siteTarget = resolveSitePath(pathname)
    if (!siteTarget) {
      return `${relativeToRoot(fromFile)} 指向了不存在的站点路径：${link}`
    }
    return null
  }

  const resolved = resolve(dirname(fromFile), decodeURIComponent(pathname))
  if (!existsSync(resolved)) {
    return `${relativeToRoot(fromFile)} 指向了不存在的文件：${link}`
  }
  return null
}

/**
 * 将站点绝对路径解析为本地文件。
 *
 * @param pathname 以 `/` 开头的站点路径
 * @returns 存在的文件路径；无法解析时返回 null
 */
function resolveSitePath(pathname: string): string | null {
  const clean = decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
  const candidates = [
    join(DOCS_DIR, `${clean}.md`),
    join(DOCS_DIR, clean, 'index.md'),
    join(DOCS_DIR, clean)
  ]

  if (clean === '/') {
    candidates.unshift(join(DOCS_DIR, 'index.md'))
  }

  for (const candidate of candidates) {
    const normalized = normalize(candidate)
    if (existsSync(normalized) && statSync(normalized).isFile()) {
      return normalized
    }
  }

  return null
}

/**
 * 检查知识文章 related 字段是否指向真实文章 ID。
 *
 * @param errors 错误收集器
 */
function checkArticleRelations(errors: string[]): void {
  const articles = loadArticles()
  const ids = new Set(
    articles
      .map((article) => article.meta.id)
      .filter((id): id is string => typeof id === 'string' && id !== '')
  )

  for (const article of articles) {
    const related = Array.isArray(article.meta.related) ? article.meta.related : []
    for (const relatedId of related) {
      if (!ids.has(String(relatedId))) {
        errors.push(
          `${relativeToRoot(join(ARTICLES_DIR, article.fileName))} 的 related 引用了不存在的文章 ID：${relatedId}`
        )
      }
    }
  }
}

/**
 * 检查场景文章和目录中的理论、模块与案例引用。
 *
 * @param errors 错误收集器
 */
function checkScenarioRelations(errors: string[]): void {
  const articles = loadArticles()
  const scenarios = loadScenarioCatalog()
  const scenarioArticles = loadScenarioArticles()
  const modules = loadModules()
  const articleIds = new Set(
    articles
      .map((article) => article.meta.id)
      .filter((id): id is string => typeof id === 'string' && id !== '')
  )
  const scenarioIds = new Set(scenarios.map((item) => item.id))
  const moduleIds = new Set(modules.map((item) => item.id))

  for (const article of articles) {
    const relatedScenarios = Array.isArray(article.meta.related_scenarios)
      ? article.meta.related_scenarios
      : []
    for (const scenarioId of relatedScenarios) {
      if (!scenarioIds.has(String(scenarioId))) {
        errors.push(
          `${relativeToRoot(join(ARTICLES_DIR, article.fileName))} 的 related_scenarios 引用了不存在的场景 ID：${scenarioId}`
        )
      }
    }
  }

  for (const item of scenarios) {
    for (const articleId of item.related_articles) {
      if (!articleIds.has(articleId)) {
        errors.push(`knowledge/scenarios.json 中 ${item.id} 引用了不存在的理论文章：${articleId}`)
      }
    }
    for (const moduleId of item.related_modules) {
      if (!moduleIds.has(moduleId)) {
        errors.push(`knowledge/scenarios.json 中 ${item.id} 引用了不存在的模块：${moduleId}`)
      }
    }
  }

  for (const article of scenarioArticles) {
    const relatedArticles = Array.isArray(article.meta.related_articles)
      ? article.meta.related_articles
      : []
    for (const articleId of relatedArticles) {
      if (!articleIds.has(String(articleId))) {
        errors.push(
          `${relativeToRoot(join(SCENARIOS_DIR, article.fileName))} 的 related_articles 引用了不存在的理论文章：${articleId}`
        )
      }
    }
  }
}

/**
 * 将绝对路径转为仓库相对路径。
 *
 * @param filePath 绝对路径
 * @returns 相对路径
 */
function relativeToRoot(filePath: string): string {
  return filePath.slice(ROOT_DIR.length + 1).replace(/\\/g, '/')
}

const exitCode = checkLinks()
process.exit(exitCode)
