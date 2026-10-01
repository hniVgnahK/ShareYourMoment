import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';
import myLogo from '../../assets/logo.png';
import useAuthStore from '../../store/authStore';

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();

  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  
  // State cho Modal Khóa tài khoản
  const [banModalConfig, setBanModalConfig] = useState(null); // { userId: Long, username: String }
  const [banReason, setBanReason] = useState('');
  const [hideAllContent, setHideAllContent] = useState(false);

  // 1. Lấy danh sách người dùng
  const { data: usersData, isLoading } = useQuery({
    queryKey: ['admin-users', keyword],
    queryFn: async () => (await apiClient.get(`/api/admin/users?q=${keyword}&page=0&size=50`)).data,
  });
  const users = usersData?.content || [];

  // 2. API Đổi quyền (Thăng cấp / Giáng chức)
  const roleMutation = useMutation({
    mutationFn: ({ userId, newRole }) => apiClient.put(`/api/admin/users/${userId}/role`, { newRole }),
    onSuccess: (res) => {
      toast.success(res.data || 'Cập nhật quyền thành công!');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
  });

  // 3. API Khóa / Mở khóa tài khoản
  const banMutation = useMutation({
    mutationFn: ({ userId, action, reason, hideAllContent }) => 
      apiClient.put(`/api/admin/users/${userId}/ban`, { action, reason, hideAllContent }),
    onSuccess: (res) => {
      toast.success(res.data || 'Thao tác thành công!');
      setBanModalConfig(null);
      setBanReason('');
      setHideAllContent(false);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }); // Cập nhật lại số liệu bên trang Tổng quan
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Có lỗi xảy ra!')
  });

  // Xử lý tìm kiếm
  const handleSearch = (e) => {
    e.preventDefault();
    setKeyword(searchInput);
  };

  // Xử lý Mở khóa (Unban)
  const handleUnban = (userId) => {
    if(window.confirm('Bạn có chắc chắn muốn ân xá cho tài khoản này?')) {
      banMutation.mutate({ userId, action: 'UNBAN' });
    }
  };

  // Xử lý Khóa (Ban)
  const handleBanSubmit = (e) => {
    e.preventDefault();
    if (!banReason.trim()) return toast.error('Vui lòng nhập lý do khóa tài khoản!');
    banMutation.mutate({ 
      userId: banModalConfig.userId, 
      action: 'BAN', 
      reason: banReason, 
      hideAllContent 
    });
  };

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row relative">
      
      {/* SIDEBAR ADMIN */}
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

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-6">
        
        {/* Tiêu đề & Thanh tìm kiếm */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Quản lý Người dùng</h1>
            <p className="text-gray-500 mt-2 text-base">Phân quyền và quản lý trạng thái tài khoản thành viên.</p>
          </div>
          
          <form onSubmit={handleSearch} className="flex items-center bg-white rounded-full px-4 py-2 border border-gray-200 shadow-sm focus-within:border-[#b7001a] focus-within:ring-1 focus-within:ring-[#b7001a] transition-all w-full md:w-96">
             <span className="material-symbols-outlined text-gray-400 mr-2">search</span>
             <input 
               type="text" 
               placeholder="Tìm theo tên hoặc email..." 
               value={searchInput}
               onChange={(e) => setSearchInput(e.target.value)}
               className="w-full bg-transparent border-none outline-none text-sm text-gray-900 placeholder-gray-500 focus:ring-0 p-0"
             />
             <button type="submit" className="hidden">Tìm</button>
          </form>
        </div>

        {/* Bảng Danh sách Người dùng */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider font-bold">
                  <th className="p-4 pl-6">Thành viên</th>
                  <th className="p-4">Vai trò</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Ngày tham gia</th>
                  <th className="p-4 text-right pr-6">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                   <tr><td colSpan="5" className="p-10 text-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mx-auto"></div></td></tr>
                ) : users.length > 0 ? (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                      
                      {/* 1. Tên & Avatar (MỚI: Thêm cursor-pointer và onClick navigate) */}
                      <td 
                        className="p-4 pl-6 cursor-pointer group" 
                        onClick={() => navigate(`/profile/${u.id}`)}
                        title="Xem trang cá nhân"
                      >
                        <div className="flex items-center gap-3">
                          <img src={u.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200 group-hover:border-[#b7001a] transition-colors" />
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-gray-900 group-hover:text-[#b7001a] transition-colors">{u.username}</span>
                            <span className="text-xs text-gray-500">{u.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Vai trò (Role) */}
                      <td className="p-4">
                        <select 
                          value={u.role}
                          onChange={(e) => {
                            if(window.confirm(`Bạn muốn đổi quyền người này thành ${e.target.value}?`)) {
                              roleMutation.mutate({ userId: u.id, newRole: e.target.value });
                            }
                          }}
                          disabled={u.role === 'ADMIN' || roleMutation.isPending}
                          className={`text-xs font-bold uppercase tracking-wider rounded-md px-2 py-1 border-none cursor-pointer focus:ring-0 ${
                            u.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                            u.role === 'MOD' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          <option value="USER">USER</option>
                          <option value="MOD">MOD</option>
                          {u.role === 'ADMIN' && <option value="ADMIN">ADMIN</option>}
                        </select>
                      </td>

                      {/* 3. Trạng thái */}
                      <td className="p-4">
                        {u.status === 'BANNED' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">
                            <span className="material-symbols-outlined text-[14px]">block</span> Khóa vĩnh viễn
                          </span>
                        ) : u.status === 'DELETED' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                            <span className="material-symbols-outlined text-[14px]">delete</span> Đã xóa
                          </span>
                        ) : u.lockedUntil && new Date(u.lockedUntil) > new Date() ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
                            <span className="material-symbols-outlined text-[14px]">timer</span> Tạm khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                            <span className="material-symbols-outlined text-[14px]">check_circle</span> Hoạt động
                          </span>
                        )}
                      </td>

                      {/* 4. Ngày tham gia */}
                      <td className="p-4">
                        <span className="text-sm text-gray-600 font-medium">
                          {new Date(u.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </td>

                      {/* 5. Hành động */}
                      <td className="p-4 pr-6 text-right">
                        {u.role !== 'ADMIN' && u.status !== 'DELETED' && (
                          u.status === 'BANNED' ? (
                            <button 
                              onClick={() => handleUnban(u.id)}
                              disabled={banMutation.isPending}
                              className="text-xs font-bold text-green-600 hover:text-green-800 bg-green-50 hover:bg-green-100 px-4 py-2 rounded-full transition-colors disabled:opacity-50"
                            >
                              Ân xá (Mở khóa)
                            </button>
                          ) : (
                            <button 
                              onClick={() => setBanModalConfig({ userId: u.id, username: u.username })}
                              className="text-xs font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-full transition-colors flex items-center gap-1 ml-auto"
                            >
                              <span className="material-symbols-outlined text-[14px]">gavel</span> Khóa tài khoản
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="p-10 text-center text-gray-500">
                      Không tìm thấy người dùng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* MODAL KHÓA TÀI KHOẢN */}
      {banModalConfig && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-red-50">
              <h2 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <span className="material-symbols-outlined">warning</span> Khóa tài khoản
              </h2>
              <button onClick={() => setBanModalConfig(null)} className="text-red-400 hover:text-red-600">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleBanSubmit} className="p-6 flex flex-col gap-4">
              <p className="text-sm text-gray-600">Bạn đang thực hiện lệnh cấm đối với <span className="font-bold text-gray-900">{banModalConfig.username}</span>.</p>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Lý do khóa (Bắt buộc)</label>
                <textarea 
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Ví dụ: Spam liên tục, vi phạm bản quyền..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-[#b7001a] outline-none"
                  rows="3" required
                />
              </div>

              <label className="flex items-start gap-3 cursor-pointer p-3 bg-red-50/50 rounded-xl border border-red-100 hover:bg-red-50 transition-colors">
                <input 
                  type="checkbox" 
                  checked={hideAllContent}
                  onChange={(e) => setHideAllContent(e.target.checked)}
                  className="mt-1 text-[#b7001a] rounded focus:ring-[#b7001a]"
                />
                <div>
                  <span className="block text-sm font-bold text-red-800">Thanh trừng nội dung</span>
                  <span className="block text-xs text-red-600 mt-0.5">Xóa toàn bộ bài đăng và bình luận của người này. Hành động này không thể hoàn tác.</span>
                </div>
              </label>

              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setBanModalConfig(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold text-sm rounded-full hover:bg-gray-200">Hủy</button>
                <button type="submit" disabled={banMutation.isPending} className="flex-1 py-2.5 bg-[#b7001a] text-white font-bold text-sm rounded-full hover:bg-red-800 disabled:opacity-50">
                  {banMutation.isPending ? 'Đang xử lý...' : 'Thực thi lệnh cấm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}