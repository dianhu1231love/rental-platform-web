/// <reference types="vite/client" />

declare const __APP_BUILD_VERSION__: string

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  readonly VITE_USE_MOCK: string
  readonly VITE_API_BASE_URL: string
  /** KKFileView 在线预览服务地址，如 http://localhost:8012（未配置时附件预览自动回退为浏览器内置/下载） */
  readonly VITE_KKFILEVIEW_URL?: string
  /** 生产环境版本检查间隔（毫秒），默认 30000 */
  readonly VITE_VERSION_CHECK_INTERVAL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
