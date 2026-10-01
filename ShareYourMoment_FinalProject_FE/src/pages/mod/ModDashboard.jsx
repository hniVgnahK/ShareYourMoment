import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';
import myLogo from '../../assets/logo.png';
import useAuthStore from '../../store/authStore';

export default function ModDashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  // === CÁC STATE QUẢN LÝ GIAO DIỆN ===
  const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' hoặc 'RESOLVED'
  const [filterType, setFilterType] = useState('ALL'); // 'ALL', 'PIN', 'USER', 'COMMENT'

  // ==========================================
  // MỚI: State cho công cụ Tìm kiếm vi phạm
  // ==========================================
  const [searchType, setSearchType] = useState('PIN'); // 'PIN' hoặc 'USER'
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // === 1. API: Lấy số liệu thống kê ===
  const { data: stats } = useQuery({
    queryKey: ['report-stats'],
    queryFn: async () => (await apiClient.get('/api/reports/stats')).data,
  });

  // === 2. API: Lấy danh sách báo cáo PENDING ===
  const { data: pendingData, isLoading: isPendingLoading } = useQuery({
    queryKey: ['pending-reports'],
    queryFn: async () => (await apiClient.get('/api/reports/pending?page=0&size=50')).data,
  });

  // === 3. API: Lấy danh sách báo cáo RESOLVED (Lịch sử) ===
  const { data: resolvedData, isLoading: isResolvedLoading } = useQuery({
    queryKey: ['resolved-reports'],
    queryFn: async () => (await apiClient.get('/api/reports/resolved?page=0&size=50')).data,
  });

  // Lọc dữ liệu dựa trên Tab và Filter
  const currentReports = activeTab === 'PENDING' ? (pendingData?.content || []) : (resolvedData?.content || []);
  const displayReports = filterType === 'ALL' ? currentReports : currentReports.filter(r => r.targetType === filterType);
  const isLoading = activeTab === 'PENDING' ? isPendingLoading : isResolvedLoading;

  // === 4. MUTATION: Xử lý báo cáo (Hàng đợi) ===
  const resolveMutation = useMutation({
    mutationFn: ({ id, action }) => apiClient.put(`/api/reports/${id}/resolve`, { action, modNote: '' }),
    onSuccess: (res, variables) => {
      toast.success(variables.action === 'APPROVE' ? 'Đã xử phạt vi phạm!' : 'Đã bỏ qua báo cáo!');
      queryClient.invalidateQueries({ queryKey: ['pending-reports'] });
      queryClient.invalidateQueries({ queryKey: ['resolved-reports'] });
      queryClient.invalidateQueries({ queryKey: ['report-stats'] });
    },
    onError: () => toast.error('Có lỗi xảy ra khi xử lý!')
  });

  // Hàm xử lý khi bấm nút Tìm kiếm
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchKeyword.trim()) return toast.error('Vui lòng nhập từ khóa tìm kiếm!');
    
    setIsSearching(true);
    setSearchResults([]); // Reset kết quả cũ
    
    try {
      const endpoint = searchType === 'PIN' ? '/api/search/pins' : '/api/search/users';
      // Gọi API tìm kiếm, lấy 5 kết quả đầu tiên để hiện nhanh
      const res = await apiClient.get(`${endpoint}?q=${searchKeyword}&size=5`);
      
      const results = res.data.content || [];
      setSearchResults(results);
      
      if (results.length === 0) {
        toast.error('Không tìm thấy kết quả nào phù hợp.');
      }
    } catch (error) {
      toast.error('Có lỗi xảy ra khi tìm kiếm!');
    } finally {
      setIsSearching(false);
    }
  };

  const getTargetLink = (report) => {
    if (report.targetType === 'PIN') return `/pin/${report.targetId}`;
    if (report.targetType === 'USER') return `/profile/${report.targetId}`;
    if (report.targetType === 'COMMENT') {
      return report.referencePinId ? `/pin/${report.referencePinId}` : '#';
    }
    return '#';
  };

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row">
      
      {/* === SIDEBAR === */}
      <nav className="hidden lg:flex flex-col gap-4 p-6 fixed left-4 top-4 bottom-4 w-64 rounded-[2rem] border border-gray-200 bg-white/60 backdrop-blur-[20px] shadow-[0_30px_50px_rgba(183,0,26,0.06)] z-40">
        <div className="mb-6 flex items-center gap-3">
           <img src={myLogo} alt="Logo" className="w-10 h-10 object-contain flex-shrink-0" />
           <div>
             <h2 className="font-bold text-lg text-[#b7001a] leading-tight">Share Moments</h2>
             <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Mod Workspace</p>
           </div>
        </div>
        <div className="flex flex-col gap-2 flex-grow">
          <button onClick={() => navigate('/')} className="flex items-center gap-4 px-4 py-3 text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <span className="material-symbols-outlined text-[22px]">home</span>
            <span className="font-semibold text-sm">Về trang chủ</span>
          </button>
          <button className="flex items-center gap-4 px-4 py-3 bg-[#b7001a] text-white rounded-full transition-colors shadow-md">
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>shield</span>
            <span className="font-semibold text-sm">Hàng đợi báo cáo</span>
          </button>
          {/* MỚI: Thêm nút chuyển hướng sang trang Thống kê & Cảnh báo */}
          <button onClick={() => navigate('/mod/statistics')} className="flex items-center gap-4 px-4 py-3 rounded-full transition-colors text-gray-600 hover:bg-gray-100">
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 0" }}>monitoring</span>
            <span className="font-semibold text-sm">Thống kê vi phạm</span>
          </button>
        </div>
        <div className="mt-auto pt-6 border-t border-gray-200 flex items-center gap-3">
          <img src={user?.avatarUrl || 'https://via.placeholder.com/150'} alt="Mod Avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-gray-900 truncate">{user?.username || 'Moderator'}</p>
            {/* CẬP NHẬT: Trì hoãn việc đăng xuất để lớp bảo vệ bị gỡ bỏ trước */}
            <p className="text-xs text-gray-500 truncate cursor-pointer hover:underline" 
               onClick={() => { 
                 navigate('/login'); 
                 setTimeout(() => {
                   queryClient.clear(); 
                   sessionStorage.removeItem('redirectUrl'); 
                   logout(); 
                 }, 100);
               }}>
               Đăng xuất
            </p>
          </div>
        </div>
      </nav>

      {/* === MAIN CONTENT === */}
      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-8">
        
        {/* Header */}
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Tổng quan Kiểm duyệt</h1>
          <p className="text-gray-500 mt-2 text-base">Xem xét nội dung bị gắn cờ và bảo vệ nguyên tắc cộng đồng.</p>
        </div>

        {/* 3 Thẻ Thống Kê */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Đang chờ xử lý</span>
              <span className="material-symbols-outlined text-[#b7001a]">flag</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{stats?.pendingCount || 0}</span>
          </div>
          
          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Đã xử lý (Lịch sử)</span>
              <span className="material-symbols-outlined text-green-600">task_alt</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{stats?.resolvedCount || 0}</span>
          </div>
          
          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Tài khoản đang bị khóa</span>
              <span className="material-symbols-outlined text-gray-700">block</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{stats?.activeBansCount || 0}</span>
          </div>
        </div>

        {/* === KHU VỰC TÌM KIẾM VI PHẠM (Chủ động tuần tra) === */}
        <div className="bg-red-50/50 p-6 rounded-[2rem] border border-red-100 flex flex-col gap-4 shadow-sm">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             <div>
               <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                 <span className="material-symbols-outlined">search</span> Tìm kiếm & Tuần tra
               </h3>
               <p className="text-sm text-red-600/80 mt-1">Tìm kiếm bài đăng hoặc người dùng để kiểm tra vi phạm.</p>
             </div>
             
             {/* Form Nhập liệu */}
             <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
               <select 
                  value={searchType}
                  onChange={(e) => { setSearchType(e.target.value); setSearchResults([]); }}
                  className="bg-white border border-gray-200 text-gray-700 text-sm rounded-xl px-4 py-2.5 font-bold focus:ring-[#b7001a] outline-none"
               >
                 <option value="PIN">Ảnh (Tiêu đề)</option>
                 <option value="USER">Người dùng (Tên)</option>
               </select>
               
               <input 
                 type="text" 
                 value={searchKeyword}
                 onChange={(e) => setSearchKeyword(e.target.value)}
                 placeholder={searchType === 'PIN' ? 'Nhập tiêu đề ảnh...' : 'Nhập tên người dùng...'} 
                 className="bg-white border border-gray-200 text-gray-700 text-sm rounded-xl px-4 py-2.5 focus:ring-[#b7001a] outline-none w-full sm:w-64"
               />
               
               <button type="submit" disabled={isSearching} className="bg-[#b7001a] hover:bg-red-800 text-white font-bold px-6 py-2.5 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">search</span>
                  {isSearching ? 'Đang tìm...' : 'Tìm'}
               </button>
             </form>
           </div>

           {/* MỚI: Hiển thị danh sách kết quả tìm kiếm */}
           {searchResults.length > 0 && (
             <div className="mt-2 bg-white rounded-xl border border-red-100 overflow-hidden shadow-sm">
               <div className="px-4 py-2 bg-gray-50 border-b border-red-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                 Kết quả tìm kiếm (Click để đi đến trang chi tiết)
               </div>
               <div className="flex flex-col max-h-[300px] overflow-y-auto">
                 {searchResults.map((item) => (
                   <div 
                     key={item.id}
                     onClick={() => navigate(searchType === 'PIN' ? `/pin/${item.id}` : `/profile/${item.id}`)}
                     className="flex items-center gap-4 px-4 py-3 hover:bg-red-50 cursor-pointer border-b border-gray-50 last:border-0 transition-colors group"
                   >
                     <img 
                       src={searchType === 'PIN' ? item.imageUrl : (item.avatarUrl || 'https://via.placeholder.com/150')} 
                       alt="Thumbnail" 
                       className="w-12 h-12 rounded-lg object-cover border border-gray-200 group-hover:border-red-300"
                     />
                     <div className="flex-1">
                       <p className="font-bold text-sm text-gray-900 group-hover:text-[#b7001a]">
                         {searchType === 'PIN' ? (item.title || 'Không có tiêu đề') : item.username}
                       </p>
                       <p className="text-xs text-gray-500">ID: {item.id}</p>
                     </div>
                     <span className="material-symbols-outlined text-gray-400 group-hover:text-[#b7001a]">chevron_right</span>
                   </div>
                 ))}
               </div>
             </div>
           )}
        </div>

        {/* === BẢNG DANH SÁCH & BỘ LỌC === */}
        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
          
          <div className="p-6 border-b border-gray-100 bg-white flex flex-col sm:flex-row justify-between items-center gap-4">
            
            {/* Tabs Điều hướng */}
            <div className="flex bg-gray-100 p-1 rounded-full w-full sm:w-auto">
              <button 
                onClick={() => setActiveTab('PENDING')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'PENDING' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Đang chờ xử lý
              </button>
              <button 
                onClick={() => setActiveTab('RESOLVED')}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'RESOLVED' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Lịch sử
              </button>
            </div>

            {/* Dropdown Lọc */}
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-full px-4 py-2 font-bold outline-none cursor-pointer hover:bg-gray-100 transition-colors w-full sm:w-auto"
            >
              <option value="ALL">Tất cả đối tượng</option>
              <option value="PIN">Chỉ hiển thị Ảnh (Pin)</option>
              <option value="USER">Chỉ hiển thị Người dùng</option>
              <option value="COMMENT">Chỉ hiển thị Bình luận</option>
            </select>
          </div>
          
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider font-bold">
                  <th className="p-4 pl-6">ID & Đối tượng</th>
                  <th className="p-4">Người báo cáo</th>
                  <th className="p-4">Lý do & Mô tả</th>
                  <th className="p-4 text-right pr-6">{activeTab === 'PENDING' ? 'Hành động' : 'Kết quả'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                   <tr><td colSpan="4" className="p-10 text-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mx-auto"></div></td></tr>
                ) : displayReports.length > 0 ? (
                  displayReports.map((report) => (
                    <tr key={report.id} className="hover:bg-gray-50/50 transition-colors">
                      
                      {/* Cột 1: Thông tin đối tượng */}
                      <td className="p-4 pl-6">
                        <div className="flex flex-col">
                          <span className={`inline-flex w-fit px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider mb-1 ${report.targetType === 'PIN' ? 'bg-blue-100 text-blue-700' : report.targetType === 'USER' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>
                            {report.targetType}
                          </span>
                          <a href={getTargetLink(report)} target="_blank" rel="noreferrer" className="text-sm font-bold text-gray-900 hover:text-[#b7001a] hover:underline flex items-center gap-1 w-fit">
                            ID: {report.targetId} <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                          </a>
                        </div>
                      </td>

                      {/* Cột 2: Người báo cáo */}
                      <td className="p-4">
                        <p className="text-sm font-bold text-gray-900">{report.reporterName}</p>
                        <p className="text-xs text-gray-500">{new Date(report.createdAt).toLocaleDateString('vi-VN')}</p>
                      </td>

                      {/* Cột 3: Lý do & Mô tả */}
                      <td className="p-4 max-w-xs">
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-red-100 text-red-800 text-[11px] font-bold uppercase tracking-wider mb-1">
                          {report.reason}
                        </span>
                        <p className="text-sm text-gray-600 line-clamp-2" title={report.description}>
                          {report.description || <span className="italic text-gray-400">Không có mô tả thêm</span>}
                        </p>
                      </td>

                      {/* Cột 4: Hành động / Kết quả (Dựa theo Tab) */}
                      <td className="p-4 pr-6 text-right">
                        {activeTab === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => resolveMutation.mutate({ id: report.id, action: 'DISMISS' })}
                              disabled={resolveMutation.isPending}
                              className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 text-gray-600 transition-colors" 
                              title="Bỏ qua (Không vi phạm)"
                            >
                              <span className="material-symbols-outlined text-[20px]">done</span>
                            </button>
                            <button 
                              onClick={() => {
                                if(window.confirm('Bạn có chắc chắn muốn xử phạt (Xóa/Khóa) đối tượng này?')) {
                                  resolveMutation.mutate({ id: report.id, action: 'APPROVE' });
                                }
                              }}
                              disabled={resolveMutation.isPending}
                              className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center hover:bg-[#b7001a] text-red-600 hover:text-white transition-colors" 
                              title="Phạt (Xóa bài / Khóa tài khoản)"
                            >
                              <span className="material-symbols-outlined text-[20px]">gavel</span>
                            </button>
                          </div>
                        ) : (
                          // Hiển thị trạng thái đã xử lý
                          <div className="flex flex-col items-end justify-center">
                             <span className={`inline-flex px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${report.status === 'RESOLVED' ? 'bg-red-100 text-red-800' : 'bg-gray-200 text-gray-700'}`}>
                               {report.status === 'RESOLVED' ? 'Đã xử phạt' : 'Đã bỏ qua'}
                             </span>
                          </div>
                        )}
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-10 text-center">
                      <span className="material-symbols-outlined text-5xl text-gray-300 mb-3">
                        {activeTab === 'PENDING' ? 'task' : 'history'}
                      </span>
                      <p className="text-gray-500 font-semibold">
                        {activeTab === 'PENDING' ? 'Hiện tại không có báo cáo nào đang chờ xử lý.' : 'Chưa có lịch sử xử lý nào.'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}