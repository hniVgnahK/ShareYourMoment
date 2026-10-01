import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';

export default function EditProfileModal({ profile, onClose }) {
  const queryClient = useQueryClient();
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null); 
  
  const [formData, setFormData] = useState({
    username: profile.username || '',
    bio: profile.bio || '',
    phoneNumber: profile.phoneNumber || '',
    dateOfBirth: profile.dateOfBirth || '',
    gender: profile.gender || '',
    avatarUrl: profile.avatarUrl || '',
    coverUrl: profile.coverUrl || '',
    // Lấy trạng thái cài đặt từ Backend
    phonePublic: profile.phonePublic || false,
    dobPublic: profile.dobPublic || false,
    genderPublic: profile.genderPublic || false,
  });

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const uploadImageMutation = useMutation({
    mutationFn: async (file) => {
      const form = new FormData();
      form.append('file', file);
      const response = await apiClient.post('/api/files/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data.url; 
    }
  });

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsUploadingAvatar(true);
      uploadImageMutation.mutate(file, {
        onSuccess: (url) => { setFormData(prev => ({ ...prev, avatarUrl: url })); setIsUploadingAvatar(false); },
        onError: () => { alert("Lỗi tải ảnh Avatar"); setIsUploadingAvatar(false); }
      });
    }
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsUploadingCover(true);
      uploadImageMutation.mutate(file, {
        onSuccess: (url) => { setFormData(prev => ({ ...prev, coverUrl: url })); setIsUploadingCover(false); },
        onError: () => { alert("Lỗi tải ảnh Bìa"); setIsUploadingCover(false); }
      });
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: (data) => apiClient.put('/api/users/profile', data),
    onSuccess: (response) => {
      const currentToken = localStorage.getItem('token');
      useAuthStore.getState().login(response.data, currentToken);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      alert('Cập nhật hồ sơ thành công!');
      onClose();
    },
    onError: (error) => alert("Lỗi cập nhật: " + (error.response?.data?.message || "Vui lòng thử lại"))
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    // Xử lý chung cho cả input text và checkbox
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
        
        <div className="p-6 pb-4 text-center relative border-b border-gray-100 flex-shrink-0">
          <h3 className="text-xl font-bold text-gray-900">Chỉnh sửa hồ sơ</h3>
          <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
            <span className="material-symbols-outlined text-gray-600 text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto hide-scrollbar flex flex-col gap-6">
          
          <div className="flex flex-col gap-4">
            {/* Ảnh Bìa */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Ảnh bìa</label>
              <div 
                className={`relative w-full h-32 rounded-2xl overflow-hidden group cursor-pointer border-2 border-dashed border-gray-200 transition-all hover:border-[#b7001a] bg-gray-50 flex items-center justify-center ${isUploadingCover ? 'opacity-50' : ''}`}
                onClick={() => coverInputRef.current.click()}
              >
                {formData.coverUrl ? (
                  <img src={formData.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400">
                    <span className="material-symbols-outlined text-3xl">wallpaper</span>
                    <span className="text-xs font-semibold mt-1">Nhấn để thêm ảnh bìa</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <span className="material-symbols-outlined text-white text-[28px] drop-shadow-md">edit</span>
                </div>
                {isUploadingCover && <div className="absolute inset-0 flex items-center justify-center bg-white/50"><div className="w-6 h-6 border-2 border-[#b7001a] border-t-transparent rounded-full animate-spin"></div></div>}
              </div>
              <input type="file" accept="image/*" className="hidden" ref={coverInputRef} onChange={handleCoverChange} />
            </div>

            {/* Avatar */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Ảnh đại diện</label>
              <div className="flex items-center gap-4">
                <div className="relative group cursor-pointer flex-shrink-0" onClick={() => avatarInputRef.current.click()}>
                  <img src={formData.avatarUrl || 'https://via.placeholder.com/150'} alt="Avatar" className={`w-20 h-20 rounded-full object-cover border border-gray-200 transition-all ${isUploadingAvatar ? 'opacity-50' : 'group-hover:opacity-75'}`} />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 rounded-full">
                    <span className="material-symbols-outlined text-white text-[24px] drop-shadow-md">photo_camera</span>
                  </div>
                  {isUploadingAvatar && <div className="absolute inset-0 flex items-center justify-center"><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div></div>}
                </div>
                <button type="button" onClick={() => avatarInputRef.current.click()} className="bg-gray-100 hover:bg-gray-200 text-gray-900 text-xs font-bold px-4 py-2 rounded-full transition-colors">Thay đổi</button>
              </div>
              <input type="file" accept="image/*" className="hidden" ref={avatarInputRef} onChange={handleAvatarChange} />
            </div>
          </div>

          <div className="w-full h-px bg-gray-100 my-2"></div>

          <div><label className="block text-xs font-semibold text-gray-600 mb-1">Tên người dùng</label><input type="text" name="username" value={formData.username} onChange={handleChange} required className="w-full border-2 border-gray-200 rounded-xl py-2.5 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" /></div>
          <div><label className="block text-xs font-semibold text-gray-600 mb-1">Giới thiệu (Bio)</label><textarea name="bio" value={formData.bio} onChange={handleChange} rows="3" className="w-full border-2 border-gray-200 rounded-xl py-2.5 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors resize-none" placeholder="Kể cho mọi người nghe về bạn..."></textarea></div>

          {/* ========================================== */}
          {/* KHU VỰC CÀI ĐẶT QUYỀN RIÊNG TƯ               */}
          {/* ========================================== */}
          <div className="flex flex-col gap-5 bg-gray-50 p-4 rounded-2xl border border-gray-100">
             <h4 className="text-sm font-bold text-gray-900 mb-1 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">lock</span> Thông tin cá nhân & Quyền riêng tư
             </h4>
             <p className="text-xs text-gray-500 mb-2">Bật công tắc để hiển thị công khai thông tin của bạn với mọi người trên trang cá nhân.</p>

             {/* Số điện thoại */}
             <div className="flex items-end justify-between gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Số điện thoại</label>
                  <input type="text" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} placeholder="Chưa cập nhật..." className="w-full bg-white border-2 border-gray-200 rounded-xl py-2.5 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" />
                </div>
                <div className="flex flex-col items-center gap-1 mb-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">{formData.phonePublic ? 'Công khai' : 'Chỉ mình tôi'}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" name="phonePublic" checked={formData.phonePublic} onChange={handleChange} className="sr-only peer" />
                    <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#b7001a]"></div>
                  </label>
                </div>
             </div>

             {/* Ngày sinh */}
             <div className="flex items-end justify-between gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Ngày sinh</label>
                  <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} className="w-full bg-white border-2 border-gray-200 rounded-xl py-2.5 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors" />
                </div>
                <div className="flex flex-col items-center gap-1 mb-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">{formData.dobPublic ? 'Công khai' : 'Chỉ mình tôi'}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" name="dobPublic" checked={formData.dobPublic} onChange={handleChange} className="sr-only peer" />
                    <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#b7001a]"></div>
                  </label>
                </div>
             </div>

             {/* Giới tính */}
             <div className="flex items-end justify-between gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Giới tính</label>
                  <select name="gender" value={formData.gender} onChange={handleChange} className="w-full border-2 border-gray-200 rounded-xl py-2.5 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors bg-white"><option value="">Chưa cập nhật...</option><option value="MALE">Nam</option><option value="FEMALE">Nữ</option><option value="OTHER">Khác</option></select>
                </div>
                <div className="flex flex-col items-center gap-1 mb-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">{formData.genderPublic ? 'Công khai' : 'Chỉ mình tôi'}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" name="genderPublic" checked={formData.genderPublic} onChange={handleChange} className="sr-only peer" />
                    <div className="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#b7001a]"></div>
                  </label>
                </div>
             </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end gap-3 flex-shrink-0">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 transition-colors">Hủy</button>
            <button type="submit" disabled={updateProfileMutation.isPending || isUploadingAvatar || isUploadingCover} className="px-5 py-2.5 rounded-full bg-[#b7001a] hover:bg-red-800 text-sm font-bold text-white transition-colors disabled:opacity-50">{updateProfileMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}