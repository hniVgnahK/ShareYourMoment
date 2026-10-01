import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';

export default function DeleteAccountModal({ onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const [confirmText, setConfirmText] = useState('');

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiClient.delete('/api/users/account'),
    onSuccess: (response) => {
      alert(response.data || 'Tài khoản đã bị xóa thành công.');
      logout(); 
      localStorage.removeItem('token'); 
      onClose();
      navigate('/'); 
    },
    onError: (error) => {
      alert("Lỗi khi xóa tài khoản: " + (error.response?.data?.message || typeof error.response?.data === 'string' ? error.response.data : 'Vui lòng thử lại'));
    }
  });

  const handleDelete = () => {
    if (confirmText === 'XOA') {
      deleteAccountMutation.mutate();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden flex flex-col text-center p-8">
        
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="material-symbols-outlined text-[#b7001a] text-3xl">warning</span>
        </div>

        <h3 className="text-xl font-bold text-gray-900 mb-2">Xóa tài khoản?</h3>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          Hành động này không thể hoàn tác. Mọi bức ảnh, bảng lưu trữ và bình luận của bạn sẽ bị xóa vĩnh viễn khỏi hệ thống.
        </p>

        <div className="mb-6 text-left">
          <label className="block text-xs font-semibold text-gray-600 mb-2 text-center">
            Gõ chữ <span className="text-[#b7001a] font-bold">XOA</span> để xác nhận:
          </label>
          <input 
            type="text" 
            value={confirmText} 
            onChange={(e) => setConfirmText(e.target.value)} 
            placeholder="XOA"
            className="w-full border-2 border-gray-200 rounded-xl py-3 px-4 text-center text-sm font-bold focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" 
          />
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={handleDelete} 
            disabled={confirmText !== 'XOA' || deleteAccountMutation.isPending} 
            className="w-full px-5 py-3.5 rounded-full bg-[#b7001a] hover:bg-red-800 text-sm font-bold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {deleteAccountMutation.isPending ? 'Đang xử lý...' : 'Xóa vĩnh viễn'}
          </button>
          <button 
            onClick={onClose} 
            className="w-full px-5 py-3.5 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 transition-colors"
          >
            Giữ lại tài khoản
          </button>
        </div>

      </div>
    </div>
  );
}