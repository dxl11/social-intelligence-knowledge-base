import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

/** 仓库根目录。 */
export const ROOT_DIR = resolve(currentDir, '../..')

/** 知识数据目录。 */
export const KNOWLEDGE_DIR = resolve(ROOT_DIR, 'knowledge')

/** 知识文章目录。正文只保存在这里。 */
export const ARTICLES_DIR = resolve(KNOWLEDGE_DIR, 'articles')

/** 现实场景文章目录。正文只保存在这里。 */
export const SCENARIOS_DIR = resolve(KNOWLEDGE_DIR, 'scenarios')

/** 案例目录。 */
export const CASES_DIR = resolve(KNOWLEDGE_DIR, 'cases')

/** 分析模型目录。 */
export const MODELS_DIR = resolve(KNOWLEDGE_DIR, 'models')

/** 术语词典目录。 */
export const GLOSSARY_DIR = resolve(KNOWLEDGE_DIR, 'glossary')

/** 参考资料目录。 */
export const SOURCES_DIR = resolve(KNOWLEDGE_DIR, 'sources')

/** 网站 Markdown 目录。 */
export const DOCS_DIR = resolve(ROOT_DIR, 'docs')

/** VitePress 配置目录。 */
export const VITEPRESS_DIR = resolve(ROOT_DIR, '.vitepress')
