import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { rewriteKnowledgeLinksForSite } from './github-links.ts'
import { parseFrontMatter } from './frontmatter.ts'
import { listMarkdownFiles } from './load-knowledge.ts'
import { CASES_DIR, DOCS_DIR, GLOSSARY_DIR, MODELS_DIR } from './paths.ts'
import { STATUS_LABELS } from './scenario-ids.ts'
import { writeUtf8File } from './write-text-file.ts'

/** 附件阅读页所需的最小字段。 */
interface AttachmentPage {
  fileName: string
  id: string
  title: string
  status: string
  body: string
}

/**
 * 生成案例、分析模型和术语的网站投影页。
 * 正文仍只保存在 knowledge/ 对应目录，docs/ 只保存阅读投影。
 *
 * @returns 三类附件的生成数量
 * @throws 当附件无法读取、Front Matter 非法或页面写入失败时抛出异常
 */
export function generateAttachmentPages(): {
  cases: number
  models: number
  glossary: number
} {
  const cases = loadAttachmentPages(CASES_DIR)
  const models = loadAttachmentPages(MODELS_DIR)
  const glossary = loadAttachmentPages(GLOSSARY_DIR)

  writeAttachmentSection({
    items: cases,
    docsFolder: 'cases',
    knowledgeFolder: 'knowledge/cases',
    indexTitle: '案例库',
    indexDescription: '案例阅读索引。正文统一存储于 knowledge/cases/。',
    emptyText: '当前没有入库案例。页面不会用虚构故事填充。',
    note: '案例用于说明情境，不能单独当作普遍规律。教学示例不是真实个案。'
  })
  writeAttachmentSection({
    items: models,
    docsFolder: 'models',
    knowledgeFolder: 'knowledge/models',
    indexTitle: '分析模型库',
    indexDescription: '分析模型阅读索引。正文统一存储于 knowledge/models/。',
    emptyText: '当前没有入库模型。',
    note: '模型是辅助思考的框架，必须同时看到适用条件和误用风险。'
  })
  writeAttachmentSection({
    items: glossary,
    docsFolder: 'glossary',
    knowledgeFolder: 'knowledge/glossary',
    indexTitle: '术语词典',
    indexDescription: '术语阅读索引。正文统一存储于 knowledge/glossary/。',
    emptyText: '当前没有入库术语。',
    note: '术语用于统一关键概念。心理学术语不用于诊断现实中的具体个人。'
  })

  return {
    cases: cases.length,
    models: models.length,
    glossary: glossary.length
  }
}

/**
 * 读取指定目录中的附件 Markdown。
 *
 * @param dirPath 附件目录绝对路径
 * @returns 可用于生成阅读页的附件列表
 * @throws 当文件无法读取或 Front Matter 非法时抛出异常
 */
function loadAttachmentPages(dirPath: string): AttachmentPage[] {
  return listMarkdownFiles(dirPath).map((filePath) => {
    const raw = readFileSync(filePath, 'utf8')
    const parsed = parseFrontMatter(raw)
    const fileName = filePath.split(/[\\/]/).pop() ?? filePath
    const id = String(parsed.data.id ?? fileName.replace(/\.md$/i, ''))
    const title = String(parsed.data.title ?? id)
    const status = typeof parsed.data.status === 'string' ? parsed.data.status : 'draft'
    return {
      fileName,
      id,
      title,
      status,
      body: parsed.body
    }
  })
}

/**
 * 写出一类附件的索引页和阅读投影页。
 *
 * @param options 目录、标题和条目
 * @returns 无返回值
 * @throws 当目录创建或文件写入失败时抛出异常
 */
function writeAttachmentSection(options: {
  items: AttachmentPage[]
  docsFolder: string
  knowledgeFolder: string
  indexTitle: string
  indexDescription: string
  emptyText: string
  note: string
}): void {
  const outputDir = join(DOCS_DIR, options.docsFolder, 'generated')
  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(outputDir, { recursive: true })

  for (const item of options.items) {
    const statusLabel = STATUS_LABELS[item.status] ?? item.status
    const content = [
      '---',
      `title: ${item.title}`,
      `description: ${item.id} 的网站阅读投影。正文统一存储于 ${options.knowledgeFolder}/。`,
      '---',
      '',
      `# ${item.title}`,
      '',
      `> 本文正文的唯一来源是 \`${options.knowledgeFolder}/${item.fileName}\`。网站页面由生成脚本投影，不另行保存第二份正文。`,
      '',
      `- 编号：\`${item.id}\``,
      `- 状态：${statusLabel}`,
      '',
      rewriteKnowledgeLinksForSite(stripLeadingTitle(item.body, item.title)),
      ''
    ].join('\n')
    writeUtf8File(join(outputDir, `${item.id}.md`), content, 'utf8')
  }

  const lines =
    options.items.length === 0
      ? options.emptyText
      : options.items
          .map((item) => {
            const statusLabel = STATUS_LABELS[item.status] ?? item.status
            return `- [${item.id} ${item.title}](/${options.docsFolder}/generated/${item.id}) · ${statusLabel}`
          })
          .join('\n')

  const indexContent = `---
title: ${options.indexTitle}
description: ${options.indexDescription}
---

# ${options.indexTitle}

正文只保存在 \`${options.knowledgeFolder}/\`。本页根据已入库条目自动生成索引。

${options.note}

## 当前条目

${lines}
`

  mkdirSync(join(DOCS_DIR, options.docsFolder), { recursive: true })
  writeUtf8File(join(DOCS_DIR, options.docsFolder, 'index.md'), indexContent, 'utf8')
}

/**
 * 去掉正文开头与页面标题重复的一级标题。
 *
 * @param body 附件正文
 * @param title 页面标题
 * @returns 处理后的正文
 * @throws 本函数不主动抛出异常
 */
function stripLeadingTitle(body: string, title: string): string {
  const trimmed = body.trim()
  const heading = `# ${title}`
  if (trimmed.startsWith(heading)) {
    return trimmed.slice(heading.length).trim()
  }
  return trimmed
}
