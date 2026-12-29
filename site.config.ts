/**
 * 站点与 GitHub Pages 集中配置。
 *
 * 仓库名和 GitHub 用户名尚未确定，因此不要在其他文件中写死。
 * 本地开发默认使用根路径 `/`。
 * GitHub Actions 会注入 `GITHUB_PAGES=true` 与 `GITHUB_REPOSITORY=owner/repo`，
 * 从而自动得到 `/repo/` 形式的 base。
 *
 * 可选环境变量：
 * - SITE_BASE：手动覆盖 base，例如自定义域名时设为 `/`
 * - GITHUB_PAGES：设为 `true` 时启用 GitHub Pages 路径规则
 * - GITHUB_REPOSITORY：`owner/repo`，由 GitHub Actions 自动提供
 */

/** 项目中文名称。 */
export const SITE_TITLE = '社会生存与人际认知知识库'

/** 项目英文名称。 */
export const SITE_TITLE_EN = 'Social Intelligence & Life Navigation Knowledge Base'

/** 项目简介。 */
export const SITE_DESCRIPTION =
  '面向普通人的综合型社会认知知识库，系统研究人性、心理、社会关系、利益交换、社会规则、组织运行、沟通表达、风险防范、财富认知和人生决策。'

/** 默认语言。 */
export const SITE_LANG = 'zh-CN'

/**
 * 规范化 VitePress base 路径。
 *
 * @param raw 原始路径，可带或不带首尾斜杠
 * @returns 以 `/` 开头且以 `/` 结尾的 base；空值时返回 `/`
 */
export function normalizeBase(raw: string | undefined): string {
  if (!raw || raw.trim() === '' || raw.trim() === '/') {
    return '/'
  }

  const trimmed = raw.trim().replace(/\\/g, '/')
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

/**
 * 解析当前环境应使用的站点 base。
 *
 * @returns VitePress `base` 配置值
 */
export function resolveSiteBase(): string {
  const explicitBase = process.env.SITE_BASE
  if (explicitBase && explicitBase.trim() !== '') {
    return normalizeBase(explicitBase)
  }

  const isGithubPages = process.env.GITHUB_PAGES === 'true'
  if (!isGithubPages) {
    return '/'
  }

  const repository = process.env.GITHUB_REPOSITORY
  if (!repository || !repository.includes('/')) {
    return '/'
  }

  const repoName = repository.split('/')[1]
  if (!repoName) {
    return '/'
  }

  return normalizeBase(repoName)
}
