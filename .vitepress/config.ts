import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import {
  SITE_DESCRIPTION,
  SITE_LANG,
  SITE_TITLE,
  resolveSiteBase
} from '../site.config.ts'
import { generatedSidebar } from './sidebar.generated.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * VitePress 站点配置。
 * 文档源目录为 docs/，只作为可选网站展示层。
 * 知识正文和 GitHub 阅读入口位于 knowledge/。
 * 公共静态资源位于仓库根目录 public/。
 * GitHub Pages 的 base 由 site.config.ts 统一解析，避免写死仓库名。
 */
export default defineConfig({
  lang: SITE_LANG,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  srcDir: 'docs',
  srcExclude: ['README.md'],
  outDir: '.vitepress/dist',
  cacheDir: '.vitepress/cache',
  base: resolveSiteBase(),
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: false,
  head: [
    ['link', { rel: 'icon', href: `${resolveSiteBase()}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#1f4b3a' }]
  ],
  vite: {
    // srcDir 为 docs/ 时，默认 public 会落到 docs/public。这里显式指向仓库根目录 public/。
    publicDir: resolve(rootDir, 'public')
  },
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: SITE_TITLE,
    nav: [
      { text: '首页', link: '/' },
      { text: '理论知识', link: '/modules/' },
      { text: '人生阶段', link: '/life-stages/' },
      { text: '问题解决', link: '/problems/' },
      { text: '指南', link: '/guide/introduction' },
      { text: '案例库', link: '/cases/' },
      { text: '关于', link: '/about/' }
    ],
    sidebar: generatedSidebar,
    outline: {
      level: [2, 3],
      label: '本页目录'
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇'
    },
    lastUpdated: {
      text: '最近更新'
    },
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '目录',
    returnToTopLabel: '返回顶部',
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            /**
             * 为中文检索补充单字和双字切分。
             * MiniSearch 默认按空白和标点切词，连续汉字会被当成一个整词，导致中文查询无法命中。
             *
             * @param text 待切分文本
             * @returns 检索词列表
             */
            tokenize: (text: string): string[] => {
              const tokens: string[] = []
              const segments = text
                .toLowerCase()
                .split(/[\s\-_/\\.,;:!?()[\]{}'"`~@#$%^&*+=|<>，。！？、；：“”‘’（）【】《》]+/u)

              for (const segment of segments) {
                if (!segment) {
                  continue
                }

                tokens.push(segment)
                const chars = Array.from(segment)
                for (let index = 0; index < chars.length; index += 1) {
                  const current = chars[index]
                  if (!/[\u4e00-\u9fff]/u.test(current)) {
                    continue
                  }
                  tokens.push(current)
                  const next = chars[index + 1]
                  if (next && /[\u4e00-\u9fff]/u.test(next)) {
                    tokens.push(`${current}${next}`)
                  }
                }
              }

              return tokens
            }
          }
        },
        translations: {
          button: {
            buttonText: '搜索',
            buttonAriaLabel: '搜索知识库'
          },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除查询',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到相关结果',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },
    footer: {
      message: '事实与观点分离，研究结论与个人经验分离。',
      copyright: 'Social Intelligence & Life Navigation Knowledge Base'
    }
  }
})
