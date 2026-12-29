import type {
  KnowledgeModule,
  LifeStage,
  LifeStageCategory,
  ParsedScenario,
  ProblemType,
  ScenarioCatalogItem
} from './types.ts'
import { STATUS_LABELS } from './scenario-ids.ts'

/** 场景目录中的分类定位结果。 */
export interface CategoryLocation {
  stage: LifeStage
  category: LifeStageCategory
}

/**
 * 按编号查找人生阶段。
 *
 * @param stages 人生阶段列表
 * @param stageId 阶段编号
 * @returns 阶段对象；不存在时返回 undefined
 */
export function findLifeStage(stages: LifeStage[], stageId: string): LifeStage | undefined {
  return stages.find((stage) => stage.id === stageId)
}

/**
 * 按分类编号查找所属阶段和分类。
 *
 * @param stages 人生阶段列表
 * @param categoryId 分类编号
 * @returns 定位结果；不存在时返回 undefined
 */
export function findCategoryLocation(
  stages: LifeStage[],
  categoryId: string
): CategoryLocation | undefined {
  for (const stage of stages) {
    const category = stage.categories.find((item) => item.id === categoryId)
    if (category) {
      return { stage, category }
    }
  }
  return undefined
}

/**
 * 按编号查找问题方向。
 *
 * @param problemTypes 问题方向列表
 * @param problemTypeId 问题方向编号
 * @returns 问题方向；不存在时返回 undefined
 */
export function findProblemType(
  problemTypes: ProblemType[],
  problemTypeId: string
): ProblemType | undefined {
  return problemTypes.find((item) => item.id === problemTypeId)
}

/**
 * 按编号查找知识模块。
 *
 * @param modules 模块列表
 * @param moduleId 模块编号
 * @returns 模块对象；不存在时返回 undefined
 */
export function findModule(
  modules: KnowledgeModule[],
  moduleId: string
): KnowledgeModule | undefined {
  return modules.find((item) => item.id === moduleId)
}

/**
 * 解析场景的有效建设状态。
 * 已撰写正文时以文章元数据为准，否则使用目录状态。
 *
 * @param item 场景目录条目
 * @param article 对应场景文章；没有正文时传入 undefined
 * @returns 状态值
 */
export function resolveScenarioStatus(
  item: ScenarioCatalogItem,
  article: ParsedScenario | undefined
): string {
  if (article && typeof article.meta.status === 'string' && article.meta.status !== '') {
    return article.meta.status
  }
  return item.status
}

/**
 * 将状态值转为中文标签。
 *
 * @param status 状态值
 * @returns 中文标签
 */
export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status
}

/**
 * 按场景编号建立文章索引。
 *
 * @param articles 已解析场景文章
 * @returns 编号到文章的映射
 */
export function indexScenarioArticles(articles: ParsedScenario[]): Map<string, ParsedScenario> {
  const map = new Map<string, ParsedScenario>()
  for (const article of articles) {
    const id = typeof article.meta.id === 'string' ? article.meta.id : ''
    if (id) {
      map.set(id, article)
    }
  }
  return map
}

/**
 * 收集与指定理论文章关联的场景目录条目。
 *
 * @param scenarios 场景目录
 * @param articleId 理论文章编号
 * @returns 关联场景列表
 */
export function scenariosForArticle(
  scenarios: ScenarioCatalogItem[],
  articleId: string
): ScenarioCatalogItem[] {
  return scenarios.filter((item) => item.related_articles.includes(articleId))
}

/**
 * 收集某个人生阶段下的场景目录条目。
 * 同一问题可以关联多个阶段，因此按 life_stage 包含关系筛选。
 *
 * @param scenarios 场景目录
 * @param stageId 阶段编号
 * @returns 该阶段可见的场景列表
 */
export function scenariosForStage(
  scenarios: ScenarioCatalogItem[],
  stageId: string
): ScenarioCatalogItem[] {
  return scenarios.filter((item) => item.life_stage.includes(stageId))
}
