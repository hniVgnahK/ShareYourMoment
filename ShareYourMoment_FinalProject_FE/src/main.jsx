import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.jsx'

// Khởi tạo Bộ quản lý Cache
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // TẮT TÍNH NĂNG TỰ ĐỘNG GỌI LẠI: 
      // Rất quan trọng để tránh "Lạm phát lượt truy cập" như chúng ta đã bàn ở Backend
      refetchOnWindowFocus: false, 
      retry: 1, // Nếu API lỗi (VD: mất mạng chớp nhoáng), tự động thử lại 1 lần
      // MỚI: Thêm staleTime để ngăn React Query tự động tải lại ngầm khi Component mount lại
      staleTime: Infinity,
    },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
