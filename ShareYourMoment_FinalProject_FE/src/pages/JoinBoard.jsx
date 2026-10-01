import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';

export default function JoinBoard() {
  const { token } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasFetched = useRef(false); // Tránh React StrictMode gọi API 2 lần

  const joinMutation = useMutation({
    mutationFn: (t) => apiClient.post(`/api/collaborators/join/${t}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      alert("Đã tham gia bảng thành công!");
      navigate('/my-boards'); // Đưa người dùng về trang danh sách bảng
    },
    onError: (err) => {
      alert(err.response?.data?.message || "Link tham gia không hợp lệ hoặc đã hết hạn!");
      navigate('/'); // Đẩy về trang chủ nếu lỗi
    }
  });

  useEffect(() => {
    if (token && !hasFetched.current) {
      hasFetched.current = true;
      joinMutation.mutate(token);
    }
  }, [token]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#fbf9f9]">
      <div className="w-12 h-12 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin mb-4"></div>
      <p className="text-gray-900 font-bold text-lg">Đang xử lý lời mời...</p>
    </div>
  );
}