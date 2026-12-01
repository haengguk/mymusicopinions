import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/authState'
import { ToastProvider } from './context/ToastProvider'
import Navbar from './components/layout/Navbar'
import SiteFooter from './components/layout/SiteFooter'
import RouteFocus from './components/layout/RouteFocus'
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const BoardPage = lazy(() => import('./pages/BoardPage'))
const PostWritePage = lazy(() => import('./pages/PostWritePage'))
const PostDetailPage = lazy(() => import('./pages/PostDetailPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'))
const ArtistPage = lazy(() => import('./pages/ArtistPage'))
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'))
const SongsPage = lazy(() => import('./pages/SongsPage'))
const SongDetailPage = lazy(() => import('./pages/SongDetailPage'))
const AlbumDetailPage = lazy(() => import('./pages/AlbumDetailPage'))
const RankingsPage = lazy(() => import('./pages/RankingsPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const ReviewDetailPage = lazy(() => import('./pages/ReviewDetailPage'))
const ListsPage = lazy(() => import('./pages/ListsPage'))
const ListDetailPage = lazy(() => import('./pages/ListDetailPage'))
const ListEditorPage = lazy(() => import('./pages/ListEditorPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))

// 화면 조각을 받는 동안 보여 주는 자리표시자
function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-8 md:px-6" aria-busy="true">
      <Skeleton height={32} width={240} />
      <Skeleton height={200} borderRadius={8} className="mt-6" />
    </div>
  )
}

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


function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <SkeletonTheme enableAnimation={false} baseColor="var(--mb-border)" highlightColor="var(--mb-surface-2)">
        <div className="min-h-screen bg-mb-bg text-mb-text antialiased">
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[60] focus:rounded-lg focus:bg-mb-surface focus:px-3 focus:py-2">본문으로 건너뛰기</a>
          <Navbar />
          <RouteFocus />
          <main id="main">
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/songs" element={<SongsPage />} />
            <Route path="/songs/:itunesTrackId" element={<SongDetailPage />} />
            <Route path="/albums/:itunesCollectionId" element={<AlbumDetailPage />} />
            <Route path="/reviews/:reviewId" element={<ReviewDetailPage />} />
            <Route path="/rankings" element={<RankingsPage />} />
            <Route
              path="/notifications"
              element={(
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              )}
            />
            <Route path="/lists" element={<ListsPage />} />
            <Route
              path="/lists/new"
              element={(
                <ProtectedRoute>
                  <ListEditorPage />
                </ProtectedRoute>
              )}
            />
            <Route path="/lists/:listId" element={<ListDetailPage />} />
            <Route
              path="/lists/:listId/edit"
              element={(
                <ProtectedRoute>
                  <ListEditorPage />
                </ProtectedRoute>
              )}
            />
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
            <Route path="/welcome" element={<Navigate to="/welcome/1" replace />} />
            <Route
              path="/welcome/:step"
              element={(
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              )}
            />
            <Route path="/users/:userId" element={<UserProfilePage />} />
            <Route path="/artists/:artistName" element={<ArtistPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
          </Routes>
          </Suspense>
          </main>
          <SiteFooter />
        </div>
      </SkeletonTheme>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
