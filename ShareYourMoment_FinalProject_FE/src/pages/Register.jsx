import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import useAuthStore from '../store/authStore';
import myLogo from '../assets/logo.png';

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [terms, setTerms] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const registerMutation = useMutation({
    mutationFn: (registerData) => apiClient.post('/api/auth/register', registerData),
    onSuccess: (response) => {
      const { token, id, email, role, avatarUrl } = response.data;
      login({ id, email, role, avatarUrl }, token);
      navigate('/');
    },
    onError: (error) => {
      setErrorMessage(
        error.response?.data?.message || 'Đăng ký thất bại. Email hoặc Username có thể đã tồn tại.'
      );
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp!');
      return;
    }
    if (!terms) {
      setErrorMessage('Bạn cần đồng ý với Điều khoản dịch vụ để tiếp tục.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    registerMutation.mutate({ username, email, password });
  };

  // Tính toán màu chữ để hiện độ mạnh yếu của mật khẩu
  const getPasswordStrength = (password) => {
    if (!password) {
    return {
      text: "",
      color: "",
    };
  }

  if (
    password.length >= 10 &&
    /[^A-Za-z0-9]/.test(password)
  ) {
    return {
      text: "Very Strong",
      color: "text-green-600",
    };
  }

  if (
    password.length >= 8 &&
    /[A-Z]/.test(password)
  ) {
    return {
      text: "Strong",
      color: "text-green-400",
    };
  }

  if (password.length >= 6) {
    return {
      text: "Medium",
      color: "text-yellow-500",
    };
  }

  return {
    text: "Weak",
    color: "text-red-500",
  };
};

  const strength = getPasswordStrength(password);

  // ĐÃ SỬA: Tăng số lượng ảnh lên gấp 3 (12 ảnh mỗi cột) để đảm bảo cuộn trên màn hình 4K cũng không bị đứt quãng
  const column1Images = [13, 14, 15, 16, 13, 14, 15, 16, 13, 14, 15, 16]; 
  const column2Images = [17, 18, 19, 20, 17, 18, 19, 20, 17, 18, 19, 20]; 
  const column3Images = [21, 22, 23, 24, 21, 22, 23, 24, 21, 22, 23, 24]; 

  return (
    // ĐÃ SỬA: Đổi `min-h-screen` thành `h-screen` để khóa cứng chiều cao
    <main className="bg-background text-on-background h-screen flex antialiased overflow-hidden">
      
      {/* CỘT TRÁI: LƯỚI ẢNH ĐỘNG */}
      <section className="hidden lg:flex w-1/2 h-full bg-[#efeded] relative overflow-hidden group-scroll">
        <div className="absolute inset-0 bg-gradient-to-br from-white to-[#e3e2e2] opacity-50 z-0"></div>
        
        {/* Container chia 3 cột */}
        <div className="relative z-10 w-full h-[200%] flex gap-4 px-8 -translate-y-1/4">
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column1Images.map((num, idx) => (
              <img key={`reg-col1-${idx}`} src={`https://picsum.photos/seed/${num}/400/600`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>

          <div className="w-1/3 flex flex-col gap-4 animate-scroll-down">
            {column2Images.map((num, idx) => (
              <img key={`reg-col2-${idx}`} src={`https://picsum.photos/seed/${num}/400/500`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>

          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column3Images.map((num, idx) => (
              <img key={`reg-col3-${idx}`} src={`https://picsum.photos/seed/${num}/400/700`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>
        </div>

        {/* Lớp phủ Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#efeded] via-transparent to-[#efeded] pointer-events-none z-10"></div>
      </section>

      {/* CỘT PHẢI: FORM ĐĂNG KÝ */}
      {/* Form này sẽ tự có thanh cuộn nhỏ bên trong (overflow-y-auto) nếu màn hình người dùng quá lùn, nhưng tổng thể web thì đứng im */}
      <section className="w-full lg:w-1/2 h-full flex flex-col justify-center items-center bg-white px-4 lg:px-12 py-8 overflow-y-auto relative z-10">
        <div className="w-full max-w-[420px] flex flex-col gap-8 my-auto">
          
          <div className="flex flex-col gap-2 text-center md:text-left items-center md:items-start">
            <h2 className="text-2xl font-bold text-gray-900 mt-2">
              Join the Community
            </h2>
            <p className="text-gray-500 text-sm">
              Create an account to discover, collect, and share your favorite visual inspiration.
            </p>
          </div>

          <form className="flex flex-col gap-5 w-full" onSubmit={handleSubmit}>
            {errorMessage && (
              <div className="p-3 bg-red-100 text-red-700 text-sm rounded-lg text-center">
                {errorMessage}
              </div>
            )}

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="username" className="text-sm font-semibold text-gray-700 ml-1">Username</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">person</span>
                <input 
                  id="username" type="text" required
                  value={username} onChange={(e) => setUsername(e.target.value)}
                  placeholder="creative_soul" 
                  className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-200" 
                />
              </div>
            </div>

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="email" className="text-sm font-semibold text-gray-700 ml-1">Email address</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">mail</span>
                <input 
                  id="email" type="email" required
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@example.com" 
                  className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-200" 
                />
              </div>
            </div>

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="password" className="text-sm font-semibold text-gray-700 ml-1">Password</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">lock</span>
                <input 
                  id="password" type={showPassword ? "text" : "password"} required
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-12 py-3 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-200" 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-gray-400 hover:text-gray-700 transition-colors focus:outline-none"
                >
                  <span className="material-symbols-outlined">
                    {showPassword ? 'visibility' : 'visibility_off'}
                  </span>
                </button>
              </div>
              <div className="flex gap-1 mt-1 px-1">
                <div className={`h-1 flex-1 rounded-full ${password.length > 0 ? 'bg-red-400' : 'bg-gray-200'}`}></div>
                <div className={`h-1 flex-1 rounded-full ${password.length >= 6 ? 'bg-yellow-400' : 'bg-gray-200'}`}></div>
                <div className={`h-1 flex-1 rounded-full ${password.length >= 8 && /[A-Z]/.test(password) ? 'bg-green-400' : 'bg-gray-200'}`}></div>
                <div className={`h-1 flex-1 rounded-full ${password.length >= 10 && /[^A-Za-z0-9]/.test(password) ? 'bg-green-600' : 'bg-gray-200'}`}></div>
              </div>
              {password && (
                <p className={`text-xs mt-1 ml-1 font-medium ${strength.color}`}>
                    Password strength: {strength.text}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="confirm_password" className="text-sm font-semibold text-gray-700 ml-1">Confirm Password</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">lock_reset</span>
                <input 
                  id="confirm_password" type={showConfirmPassword ? "text" : "password"} required
                  value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-200" 
                />
                <button 
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 text-gray-400 hover:text-gray-700 transition-colors focus:outline-none"
                >
                  <span className="material-symbols-outlined">
                    {showConfirmPassword ? 'visibility' : 'visibility_off'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 mt-2">
              <div className="flex items-center h-5">
                <input 
                  id="terms" type="checkbox" required
                  checked={terms} onChange={(e) => setTerms(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-[#b7001a] focus:ring-[#b7001a] cursor-pointer" 
                />
              </div>
              <label htmlFor="terms" className="text-sm text-gray-500 cursor-pointer">
                  I agree to the <a href="#" className="text-[#b7001a] hover:underline font-medium">Terms of Service</a> and <a href="#" className="text-[#b7001a] hover:underline font-medium">Privacy Policy</a>.
              </label>
            </div>

            <button 
              type="submit" 
              disabled={registerMutation.isPending}
              className="w-full bg-[#b7001a] hover:bg-red-800 text-white font-semibold text-sm py-4 rounded-full shadow-lg transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 mt-2 disabled:opacity-70"
            >
              {registerMutation.isPending ? (
                'Đang xử lý...'
              ) : (
                <>
                  Create Account
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-xs text-gray-400 uppercase tracking-wider">Or</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <a 
            href="http://localhost:8080/oauth2/authorization/google"
            className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-semibold text-sm py-3.5 rounded-full transition-all duration-200 flex items-center justify-center gap-3 shadow-sm"
          >
            <svg fill="none" height="20" viewBox="0 0 24 24" width="20" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.67 15.63 16.89 16.79 15.72 17.57V20.34H19.28C21.36 18.42 22.56 15.6 22.56 12.25Z" fill="#4285F4"></path>
              <path d="M12 23C14.97 23 17.46 22.02 19.28 20.34L15.72 17.57C14.73 18.23 13.48 18.64 12 18.64C9.13 18.64 6.7 16.7 5.84 14.09H2.17V16.94C3.98 20.53 7.69 23 12 23Z" fill="#34A853"></path>
              <path d="M5.84 14.09C5.62 13.43 5.49 12.73 5.49 12C5.49 11.27 5.62 10.57 5.84 9.91V7.06H2.17C1.43 8.55 1 10.22 1 12C1 13.78 1.43 15.45 2.17 16.94L5.84 14.09Z" fill="#FBBC05"></path>
              <path d="M12 5.36C13.62 5.36 15.06 5.92 16.2 7.01L19.36 3.85C17.46 2.08 14.97 1 12 1C7.69 1 3.98 3.47 2.17 7.06L5.84 9.91C6.7 7.3 9.13 5.36 12 5.36Z" fill="#EA4335"></path>
            </svg>
            Continue with Google
          </a>

          <div className="text-center mt-2 pb-6">
            <p className="text-sm text-gray-500">
                Already have an account? 
                <Link to="/login" className="text-[#b7001a] font-semibold hover:underline transition-colors ml-1">Login</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}