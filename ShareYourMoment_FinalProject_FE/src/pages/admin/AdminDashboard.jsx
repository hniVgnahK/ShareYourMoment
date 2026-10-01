import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, LabelList
} from 'recharts';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';
import myLogo from '../../assets/logo.png';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient(); // MỚI: Khởi tạo queryClient
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();
  // MỚI: State lưu trữ mốc thời gian (Mặc định 30 ngày)
  const [timeRange, setTimeRange] = useState('30');

  // STATE MỚI CHO CHỨC NĂNG BROADCAST
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState('');

  // Gọi API lấy dữ liệu thống kê
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await apiClient.get('/api/admin/users/dashboard')).data,
  });

  // API Call: Gửi thông báo toàn cầu (Broadcast)
  const broadcastMutation = useMutation({
    mutationFn: (message) => apiClient.post('/api/admin/users/broadcast', { message }),
    onSuccess: (res) => {
      toast.success(res.data || 'Hệ thống đang tiến hành phát thanh toàn cầu!');
      setIsBroadcastModalOpen(false);
      setBroadcastMessage(''); // Xóa trắng form sau khi gửi
    },
    onError: (err) => {
      toast.error(err.response?.data || 'Có lỗi xảy ra khi gửi thông báo!');
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#fbf9f9]">
        <div className="w-10 h-10 border-4 border-t-[#b7001a] border-gray-200 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Bóc tách dữ liệu từ API
  const { growth, engagement, security, trends, traffic } = dashboardData || {};

  // MỚI: Hàm xử lý dữ liệu Line Chart theo mốc thời gian
  const getTrafficData = () => {
    if (!traffic) return [];
    const baseData = [
      { name: 'Hôm nay', 'Truy cập duy nhất': traffic.uniqueVisitorsToday, 'Tổng lượt truy cập': traffic.totalVisitsToday },
      { name: '7 Ngày qua', 'Truy cập duy nhất': traffic.uniqueVisitors7Days, 'Tổng lượt truy cập': traffic.totalVisits7Days },
      { name: 'Tháng này', 'Truy cập duy nhất': traffic.uniqueVisitorsThisMonth, 'Tổng lượt truy cập': traffic.totalVisitsThisMonth },
      { name: 'Năm nay', 'Truy cập duy nhất': traffic.uniqueVisitorsThisYear, 'Tổng lượt truy cập': traffic.totalVisitsThisYear },
    ];
    if (timeRange === '7') return baseData.slice(0, 2);
    if (timeRange === '30') return baseData.slice(0, 3);
    return baseData;
  };

  // MỚI: Hàm xử lý dữ liệu Bar Chart theo mốc thời gian
  const getTagData = () => {
    if (!trends) return [];
    let source = trends.topTags30Days;
    if (timeRange === '7') source = trends.topTags7Days;
    if (timeRange === '365') source = trends.topTagsAllTime;
    return source?.map(t => ({ name: `#${t.tagName}`, 'Lượt sử dụng': t.usageCount })) || [];
  };

  const trafficData = getTrafficData();
  const tagData = getTagData();

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row">
      
      {/* SIDEBAR DÀNH CHO ADMIN */}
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
          
          {/* MỚI: Liên kết tái sử dụng màn hình của Mod */}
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

      {/* KHU VỰC NỘI DUNG CHÍNH */}
      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-8">
        {/* NÚT GỌI BROADCAST ĐƯỢC THÊM VÀO ĐÂY */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Dashboard Thống Kê</h1>
            <p className="text-gray-500 mt-2 text-base">Chào mừng trở lại! Dưới đây là tình hình hoạt động của hệ thống.</p>
          </div>
          <button 
            onClick={() => setIsBroadcastModalOpen(true)}
            className="bg-[#b7001a] hover:bg-red-800 text-white font-bold px-6 py-3 rounded-full transition-colors shadow-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">campaign</span>
            Phát thanh toàn cầu
          </button>
        </div>

        {/* 4 THẺ THỐNG KÊ NHANH (QUICK STATS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Người dùng (Active)</span>
              <span className="material-symbols-outlined text-blue-600">group</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{growth?.totalActiveUsers || 0}</span>
            <span className="text-xs text-green-600 font-bold">+{growth?.newUsersThisMonth || 0} người mới tháng này</span>
          </div>

          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Nội dung (Ghim)</span>
              <span className="material-symbols-outlined text-[#b7001a]">photo_library</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{engagement?.totalPins || 0}</span>
            <span className="text-xs text-gray-500 font-semibold">{engagement?.totalComments || 0} lượt bình luận</span>
          </div>

          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Báo cáo chờ xử lý</span>
              <span className="material-symbols-outlined text-orange-500">flag</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{security?.pendingReports || 0}</span>
            <span className="text-xs text-gray-500 font-semibold">Cần Kiểm duyệt viên giải quyết</span>
          </div>

          <div className="bg-white/60 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col gap-2">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Tài khoản bị cấm</span>
              <span className="material-symbols-outlined text-gray-700">block</span>
            </div>
            <span className="text-4xl font-bold text-gray-900">{security?.bannedUsers || 0}</span>
            <span className="text-xs text-red-600 font-bold">Vi phạm nghiêm trọng</span>
          </div>
        </div>

        {/* MỚI: Thanh công cụ chọn mốc thời gian */}
        <div className="flex justify-between items-end mt-4 mb-2">
           <h2 className="text-xl font-bold text-gray-900">Chi tiết hoạt động</h2>
           <select 
             value={timeRange}
             onChange={(e) => setTimeRange(e.target.value)}
             className="bg-white border border-gray-200 text-gray-700 text-sm rounded-xl px-4 py-2 font-bold focus:ring-[#b7001a] outline-none shadow-sm cursor-pointer"
           >
             <option value="7">7 Ngày qua</option>
             <option value="30">30 Ngày qua</option>
             <option value="365">Toàn thời gian (Năm nay)</option>
           </select>
        </div>

        {/* 2 BIỂU ĐỒ TRỰC QUAN HÓA */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          
          {/* Biểu đồ 1: Lưu lượng truy cập (Line Chart) */}
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
             <h3 className="text-lg font-bold text-gray-900 mb-6">Lưu lượng truy cập (Traffic)</h3>
             <div className="flex-1 min-h-[300px] w-full mt-4">
               <ResponsiveContainer width="100%" height="100%">
                 <LineChart data={trafficData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                   <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                   <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                   <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                   <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '14px', fontWeight: 600 }} />
                   <Line type="monotone" dataKey="Tổng lượt truy cập" stroke="#b7001a" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }}>
                     {/* MỚI: Thêm LabelList để hiện số nổi */}
                     <LabelList dataKey="Tổng lượt truy cập" position="top" offset={10} style={{ fill: '#b7001a', fontSize: 12, fontWeight: 'bold' }} />
                   </Line>
                   <Line type="monotone" dataKey="Truy cập duy nhất" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }}>
                     <LabelList dataKey="Truy cập duy nhất" position="bottom" offset={10} style={{ fill: '#3b82f6', fontSize: 12, fontWeight: 'bold' }} />
                   </Line>
                 </LineChart>
               </ResponsiveContainer>
             </div>
          </div>

          {/* Biểu đồ 2: Top Thẻ thịnh hành (Bar Chart) */}
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
             <h3 className="text-lg font-bold text-gray-900 mb-6">Top Chủ đề thịnh hành</h3>
             <div className="flex-1 min-h-[300px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={tagData} layout="vertical" margin={{ top: 10, right: 40, left: 20, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                   <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                   <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#374151', fontWeight: 700 }} width={100} />
                   <Tooltip cursor={{ fill: '#f9fafb' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                   <Bar dataKey="Lượt sử dụng" fill="#b7001a" radius={[0, 8, 8, 0]} barSize={28}>
                      {/* MỚI: Thêm LabelList để hiện số ở đuôi cột */}
                      <LabelList dataKey="Lượt sử dụng" position="right" style={{ fill: '#374151', fontSize: 12, fontWeight: 'bold' }} />
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
             </div>
          </div>

        </div>
      </main>
      {/* ========================================== */}
      {/* MODAL PHÁT THANH TOÀN CẦU */}
      {/* ========================================== */}
      {isBroadcastModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in-up">
            
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-blue-50">
              <h2 className="text-lg font-bold text-blue-800 flex items-center gap-2">
                <span className="material-symbols-outlined">campaign</span> Phát thanh toàn cầu
              </h2>
              <button onClick={() => setIsBroadcastModalOpen(false)} className="text-blue-400 hover:text-blue-600 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!broadcastMessage.trim()) return toast.error('Vui lòng nhập nội dung!');
              broadcastMutation.mutate(broadcastMessage);
            }} className="p-6 flex flex-col gap-4">
              
              <p className="text-sm text-gray-600">
                Thông báo này sẽ được gửi đến <strong>tất cả</strong> người dùng trong hệ thống. Vui lòng kiểm tra kỹ nội dung trước khi gửi.
              </p>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Nội dung thông báo (Bắt buộc)</label>
                <textarea
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Ví dụ: Hệ thống sẽ bảo trì vào lúc 12h đêm nay để nâng cấp..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-blue-500 outline-none resize-none"
                  rows="4" required
                  autoFocus
                />
              </div>

              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setIsBroadcastModalOpen(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold text-sm rounded-full hover:bg-gray-200 transition-colors">Hủy</button>
                <button type="submit" disabled={broadcastMutation.isPending} className="flex-1 py-2.5 bg-[#b7001a] text-white font-bold text-sm rounded-full hover:bg-red-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {broadcastMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Gửi thông báo'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}