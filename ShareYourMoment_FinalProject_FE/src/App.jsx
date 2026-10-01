import { RouterProvider } from 'react-router-dom';
import router from './routes';
import { useEffect, useState } from 'react';
import useAuthStore from './store/authStore';
import apiClient from './services/apiClient';

function App() {
  const { login, logout } = useAuthStore();
  
  // Trạng thái cờ để chặn render giao diện cho đến khi xác thực xong
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('token');
      
      if (token) {
        try {
          // Mang token đi gọi API để lấy thông tin User mới nhất
          const response = await apiClient.get('/api/users/me');
          
          // Nạp lại thông tin vào kho Zustand
          login(response.data, token);
        } catch (error) {
          console.error("Token không hợp lệ hoặc đã hết hạn", error);
          logout(); // Ép đăng xuất, xóa token hỏng
        }
      } else {
        // Không có token -> Chưa đăng nhập
        logout(); 
      }
      
      // Hoàn tất quá trình kiểm tra -> Mở khóa cho phép render
      setIsInitializing(false);
    };

    initializeAuth();
  }, [login, logout]);

  // ==========================================
  // 2. MỚI: Hook Ghi nhận lượt truy cập (Tracking)
  // ==========================================
  useEffect(() => {
    // Gọi API bằng phương thức POST theo đúng Backend quy định
    // Dùng .catch() để lỗi (nếu có) bị nuốt đi một cách êm ái, không ảnh hưởng UI
    apiClient.post('/api/tracking/visit')
      .catch(error => console.warn("Không thể ghi nhận lượt truy cập:", error));
  }, []); // Mảng phụ thuộc rỗng [] đảm bảo API này CHỈ CHẠY 1 LẦN khi user mới mở web

  // Trong lúc chờ API trả lời, hiển thị một màn hình Loading toàn cục
  if (isInitializing) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#fbf9f9]">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
      </div>
    );
  }
  
  // Trả về Bộ phân luồng giao diện theo URL
  return <RouterProvider router={router} />;
}

export default App;