import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import Upload from './pages/Upload'
import Store from './pages/Store'
import Results from './pages/Results'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-950 text-white">
        <nav className="sticky top-0 z-50 bg-gray-900/80 backdrop-blur border-b border-gray-800 px-8 py-4 flex items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎵</span>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              StemSplit
            </span>
          </div>
          <div className="flex gap-6">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`
              }
            >
              Upload
            </NavLink>
            <NavLink
              to="/store"
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${isActive ? 'text-white' : 'text-gray-400 hover:text-white'}`
              }
            >
              Music Store
            </NavLink>
          </div>
          <div className="ml-auto text-xs text-gray-600">
            Powered by Demucs · Running on Minikube
          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-8 py-12">
          <Routes>
            <Route path="/" element={<Upload />} />
            <Route path="/store" element={<Store />} />
            <Route path="/results/:jobId" element={<Results />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
