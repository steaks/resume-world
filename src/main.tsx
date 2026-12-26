import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import './styles.css'
import { App } from './App'
import { Fallback } from './ui/Fallback'

createRoot(document.getElementById('root')!).render(
  <Fallback>
    <App />
  </Fallback>,
)
