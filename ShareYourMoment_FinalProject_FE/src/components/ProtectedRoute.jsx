import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

export default function ProtectedRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  // BƯỚC 1: KIỂM TRA ĐĂNG NHẬP
  if (!isAuthenticated) {
    sessionStorage.setItem('redirectUrl', location.pathname + location.search);
    return <Navigate to="/login" replace />;
  }

  // BƯỚC 2: KIỂM TRA PHÂN QUYỀN
  const path = location.pathname;

  // Đường dẫn dành riêng cho ADMIN
  if (path.startsWith('/admin')) {
    if (user?.role !== 'ADMIN') {
      return <Navigate to="/" replace />;
    }
  }

  // Đường dẫn dành riêng cho MOD
  if (path.startsWith('/mod')) {
    // SỬA: Bỏ "&& user?.role !== 'ADMIN'".
    // Điều này có nghĩa: CHỈ CÓ MOD mới được vào, ADMIN cũng bị từ chối
    if (user?.role !== 'MOD') {
      return <Navigate to="/" replace />;
    }
  }

  // HỢP LỆ TOÀN BỘ -> CHO PHÉP ĐI TIẾP
  return <Outlet />;
}