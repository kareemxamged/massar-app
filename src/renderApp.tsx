import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App'
import DemoFrame from './demo/DemoFrame'
import { isDemo } from './demo/session'
import { AuthProvider } from './hooks/useAuth'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

const app = (
  <AuthProvider>
    <App />
  </AuthProvider>
)

export function renderApp() {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {isDemo() ? <DemoFrame>{app}</DemoFrame> : app}
          <Toaster position="top-center" containerStyle={{ top: 'calc(var(--top-bar, 0px) + 16px)' }} />
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>,
  )
}
