/** 场景文章 ID 前缀与人生阶段编号的对应关系。CRO 表示跨阶段通用场景。 */
export const SCENARIO_ID_PREFIX_STAGE: Record<string, string | null> = {
  TEA: '01',
  UNI: '02',
  CAR: '03',
  ADT: '04',
  REL: '05',
  FAM: '06',
  MID: '07',
  ELD: '08',
  CRO: null
}

/** 场景文章 ID 格式。 */
export const SCENARIO_ID_PATTERN = /^(TEA|UNI|CAR|ADT|REL|FAM|MID|ELD|CRO)-\d{3}$/

/** 文章与场景状态的中文标签。 */
export const STATUS_LABELS: Record<string, string> = {
  planned: '规划中',
  research: '研究中',
  draft: '草稿',
  review: '审核中',
  published: '正式发布',
  archived: '归档'
}

/**
 * 从场景 ID 解析前缀。
 *
 * @param scenarioId 场景编号
 * @returns 前缀；格式非法时返回 null
 */
export function getScenarioIdPrefix(scenarioId: string): string | null {
  const match = scenarioId.match(SCENARIO_ID_PATTERN)
  return match ? match[1] : null
}

/**
 * 生成场景阅读页站点路径。
 *
 * @param scenarioId 场景编号
 * @returns 以 `/` 开头的站点路径
 */
export function scenarioPagePath(scenarioId: string): string {
  return `/scenarios/generated/${scenarioId}`
}

/**
 * 生成理论文章阅读页站点路径。
 *
 * @param articleId 文章编号
 * @returns 以 `/` 开头的站点路径
 */
export function articlePagePath(articleId: string): string {
  return `/articles/generated/${articleId}`
}
