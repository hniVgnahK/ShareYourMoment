import { createBrowserRouter } from 'react-router-dom';
import Home from '../pages/Home';
import Login from '../pages/Login';
import Register from '../pages/Register';
import OAuth2RedirectHandler from '../pages/OAuth2RedirectHandler';
import ForgotPassword from '../pages/ForgotPassword';
import ProtectedRoute from '../components/ProtectedRoute';
import MainLayout from '../components/layout/MainLayout';
import PinDetail from '../pages/PinDetail';
import Profile from '../pages/Profile';
import BoardDetail from '../pages/BoardDetail';
import CreatePin from '../pages/CreatePin';
import MyBoards from '../pages/MyBoards';
import CreateCollage from '../pages/CreateCollage';
import JoinBoard from '../pages/JoinBoard';
import Explore from '../pages/Explore';
import ModDashboard from '../pages/mod/ModDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminReports from '../pages/admin/AdminReports';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminTags from '../pages/admin/AdminTags';
import ModStatistics from '../pages/mod/ModStatistics';
import AdminMods from '../pages/admin/AdminMods';

const router = createBrowserRouter([
  // CÁC TRANG PUBLIC (Không cần đăng nhập, không có Sidebar)
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/oauth2/redirect', element: <OAuth2RedirectHandler /> },

  // Giao diện chung (Có Sidebar + Topbar) dành cho TẤT CẢ mọi người
  {
    element: <MainLayout />,
    children: [
      { path: '/', element: <Home /> }, // Trang chủ khách cũng xem được
      { path: '/pin/:id', element: <PinDetail /> },
      // Khách cũng có thể xem trang Profile của người khác
      { path: '/profile/:id', element: <Profile /> },
      // Khách cũng có thể xem trang chi tiết Bảng
      { path: '/board/:id', element: <BoardDetail /> },
      { path: '/explore', element: <Explore /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/create', element: <CreatePin /> },
          { path: '/my-boards', element: <MyBoards /> },
          { path: '/notifications', element: <div className="p-8 font-bold">Notifications Page</div> },
          { path: '/messages', element: <div className="p-8 font-bold">Messages Page</div> },
          // Trỏ vào Component Profile thật cho trang cá nhân của MÌNH
          { path: '/profile', element: <Profile /> },
          { path: '/create-collage/:id?', element: <CreateCollage /> },
          // MỚI: Thêm đường dẫn cho việc tham gia bảng bằng Link
          { path: '/join/:token', element: <JoinBoard /> },
        ],
      },
    ],
  },

  // ==========================================
  // 3. MỚI: GIAO DIỆN QUẢN TRỊ (Đứng độc lập, không dùng MainLayout)
  // ==========================================
  {
    element: <ProtectedRoute />, // Vẫn bảo vệ bằng lớp bảo mật
    children: [
      { path: '/mod/dashboard', element: <ModDashboard /> },
      { path: '/mod/statistics', element: <ModStatistics /> },
      { path: '/admin/dashboard', element: <AdminDashboard /> },
      { path: '/admin/reports', element: <AdminReports /> },
      { path: '/admin/users', element: <AdminUsers /> },
      { path: '/admin/tags', element: <AdminTags/> },
      { path: '/admin/mods', element: <AdminMods/> },
    ]
  },

  // 3. TRANG LỖI 404
  {
    path: '*',
    element: (
      <div className="flex h-screen items-center justify-center bg-gray-50 text-xl font-semibold text-red-500">
        404 - Page Not Found
      </div>
    ),
  },
]);

export default router;