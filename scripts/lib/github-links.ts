/**
 * 将知识正文中的相对 Markdown 链接改写为网站阅读路径。
 * GitHub 阅读使用相对路径；网站投影页需要站点绝对路径。
 * 网站目前没有独立的资料阅读页，因此资料相对链接在投影时保留可见 ID，避免指向不存在的文件。
 *
 * @param body 知识正文
 * @returns 改写后的正文
 * @throws 本函数不主动抛出异常；传入非字符串时由运行时处理
 */
export function rewriteKnowledgeLinksForSite(body: string): string {
  return body
    .replace(/\]\(\.\.\/scenarios\/([A-Z]+-\d+)\.md\)/g, '](/scenarios/generated/$1)')
    .replace(/\]\(\.\.\/articles\/([A-Za-z0-9-]+)\.md\)/g, '](/articles/generated/$1)')
    .replace(/\]\(\.\.\/cases\/(CASE-\d+)\.md\)/g, '](/cases/generated/$1)')
    .replace(/\]\(\.\.\/models\/(MODEL-\d+)\.md\)/g, '](/models/generated/$1)')
    .replace(/\]\(\.\.\/glossary\/(TERM-\d+)\.md\)/g, '](/glossary/generated/$1)')
    .replace(/\]\((SI-[A-Za-z0-9-]+)\.md\)/g, '](/articles/generated/$1)')
    .replace(/\]\(\.\.\/scenarios\.md\)/g, '](/scenarios/)')
    .replace(/\[([^\]]+)\]\(\.\.\/sources\/SRC-[A-Za-z0-9-]+\.md\)/g, '$1')
}
