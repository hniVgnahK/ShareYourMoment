import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';
import SavePinDropdown from '../board/SavePinDropdown'; 

export default function QuickEditPinModal({ pin, onClose }) {
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const { id: boardIdParam } = useParams(); 

  const isOwner = currentUser?.id === pin.authorId;

  const [title, setTitle] = useState(pin.title || '');
  const [description, setDescription] = useState(pin.description || '');
  
  const [selectedBoardId, setSelectedBoardId] = useState(boardIdParam ? Number(boardIdParam) : '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isOwner) {
        await apiClient.put(`/api/pins/${pin.id}`, { title, description });
      }

      if (selectedBoardId && selectedBoardId !== Number(boardIdParam)) {
        await apiClient.post('/api/boards/save-pin', { boardId: selectedBoardId, pinId: pin.id });
        if (boardIdParam) {
          await apiClient.delete(`/api/boards/${boardIdParam}/pins/${pin.id}`);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['user-pins'] });
      queryClient.invalidateQueries({ queryKey: ['board-pins'] });
      queryClient.invalidateQueries({ queryKey: ['global-feed'] });
      queryClient.invalidateQueries({ queryKey: ['saved-board-ids', pin.id] });
      
      alert('Đã lưu thay đổi thành công!');
      onClose();
    } catch (error) {
      alert('Có lỗi xảy ra: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isOwner) {
      if (window.confirm("CẢNH BÁO: Bạn có chắc chắn muốn xóa vĩnh viễn bức ảnh này khỏi hệ thống không?")) {
        await apiClient.delete(`/api/pins/${pin.id}`);
        queryClient.invalidateQueries({ queryKey: ['user-pins'] });
        queryClient.invalidateQueries({ queryKey: ['board-pins'] });
        queryClient.invalidateQueries({ queryKey: ['global-feed'] });
        alert('Đã xóa vĩnh viễn bức ảnh khỏi hệ thống!');
        onClose();
      }
    } else {
      if (!boardIdParam) {
        return alert("Vui lòng vào chi tiết bảng để xóa ảnh này khỏi bảng.");
      }
      if (window.confirm("Bạn có chắc chắn muốn xóa ảnh này khỏi bảng hiện tại?")) {
        await apiClient.delete(`/api/boards/${boardIdParam}/pins/${pin.id}`);
        queryClient.invalidateQueries({ queryKey: ['board-pins'] });
        queryClient.invalidateQueries({ queryKey: ['user-pins'] });
        alert('Đã xóa ảnh khỏi bảng!');
        onClose();
      }
    }
  };

  const stopPropagation = (e) => { e.preventDefault(); e.stopPropagation(); };

  return (
    <div onClick={(e) => { stopPropagation(e); onClose(); }} className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      {/* SỬA LỖI 1: Thay thế overflow-hidden thành relative để Dropdown có thể tràn ra ngoài */}
      <div onClick={stopPropagation} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl flex flex-col relative">
        
        <header className="p-6 text-center relative border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">Chỉnh sửa Ghim</h2>
          <button onClick={onClose} className="absolute top-1/2 -translate-y-1/2 right-6 w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"><span className="material-symbols-outlined text-gray-700">close</span></button>
        </header>

        <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-1/3 flex-shrink-0">
            <div className="rounded-2xl overflow-hidden bg-gray-100 aspect-[3/4] border border-gray-200">
              <img src={pin.imageUrl} alt="preview" className="w-full h-full object-cover" />
            </div>
          </div>

          <div className="w-full md:w-2/3 flex flex-col gap-5">
            {isOwner ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-600">Tiêu đề</label>
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Thêm tiêu đề..." className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-[#b7001a] outline-none font-semibold" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-600">Mô tả</label>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Thêm mô tả chi tiết..." rows="3" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-[#b7001a] outline-none font-medium resize-none"></textarea>
                </div>
              </>
            ) : (
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 mb-2">
                <p className="text-sm text-gray-600 font-medium">Bạn đã lưu ghim này từ <span className="font-bold text-gray-900">{pin.authorName}</span>. Bạn chỉ có thể di chuyển nó sang bảng khác hoặc xóa khỏi bảng của bạn.</p>
              </div>
            )}

            <div className="flex flex-col gap-1.5 relative">
              <label className="text-xs font-bold text-gray-600">Bảng</label>
              <SavePinDropdown 
                pinId={pin.id} 
                mode="select" 
                selectedBoardId={selectedBoardId} 
                onSelectBoard={setSelectedBoardId} 
              />
            </div>
          </div>
        </div>

        {/* SỬA LỖI 2: Bổ sung rounded-b-[2rem] để bo góc lại phần đáy khi parent không còn overflow-hidden */}
        <footer className="p-6 border-t border-gray-100 flex items-center justify-between bg-gray-50/50 rounded-b-[2rem]">
          <button onClick={handleDelete} className="text-gray-500 hover:text-red-600 font-bold px-4 py-2 rounded-full hover:bg-red-50 transition-colors text-sm">
            {isOwner ? 'Xóa vĩnh viễn' : 'Xóa khỏi bảng'}
          </button>
          
          <div className="flex gap-3">
            <button onClick={onClose} className="bg-gray-200 text-gray-900 font-bold px-6 py-2.5 rounded-full hover:bg-gray-300 transition-colors">Hủy</button>
            <button onClick={handleSave} disabled={isSaving} className="bg-[#b7001a] text-white font-bold px-6 py-2.5 rounded-full hover:bg-red-800 transition-colors shadow-md disabled:opacity-50">
              {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </footer>

      </div>
    </div>
  );
}