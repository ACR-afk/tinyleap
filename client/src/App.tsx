import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { getUser, isLoggedIn } from './lib/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import TeacherDashboard from './pages/teacher/Dashboard'
import ChildDetail from './pages/teacher/ChildDetail'
import TeacherCalendar from './pages/teacher/Calendar'
import TeacherMailbox from './pages/teacher/Mailbox'
import TeacherGallery from './pages/teacher/Gallery'
import CheckInPage from './pages/teacher/CheckIn'
import Planner from './pages/teacher/Planner'
import MealLog from './pages/teacher/MealLog'
import Fees from './pages/teacher/Fees'
import ParentHome from './pages/parent/Home'

function PrivateRoute({ children, role }: { children: React.ReactNode, role: string }) {
  const user = getUser()
  if (!isLoggedIn()) return <Navigate to="/login" />
  if (user?.role !== role) return <Navigate to="/login" />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register/:token" element={<Register />} />
        <Route path="/teacher" element={<PrivateRoute role="teacher"><TeacherDashboard /></PrivateRoute>} />
        <Route path="/teacher/child/:id" element={<PrivateRoute role="teacher"><ChildDetail /></PrivateRoute>} />
        <Route path="/teacher/calendar" element={<PrivateRoute role="teacher"><TeacherCalendar /></PrivateRoute>} />
        <Route path="/teacher/mailbox" element={<PrivateRoute role="teacher"><TeacherMailbox /></PrivateRoute>} />
        <Route path="/teacher/gallery" element={<PrivateRoute role="teacher"><TeacherGallery /></PrivateRoute>} />
        <Route path="/teacher/checkin" element={<PrivateRoute role="teacher"><CheckInPage /></PrivateRoute>} />
        <Route path="/teacher/planner" element={<PrivateRoute role="teacher"><Planner /></PrivateRoute>} />
        <Route path="/teacher/meal-log" element={<PrivateRoute role="teacher"><MealLog /></PrivateRoute>} />
        <Route path="/teacher/fees" element={<PrivateRoute role="teacher"><Fees /></PrivateRoute>} />
        <Route path="/parent" element={<PrivateRoute role="parent"><ParentHome /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}
