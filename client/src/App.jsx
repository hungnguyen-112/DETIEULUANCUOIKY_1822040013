import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Categories from './pages/admin/Categories.jsx';
import Stats from './pages/admin/Stats.jsx';
import Users from './pages/admin/Users.jsx';
import CourseDetail from './pages/course/CourseDetail.jsx';
import Courses from './pages/Courses.jsx';
import Login from './pages/Login.jsx';
import MyGrades from './pages/MyGrades.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/courses" replace />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['student', 'teacher']} />}>
        <Route element={<Layout />}>
          <Route path="/my-courses" element={<Courses mine />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['student']} />}>
        <Route element={<Layout />}>
          <Route path="/my-grades" element={<MyGrades />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<Layout />}>
          <Route path="/admin/users" element={<Users />} />
          <Route path="/admin/categories" element={<Categories />} />
          <Route path="/admin/stats" element={<Stats />} />
        </Route>
      </Route>
    </Routes>
  );
}
