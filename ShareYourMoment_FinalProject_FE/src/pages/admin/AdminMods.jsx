import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';
import myLogo from '../../assets/logo.png';
import useAuthStore from '../../store/authStore';

// ==========================================
// COMPONENT PHỤ: Xử lý Tải lười (Lazy Load) chi tiết KPI của Mod
// ==========================================
const ModDetailRow = ({ modId }) => {
  const [timeFilter, setTimeFilter] = useState('ALL');

  const { data: kpi, isLoading: isKpiLoading } = useQuery({
    queryKey: ['mod-kpi', modId],
    queryFn: async () => (await apiClient.get(`/api/admin/users/mods/${modId}/kpi`)).data,
  });

  const { data: auditLog, isLoading: isAuditLoading } = useQuery({
    queryKey: ['mod-audit', modId],
    queryFn: async () => (await apiClient.get(`/api/admin/users/mods/${modId}/audit?page=0&size=5`)).data,
  });

  if (isKpiLoading || isAuditLoading) {
    return (
      <div className="p-8 flex justify-center bg-gray-50/50 shadow-inner">
        <div className="w-6 h-6 border-2 border-[#b7001a] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // 1. Xác định dữ liệu cần lấy dựa trên Bộ lọc thời gian (timeFilter)
  const currentMetrics = kpi ? (
    timeFilter === '7' ? kpi.sevenDays : 
    timeFilter === '30' ? kpi.thirtyDays : 
    kpi.allTime
  ) : null;

  // 2. Cấu trúc dữ liệu cho Biểu đồ Cột (Bar Chart)
  const chartData = [
    { name: 'Tổng đã xử lý', value: currentMetrics?.total || 0, color: '#64748b' },   // Màu xám
    { name: 'Đã phạt', value: currentMetrics?.approved || 0, color: '#b7001a' },      // Màu đỏ
    { name: 'Đã bỏ qua', value: currentMetrics?.dismissed || 0, color: '#10b981' },   // Màu xanh lá
  ];

  return (
    <div className="p-6 bg-gray-50 shadow-inner flex flex-col xl:flex-row gap-8 border-b border-gray-200">
      
      {/* CỘT TRÁI: KPI & Biểu đồ so sánh */}
      <div className="w-full xl:w-5/12 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[#b7001a]">bar_chart</span> Phân tích KPI
          </h4>
          
          {/* Bộ lọc Mốc thời gian */}
          <select 
            value={timeFilter} 
            onChange={(e) => setTimeFilter(e.target.value)}
            className="bg-white border border-gray-200 text-gray-700 text-xs rounded-lg px-3 py-1.5 font-bold outline-none cursor-pointer focus:ring-1 focus:ring-[#b7001a]"
          >
            <option value="7">7 Ngày qua</option>
            <option value="30">30 Ngày qua</option>
            <option value="ALL">Toàn thời gian</option>
          </select>
        </div>

        {/* MỚI: 3 Thẻ số liệu thống kê nhanh */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center text-center">
            <p className="text-[10px] text-gray-500 font-semibold mb-1 uppercase">Tổng đã xử lý</p>
            <p className="text-xl font-bold text-[#64748b]">{currentMetrics?.total || 0}</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center text-center">
            <p className="text-[10px] text-gray-500 font-semibold mb-1 uppercase">Đã phạt</p>
            <p className="text-xl font-bold text-[#b7001a]">{currentMetrics?.approved || 0}</p>
          </div>
          <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center text-center">
            <p className="text-[10px] text-gray-500 font-semibold mb-1 uppercase">Đã bỏ qua</p>
            <p className="text-xl font-bold text-[#10b981]">{currentMetrics?.dismissed || 0}</p>
          </div>
        </div>

        {/* Biểu đồ Cột (Bar Chart) - Đã điều chỉnh chiều cao xuống h-48 để cân đối */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-48 mt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#4b5563', fontWeight: 600 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#9ca3af' }} />
              <Tooltip 
                cursor={{ fill: '#f9fafb' }} 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', fontSize: '13px', fontWeight: 'bold' }} 
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* CỘT PHẢI: Lịch sử Audit Log */}
      <div className="w-full xl:w-7/12 flex flex-col gap-4">
        <h4 className="font-bold text-gray-800 text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-gray-600">history</span> 5 thao tác gần nhất
        </h4>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[10px] text-gray-500 uppercase tracking-wider font-bold">
                <th className="p-3 pl-4">Thời gian</th>
                <th className="p-3">Đối tượng</th>
                <th className="p-3">Lý do</th>
                <th className="p-3 pr-4 text-right">Kết quả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {auditLog?.content?.length > 0 ? (
                auditLog.content.map((log) => (
                  <tr key={log.id} className="text-xs hover:bg-gray-50 transition-colors">
                    <td className="p-3 pl-4 text-gray-500">{new Date(log.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td className="p-3 font-semibold text-gray-700">{log.targetType} #{log.targetId}</td>
                    <td className="p-3 text-gray-600">{log.reason}</td>
                    <td className="p-3 pr-4 text-right">
                      <span className={`px-2 py-1 rounded font-bold ${log.status === 'RESOLVED' ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                        {log.status === 'RESOLVED' ? 'Đã phạt' : 'Bỏ qua'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-xs text-gray-500">Chưa có lịch sử kiểm duyệt.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// COMPONENT CHÍNH: Trang Quản lý Mod
// ==========================================
export default function AdminMods() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();

  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [expandedModId, setExpandedModId] = useState(null);

  const { data: modsData, isLoading } = useQuery({
    queryKey: ['admin-mods', keyword],
    queryFn: async () => (await apiClient.get(`/api/admin/users/mods?q=${keyword}&page=0&size=50`)).data,
  });
  const mods = modsData?.content || [];

  const handleSearch = (e) => {
    e.preventDefault();
    setKeyword(searchInput);
    setExpandedModId(null);
  };

  const toggleExpand = (modId) => {
    setExpandedModId(expandedModId === modId ? null : modId);
  };

  return (
    <div className="bg-[#fbf9f9] text-gray-900 font-medium min-h-screen flex flex-col md:flex-row relative">
      
      {/* SIDEBAR DÀNH CHO ADMIN ĐƯỢC BỔ SUNG ĐẦY ĐỦ */}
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

          {/* NÚT QUẢN LÝ MOD ĐANG ĐƯỢC CHỌN NỔI BẬT */}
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
                 logout(); 
                 queryClient.clear(); 
                 navigate('/login'); 
               }}>Đăng xuất</p>
          </div>
        </div>
      </nav>

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 w-full lg:ml-[280px] p-4 md:p-8 max-w-[1600px] flex flex-col gap-6">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Quản lý Nhân sự (Mod)</h1>
            <p className="text-gray-500 mt-2 text-base">Giám sát hiệu suất kiểm duyệt và quản lý đội ngũ nhân viên.</p>
          </div>
          <form onSubmit={handleSearch} className="flex items-center bg-white rounded-full px-4 py-2 border border-gray-200 shadow-sm focus-within:border-[#b7001a] focus-within:ring-1 focus-within:ring-[#b7001a] w-full md:w-96 transition-all">
             <span className="material-symbols-outlined text-gray-400 mr-2">search</span>
             <input type="text" placeholder="Tìm theo tên hoặc email..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="w-full bg-transparent border-none outline-none text-sm focus:ring-0 p-0" />
          </form>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider font-bold">
                  <th className="p-4 pl-6">Kiểm duyệt viên</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Ngày tham gia</th>
                  <th className="p-4 text-right pr-6">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                   <tr><td colSpan="4" className="p-10 text-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mx-auto"></div></td></tr>
                ) : mods.length > 0 ? (
                  mods.map((mod) => (
                    <React.Fragment key={mod.id}>
                      <tr 
                        onClick={() => toggleExpand(mod.id)} 
                        className={`hover:bg-gray-50/50 transition-colors cursor-pointer ${expandedModId === mod.id ? 'bg-red-50/30' : ''}`}
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <img src={mod.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-gray-900">{mod.username}</span>
                              <span className="text-xs text-gray-500">{mod.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                           <span className="inline-flex px-3 py-1 bg-purple-100 text-purple-800 font-bold text-xs rounded-full">Moderator</span>
                        </td>
                        <td className="p-4">
                          <span className="text-sm text-gray-600 font-medium">{new Date(mod.createdAt).toLocaleDateString('vi-VN')}</span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <span className={`material-symbols-outlined text-gray-400 transition-transform ${expandedModId === mod.id ? 'rotate-180 text-[#b7001a]' : ''}`}>
                            expand_more
                          </span>
                        </td>
                      </tr>
                      
                      {/* DÒNG TRƯỢT CHI TIẾT */}
                      {expandedModId === mod.id && (
                        <tr>
                          <td colSpan="4" className="p-0 border-b-2 border-[#b7001a]">
                            <ModDetailRow modId={mod.id} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-10 text-center text-gray-500">Không tìm thấy Mod nào.</td>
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