import './shared/i18n/config'
import './index.css'
import { openDemoSession } from './demo/session'

// The app connects to its database as soon as it loads, so the choice between
// the real one and the demo has to be made before the app is loaded.
async function start() {
  const role = openDemoSession()
  if (role) {
    const { startDemo } = await import('./demo/start')
    startDemo(role)
  }
  const { renderApp } = await import('./renderApp')
  renderApp()
}

void start()
