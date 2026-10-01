import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';

export default function ChangePasswordModal({ onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [errorMsg, setErrorMsg] = useState('');

  // MỚI: Các state quản lý việc Ẩn/Hiện mật khẩu (con mắt)
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const changePasswordMutation = useMutation({
    mutationFn: (data) => apiClient.put('/api/users/change-password', {
      oldPassword: data.oldPassword,
      newPassword: data.newPassword
    }),
    onSuccess: (response) => {
      alert(response.data || 'Đổi mật khẩu thành công! Vui lòng đăng nhập lại.');
      logout(); 
      localStorage.removeItem('token'); 
      onClose();
      navigate('/login'); 
    },
    onError: (error) => {
      // SỬA LỖI: Xử lý an toàn Exception trả về từ Backend (Spring Boot)
      const data = error.response?.data;
      let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại!';
      
      if (data && data.message) {
        // Nếu Backend trả về chuẩn Object { status, message, ... }
        errorMessage = data.message;
      } else if (typeof data === 'string') {
        // Nếu Backend trả về chuỗi String thuần
        errorMessage = data;
      }
      
      setErrorMsg(errorMessage);
    }
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMsg(''); // Xóa lỗi khi người dùng bắt đầu gõ lại
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.newPassword !== formData.confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp!');
      return;
    }
    if (formData.newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự!');
      return;
    }
    changePasswordMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 pb-4 text-center relative border-b border-gray-100 flex-shrink-0">
          <h3 className="text-xl font-bold text-gray-900">Đổi mật khẩu</h3>
          <p className="text-sm text-gray-500 mt-1">Bảo vệ tài khoản của bạn bằng một mật khẩu mạnh.</p>
          <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
            <span className="material-symbols-outlined text-gray-600 text-[20px]">close</span>
          </button>
        </div>

        {/* Nội dung form */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
          
          {errorMsg && (
            <div className="bg-red-50 text-red-600 text-sm font-semibold p-3 rounded-xl border border-red-100 text-center animate-fade-in">
              {errorMsg}
            </div>
          )}

          {/* Input Mật khẩu hiện tại */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Mật khẩu hiện tại</label>
            <div className="relative">
              <input 
                type={showOld ? "text" : "password"} 
                name="oldPassword" 
                value={formData.oldPassword} 
                onChange={handleChange} 
                required 
                className="w-full border-2 border-gray-200 rounded-xl py-2.5 pl-4 pr-10 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" 
              />
              <button 
                type="button" 
                onClick={() => setShowOld(!showOld)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showOld ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Input Mật khẩu mới */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Mật khẩu mới</label>
            <div className="relative">
              <input 
                type={showNew ? "text" : "password"} 
                name="newPassword" 
                value={formData.newPassword} 
                onChange={handleChange} 
                required 
                className="w-full border-2 border-gray-200 rounded-xl py-2.5 pl-4 pr-10 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" 
              />
              <button 
                type="button" 
                onClick={() => setShowNew(!showNew)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showNew ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Input Xác nhận mật khẩu mới */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Xác nhận mật khẩu mới</label>
            <div className="relative">
              <input 
                type={showConfirm ? "text" : "password"} 
                name="confirmPassword" 
                value={formData.confirmPassword} 
                onChange={handleChange} 
                required 
                className="w-full border-2 border-gray-200 rounded-xl py-2.5 pl-4 pr-10 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" 
              />
              <button 
                type="button" 
                onClick={() => setShowConfirm(!showConfirm)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showConfirm ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Footer nút bấm */}
          <div className="mt-2 pt-4 border-t border-gray-100 flex justify-end gap-3 flex-shrink-0">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={changePasswordMutation.isPending || !formData.oldPassword || !formData.newPassword} className="px-5 py-2.5 rounded-full bg-[#b7001a] hover:bg-red-800 text-sm font-bold text-white transition-colors disabled:opacity-50">
              {changePasswordMutation.isPending ? 'Đang lưu...' : 'Đổi mật khẩu'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}