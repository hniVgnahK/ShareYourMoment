import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import apiClient from '../../services/apiClient';
import myLogo from '../../assets/logo.png';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

// Bảng màu cho Biểu đồ tròn
const COLORS = ['#b7001a', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#64748b'];

export default function ModStatistics() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();

  const [page, setPage] = useState(0);

  // API 1: Lấy dữ liệu Biểu đồ
  const { data: reasonStats, isLoading: isReasonsLoading } = useQuery({
    queryKey: ['reason-stats'],
    queryFn: async () => (await apiClient.get('/api/reports/stats/reasons')).data,
  });

  // API 2: Lấy dữ liệu Danh sách đen (Có phân trang)
  const { data: blacklistData, isLoading: isBlacklistLoading } = useQuery({
    queryKey: ['blacklist-users', page],
    queryFn: async () => (await apiClient.get(`/api/reports/stats/blacklist?page=${page}&size=10`)).data,
  });

  // Xử lý dữ liệu biểu đồ
  const chartData = reasonStats?.map(item => ({
    name: item.reason,
    value: item.count
  })) || [];

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row">
      
      {/* === SIDEBAR (Dùng chung với ModDashboard) === */}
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
          
          <button onClick={() => navigate('/mod/dashboard')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/mod/dashboard' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/mod/dashboard' ? "'FILL' 1" : "'FILL' 0" }}>shield</span>
            <span className="font-semibold text-sm">Hàng đợi báo cáo</span>
          </button>

          {/* MỤC MỚI ĐƯỢC THÊM VÀO SIDEBAR */}
          <button onClick={() => navigate('/mod/statistics')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-colors ${pathname === '/mod/statistics' ? 'bg-[#b7001a] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: pathname === '/mod/statistics' ? "'FILL' 1" : "'FILL' 0" }}>monitoring</span>
            <span className="font-semibold text-sm">Thống kê vi phạm</span>
          </button>
        </div>
        
        <div className="mt-auto pt-6 border-t border-gray-200 flex items-center gap-3">
          <img src={user?.avatarUrl || 'https://via.placeholder.com/150'} alt="Mod Avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-gray-900 truncate">{user?.username || 'Moderator'}</p>
            <p className="text-xs text-gray-500 truncate cursor-pointer hover:underline" 
               onClick={() => { 
                 navigate('/login'); 
                 setTimeout(() => { queryClient.clear(); sessionStorage.removeItem('redirectUrl'); logout(); }, 100);
               }}>
               Đăng xuất
            </p>
          </div>
        </div>
      </nav>

      {/* === NỘI DUNG CHÍNH (ĐỘC LẬP HOÀN TOÀN) === */}
      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-8">
        
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Thống kê & Cảnh báo</h1>
          <p className="text-gray-500 mt-2 text-base">Phân tích dữ liệu vi phạm và quản lý danh sách người dùng rủi ro cao.</p>
        </div>

        <div className="flex flex-col xl:flex-row gap-8">
          
          {/* KHỐI 1: BIỂU ĐỒ LÝ DO VI PHẠM */}
          <div className="w-full xl:w-1/3 bg-white/80 backdrop-blur-xl p-6 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#b7001a]">pie_chart</span> Tỷ lệ lý do vi phạm
            </h3>
            
            <div className="flex-1 min-h-[300px] w-full flex items-center justify-center">
              {isReasonsLoading ? (
                 <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
              ) : chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-500">Chưa có dữ liệu thống kê.</p>
              )}
            </div>
          </div>

          {/* KHỐI 2: DANH SÁCH ĐEN (BLACKLIST) CÓ PHÂN TRANG */}
          <div className="w-full xl:w-2/3 bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-white">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span className="material-symbols-outlined text-red-600">warning</span> Danh sách đen (Blacklist)
              </h3>
              <p className="text-sm text-gray-500 mt-1">Những người dùng bị báo cáo hồ sơ từ 3 lần trở lên.</p>
            </div>
            
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider font-bold">
                    <th className="p-4 pl-6">Người dùng</th>
                    <th className="p-4">Số lần bị báo cáo</th>
                    <th className="p-4 text-right pr-6">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isBlacklistLoading ? (
                     <tr><td colSpan="3" className="p-10 text-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mx-auto"></div></td></tr>
                  ) : blacklistData?.content?.length > 0 ? (
                    blacklistData.content.map((user) => (
                      <tr key={user.userId} className="hover:bg-red-50/30 transition-colors">
                        <td className="p-4 pl-6 flex items-center gap-3">
                          <img src={user.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                          <div>
                            <p className="font-bold text-sm text-gray-900">{user.username}</p>
                            <p className="text-xs text-gray-500">ID: {user.userId}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="inline-flex px-3 py-1 bg-red-100 text-red-700 font-bold rounded-full text-xs">
                            {user.reportCount} lần
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button 
                            onClick={() => navigate(`/profile/${user.userId}`)}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-full transition-colors"
                          >
                            Kiểm tra Profile
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="p-10 text-center text-gray-500 font-semibold">
                        Tuyệt vời! Hiện tại không có người dùng nào nằm trong danh sách đen.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Điều khiển Phân trang */}
            {blacklistData && blacklistData.totalPages > 1 && (
              <div className="p-4 bg-white border-t border-gray-100 flex justify-between items-center">
                <span className="text-sm text-gray-500 font-medium">Trang {blacklistData.pageNumber + 1} / {blacklistData.totalPages}</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="px-4 py-2 bg-gray-100 rounded-full font-bold text-sm text-gray-700 disabled:opacity-50 hover:bg-gray-200 transition-colors">Trước</button>
                  <button onClick={() => setPage(p => p + 1)} disabled={blacklistData.isLast} className="px-4 py-2 bg-gray-100 rounded-full font-bold text-sm text-gray-700 disabled:opacity-50 hover:bg-gray-200 transition-colors">Sau</button>
                </div>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}