import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom'; 
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';
import InviteCollaboratorModal from './InviteCollaboratorModal';

// MỚI: Bổ sung các props: mode, selectedBoardId, onSelectBoard để tái sử dụng
export default function SavePinDropdown({ pinId, mode = 'save', selectedBoardId, onSelectBoard }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isCreating, setIsCreating] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  
  const [internalSelectedBoard, setInternalSelectedBoard] = useState(null);
  
  const dropdownRef = useRef(null);
  const queryClient = useQueryClient();

  // Thêm 2 state này ngay dưới các state cũ
  const [wantsToInvite, setWantsToInvite] = useState(false); 
  const [newlyCreatedBoardId, setNewlyCreatedBoardId] = useState(null);

  const { data: boards, isLoading: isBoardsLoading } = useQuery({
    queryKey: ['my-boards'],
    queryFn: async () => {
      const response = await apiClient.get('/api/boards/my-boards');
      return response.data;
    }
  });

  const { data: savedBoardIds = [] } = useQuery({
    queryKey: ['saved-board-ids', pinId],
    queryFn: async () => {
      const response = await apiClient.get(`/api/boards/saved-status/${pinId}`);
      return response.data;
    },
    enabled: !!pinId, // Chỉ gọi API nếu có pinId
  });

  // Tự động chọn bảng "Hồ sơ" nếu ở mode save
  useEffect(() => {
    if (boards && boards.length > 0 && !internalSelectedBoard && mode === 'save') {
      const defaultBoard = boards.find(b => b.name === 'Hồ sơ') || boards[0];
      setInternalSelectedBoard(defaultBoard);
    }
  }, [boards, internalSelectedBoard, mode]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const createBoardMutation = useMutation({
    mutationFn: (data) => apiClient.post('/api/boards', { name: data.name, description: '', isPrivate: data.isPrivate }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      setNewBoardName('');
      setIsPrivate(false);
      setIsCreating(false);
      
      if (wantsToInvite) {
        // NẾU CÓ TÍCH CHỌN MỜI: Lưu ID bảng mới tạo lại và mở Modal Mời
        setNewlyCreatedBoardId(response.data.id);
        setWantsToInvite(false); // Reset cờ
      } else {
        // LUỒNG BÌNH THƯỜNG
        if (mode === 'select' && onSelectBoard) onSelectBoard(response.data.id);
        else setInternalSelectedBoard(response.data);
        setIsOpen(true); 
      }
    }
  });

  const savePinMutation = useMutation({
    mutationFn: (boardId) => apiClient.post('/api/boards/save-pin', { boardId, pinId }).then(() => boardId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['saved-board-ids', pinId] }); setIsOpen(false); },
    onError: (error) => alert(error.response?.data?.message || 'Có lỗi xảy ra!')
  });

  const unsavePinMutation = useMutation({
    mutationFn: (boardId) => apiClient.delete(`/api/boards/${boardId}/pins/${pinId}`).then(() => boardId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['saved-board-ids', pinId] }); setIsOpen(false); },
    onError: (error) => alert("Không thể bỏ lưu ảnh: " + (error.response?.data || "Lỗi không xác định"))
  });

  const filteredBoards = boards?.filter(b => b.name.toLowerCase().includes(searchQuery.toLowerCase())) || [];

  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    createBoardMutation.mutate({ name: newBoardName, isPrivate });
  };

  const handleToggleSave = (boardId) => {
    const isSaved = savedBoardIds.includes(boardId);
    if (isSaved) unsavePinMutation.mutate(boardId);
    else savePinMutation.mutate(boardId);
  };

  const isSelectedBoardSaved = internalSelectedBoard && savedBoardIds.includes(internalSelectedBoard.id);
  const isActionPending = savePinMutation.isPending || unsavePinMutation.isPending;

  return (
    <>
      {/* Vùng Dropdown tự do giãn theo chiều rộng container nếu ở mode select */}
      <div className={`relative inline-flex items-center ${mode === 'select' ? 'w-full' : ''}`} ref={dropdownRef}>
        
        {/* ============================================== */}
        {/* 1. NÚT TRIGGER (Phân tách giao diện theo Mode) */}
        {/* ============================================== */}
        {mode === 'select' ? (
          // Nút Trigger cho Modal Edit (Khung chọn bảng rộng)
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsOpen(!isOpen); }}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 outline-none font-semibold flex justify-between items-center bg-white cursor-pointer hover:border-gray-300 transition-colors"
          >
            <span className="truncate text-sm">
              {boards?.find(b => b.id === selectedBoardId)?.name || '-- Chọn bảng để di chuyển --'}
            </span>
            <span className="material-symbols-outlined text-gray-500">
              {isOpen ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        ) : (
          // Nút Trigger thẻ ảnh Pinterest (Pill đỏ)
          <div className="flex items-center bg-gray-100 rounded-full h-12 p-1">
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsOpen(!isOpen); }}
              className="flex items-center gap-2 px-4 h-full rounded-l-full hover:bg-gray-200 transition-colors"
            >
              <span className="text-sm font-bold text-gray-900 max-w-[120px] truncate">
                {internalSelectedBoard ? internalSelectedBoard.name : 'Chọn bảng...'}
              </span>
              <span className="material-symbols-outlined text-[18px] text-gray-600">{isOpen ? 'expand_less' : 'expand_more'}</span>
            </button>
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleToggleSave(internalSelectedBoard.id); }}
              disabled={isActionPending || !internalSelectedBoard}
              className={`h-full px-5 font-bold text-sm rounded-full transition-colors disabled:opacity-80 ${isSelectedBoardSaved ? 'bg-black text-white hover:bg-gray-800' : 'bg-[#b7001a] hover:bg-red-800 text-white'}`}
            >
              {isActionPending && (savePinMutation.variables === internalSelectedBoard?.id || unsavePinMutation.variables === internalSelectedBoard?.id) ? 'Processing...' : isSelectedBoardSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        )}

        {/* ============================================== */}
        {/* 2. MENU DROPDOWN (Dùng chung cho cả 2 Mode)    */}
        {/* ============================================== */}
        {isOpen && (
          <div className={`absolute top-full mt-2 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 overflow-hidden z-50 flex flex-col animate-fade-in-up ${mode === 'select' ? 'left-0 w-full' : 'right-0 w-72'}`}>
            <div className="p-4 text-center border-b border-gray-100">
              <h4 className="text-sm font-bold text-gray-900">Danh sách Bảng</h4>
            </div>

            {/* Khung tìm kiếm */}
            <div className="p-3">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">search</span>
                <input 
                  type="text" placeholder="Tìm kiếm bảng..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-100 border-none rounded-lg py-2.5 pl-10 pr-4 text-sm focus:ring-2 focus:ring-[#b7001a]/50 outline-none"
                />
              </div>
            </div>

            {/* Danh sách các bảng (Tối đa 4 item ~ max-h-64, sau đó tự có thanh cuộn) */}
            <div className="flex-1 overflow-y-auto max-h-64 p-2 hide-scrollbar">
              <p className="text-xs font-semibold text-gray-500 mb-2 px-2">Tất cả các bảng</p>
              {isBoardsLoading ? (
                 <div className="flex justify-center p-4"><div className="w-6 h-6 border-2 border-t-[#b7001a] rounded-full animate-spin"></div></div>
              ) : filteredBoards.length > 0 ? (
                filteredBoards.map(board => {
                  const isSaved = savedBoardIds.includes(board.id);
                  const isViewer = board.currentUserRole === 'VIEWER'; // MỚI
                  
                  return (
                    <button 
                      type="button"
                      key={board.id}
                      disabled={isViewer} // MỚI: Chặn click toàn bộ nút
                      onClick={(e) => { 
                        e.preventDefault(); e.stopPropagation(); 
                        if (mode === 'select' && onSelectBoard) {
                          onSelectBoard(board.id);
                        } else {
                          setInternalSelectedBoard(board);
                        }
                        setIsOpen(false); 
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-lg text-left group transition-colors ${isViewer ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'hover:bg-gray-100 cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-10 h-10 rounded-md bg-gray-200 flex items-center justify-center flex-shrink-0">
                           <span className="material-symbols-outlined text-gray-400">space_dashboard</span>
                        </div>
                        <div className="flex items-center gap-1 overflow-hidden">
                           <span className="text-sm font-bold text-gray-900 truncate">{board.name}</span>
                           {/* MỚI: Hiển thị icon Cấm */}
                           {isViewer ? (
                             <span className="material-symbols-outlined text-[14px] text-red-500" title="Bạn chỉ có quyền xem">visibility_off</span>
                           ) : board.private ? (
                             <span className="material-symbols-outlined text-[14px] text-gray-400 flex-shrink-0">lock</span>
                           ) : null}
                        </div>
                      </div>
                      
                      {mode === 'save' && !isViewer && (
                        <div 
                          onClick={(e) => { e.stopPropagation(); handleToggleSave(board.id); }}
                          className={`text-xs font-bold px-4 py-2 rounded-full transition-all flex-shrink-0 ml-2 ${isSaved ? 'bg-black text-white hover:bg-gray-800' : 'bg-[#b7001a] text-white opacity-0 group-hover:opacity-100'}`}
                        >
                          {isSaved ? 'Saved' : 'Save'}
                        </div>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-gray-500 text-center py-4">Không tìm thấy bảng.</p>
              )}
            </div>

            {/* Nút Tạo bảng */}
            <div className="p-3 border-t border-gray-100 bg-gray-50/50">
              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsCreating(true); setIsOpen(false); }} className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="w-10 h-10 rounded-md bg-gray-200 flex items-center justify-center flex-shrink-0"><span className="material-symbols-outlined text-gray-600">add</span></div>
                <span className="text-sm font-bold text-gray-900">Tạo bảng</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PORTAL MODAL TẠO BẢNG (Giữ nguyên như cũ) */}
      {isCreating && createPortal(
        <div onClick={(e) => e.stopPropagation()} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col transform scale-100 transition-all">
            <div className="p-6 pb-4 text-center relative flex-shrink-0 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 tracking-tight">Tạo bảng</h3>
              <button type="button" onClick={() => setIsCreating(false)} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateBoard} className="p-6 flex flex-col gap-6 overflow-y-auto hide-scrollbar">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2 ml-1">Tên bảng</label>
                <input type="text" autoFocus placeholder="Ví dụ: Thứ cần mua, Động vật..." value={newBoardName} onChange={(e) => setNewBoardName(e.target.value)} className="w-full bg-white border-2 border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-0 transition-colors" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div><p className="text-sm font-bold text-gray-900">Đặt bảng này là bí mật</p><p className="text-xs text-gray-500 mt-0.5">Chỉ bạn và các cộng tác viên mới thấy bảng này.</p></div>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" className="sr-only peer" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b7001a]"></div>
                </label>
              </div>
              <div className="flex items-center justify-between gap-4 py-4 border-t border-gray-100">
                <div>
                  <p className="text-sm font-bold text-gray-900">Bảng nhóm</p>
                  <p className="text-xs text-gray-500 mt-0.5">Mời người khác cộng tác trên bảng này.</p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setWantsToInvite(!wantsToInvite)} 
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${wantsToInvite ? 'bg-red-50 text-[#b7001a]' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                >
                  <span className="material-symbols-outlined text-[20px]">person_add</span>
                </button>
              </div>
              <div className="mt-auto pt-4 border-t border-gray-100 flex-shrink-0">
                <button type="submit" disabled={createBoardMutation.isPending || !newBoardName.trim()} className="w-full bg-[#b7001a] hover:bg-red-800 text-white font-bold text-base py-3.5 rounded-full transition-colors shadow-md disabled:opacity-50">
                  {createBoardMutation.isPending ? 'Đang tạo...' : 'Tạo'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
      {/* ========================================================= */}
      {/* MODAL MỜI CỘNG TÁC VIÊN (Bật lên sau khi tạo bảng xong)   */}
      {/* ========================================================= */}
      {newlyCreatedBoardId && createPortal(
        <InviteCollaboratorModal 
          boardId={newlyCreatedBoardId} 
          onClose={() => {
            // Khi đóng Modal Mời, tiếp tục luồng chọn bảng bị dang dở
            const newBoard = boards?.find(b => b.id === newlyCreatedBoardId) || { id: newlyCreatedBoardId, name: newBoardName };
            setNewlyCreatedBoardId(null);
            
            if (mode === 'select' && onSelectBoard) {
              onSelectBoard(newlyCreatedBoardId);
            } else {
              setInternalSelectedBoard(newBoard);
            }
            setIsOpen(true);
          }} 
        />,
        document.body
      )}
    </>
  );
}