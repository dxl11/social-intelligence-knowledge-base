import { writeFileSync } from 'node:fs'

const RETRYABLE_CODES = new Set(['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES', 'EAGAIN'])

/**
 * 以 UTF-8 写入文本文件。
 * Windows 上批量生成后，目标文件可能被短暂占用；遇到可重试错误时会等待后再次写入。
 *
 * @param filePath 目标文件路径
 * @param content 要写入的文本内容
 * @param encoding 编码。当前实现固定按 UTF-8 写入，保留该参数是为了兼容原调用方式
 * @returns 无返回值
 * @throws 编码不是 utf8，遇到不可重试错误，或多次重试后仍无法写入时，抛出错误
 */
export function writeUtf8File(
  filePath: string,
  content: string,
  encoding: BufferEncoding = 'utf8'
): void {
  if (encoding !== 'utf8') {
    throw new Error(`writeUtf8File 仅支持 utf8 编码，收到：${encoding}`)
  }
  const maxAttempts = 10
  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      writeFileSync(filePath, content, 'utf8')
      return
    } catch (error) {
      lastError = error
      const code =
        error instanceof Error && 'code' in error
          ? String((error as NodeJS.ErrnoException).code ?? '')
          : ''
      if (!RETRYABLE_CODES.has(code) || attempt === maxAttempts) {
        throw error
      }
      sleepSync(80 * attempt)
    }
  }

  throw lastError
}

/**
 * 同步等待指定毫秒，供文件写入重试使用。
 *
 * @param ms 等待时长，单位毫秒
 * @returns 无返回值
 * @throws 本函数不主动抛出异常
 */
function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}
