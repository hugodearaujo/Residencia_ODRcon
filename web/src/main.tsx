import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const raiz = document.getElementById('raiz')
if (!raiz) throw new Error('Elemento #raiz não encontrado')

createRoot(raiz).render(
  <StrictMode>
    <p className="p-6 text-tinta-2">Painel ODRCon</p>
  </StrictMode>,
)
