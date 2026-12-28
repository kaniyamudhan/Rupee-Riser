import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './polish.css'
import { SettingsProvider } from './theme'
import { ToastProvider } from './components/toast'
import { seedIfEmpty } from './db'

async function start(){await seedIfEmpty()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SettingsProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </SettingsProvider>
  </React.StrictMode>
)
}
void start()

document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('backgrounded',document.hidden))
