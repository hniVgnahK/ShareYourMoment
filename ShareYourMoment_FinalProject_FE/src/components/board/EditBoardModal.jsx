import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';

export default function EditBoardModal({ board, onClose }) {
  const queryClient = useQueryClient();

  // Khởi tạo state với dữ liệu hiện tại của bảng
  const [name, setName] = useState(board.name || '');
  const [description, setDescription] = useState(board.description || '');
  const [isPrivate, setIsPrivate] = useState(board.isPrivate || false);

  const editMutation = useMutation({
    mutationFn: (data) => apiClient.put(`/api/boards/${board.id}`, data),
    onSuccess: () => {
      // Làm mới dữ liệu ở cả trang Chi tiết bảng và trang Danh sách bảng
      queryClient.invalidateQueries({ queryKey: ['board', board.id.toString()] });
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      alert('Đã cập nhật bảng thành công!');
      onClose();
    },
    onError: (error) => {
      alert("Lỗi cập nhật: " + (error.response?.data?.message || "Vui lòng thử lại"));
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    editMutation.mutate({ name, description, isPrivate });
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col transform scale-100 transition-all">
        
        <div className="p-6 pb-4 text-center relative flex-shrink-0 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900 tracking-tight">Chỉnh sửa bảng</h3>
          <button type="button" onClick={onClose} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-6 overflow-y-auto hide-scrollbar">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 ml-1">Tên bảng</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="w-full bg-white border-2 border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-0 transition-colors" 
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2 ml-1">Mô tả</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              rows="3"
              placeholder="Thêm mô tả cho bảng của bạn..."
              className="w-full bg-white border-2 border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-0 transition-colors resize-none" 
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-gray-900">Đặt bảng này là bí mật</p>
              <p className="text-xs text-gray-500 mt-0.5">Chỉ bạn và các cộng tác viên mới thấy bảng này.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input type="checkbox" className="sr-only peer" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b7001a]"></div>
            </label>
          </div>

          <div className="mt-auto pt-4 border-t border-gray-100 flex-shrink-0 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={editMutation.isPending || !name.trim()} className="px-5 py-3 rounded-full bg-[#b7001a] hover:bg-red-800 text-sm font-bold text-white transition-colors disabled:opacity-50">
              {editMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}