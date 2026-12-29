/** 知识文章建设状态。 */
export const ARTICLE_STATUSES = [
  'planned',
  'research',
  'draft',
  'review',
  'published',
  'archived'
] as const

/** 证据级别。 */
export const EVIDENCE_LEVELS = ['E1', 'E2', 'E3', 'E4', 'E5'] as const

/** 文章状态联合类型。 */
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]

/** 证据级别联合类型。 */
export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number]

/** 知识模块定义。 */
export interface KnowledgeModule {
  id: string
  order: number
  slug: string
  title: string
  englishTitle: string
  summary: string
  status: ArticleStatus
}

/** 二级主题定义。 */
export interface KnowledgeTopic {
  id: string
  moduleId: string
  order: number
  title: string
  status: ArticleStatus
}

/** 模块清单文件结构。 */
export interface ModulesFile {
  schemaVersion: string
  updated: string
  modules: KnowledgeModule[]
}

/** 主题清单文件结构。 */
export interface TopicsFile {
  schemaVersion: string
  updated: string
  topics: KnowledgeTopic[]
}

/** 知识文章元数据。 */
export interface ArticleMeta {
  id: string
  title: string
  module: string
  topic: string
  status: string
  version: string
  created: string
  updated: string
  evidence_level: string
  jurisdiction: string
  tags: string[]
  related: string[]
  sources: string[]
  related_scenarios?: string[]
}

/** 已解析的知识文章。 */
export interface ParsedArticle {
  filePath: string
  fileName: string
  meta: Partial<ArticleMeta>
  body: string
  raw: string
}

/** VitePress 侧边栏条目。 */
export interface SidebarItem {
  text: string
  link?: string
  collapsed?: boolean
  items?: SidebarItem[]
}

/** 人生阶段下的二级场景分类。 */
export interface LifeStageCategory {
  id: string
  order: number
  slug: string
  title: string
}

/** 人生阶段定义。 */
export interface LifeStage {
  id: string
  order: number
  slug: string
  title: string
  englishTitle: string
  ageHint: string
  summary: string
  status: ArticleStatus
  relatedModules: string[]
  categories: LifeStageCategory[]
}

/** 人生阶段清单文件结构。 */
export interface LifeStagesFile {
  schemaVersion: string
  updated: string
  note?: string
  lifeStages: LifeStage[]
}

/** 跨阶段问题方向。 */
export interface ProblemType {
  id: string
  order: number
  slug: string
  title: string
  summary: string
  status: ArticleStatus
}

/** 问题方向清单文件结构。 */
export interface ScenarioCategoriesFile {
  schemaVersion: string
  updated: string
  problemTypes: ProblemType[]
}

/** 场景目录条目。 */
export interface ScenarioCatalogItem {
  id: string
  title: string
  life_stage: string[]
  scenario_category: string
  problem_type: string
  status: ArticleStatus
  tags: string[]
  related_articles: string[]
  related_modules: string[]
  related_cases: string[]
  sources: string[]
  jurisdiction: string
}

/** 场景目录文件结构。 */
export interface ScenariosFile {
  schemaVersion: string
  updated: string
  note?: string
  scenarios: ScenarioCatalogItem[]
}

/** 场景文章元数据。 */
export interface ScenarioMeta {
  id: string
  title: string
  life_stage: string[]
  scenario_category: string
  problem_type: string
  status: string
  version: string
  created: string
  updated: string
  tags: string[]
  related_articles: string[]
  related_modules: string[]
  related_cases: string[]
  sources: string[]
  jurisdiction: string
}

/** 已解析的场景文章。 */
export interface ParsedScenario {
  filePath: string
  fileName: string
  meta: Partial<ScenarioMeta>
  body: string
  raw: string
}
