import React from 'react'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AuthPage from './AuthPage.jsx'
import './index.css'

function Root() {
  const [location, setLocation] = useState(() => `${window.location.pathname}${window.location.search}`)
  useEffect(() => {
    const onPopState = () => setLocation(`${window.location.pathname}${window.location.search}`)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])
  function navigate(path) {
    window.history.pushState({}, '', path)
    setLocation(`${window.location.pathname}${window.location.search}`)
    window.scrollTo(0, 0)
  }
  const path = location.split('?')[0]
  const authPages = { '/login': 'login', '/register': 'register', '/forgot-password': 'forgot', '/reset-password': 'reset' }
  return authPages[path] ? <AuthPage key={location} type={authPages[path]} onNavigate={navigate}/> : <App onNavigate={navigate}/>
}

createRoot(document.getElementById('root')).render(<Root />)
