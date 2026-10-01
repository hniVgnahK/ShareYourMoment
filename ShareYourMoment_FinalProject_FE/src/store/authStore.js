import { create } from 'zustand'

// Tạo kho chứa dữ liệu
const useAuthStore = create((set) => ({
  user: null, // Ban đầu chưa có thông tin user
  isAuthenticated: false, // Ban đầu chưa đăng nhập
  
  // Hành động: Đăng nhập thành công
  login: (userData, token) => {
    localStorage.setItem('token', token); // Lưu token vào trình duyệt
    set({ user: userData, isAuthenticated: true }); // Cập nhật State
  },
  
  // Hành động: Đăng xuất
  logout: () => {
    localStorage.removeItem('token'); // Vứt bỏ token
    set({ user: null, isAuthenticated: false }); // Xóa State
  },
}))

export default useAuthStore;