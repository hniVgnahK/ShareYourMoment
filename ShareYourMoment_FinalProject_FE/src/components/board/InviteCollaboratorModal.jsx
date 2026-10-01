import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function InviteCollaboratorModal({ boardId, onClose }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();

  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [copied, setCopied] = useState(false);

  // MỚI: State lưu danh sách ID của những người dùng vừa được mời trong phiên này
  const [invitedUserIds, setInvitedUserIds] = useState([]);

  // Debounce search keyword (Tránh gọi API liên tục khi gõ)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 500);
    return () => clearTimeout(timer);
  }, [keyword]);

  // 1. API Lấy thông tin bảng (Để lấy Invite Token và kiểm tra quyền)
  const { data: board } = useQuery({
    queryKey: ['board', boardId],
    queryFn: async () => (await apiClient.get(`/api/boards/${boardId}`)).data,
    enabled: !!boardId
  });

  // 2. API Lấy danh sách cộng tác viên hiện tại
  const { data: collaborators } = useQuery({
    queryKey: ['board-collaborators', boardId],
    queryFn: async () => (await apiClient.get(`/api/collaborators/board/${boardId}`)).data,
    enabled: !!boardId
  });

  // 3. API Tìm kiếm người dùng (Chỉ gọi khi có từ khóa)
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['user-search', debouncedKeyword],
    queryFn: async () => (await apiClient.get(`/api/users/search?q=${debouncedKeyword}`)).data,
    enabled: debouncedKeyword.trim().length > 0
  });

  // 4. Các API Thao tác
  const inviteMutation = useMutation({
    mutationFn: (userId) => apiClient.post('/api/collaborators/invite', { boardId, userId, role: 'VIEWER' }),
    // SỬA: Lấy userId từ variables và cập nhật state
    onSuccess: (_, userId) => { 
      setInvitedUserIds(prev => [...prev, userId]); // Thêm user này vào danh sách "Đã mời"
      // alert('Đã gửi lời mời thành công!'); // Bạn có thể xóa/comment dòng alert này đi nếu không muốn thông báo nhảy lên phiền phức
    },
    onError: (err) => alert(err.response?.data?.message || 'Có lỗi xảy ra!')
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => apiClient.put(`/api/collaborators/role/${boardId}/${userId}`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['board-collaborators', boardId] });
      alert('Đã cập nhật quyền!');
    }
  });

  const removeMutation = useMutation({
    mutationFn: (userId) => apiClient.delete(`/api/collaborators/${boardId}/${userId}`),
    onSuccess: (_, deletedUserId) => {
      queryClient.invalidateQueries({ queryKey: ['board-collaborators', boardId] });
      // MỚI: Kiểm tra nếu người bị xóa (hoặc rời bảng) chính là bản thân mình
      if (deletedUserId === currentUser?.id) {
        onClose(); // Đóng modal
        navigate('/my-boards'); // Đá ra trang danh sách bảng
      }
    }
  });

  // Xử lý Copy Link
  const handleCopyLink = () => {
    if (board?.inviteToken) {
      const link = `${window.location.origin}/join/${board.inviteToken}`;
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const isOwner = board?.authorName === currentUser?.username; // Kiểm tra xem người đang mở có phải chủ bảng không

  return (
    <div onClick={onClose} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col">
        
        {/* HEADER */}
        <div className="p-6 pb-4 text-center relative border-b border-gray-100 flex-shrink-0">
          <h3 className="text-xl font-bold text-gray-900">Mời cộng tác viên</h3>
          <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 hide-scrollbar">
          
          {/* THANH TÌM KIẾM */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
            <input 
              type="text" placeholder="Tìm kiếm theo tên người dùng..." value={keyword} onChange={(e) => setKeyword(e.target.value)}
              className="w-full bg-gray-100 border-none rounded-full py-3.5 pl-12 pr-4 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#b7001a]/50"
            />
          </div>

          {/* HIỂN THỊ KẾT QUẢ TÌM KIẾM (Nếu đang gõ) */}
          {keyword.trim().length > 0 ? (
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Kết quả tìm kiếm</h4>
              {isSearching ? (
                 <div className="flex justify-center p-4"><div className="w-6 h-6 border-2 border-t-[#b7001a] rounded-full animate-spin"></div></div>
              ) : searchResults && searchResults.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {searchResults.map(user => {
                    if (user.id === currentUser?.id) return null; // Ẩn chính mình
                    
                    const isAlreadyIn = collaborators?.some(c => c.userId === user.id);
                    // MỚI: Kiểm tra xem user này đã được bấm mời chưa
                    const isJustInvited = invitedUserIds.includes(user.id); 
                    // MỚI: Kiểm tra xem có đang gửi API đúng cho user này không (để hiện chữ Đang gửi)
                    const isInvitingThisUser = inviteMutation.isPending && inviteMutation.variables === user.id;

                    return (
                      <div key={user.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-gray-50">
                        <div className="flex items-center gap-3">
                          <img src={user.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover" />
                          <span className="text-sm font-bold text-gray-900">{user.username}</span>
                        </div>
                        
                        {/* SỬA: Logic thay đổi Nút Mời */}
                        <button 
                          onClick={() => inviteMutation.mutate(user.id)}
                          disabled={isAlreadyIn || isJustInvited || isInvitingThisUser}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                            (isAlreadyIn || isJustInvited) 
                              ? 'bg-gray-100 text-gray-500 cursor-not-allowed' 
                              : 'bg-[#b7001a] hover:bg-red-800 text-white'
                          }`}
                        >
                          {isAlreadyIn ? 'Đã tham gia' : isJustInvited ? 'Đã mời' : isInvitingThisUser ? 'Đang gửi...' : 'Mời'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">Không tìm thấy người dùng nào.</p>
              )}
            </div>
          ) : (
            /* HIỂN THỊ MẶC ĐỊNH (Link mời + Danh sách hiện tại) */
            <>
              {/* SAO CHÉP LIÊN KẾT */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
                    <span className="material-symbols-outlined text-gray-600">link</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Sao chép liên kết</p>
                    <p className="text-xs text-gray-500">Mời bất kỳ ai có liên kết này</p>
                  </div>
                </div>
                <button onClick={handleCopyLink} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-900 text-xs font-bold rounded-full transition-colors">
                  {copied ? 'Đã chép!' : 'Sao chép'}
                </button>
              </div>

              {/* DANH SÁCH CỘNG TÁC VIÊN HIỆN TẠI */}
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Thành viên trong bảng</h4>
                <div className="flex flex-col gap-3">
                  
                  {/* Chủ bảng */}
                  <div className="flex items-center justify-between p-2">
                    <div className="flex items-center gap-3">
                      <img src={board?.authorAvatar || 'https://via.placeholder.com/150'} alt="owner" className="w-10 h-10 rounded-full object-cover" />
                      <div>
                        <p className="text-sm font-bold text-gray-900">{board?.authorName}</p>
                        <p className="text-xs text-gray-500">Chủ sở hữu</p>
                      </div>
                    </div>
                  </div>

                  {/* Các cộng tác viên khác */}
                  {collaborators?.map(collab => {
                    const isSelf = collab.userId === currentUser?.id; // Kiểm tra xem người này có phải là tài khoản đang đăng nhập không

                    return (
                      <div key={collab.userId} className="flex items-center justify-between p-2">
                        <div className="flex items-center gap-3">
                          <img src={collab.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover" />
                          <span className="text-sm font-bold text-gray-900">{collab.username}</span>
                        </div>
                        
                        {isOwner ? (
                          // NẾU LÀ CHỦ BẢNG: Luôn hiện Dropdown đổi quyền và Nút xóa
                          <div className="flex items-center gap-2">
                            <select 
                              value={collab.role}
                              onChange={(e) => updateRoleMutation.mutate({ userId: collab.userId, role: e.target.value })}
                              className="bg-gray-100 border-none text-xs font-semibold rounded-lg px-2 py-1.5 focus:ring-0 cursor-pointer outline-none"
                            >
                              <option value="VIEWER">Chỉ xem</option>
                              <option value="EDITOR">Chỉnh sửa</option>
                            </select>
                            <button onClick={() => { if(window.confirm("Xóa người này khỏi bảng?")) removeMutation.mutate(collab.userId) }} className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                              <span className="material-symbols-outlined text-[18px]">person_remove</span>
                            </button>
                          </div>
                        ) : isSelf ? (
                          // NẾU LÀ CỘNG TÁC VIÊN (Chính mình): Hiện Quyền và Nút Tự rời bảng
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 font-semibold mr-2">{collab.role === 'EDITOR' ? 'Chỉnh sửa' : 'Chỉ xem'}</span>
                            <button 
                              onClick={() => { if(window.confirm("Bạn có chắc chắn muốn rời khỏi bảng này?")) removeMutation.mutate(collab.userId) }} 
                              className="text-red-500 hover:text-red-700 bg-red-50 px-3 py-1.5 rounded-full transition-colors text-xs font-bold flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[14px]">logout</span> Rời bảng
                            </button>
                          </div>
                        ) : (
                          // NẾU LÀ CỘNG TÁC VIÊN NHÌN NGƯỜI KHÁC: Chỉ thấy quyền
                          <span className="text-xs text-gray-500 font-semibold">{collab.role === 'EDITOR' ? 'Chỉnh sửa' : 'Chỉ xem'}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}