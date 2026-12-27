/**
 * 前端版本哨兵：已打开页面定期读取无缓存的 /version.json。
 * 发现服务端发布新版本后清理 Cache Storage / Service Worker，再带版本参数强制刷新文档。
 * 不清理 localStorage，登录态和用户本地偏好保留。
 */
interface VersionManifest {
  version: string
  builtAt?: string
}

let started = false
let reloading = false

async function clearBrowserCaches(): Promise<void> {
  if ('caches' in window) {
    const keys = await caches.keys()
    await Promise.all(keys.map((key) => caches.delete(key)))
  }
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }
}

async function forceReload(version: string): Promise<void> {
  if (reloading) return
  reloading = true
  try {
    await clearBrowserCaches()
  } catch (error) {
    console.warn('[version] cache cleanup skipped', error)
  }
  const next = new URL(window.location.href)
  next.searchParams.set('_v', version)
  window.location.replace(next.toString())
}

export async function checkForNewVersion(): Promise<void> {
  if (!import.meta.env.PROD || reloading) return
  try {
    const response = await fetch(`/version.json?ts=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    })
    if (!response.ok) return
    const manifest = (await response.json()) as VersionManifest
    if (manifest.version && manifest.version !== __APP_BUILD_VERSION__) {
      await forceReload(manifest.version)
    }
  } catch {
    // 网络抖动或服务更新瞬间忽略，下一次轮询继续检查。
  }
}

export function startVersionWatcher(): void {
  if (started || !import.meta.env.PROD) return
  started = true
  const configured = Number(import.meta.env.VITE_VERSION_CHECK_INTERVAL || 30000)
  const interval = Number.isFinite(configured) ? Math.max(configured, 5000) : 30000
  window.setInterval(() => void checkForNewVersion(), interval)
  window.addEventListener('focus', () => void checkForNewVersion())
  window.addEventListener('online', () => void checkForNewVersion())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForNewVersion()
  })
  void checkForNewVersion()
}
