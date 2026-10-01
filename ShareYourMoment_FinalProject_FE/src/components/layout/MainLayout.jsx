import { Outlet, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Toaster } from 'react-hot-toast';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import NotificationSidebar from './NotificationSidebar';

export default function MainLayout() {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  // 1. Khai báo biến tham chiếu (ref) để trỏ vào thẻ <main> và lấy đường dẫn hiện tại
  const mainRef = useRef(null);
  const location = useLocation();

  // 2. Hàm này sẽ chạy mỗi khi bạn cuộn chuột. Nó lưu tọa độ cuộn vào bộ nhớ trình duyệt.
  const handleScroll = () => {
    if (mainRef.current) {
      sessionStorage.setItem(`scroll-${location.pathname}`, mainRef.current.scrollTop);
    }
  };

  // 3. Phục hồi vị trí cuộn mỗi khi đường dẫn thay đổi (VD: Từ trang Chi tiết quay về Trang chủ)
  useEffect(() => {
    if (mainRef.current) {
      const savedPosition = sessionStorage.getItem(`scroll-${location.pathname}`);
      if (savedPosition) {
        // Dùng một độ trễ rất nhỏ (50ms) để đảm bảo React Query đã nạp xong ảnh từ Cache vào HTML
        setTimeout(() => {
          if (mainRef.current) {
            mainRef.current.scrollTop = parseInt(savedPosition, 10);
          }
        }, 50);
      } else {
        // Nếu trang này chưa từng được cuộn, đảm bảo nó nằm ở trên cùng
        mainRef.current.scrollTop = 0; 
      }
    }
  }, [location.pathname]);
  return (
    <div className="flex h-screen w-full bg-[#fbf9f9] text-gray-900 overflow-hidden">
      {/* MỚI: Đặt Toaster ở đây để chứa các popup nổi */}
      <Toaster 
        position="bottom-right" 
        toastOptions={{ 
          duration: 4000,
          style: { borderRadius: '1rem', background: '#333', color: '#fff' }
        }} 
      />

      {/* Sidebar chính: Truyền hàm để bật tắt thông báo */}
      <Sidebar 
        isNotificationOpen={isNotificationOpen} 
        onToggleNotification={() => setIsNotificationOpen(!isNotificationOpen)} 
      />
      
      {/* CỘT THÔNG BÁO TRƯỢT NGANG */}
      <NotificationSidebar 
        isOpen={isNotificationOpen} 
        onClose={() => setIsNotificationOpen(false)} 
      />

      <div className="flex flex-col flex-1 min-w-0 transition-all duration-300">
        <Topbar />
        {/* 4. Gắn tham chiếu (ref) và sự kiện lắng nghe cuộn (onScroll) vào thẻ main */}
        <main 
          ref={mainRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto relative"
        >
          <Outlet /> 
        </main>
      </div>
    </div>
  );
}