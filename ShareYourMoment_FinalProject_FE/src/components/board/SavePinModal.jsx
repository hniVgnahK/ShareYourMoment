import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';

export default function SavePinModal({ pinId, onClose }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [newBoardName, setNewBoardName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  const queryClient = useQueryClient();

  // 1. Lấy danh sách Bảng của tôi
  const { data: boards, isLoading } = useQuery({
    queryKey: ['my-boards'],
    queryFn: async () => {
      const response = await apiClient.get('/api/boards/my-boards');
      return response.data; // Trả về List<BoardResponse>
    }
  });

  // 2. API Tạo bảng nhanh
  const createBoardMutation = useMutation({
    // Gửi theo cấu trúc của BoardRequest.java
    mutationFn: (name) => apiClient.post('/api/boards', { name, description: '', isPrivate: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      setNewBoardName('');
      setIsCreating(false);
    }
  });

  // 3. API Lưu ảnh vào Bảng
  const savePinMutation = useMutation({
    // GIẢ ĐỊNH SavePinRequest có 2 trường: boardId và pinId
    mutationFn: (boardId) => apiClient.post('/api/boards/save-pin', { boardId, pinId }),
    onSuccess: () => {
      alert('Đã lưu ảnh thành công!');
      onClose();
    },
    onError: (error) => {
      alert(error.response?.data || 'Có lỗi xảy ra, hoặc ảnh này đã được lưu trong bảng rồi!');
    }
  });

  // Xử lý Lọc bảng theo tên
  const filteredBoards = boards?.filter(b => b.name.toLowerCase().includes(searchQuery.toLowerCase())) || [];

  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    createBoardMutation.mutate(newBoardName);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden flex flex-col max-h-[80vh] transform scale-100 transition-all">
        
        {/* Header */}
        <div className="p-6 pb-4 text-center relative border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-900">Lưu vào bảng</h3>
          <button 
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Ô Tìm kiếm */}
        <div className="p-4 border-b border-gray-50">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-[20px]">search</span>
            <input 
              type="text" 
              placeholder="Tìm kiếm bảng..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-100 border-none rounded-full py-3 pl-11 pr-4 text-sm focus:ring-2 focus:ring-[#b7001a]/50 transition-all"
            />
          </div>
        </div>

        {/* Danh sách Bảng */}
        <div className="flex-1 overflow-y-auto p-2 hide-scrollbar min-h-[200px]">
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
            </div>
          ) : filteredBoards.length > 0 ? (
            <div className="flex flex-col gap-1">
              {filteredBoards.map(board => (
                <div key={board.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 group transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center overflow-hidden">
                      {/* Có thể hiển thị ảnh bìa của Bảng ở đây nếu Backend hỗ trợ */}
                      <span className="material-symbols-outlined text-gray-400">space_dashboard</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 line-clamp-1">{board.name}</p>
                      {board.private && <span className="material-symbols-outlined text-[14px] text-gray-400">lock</span>}
                    </div>
                  </div>
                  <button 
                    onClick={() => savePinMutation.mutate(board.id)}
                    disabled={savePinMutation.isPending}
                    className="bg-[#b7001a] hover:bg-red-800 text-white font-bold text-xs px-4 py-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-sm disabled:opacity-50"
                  >
                    Lưu
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-gray-500 text-sm">
              Không tìm thấy bảng nào.
            </div>
          )}
        </div>

        {/* Footer: Tạo bảng mới */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          {isCreating ? (
            <form onSubmit={handleCreateBoard} className="flex gap-2 items-center">
              <input 
                type="text" 
                autoFocus
                placeholder="Nhập tên bảng..." 
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                className="flex-1 bg-white border border-gray-200 rounded-lg py-2.5 px-3 text-sm focus:ring-1 focus:ring-[#b7001a] transition-all"
              />
              <button 
                type="button" 
                onClick={() => setIsCreating(false)}
                className="p-2 text-gray-500 hover:text-gray-900 rounded-lg"
              >
                Hủy
              </button>
              <button 
                type="submit" 
                disabled={createBoardMutation.isPending || !newBoardName.trim()}
                className="bg-[#b7001a] text-white font-bold text-sm px-4 py-2.5 rounded-lg disabled:opacity-50 shadow-sm"
              >
                Tạo
              </button>
            </form>
          ) : (
            <button 
              onClick={() => setIsCreating(true)}
              className="w-full flex items-center justify-center gap-2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-sm rounded-xl transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Tạo bảng mới
            </button>
          )}
        </div>

      </div>
    </div>
  );
}