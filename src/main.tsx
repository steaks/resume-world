import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import './styles.css'
import { App } from './App'
import { Fallback } from './ui/Fallback'

const start = () =>
  createRoot(document.getElementById('root')!).render(
    <Fallback>
      <App />
    </Fallback>,
  )

// Wait for the font, so that no words change shape after they appear. But not for long.
const font = document.fonts.load('700 1em "Fredoka Variable"')
const patience = new Promise((resolve) => setTimeout(resolve, 1000))
Promise.race([font, patience]).then(start, start)
