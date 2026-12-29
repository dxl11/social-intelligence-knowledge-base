import type { ArticleMeta, ScenarioMeta } from './types.ts'

/** Front matter 解析结果。 */
export interface FrontMatterResult {
  data: Record<string, unknown>
  body: string
}

/**
 * 解析 Markdown 文件中的 YAML Front Matter。
 * 仅覆盖本项目模板使用的标量、数组和空数组，避免引入额外解析依赖。
 *
 * @param raw Markdown 原文
 * @returns 元数据对象与正文
 * @throws 当 Front Matter 起始标记存在但结束标记缺失时抛出错误
 */
export function parseFrontMatter(raw: string): FrontMatterResult {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---')) {
    return { data: {}, body: normalized }
  }

  const endIndex = normalized.indexOf('\n---', 3)
  if (endIndex === -1) {
    throw new Error('Front Matter 缺少结束标记 ---')
  }

  const yamlBlock = normalized.slice(3, endIndex).replace(/^\r?\n/, '')
  const body = normalized.slice(endIndex + 4).replace(/^\r?\n/, '')
  return { data: parseSimpleYaml(yamlBlock), body }
}

/**
 * 将文章元数据序列化为 YAML Front Matter。
 *
 * @param meta 文章元数据
 * @returns 包含首尾分隔线的 YAML 文本
 */
export function stringifyFrontMatter(meta: ArticleMeta): string {
  const lines = [
    '---',
    `id: ${quoteIfNeeded(meta.id)}`,
    `title: ${quoteIfNeeded(meta.title)}`,
    `module: ${quoteIfNeeded(meta.module)}`,
    `topic: ${quoteIfNeeded(meta.topic)}`,
    `status: ${quoteIfNeeded(meta.status)}`,
    `version: ${quoteIfNeeded(meta.version)}`,
    `created: ${quoteIfNeeded(meta.created)}`,
    `updated: ${quoteIfNeeded(meta.updated)}`,
    `evidence_level: ${quoteIfNeeded(meta.evidence_level)}`,
    `jurisdiction: ${quoteIfNeeded(meta.jurisdiction)}`,
    `tags: ${formatYamlArray(meta.tags)}`,
    `related: ${formatYamlArray(meta.related)}`,
    `related_scenarios: ${formatYamlArray(meta.related_scenarios ?? [])}`,
    `sources: ${formatYamlArray(meta.sources)}`,
    '---',
    ''
  ]
  return lines.join('\n')
}

/**
 * 将场景文章元数据序列化为 YAML Front Matter。
 *
 * @param meta 场景文章元数据
 * @returns 包含首尾分隔线的 YAML 文本
 */
export function stringifyScenarioFrontMatter(meta: ScenarioMeta): string {
  const lines = [
    '---',
    `id: ${quoteIfNeeded(meta.id)}`,
    `title: ${quoteIfNeeded(meta.title)}`,
    `life_stage: ${formatYamlArray(meta.life_stage)}`,
    `scenario_category: ${quoteIfNeeded(meta.scenario_category)}`,
    `problem_type: ${quoteIfNeeded(meta.problem_type)}`,
    `status: ${quoteIfNeeded(meta.status)}`,
    `version: ${quoteIfNeeded(meta.version)}`,
    `created: ${quoteIfNeeded(meta.created)}`,
    `updated: ${quoteIfNeeded(meta.updated)}`,
    `tags: ${formatYamlArray(meta.tags)}`,
    `related_articles: ${formatYamlArray(meta.related_articles)}`,
    `related_modules: ${formatYamlArray(meta.related_modules)}`,
    `related_cases: ${formatYamlArray(meta.related_cases)}`,
    `sources: ${formatYamlArray(meta.sources)}`,
    `jurisdiction: ${quoteIfNeeded(meta.jurisdiction)}`,
    '---',
    ''
  ]
  return lines.join('\n')
}

/**
 * 解析本项目使用的简化 YAML。
 *
 * @param yaml YAML 文本
 * @returns 键值对象
 */
function parseSimpleYaml(yaml: string): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  const lines = yaml.split(/\r?\n/)
  let currentArrayKey: string | null = null

  for (const originalLine of lines) {
    const line = originalLine.replace(/\r/g, '').replace(/\t/g, '  ')
    if (line.trim() === '' || line.trim().startsWith('#')) {
      continue
    }

    const arrayItem = line.match(/^\s+-\s+(.*)$/)
    if (arrayItem && currentArrayKey) {
      const list = result[currentArrayKey]
      if (Array.isArray(list)) {
        list.push(unquote(arrayItem[1].trim()))
      }
      continue
    }

    const pair = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
    if (!pair) {
      currentArrayKey = null
      continue
    }

    const key = pair[1]
    const value = pair[2].trim()
    if (value === '' || value === '|' || value === '>') {
      result[key] = []
      currentArrayKey = key
      continue
    }

    currentArrayKey = null
    if (value === '[]') {
      result[key] = []
      continue
    }

    if (value.startsWith('[') && value.endsWith(']')) {
      result[key] = parseInlineArray(value)
      continue
    }

    result[key] = unquote(value)
  }

  return result
}

/**
 * 解析行内数组，例如 `[a, b]`。
 *
 * @param value 行内数组文本
 * @returns 字符串数组
 */
function parseInlineArray(value: string): string[] {
  const inner = value.slice(1, -1).trim()
  if (inner === '') {
    return []
  }

  return inner.split(',').map((item) => unquote(item.trim())).filter((item) => item !== '')
}

/**
 * 去掉包裹字符串的引号。
 *
 * @param value 原始值
 * @returns 去引号后的文本
 */
function unquote(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  return value
}

/**
 * 在必要时为 YAML 标量加引号。
 *
 * @param value 原始文本
 * @returns 可安全写入 YAML 的文本
 */
function quoteIfNeeded(value: string): string {
  if (value === '' || /[:#\[\]{},&*?]|^\s|\s$/.test(value)) {
    return JSON.stringify(value)
  }
  return value
}

/**
 * 将字符串数组格式化为 YAML 行内数组。
 *
 * @param values 字符串数组
 * @returns YAML 数组文本
 */
function formatYamlArray(values: string[]): string {
  if (values.length === 0) {
    return '[]'
  }
  return `[${values.map((item) => JSON.stringify(item)).join(', ')}]`
}
