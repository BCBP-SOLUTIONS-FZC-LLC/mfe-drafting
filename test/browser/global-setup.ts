// Starts the app and the host for the whole run; the workers read their URLs from BROWSER_APP_URL and BROWSER_HOST_URL.
import { startServers } from './server'

export default async function globalSetup(): Promise<() => Promise<void>> {
  const servers = await startServers()
  process.env.BROWSER_APP_URL = servers.app
  process.env.BROWSER_HOST_URL = servers.host
  return servers.close
}
