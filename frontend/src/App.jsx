import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/authState'
import Navbar from './components/layout/Navbar'
import LandingPage from './pages/LandingPage'
import BoardPage from './pages/BoardPage'
import PostWritePage from './pages/PostWritePage'
import PostDetailPage from './pages/PostDetailPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import Dashboard from './pages/Dashboard'

import ProfilePage from './pages/ProfilePage'
import ArtistPage from './pages/ArtistPage'

// 로그인 상태에 따라 첫 화면을 나눈다.
const HomeRoute = () => {
  const { user, loading } = useAuth()

  if (loading) return null
  return user ? <Dashboard /> : <LandingPage />
}

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}

import SongsPage from './pages/SongsPage'
import SongDetailPage from './pages/SongDetailPage'

import { SkeletonTheme } from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

function App() {
  return (
    <AuthProvider>
      <SkeletonTheme baseColor="#d8cec0" highlightColor="#f7f1e8">
        <div className="min-h-screen bg-[var(--mmo-paper)] text-[var(--mmo-ink)] antialiased">
          <Navbar />
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/songs" element={<SongsPage />} />
            <Route path="/songs/:itunesTrackId" element={<SongDetailPage />} />
            <Route path="/board" element={<BoardPage />} />
            <Route
              path="/board/write"
              element={(
                <ProtectedRoute>
                  <PostWritePage />
                </ProtectedRoute>
              )}
            />
            <Route path="/board/:postId" element={<PostDetailPage />} />

            <Route
              path="/profile"
              element={(
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              )}
            />
            <Route path="/artists/:artistName" element={<ArtistPage />} />
          </Routes>
        </div>
      </SkeletonTheme>
    </AuthProvider>
  )
}

export default App
