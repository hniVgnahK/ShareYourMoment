import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import apiClient from '../services/apiClient';

export default function ForgotPassword() {
  const navigate = useNavigate();

  // State quản lý luồng UI (Bước 1: Nhập Email -> Bước 2: Nhập OTP & Pass mới)
  const [step, setStep] = useState(1);
  
  // State dữ liệu Form
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // State thông báo
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // API 1: Yêu cầu gửi OTP
  const forgotPasswordMutation = useMutation({
    mutationFn: (emailData) => apiClient.post('/api/auth/forgot-password', emailData),
    onSuccess: (response) => {
      setErrorMessage('');
      setSuccessMessage(response.data || 'Mã OTP đã được gửi đến email của bạn.');
      setStep(2); // Chuyển sang Bước 2
    },
    onError: (error) => {
      setErrorMessage(
        error.response?.data?.message || 'Không thể gửi OTP. Vui lòng kiểm tra lại email.'
      );
    },
  });

  // API 2: Đặt lại mật khẩu với OTP
  const resetPasswordMutation = useMutation({
    mutationFn: (resetData) => apiClient.post('/api/auth/reset-password', resetData),
    onSuccess: () => {
      setErrorMessage('');
      setSuccessMessage('Đặt lại mật khẩu thành công! Đang chuyển hướng về trang Đăng nhập...');
      // Đợi 2.5 giây cho người dùng đọc thông báo rồi đá về Login
      setTimeout(() => navigate('/login'), 2500); 
    },
    onError: (error) => {
      setErrorMessage(
        error.response?.data?.message || 'Mã OTP không đúng hoặc đã hết hạn.'
      );
    },
  });

  // Xử lý nút Gửi OTP (Bước 1)
  const handleSendOtp = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    if (!email) {
      setErrorMessage('Vui lòng nhập email.');
      return;
    }
    forgotPasswordMutation.mutate({ email });
  };

  // Xử lý nút Đổi mật khẩu (Bước 2)
  const handleResetPassword = (e) => {
    e.preventDefault();
    setErrorMessage('');
    
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp!');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (!otp || otp.length !== 6) {
      setErrorMessage('Vui lòng nhập đúng 6 số OTP.');
      return;
    }

    resetPasswordMutation.mutate({ email, otp, newPassword });
  };

  // Mảng ảnh cho lưới động (Dùng seed từ 25->36 để khác với Login và Register)
  const column1Images = [25, 26, 27, 28, 25, 26, 27, 28, 25, 26, 27, 28]; 
  const column2Images = [29, 30, 31, 32, 29, 30, 31, 32, 29, 30, 31, 32]; 
  const column3Images = [33, 34, 35, 36, 33, 34, 35, 36, 33, 34, 35, 36]; 

  return (
    <main className="bg-background text-on-background h-screen flex antialiased overflow-hidden">
      
      {/* ========================================== */}
      {/* CỘT TRÁI: LƯỚI ẢNH ĐỘNG */}
      {/* ========================================== */}
      <section className="hidden lg:flex w-1/2 h-full bg-[#efeded] relative overflow-hidden group-scroll">
        <div className="absolute inset-0 bg-gradient-to-br from-white to-[#e3e2e2] opacity-50 z-0"></div>
        
        <div className="relative z-10 w-full h-[200%] flex gap-4 px-8 -translate-y-1/4">
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column1Images.map((num, idx) => (
              <img key={`forgot-col1-${idx}`} src={`https://picsum.photos/seed/${num}/400/600`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-down">
            {column2Images.map((num, idx) => (
              <img key={`forgot-col2-${idx}`} src={`https://picsum.photos/seed/${num}/400/500`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>
          <div className="w-1/3 flex flex-col gap-4 animate-scroll-up">
            {column3Images.map((num, idx) => (
              <img key={`forgot-col3-${idx}`} src={`https://picsum.photos/seed/${num}/400/700`} alt="gallery" className="w-full rounded-xl object-cover shadow-sm" />
            ))}
          </div>
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-[#efeded] via-transparent to-[#efeded] pointer-events-none z-10"></div>
      </section>

      {/* ========================================== */}
      {/* CỘT PHẢI: FORM ĐA BƯỚC */}
      {/* ========================================== */}
      <section className="w-full lg:w-1/2 h-full flex flex-col justify-center items-center bg-white px-4 lg:px-12 relative z-10">
        
        {/* Ambient Red Glow (Lấy từ thiết kế gốc của bạn) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-[#b7001a]/5 rounded-full blur-[80px] pointer-events-none z-0"></div>

        <div className="w-full max-w-[420px] flex flex-col gap-6 relative z-10">
          
          <div className="flex flex-col gap-2 text-center items-center">
            
            <div className="w-12 h-12 bg-[#efeded] rounded-full flex items-center justify-center mt-2 mb-2">
              <span className="material-symbols-outlined text-[#b7001a]">lock_reset</span>
            </div>
            
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
              {step === 1 ? 'Forgot your password?' : 'Reset your password'}
            </h1>
            <p className="text-gray-500 text-sm">
              {step === 1 
                ? 'Enter your email to receive a 6-digit recovery OTP.' 
                : 'Enter the OTP sent to your email and your new password.'}
            </p>
          </div>

          {/* Thông báo Lỗi / Thành công */}
          {errorMessage && (
            <div className="p-3 bg-red-100 text-red-700 text-sm rounded-lg text-center font-medium">
              {errorMessage}
            </div>
          )}
          {successMessage && (
            <div className="p-3 bg-green-100 text-green-700 text-sm rounded-lg text-center font-medium">
              {successMessage}
            </div>
          )}

          {/* BƯỚC 1: NHẬP EMAIL */}
          {step === 1 && (
            <form className="flex flex-col gap-5 mt-2" onSubmit={handleSendOtp}>
              <div className="flex flex-col gap-1 relative">
                <label htmlFor="email" className="text-sm font-semibold text-gray-700 ml-1">Email address</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">mail</span>
                  <input 
                    id="email" type="email" required
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com" 
                    className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-300" 
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={forgotPasswordMutation.isPending}
                className="mt-2 w-full bg-[#b7001a] hover:bg-red-800 text-white font-semibold text-sm py-3.5 rounded-full shadow-lg transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {forgotPasswordMutation.isPending ? 'Đang gửi...' : 'Send Recovery OTP'}
                {!forgotPasswordMutation.isPending && <span className="material-symbols-outlined text-[18px]">arrow_forward</span>}
              </button>
            </form>
          )}

          {/* BƯỚC 2: NHẬP OTP VÀ MẬT KHẨU MỚI */}
          {step === 2 && (
            <form className="flex flex-col gap-5 mt-2" onSubmit={handleResetPassword}>
              {/* Ô nhập Email (Đọc chỉ, để cho user biết đang đổi pass cho tk nào) */}
              <div className="flex flex-col gap-1 relative opacity-70">
                <label className="text-sm font-semibold text-gray-700 ml-1">Email address</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">mail</span>
                  <input 
                    type="email" value={email} disabled
                    className="w-full bg-gray-100 border border-gray-200 rounded-xl pl-12 pr-4 py-3.5 text-sm cursor-not-allowed" 
                  />
                </div>
              </div>

              {/* Ô nhập OTP */}
              <div className="flex flex-col gap-1 relative">
                <label htmlFor="otp" className="text-sm font-semibold text-gray-700 ml-1">6-Digit OTP</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">pin</span>
                  <input 
                    id="otp" type="text" required maxLength="6"
                    value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} // Chỉ cho nhập số
                    placeholder="123456" 
                    className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3.5 text-sm font-bold tracking-[0.2em] focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-300" 
                  />
                </div>
              </div>

              {/* Mật khẩu mới */}
              <div className="flex flex-col gap-1 relative">
                <label htmlFor="new_password" className="text-sm font-semibold text-gray-700 ml-1">New Password</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">lock</span>
                  <input 
                    id="new_password" type={showPassword ? "text" : "password"} required
                    value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-12 py-3.5 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-300" 
                  />
                  <button 
                    type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-gray-400 hover:text-gray-700 focus:outline-none"
                  >
                    <span className="material-symbols-outlined">{showPassword ? 'visibility' : 'visibility_off'}</span>
                  </button>
                </div>
              </div>

              {/* Nhập lại Mật khẩu mới */}
              <div className="flex flex-col gap-1 relative">
                <label htmlFor="confirm_password" className="text-sm font-semibold text-gray-700 ml-1">Confirm New Password</label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-4 text-gray-400 pointer-events-none">lock_reset</span>
                  <input 
                    id="confirm_password" type={showConfirmPassword ? "text" : "password"} required
                    value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="w-full bg-[#fbf9f9] border border-gray-200 rounded-xl pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all duration-300" 
                  />
                  <button 
                    type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 text-gray-400 hover:text-gray-700 focus:outline-none"
                  >
                    <span className="material-symbols-outlined">{showConfirmPassword ? 'visibility' : 'visibility_off'}</span>
                  </button>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={resetPasswordMutation.isPending || resetPasswordMutation.isSuccess}
                className="mt-2 w-full bg-[#b7001a] hover:bg-red-800 text-white font-semibold text-sm py-3.5 rounded-full shadow-lg transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {resetPasswordMutation.isPending ? 'Processing...' : 'Save New Password'}
                {!resetPasswordMutation.isPending && <span className="material-symbols-outlined text-[18px]">check_circle</span>}
              </button>
            </form>
          )}

          {/* Navigation Links */}
          <div className="mt-4 flex justify-center items-center">
            <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-sm text-gray-500 hover:text-[#b7001a] transition-colors duration-200">
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to Login
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}