import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/i18n.js'
import './index.css'
import App from './App.jsx'
import { watchForUpdates } from './lib/appUpdate.js'

watchForUpdates()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
