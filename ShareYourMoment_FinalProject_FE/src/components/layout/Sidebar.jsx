import { NavLink } from 'react-router-dom';
import myLogo from '../../assets/logo.png';
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

// MỚI: Nhận props từ MainLayout
export default function Sidebar({ isNotificationOpen, onToggleNotification }) {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const navItems = [
    { icon: 'home', label: 'Home', path: '/' },
    { icon: 'explore', label: 'Explore', path: '/explore' },
    { icon: 'add_circle', label: 'Create', path: '/create' },
    { icon: 'folder', label: 'My Boards', path: '/my-boards' },
    // CHÚ Ý: Đã xóa 'Notifications' khỏi mảng này
    // { icon: 'chat', label: 'Messages', path: '/messages' },
  ];

  // ==========================================
  // 1. API: Lấy số lượng thông báo chưa đọc
  // ==========================================
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-notification-count'],
    queryFn: async () => {
      const response = await apiClient.get('/api/notifications/unread-count');
      return response.data; // Trả về 1 con số (Long)
    },
    enabled: isAuthenticated, // Chỉ gọi khi đã đăng nhập
    refetchInterval: 60000, // Backup: Cứ 1 phút tự gọi lại 1 lần lỡ web socket bị đứt
  });

  // MỚI: API Lấy danh sách lời mời (React Query sẽ tự động dùng chung cache với NotificationSidebar)
  const { data: pendingInvites } = useQuery({
    queryKey: ['pending-invites'],
    queryFn: async () => (await apiClient.get('/api/collaborators/pending')).data,
    enabled: isAuthenticated,
  });

  // MỚI: Tổng số lượng hiển thị trên chấm đỏ
  const totalUnread = (unreadCount || 0) + (pendingInvites?.length || 0);

  // ==========================================
  // 2. WEBSOCKET: Lắng nghe thông báo Real-time
  // ==========================================
  useEffect(() => {
    if (!isAuthenticated) return;

    const token = localStorage.getItem('token');
    
    // Khởi tạo STOMP Client
    const stompClient = new Client({
      // Dùng SockJS làm fallback theo đúng cấu hình BE
      webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
      connectHeaders: {
        Authorization: `Bearer ${token}` // Gửi Token lên BE qua Header lúc Handshake
      },
      // debug: (str) => console.log(str), // Bỏ comment dòng này nếu bạn muốn xem log chạy ngầm
      reconnectDelay: 5000, // Tự động kết nối lại sau 5s nếu rớt mạng
      onConnect: () => {
        // Lắng nghe ở kênh cá nhân của user này
        stompClient.subscribe('/user/queue/notifications', (message) => {
          if (message.body) {
            // Đọc nội dung thông báo gửi từ Backend
            const notif = JSON.parse(message.body);
            
            // Hiển thị Popup nổi lên màn hình
            if (notif.type === 'NEW_FOLLOWER') {
              toast(`Ai đó vừa bắt đầu theo dõi bạn!`, { icon: '🎉' });
            } else if (notif.type === 'NEW_COMMENT' || notif.type === 'REPLY_COMMENT') {
              toast(`Bạn có bình luận mới từ ${notif.sender?.username || 'một người dùng'}!`, { icon: '💬' });
            } else {
              toast.success(`Bạn có thông báo mới!`);
            }
            // Delay lệnh gọi API 500ms để chờ Backend lưu xong Database
            setTimeout(() => {
              queryClient.invalidateQueries({ queryKey: ['unread-notification-count'] });
              queryClient.invalidateQueries({ queryKey: ['notifications'] }); // Làm mới list thông báo
            }, 500);
          }
        });
      },
      onStompError: (frame) => {
        console.error('Lỗi WebSocket Broker: ' + frame.headers['message']);
      },
    });

    stompClient.activate(); // Bật kết nối

    // Dọn dẹp: Tắt kết nối khi Component bị hủy (User đăng xuất hoặc đóng tab)
    return () => {
      if (stompClient.active) {
        stompClient.deactivate();
      }
    };
  }, [isAuthenticated, queryClient]);

  return (
    <aside className="group w-[80px] hover:w-[240px] h-full bg-white border-r border-gray-200 transition-all duration-300 ease-in-out flex flex-col z-20 flex-shrink-0 overflow-hidden relative">
      <div className="h-[72px] flex items-center justify-center group-hover:justify-start group-hover:px-6 transition-all duration-300">
        <img src={myLogo} alt="Logo" className="w-10 h-10 object-contain flex-shrink-0" />
        <span className="ml-3 font-bold text-base text-[#b7001a] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">Share Your Moments</span>
      </div>
      
      <nav className="flex-1 py-4 flex flex-col gap-2 px-3">
        {navItems.map((item) => (
          <NavLink key={item.label} to={item.path} className={({ isActive }) => `flex items-center h-12 rounded-full cursor-pointer transition-colors overflow-hidden ${isActive ? 'bg-red-50 text-[#b7001a]' : 'text-gray-700 hover:bg-gray-100'}`}>
            {({ isActive }) => (
              <>
                <div className="w-14 flex items-center justify-center flex-shrink-0"><span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span></div>
                <span className={`font-semibold text-base whitespace-nowrap transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        {/* NÚT BẤM HIỆN THÔNG BÁO (Đã thêm hiệu ứng Chấm đỏ) */}
        <button
          onClick={onToggleNotification}
          className={`flex items-center h-12 w-full rounded-full cursor-pointer transition-colors overflow-hidden ${isNotificationOpen ? 'bg-red-50 text-[#b7001a]' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          <div className="w-14 flex items-center justify-center flex-shrink-0 relative">
            <span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: isNotificationOpen ? "'FILL' 1" : "'FILL' 0" }}>notifications</span>
            
            {/* CHẤM ĐỎ HIỂN THỊ SỐ LƯỢNG */}
            {totalUnread > 0 && (
              <div className="absolute top-1 right-2 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-bounce-short">
                {totalUnread > 99 ? '99+' : totalUnread}
              </div>
            )}

          </div>
          <span className={`font-semibold text-base whitespace-nowrap transition-opacity duration-300 ${isNotificationOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            Notifications
          </span>
        </button>

      </nav>

      {/* Settings at bottom */}
      <div className="p-3 mb-4">
        {/* ... Giữ nguyên nút Profile ... */}
        <NavLink to="/profile" className={({ isActive }) => `flex items-center h-12 rounded-full cursor-pointer transition-colors overflow-hidden ${isActive ? 'bg-red-50 text-[#b7001a]' : 'text-gray-700 hover:bg-gray-100'}`}>
          {({ isActive }) => (
            <>
              <div className="w-14 flex items-center justify-center flex-shrink-0"><span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>person</span></div>
              <span className={`font-semibold text-base whitespace-nowrap transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>Profile</span>
            </>
          )}
        </NavLink>
      </div>
    </aside>
  );
}