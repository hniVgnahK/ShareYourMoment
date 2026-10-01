import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import useAuthStore from '../store/authStore';
import myLogo from '../assets/logo.png';

// THÊM LOGO BƯỚC 1: Import logo từ thư mục assets
// Thay đổi tên file 'logo.png' thành tên đúng của bạn
// import myLogo from '../assets/logo.png'; 

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loginMutation = useMutation({
    mutationFn: (loginData) => apiClient.post('/api/auth/login', loginData),
    onSuccess: (response) => {
      const { token, id, email, role, avatarUrl } = response.data;
      login({ id, email, role, avatarUrl }, token);
      
      const redirectUrl = sessionStorage.getItem('redirectUrl');

      if (redirectUrl) {
        // Xóa khỏi bộ nhớ sau khi lấy
        sessionStorage.removeItem('redirectUrl');
        
        // SỬA: Kiểm tra nghiêm ngặt quyền (Role) trước khi chuyển hướng
        if (redirectUrl.includes('/admin') && role !== 'ADMIN') {
          navigate('/'); // Tài khoản thường cố vào link admin -> Đẩy về trang chủ
        } else if (redirectUrl.includes('/mod') && role !== 'MOD') {
          navigate('/'); // Tài khoản thường cố vào link mod -> Đẩy về trang chủ
        } else {
          navigate(redirectUrl); // Hợp lệ thì cho đi tiếp
        }
      } else if (role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (role === 'MOD') {
        // Bổ sung luồng điều hướng mặc định cho MOD
        navigate('/mod/dashboard'); 
      } else {
        navigate('/');
      }
    },
    onError: (error) => {
      setErrorMessage(
        error.response?.data?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu.'
      );
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    loginMutation.mutate({ email, password });
  };

  // Tạo mảng ảnh tĩnh để làm hiệu ứng cuộn (Nhân đôi để tạo cảm giác vô tận)
  const column1Images = [1, 2, 3, 4, 1, 2, 3, 4]; // Cột cuộn LÊN
  const column2Images = [5, 6, 7, 8, 5, 6, 7, 8]; // Cột cuộn XUỐNG
  const column3Images = [9, 10, 11, 12, 9, 10, 11, 12]; // Cột cuộn LÊN

  return (
    <main className="flex w-full h-screen overflow-hidden bg-background text-on-surface antialiased">
      
      {/* ========================================== */}
      {/* CỘT TRÁI: LƯỚI ẢNH ĐỘNG (ANIMATED GRID) */}
      {/* ========================================== */}
      <section className="hidden lg:flex w-1/2 h-full bg-[#efeded] relative overflow-hidden group-scroll">
        <div className="absolute inset-0 bg-gradient-to-br from-white to-[#e3e2e2] opacity-50 z-0"></div>
        
        {/* Container chia 3 cột */}
        <div className="relative z-10 w-full h-[200%] flex gap-4 px-8 -translate-y-1/4">
          
          {/* Cột 1: Cuộn LÊN */}
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column1Images.map((num, idx) => (
              <img key={`col1-${idx}`} src={`https://picsum.photos/seed/${num}/400/600`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>

          {/* Cột 2: Cuộn XUỐNG */}
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-down">
            {column2Images.map((num, idx) => (
              <img key={`col2-${idx}`} src={`https://picsum.photos/seed/${num}/400/500`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>

          {/* Cột 3: Cuộn LÊN */}
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column3Images.map((num, idx) => (
              <img key={`col3-${idx}`} src={`https://picsum.photos/seed/${num}/400/700`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>
        </div>

        {/* Lớp phủ Gradient che mờ phần trên và dưới của lưới ảnh */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#efeded] via-transparent to-[#efeded] pointer-events-none z-10"></div>

        {/* Hộp văn bản đã được thiết kế lại để nổi bật */}
        <div className="absolute bottom-12 left-12 right-12 z-20">
          <div className="bg-[#1b1c1c]/80 backdrop-blur-md rounded-2xl p-8 border border-white/10 shadow-2xl transform transition-transform hover:-translate-y-1">
            <h2 className="text-3xl font-bold text-white mb-3">
              Discover the extraordinary.
            </h2>
            <p className="text-white/80 text-base leading-relaxed">
              Join millions of creators sharing their unique perspectives and inspiring moments every day.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================== */}
      {/* CỘT PHẢI: FORM ĐĂNG NHẬP */}
      {/* ========================================== */}
      <section className="w-full lg:w-1/2 h-full flex flex-col justify-center items-center bg-white px-4 lg:px-12 py-16 relative">
        <div className="w-full max-w-[440px] flex flex-col items-center">
          
          {/* THÊM LOGO BƯỚC 2: Hiển thị Logo */}
          {/* Nếu bạn đã import myLogo ở trên, hãy thay src="https://via.placeholder.com/80" bằng src={myLogo} */}
          <div className="mb-6">
             <img alt="Share Your Moments Logo" className="w-full h-full object-cover" src={myLogo} />
          </div>

          {/* <div className="text-center mb-10 w-full">
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2 tracking-tight">
              Welcome Back
            </h1>
            <p className="text-gray-500">
              Discover, save and share inspiring moments.
            </p>
          </div> */}

          <a
            href="http://localhost:8080/oauth2/authorization/google"
            className="w-full flex items-center justify-center gap-3 py-3 px-4 mb-8 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-all duration-300 font-semibold text-sm text-gray-700 shadow-sm active:scale-[0.98]"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.67 15.63 16.89 16.79 15.72 17.57V20.34H19.28C21.36 18.42 22.56 15.6 22.56 12.25Z" fill="#4285F4"></path>
              <path d="M12 23C14.97 23 17.46 22.02 19.28 20.34L15.72 17.57C14.74 18.23 13.48 18.63 12 18.63C9.13 18.63 6.7 16.69 5.82 14.11H2.15V16.96C3.96 20.56 7.68 23 12 23Z" fill="#34A853"></path>
              <path d="M5.82 14.11C5.59 13.44 5.46 12.73 5.46 12C5.46 11.27 5.59 10.56 5.82 9.89V7.04H2.15C1.4 8.53 0.98 10.22 0.98 12C0.98 13.78 1.4 15.47 2.15 16.96L5.82 14.11Z" fill="#FBBC05"></path>
              <path d="M12 5.38C13.62 5.38 15.06 5.94 16.2 7.02L19.36 3.86C17.45 2.07 14.97 1 12 1C7.68 1 3.96 3.44 2.15 7.04L5.82 9.89C6.7 7.31 9.13 5.38 12 5.38Z" fill="#EA4335"></path>
            </svg>
            Continue with Google
          </a>

          <div className="w-full flex items-center gap-4 mb-8">
            <div className="h-[1px] flex-1 bg-gray-200"></div>
            <span className="text-xs text-gray-400 uppercase tracking-wider">or log in with email</span>
            <div className="h-[1px] flex-1 bg-gray-200"></div>
          </div>

          <form className="w-full flex flex-col gap-5" onSubmit={handleSubmit}>
            {errorMessage && (
              <div className="p-3 bg-red-100 text-red-700 text-sm rounded-lg text-center">
                {errorMessage}
              </div>
            )}

            <div className="relative input-floating-label h-14">
              <input
                id="email"
                type="email"
                data-testid="login-email" // <--- THÊM DÒNG NÀY
                required
                placeholder=" "
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="peer w-full h-full border border-gray-300 text-gray-900 text-sm rounded-lg px-4 pt-2 pb-1 focus:outline-none focus:ring-0 bg-transparent z-10 relative"
              />
              <label htmlFor="email" className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 transition-all duration-200 pointer-events-none z-20">
                Email Address
              </label>
            </div>

            <div className="relative input-floating-label h-14">
              <input
                id="password"
                type="password"
                data-testid="login-password" // <--- THÊM DÒNG NÀY
                required
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="peer w-full h-full border border-gray-300 text-gray-900 text-sm rounded-lg px-4 pt-2 pb-1 focus:outline-none focus:ring-0 bg-transparent z-10 relative"
              />
              <label htmlFor="password" className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 transition-all duration-200 pointer-events-none z-20">
                Password
              </label>
            </div>

            <div className="flex items-center justify-between w-full mt-1 mb-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#b7001a] focus:ring-[#b7001a] cursor-pointer" />
                <span className="text-sm text-gray-500 group-hover:text-gray-900 transition-colors">Remember me</span>
              </label>
              
              <Link to="/forgot-password" className="text-sm text-[#b7001a] hover:underline transition-colors">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              data-testid="login-btn" // <--- THÊM DÒNG NÀY
              disabled={loginMutation.isPending}
              className="w-full h-12 mt-2 bg-[#b7001a] text-white font-semibold text-sm rounded-full shadow-lg hover:bg-red-700 transition-all duration-300 active:scale-[0.98] flex items-center justify-center disabled:opacity-70"
            >
              {loginMutation.isPending ? (
                'Processing...'
              ) : (
                'Login'
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-[#b7001a] hover:underline ml-1">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}