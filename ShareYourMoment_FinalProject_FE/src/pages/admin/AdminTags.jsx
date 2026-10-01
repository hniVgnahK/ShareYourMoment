import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';
import myLogo from '../../assets/logo.png';
import useAuthStore from '../../store/authStore';

export default function AdminTags() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();

  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  
  // MỚI: Biến trạng thái quản lý trang hiện tại
  const [currentPage, setCurrentPage] = useState(0);
  
  const [modalConfig, setModalConfig] = useState(null);
  const [tagName, setTagName] = useState('');

  // SỬA: Đưa currentPage vào queryKey và API URL
  const { data: tagsData, isLoading } = useQuery({
    queryKey: ['admin-tags', keyword, currentPage], 
    queryFn: async () => (await apiClient.get(`/api/tags/admin?q=${keyword}&page=${currentPage}&size=50`)).data,
  });
  
  const tags = tagsData?.content || [];
  
  // MỚI: Trích xuất thông tin phân trang từ dữ liệu Backend trả về
  const isLastPage = tagsData?.last;
  const totalPages = tagsData?.totalPages || 0;
  const totalElements = tagsData?.totalElements || 0;

  const createMutation = useMutation({
    mutationFn: (name) => apiClient.post(`/api/tags/admin?name=${encodeURIComponent(name)}`),
    onSuccess: () => {
      toast.success('Đã thêm thẻ mới!');
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      setModalConfig(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name }) => apiClient.put(`/api/tags/admin/${id}?name=${encodeURIComponent(name)}`),
    onSuccess: () => {
      toast.success('Đã cập nhật thẻ!');
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      setModalConfig(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`/api/tags/admin/${id}`),
    onSuccess: () => {
      toast.success('Đã xóa thẻ thành công!');
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
    },
    onError: () => toast.error('Lỗi khi xóa thẻ!')
  });

  const handleSearch = (e) => {
    e.preventDefault();
    setKeyword(searchInput);
    setCurrentPage(0); // MỚI: Reset về trang đầu tiên khi thực hiện tìm kiếm mới
  };

  const handleSaveTag = (e) => {
    e.preventDefault();
    if (!tagName.trim()) return toast.error('Vui lòng nhập tên thẻ!');
    if (modalConfig.id) {
      updateMutation.mutate({ id: modalConfig.id, name: tagName });
    } else {
      createMutation.mutate(tagName);
    }
  };

  const openModal = (tag = null) => {
    if (tag) {
      setModalConfig({ id: tag.id });
      setTagName(tag.name);
    } else {
      setModalConfig({ id: null });
      setTagName('');
    }
  };

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row">
      <nav className="hidden lg:flex flex-col gap-4 p-6 fixed left-4 top-4 bottom-4 w-64 rounded-[2rem] border border-gray-200 bg-white/60 backdrop-blur-[20px] shadow-[0_30px_50px_rgba(183,0,26,0.06)] z-40">
        <div className="mb-6 flex items-center gap-3">
           <img src={myLogo} alt="Logo" className="w-10 h-10 object-contain flex-shrink-0" />
           <div>
             <h2 className="font-bold text-lg text-[#b7001a] leading-tight">Share Moments</h2>
             <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Admin Panel</p>
           </div>
        </div>
        <div className="flex flex-col gap-2 flex-grow">
          <button onClick={() => navigate('/')} className="flex items-center gap-4 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <span className="material-symbols-outlined text-[22px]">home</span>
            <span className="font-semibold text-sm">Về trang chủ</span>
          </button>
          <button onClick={() => navigate('/admin/dashboard')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/admin/dashboard' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/admin/dashboard' ? "'FILL' 1" : "'FILL' 0" }}>dashboard</span>
            <span className="font-semibold text-sm">Tổng quan</span>
          </button>
          <button onClick={() => navigate('/admin/users')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/admin/users' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/admin/users' ? "'FILL' 1" : "'FILL' 0" }}>group</span>
            <span className="font-semibold text-sm">Người dùng</span>
          </button>
          <button onClick={() => navigate('/admin/reports')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/admin/reports' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/admin/reports' ? "'FILL' 1" : "'FILL' 0" }}>shield</span>
            <span className="font-semibold text-sm">Kiểm duyệt</span>
          </button>
          <button onClick={() => navigate('/admin/tags')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/admin/tags' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/admin/tags' ? "'FILL' 1" : "'FILL' 0" }}>label</span>
            <span className="font-semibold text-sm">Quản lý Thẻ</span>
          </button>
          <button onClick={() => navigate('/admin/mods')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/admin/mods' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/admin/mods' ? "'FILL' 1" : "'FILL' 0" }}>admin_panel_settings</span>
            <span className="font-semibold text-sm">Quản lý Mod</span>
          </button>
        </div>
        <div className="mt-auto pt-6 border-t border-gray-200 flex items-center gap-3">
          <img src={user?.avatarUrl || 'https://via.placeholder.com/150'} alt="Admin Avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-gray-900 truncate">{user?.username || 'Admin'}</p>
            <p className="text-xs text-gray-500 truncate cursor-pointer hover:underline" onClick={() => { logout(); queryClient.clear(); navigate('/login'); }}>Đăng xuất</p>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-8">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Quản lý Thẻ (Tags)</h1>
            <p className="text-gray-500 mt-2 text-base">Thêm, sửa, hoặc xóa các thẻ phân loại nội dung trong hệ thống.</p>
          </div>
          <button onClick={() => openModal()} className="bg-[#b7001a] hover:bg-red-800 text-white font-bold px-6 py-3 rounded-full transition-colors shadow-sm flex items-center gap-2">
             <span className="material-symbols-outlined text-[20px]">add</span>
             Tạo thẻ mới
          </button>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
          
          <div className="p-6 border-b border-gray-100 bg-white flex flex-col sm:flex-row justify-between items-center gap-4">
            <form onSubmit={handleSearch} className="relative w-full sm:w-96">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
              <input 
                type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm kiếm theo tên thẻ..." 
                className="w-full bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-full py-3 pl-12 pr-4 focus:ring-2 focus:ring-[#b7001a]/50 focus:bg-white outline-none transition-all"
              />
            </form>
            {/* SỬA: Hiển thị tổng số lượng thẻ lấy từ Backend */}
            <p className="text-sm font-bold text-gray-500">Tổng cộng: {totalElements} thẻ</p>
          </div>
          
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider font-bold">
                  <th className="p-4 pl-6">ID & Tên Thẻ</th>
                  <th className="p-4">Số lượng bài viết sử dụng</th>
                  <th className="p-4 text-right pr-6">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                   <tr><td colSpan="3" className="p-10 text-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mx-auto"></div></td></tr>
                ) : tags.length > 0 ? (
                  tags.map((tag) => (
                    <tr key={tag.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4 pl-6">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-900">#{tag.name}</span>
                          <span className="text-xs text-gray-400">ID: {tag.id}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-xs">
                          {tag.usageCount} bài viết
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openModal(tag)} className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 text-gray-700 transition-colors" title="Chỉnh sửa">
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button 
                            onClick={() => {
                              if (window.confirm(`Bạn có chắc chắn muốn xóa thẻ #${tag.name} không? Thao tác này sẽ gỡ thẻ khỏi tất cả bài viết đang dùng nó.`)) {
                                deleteMutation.mutate(tag.id);
                              }
                            }}
                            className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center hover:bg-[#b7001a] text-red-600 hover:text-white transition-colors" title="Xóa thẻ"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="p-10 text-center text-gray-500 font-semibold">Không tìm thấy thẻ nào.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* MỚI: Khu vực phân trang (Hiển thị khi có nhiều hơn 1 trang) */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 0))}
                disabled={currentPage === 0 || isLoading}
                className="px-5 py-2 bg-white border border-gray-200 hover:bg-gray-100 rounded-full text-sm font-bold text-gray-700 transition-colors disabled:opacity-50 disabled:hover:bg-white"
              >
                Trang trước
              </button>
              
              <span className="text-sm font-semibold text-gray-600">
                Trang {currentPage + 1} / {totalPages}
              </span>
              
              <button 
                onClick={() => setCurrentPage(prev => prev + 1)}
                disabled={isLastPage || isLoading}
                className="px-5 py-2 bg-white border border-gray-200 hover:bg-gray-100 rounded-full text-sm font-bold text-gray-700 transition-colors disabled:opacity-50 disabled:hover:bg-white"
              >
                Trang sau
              </button>
            </div>
          )}

        </div>
      </main>

      {/* MODAL THÊM/SỬA */}
      {modalConfig && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h2 className="text-xl font-bold text-gray-900">{modalConfig.id ? 'Chỉnh sửa thẻ' : 'Tạo thẻ mới'}</h2>
              <button onClick={() => setModalConfig(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveTag} className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tên thẻ (Không cần dấu #)</label>
                <input 
                  type="text" value={tagName} onChange={(e) => setTagName(e.target.value.replace(/\s+/g, ''))} 
                  placeholder="Ví dụ: thiennhien" required autoFocus
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#b7001a]/50 outline-none font-bold text-gray-900" 
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setModalConfig(null)} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-full">Hủy</button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="flex-1 py-3 bg-[#b7001a] hover:bg-red-800 text-white font-bold text-sm rounded-full disabled:opacity-50">
                  Lưu Thẻ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}