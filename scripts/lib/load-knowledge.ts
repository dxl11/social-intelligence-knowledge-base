import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontMatter } from './frontmatter.ts'
import {
  ARTICLES_DIR,
  CASES_DIR,
  KNOWLEDGE_DIR,
  MODELS_DIR,
  SCENARIOS_DIR,
  SOURCES_DIR
} from './paths.ts'
import type {
  KnowledgeModule,
  KnowledgeTopic,
  LifeStage,
  LifeStagesFile,
  ModulesFile,
  ParsedArticle,
  ParsedScenario,
  ProblemType,
  ScenarioCatalogItem,
  ScenarioCategoriesFile,
  ScenariosFile,
  TopicsFile
} from './types.ts'

/**
 * 读取并解析 JSON 文件。
 *
 * @param filePath JSON 文件绝对路径
 * @returns 解析后的对象
 * @throws 当文件不存在或 JSON 非法时抛出错误
 */
export function readJsonFile<T>(filePath: string): T {
  const raw = readFileSync(filePath, 'utf8')
  return JSON.parse(raw) as T
}

/**
 * 读取模块清单。
 *
 * @returns 模块数组
 */
export function loadModules(): KnowledgeModule[] {
  const file = readJsonFile<ModulesFile>(join(KNOWLEDGE_DIR, 'modules.json'))
  return file.modules
}

/**
 * 读取主题清单。
 *
 * @returns 主题数组
 */
export function loadTopics(): KnowledgeTopic[] {
  const file = readJsonFile<TopicsFile>(join(KNOWLEDGE_DIR, 'topics.json'))
  return file.topics
}

/**
 * 列出指定目录中的 Markdown 文件。
 *
 * @param dirPath 目录绝对路径
 * @returns Markdown 文件绝对路径列表
 */
export function listMarkdownFiles(dirPath: string): string[] {
  if (!existsSync(dirPath)) {
    return []
  }

  return readdirSync(dirPath)
    .filter((name) => name.toLowerCase().endsWith('.md') && name.toLowerCase() !== 'readme.md')
    .map((name) => join(dirPath, name))
    .sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

/**
 * 读取并解析知识文章。
 *
 * @param filePath 文章绝对路径
 * @returns 解析后的文章
 */
export function loadArticle(filePath: string): ParsedArticle {
  const raw = readFileSync(filePath, 'utf8')
  const parsed = parseFrontMatter(raw)
  const fileName = filePath.split(/[\\/]/).pop() ?? filePath
  return {
    filePath,
    fileName,
    meta: parsed.data as ParsedArticle['meta'],
    body: parsed.body,
    raw
  }
}

/**
 * 读取人生阶段清单。
 *
 * @returns 人生阶段数组
 */
export function loadLifeStages(): LifeStage[] {
  const file = readJsonFile<LifeStagesFile>(join(KNOWLEDGE_DIR, 'life-stages.json'))
  return file.lifeStages
}

/**
 * 读取跨阶段问题方向清单。
 *
 * @returns 问题方向数组
 */
export function loadProblemTypes(): ProblemType[] {
  const file = readJsonFile<ScenarioCategoriesFile>(join(KNOWLEDGE_DIR, 'scenario-categories.json'))
  return file.problemTypes
}

/**
 * 读取场景目录清单。
 *
 * @returns 场景目录条目数组
 */
export function loadScenarioCatalog(): ScenarioCatalogItem[] {
  const file = readJsonFile<ScenariosFile>(join(KNOWLEDGE_DIR, 'scenarios.json'))
  return file.scenarios
}

/**
 * 读取并解析场景文章。
 *
 * @param filePath 场景文章绝对路径
 * @returns 解析后的场景文章
 */
export function loadScenario(filePath: string): ParsedScenario {
  const raw = readFileSync(filePath, 'utf8')
  const parsed = parseFrontMatter(raw)
  const fileName = filePath.split(/[\\/]/).pop() ?? filePath
  return {
    filePath,
    fileName,
    meta: parsed.data as ParsedScenario['meta'],
    body: parsed.body,
    raw
  }
}

/**
 * 加载全部已撰写的场景文章。
 *
 * @returns 场景文章列表
 */
export function loadScenarioArticles(): ParsedScenario[] {
  return listMarkdownFiles(SCENARIOS_DIR).map((filePath) => loadScenario(filePath))
}

/**
 * 加载全部知识文章。
 *
 * @returns 文章列表
 */
export function loadArticles(): ParsedArticle[] {
  return listMarkdownFiles(ARTICLES_DIR).map((filePath) => loadArticle(filePath))
}

/**
 * 加载案例、模型和资料文件，供链接检查使用。
 *
 * @returns 三类知识附件路径
 */
export function loadKnowledgeAttachments(): {
  cases: string[]
  models: string[]
  sources: string[]
} {
  return {
    cases: listMarkdownFiles(CASES_DIR),
    models: listMarkdownFiles(MODELS_DIR),
    sources: listMarkdownFiles(SOURCES_DIR)
  }
}
