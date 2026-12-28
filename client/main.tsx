import {useState, useEffect} from 'react'
import {createRoot} from 'react-dom/client'

function App() {
  const [status, setStatus] = useState('Checking connection…')
  useEffect(() => {
    fetch('/api/health')
      .then(response => {
        if (!response.ok) throw new Error()
        setStatus('API and database connected')
      })
      .catch(() => setStatus('Connection failed. Check the server and database.'))
  }, [])
  return <><h1>Sweety</h1><p role="status">{status}</p></>
}

createRoot(document.querySelector('main')!).render(<App />)
