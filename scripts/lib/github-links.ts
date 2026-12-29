/**
 * 将知识正文中的相对 Markdown 链接改写为网站阅读路径。
 * GitHub 阅读使用相对路径；网站投影页需要站点绝对路径。
 *
 * @param body 知识正文
 * @returns 改写后的正文
 * @throws 本函数不主动抛出异常；传入非字符串时由运行时处理
 */
export function rewriteKnowledgeLinksForSite(body: string): string {
  return body
    .replace(/\]\(\.\.\/scenarios\/([A-Z]+-\d+)\.md\)/g, '](/scenarios/generated/$1)')
    .replace(/\]\(\.\.\/articles\/([A-Za-z0-9-]+)\.md\)/g, '](/articles/generated/$1)')
}
