import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../store/authStore';

export default function OAuth2RedirectHandler() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuthStore();

  useEffect(() => {
    // Lấy token từ thanh URL (?token=...)
    const token = searchParams.get('token');

    if (token) {
      try {
        // 1. Tách Token lấy phần Payload (Nằm ở vị trí số 1 sau dấu chấm)
        const base64Url = token.split('.')[1];
        // 2. Chuyển đổi chuẩn chuỗi base64
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        // 3. Giải mã và parse sang JSON object
        const payload = JSON.parse(window.atob(base64));

        // 4. Lấy dữ liệu (sub chứa email, còn id, role, avatarUrl do Backend vừa nhúng vào)
        login({ 
          id: payload.id, 
          email: payload.sub, 
          role: payload.role, 
          avatarUrl: payload.avatarUrl 
        }, token);
        
        // Đọc lại đường dẫn đã lưu
        const redirectUrl = sessionStorage.getItem('redirectUrl');

        if (redirectUrl) {
          sessionStorage.removeItem('redirectUrl');
          navigate(redirectUrl);
        } else if (payload.role === 'ADMIN') {
          navigate('/admin/dashboard');
        } else {
          navigate('/');
        }
      } catch (error) {
        console.error("Lỗi giải mã token:", error);
        navigate('/login');
      }
    } else {
      // Nếu không có token (bị lỗi), đá về trang Login
      navigate('/login');
    }
  }, [searchParams, navigate, login]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-surface text-on-surface">
      <div className="flex flex-col items-center gap-4">
        <span className="material-symbols-outlined animate-spin text-[40px] text-primary">
          progress_activity
        </span>
        <h2 className="text-xl font-semibold">Đang xác thực tài khoản Google...</h2>
      </div>
    </div>
  );
}