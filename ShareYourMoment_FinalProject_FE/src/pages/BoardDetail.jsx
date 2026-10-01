import InviteCollaboratorModal from '../components/board/InviteCollaboratorModal';
import { useState } from 'react';
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import PinCard from '../components/pin/PinCard';
import EditBoardModal from '../components/board/EditBoardModal';

export default function BoardDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // MỚI: API Xóa Bảng
  const deleteMutation = useMutation({
    mutationFn: () => apiClient.delete(`/api/boards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      alert("Đã xóa bảng thành công!");
      navigate('/my-boards');
    },
    onError: (error) => alert("Lỗi xóa bảng: " + (error.response?.data?.message || "Vui lòng thử lại"))
  });

  // Lấy thông tin Header của Bảng
  const { data: board, isLoading: isBoardLoading, isError } = useQuery({
    queryKey: ['board', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/boards/${id}`);
      return response.data;
    }
  });

  // Lấy danh sách các bức ảnh nằm trong Bảng này
  const { data: pins, isLoading: isPinsLoading } = useQuery({
    queryKey: ['board-pins', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/boards/${id}/pins`);
      return response.data; // Backend trả về List<PinResponse>
    }
  });

  // Thêm hook lấy danh sách cộng tác viên
  const { data: collaborators } = useQuery({
    queryKey: ['board-collaborators', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/collaborators/board/${id}`);
      return response.data;
    },
    enabled: !!id
  });

  if (isBoardLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#fbf9f9]">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isError || !board) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#fbf9f9] gap-4">
        <h2 className="text-xl font-bold text-gray-900">Không tìm thấy bảng</h2>
        <button onClick={() => navigate(-1)} className="px-6 py-2 bg-gray-200 rounded-full font-bold">Quay lại</button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbf9f9] text-gray-900 pb-20 pt-8 relative">
      
      {/* Nút Quay Lại */}
      <div className="absolute top-6 left-4 md:left-8 z-10">
        <button onClick={() => navigate(-1)} className="w-12 h-12 flex items-center justify-center rounded-full hover:bg-gray-200 transition-colors">
          <span className="material-symbols-outlined text-[24px]">arrow_back</span>
        </button>
      </div>

      {/* HEADER: Thông tin Bảng */}
      <section className="px-4 max-w-4xl mx-auto flex flex-col items-center text-center mb-10 pt-4">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2 tracking-tight flex items-center gap-3">
          {board.name}
          {board.isPrivate && <span className="material-symbols-outlined text-gray-400 text-3xl">lock</span>}
        </h1>
        
        <p className="text-gray-500 font-semibold mb-6">{pins?.length || 0} Ghim</p>
        
        {/* CỤM AVATAR: Chủ bảng + Cộng tác viên */}
        <div className="flex flex-col items-center gap-4 mb-6">
          <div className="flex -space-x-3 justify-center items-center">
            {/* Avatar Chủ bảng */}
            <img src={board.authorAvatar || 'https://via.placeholder.com/150'} alt="Creator" title={`Chủ bảng: ${board.authorName}`} className="w-12 h-12 rounded-full object-cover border-2 border-white relative z-10 shadow-sm" />
            
            {/* Avatar Cộng tác viên (Tối đa hiển thị 3 người) */}
            {collaborators?.slice(0, 3).map((collab, index) => (
              <img key={collab.userId} src={collab.avatarUrl || 'https://via.placeholder.com/150'} title={collab.username} alt="Collab" className={`w-12 h-12 rounded-full object-cover border-2 border-white relative shadow-sm`} style={{ zIndex: 9 - index }} />
            ))}
            
            {/* Số lượng người còn lại */}
            {collaborators?.length > 3 && (
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center border-2 border-white relative z-0 shadow-sm text-xs font-bold text-gray-600">
                +{collaborators.length - 3}
              </div>
            )}
          </div>
          
          <div className="text-sm font-bold text-gray-900 bg-white py-1.5 px-4 rounded-full shadow-sm border border-gray-100">
            Bảng của {board.authorName} {collaborators?.length > 0 && `và ${collaborators.length} người khác`}
          </div>
        </div>

        {board.description && (
          <p className="text-gray-700 mb-6 max-w-2xl">{board.description}</p>
        )}

        {/* CÁC NÚT THAO TÁC */}
        <div className="flex gap-3">
          {/* MỚI: Chỉ Chủ bảng và Cộng tác viên (EDITOR) mới thấy nút Mời */}
          {(board?.currentUserRole === 'OWNER' || board?.currentUserRole === 'EDITOR') && (
            <button onClick={() => setShowInviteModal(true)} className="px-5 py-2.5 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold transition-colors flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">person_add</span> Mời
            </button>
          )}
          {/* NÚT 3 CHẤM (Chỉ hiện cho OWNER) */}
          {board.currentUserRole === 'OWNER' && (
            <div className="relative">
              <button 
                onClick={() => setShowOptionsMenu(!showOptionsMenu)} 
                className="w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">more_horiz</span>
              </button>
              
              {/* DROPDOWN MENU */}
              {showOptionsMenu && (
                <>
                  {/* Lớp phủ tàng hình để click ra ngoài đóng menu */}
                  <div className="fixed inset-0 z-40" onClick={() => setShowOptionsMenu(false)}></div>
                  <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-48 bg-white border border-gray-100 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden z-50 animate-fade-in-up">
                    <button 
                      onClick={() => { setShowOptionsMenu(false); setShowEditModal(true); }}
                      className="w-full text-left px-4 py-3 text-sm font-semibold text-gray-800 hover:bg-gray-100 transition-colors"
                    >
                      Chỉnh sửa bảng
                    </button>
                    <button 
                      onClick={() => {
                        setShowOptionsMenu(false);
                        if (window.confirm("Bạn có chắc chắn muốn xóa bảng này vĩnh viễn? Toàn bộ ảnh sẽ bị bỏ ghim.")) {
                          deleteMutation.mutate();
                        }
                      }}
                      className="w-full text-left px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Xóa bảng
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* DANH SÁCH ẢNH (Lưới Masonry) */}
      <section className="px-4 md:px-8 max-w-[1920px] mx-auto min-h-[400px]">
        {isPinsLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-t-[#b7001a] rounded-full animate-spin"></div>
          </div>
        ) : pins && pins.length > 0 ? (
          <div className="masonry-grid w-full">
            {pins.map(pin => <PinCard key={pin.id} pin={pin} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500">
            <p className="font-semibold text-lg">Chưa có ảnh nào trong bảng này.</p>
          </div>
        )}
      </section>
      {/* MODAL MỜI CỘNG TÁC VIÊN */}
      {showInviteModal && (
        <InviteCollaboratorModal boardId={id} onClose={() => setShowInviteModal(false)} />
      )}
      {/* MỚI: MODAL CHỈNH SỬA BẢNG */}
      {showEditModal && (
        <EditBoardModal board={board} onClose={() => setShowEditModal(false)} />
      )}
      {/* CẬP NHẬT: CHỈ HIỂN THỊ NÚT TẠO GHIM KHI LÀ CHỦ BẢNG (OWNER) HOẶC ĐƯỢC CẤP QUYỀN SỬA (EDITOR) */}
      {(board?.currentUserRole === 'OWNER' || board?.currentUserRole === 'EDITOR') && (
        <button 
          onClick={() => navigate(`/create?boardId=${id}`)}
          className="fixed bottom-8 right-8 md:bottom-10 md:right-10 z-[100] w-14 h-14 rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.25)] transition-all group bg-white text-gray-900 hover:bg-gray-100 hover:scale-105"
          title="Tạo ghim vào bảng này"
        >
          <span className="material-symbols-outlined text-[32px] transition-colors group-hover:text-[#b7001a]">
            add
          </span>
        </button>
      )}
    </main>
  );
}