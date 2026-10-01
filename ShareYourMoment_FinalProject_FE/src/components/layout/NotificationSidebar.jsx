import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';

// Hàm phụ trợ: Tính khoảng thời gian (Ví dụ: "5 phút trước")
const timeAgo = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
};

// Hàm phụ trợ: Dịch loại thông báo ra tiếng Việt và chọn Icon
const getNotificationDetails = (type) => {
  switch (type) {
    case 'NEW_FOLLOWER': return { text: 'đã bắt đầu theo dõi bạn.', icon: 'person_add', color: 'text-blue-500' };
    case 'NEW_COMMENT': return { text: 'đã bình luận về ghim của bạn.', icon: 'comment', color: 'text-green-500' };
    case 'REPLY_COMMENT': return { text: 'đã trả lời bình luận của bạn.', icon: 'forum', color: 'text-purple-500' };
    case 'UPVOTE_MILESTONE': return { text: 'Ghim của bạn đang nhận được nhiều lượt yêu thích!', icon: 'favorite', color: 'text-[#b7001a]' };
    case 'REPORT_APPROVED': return { text: 'Báo cáo của bạn đã được duyệt và xử lý.', icon: 'gavel', color: 'text-green-600' };
    case 'SYSTEM_WARNING': return { text: 'Cảnh báo từ hệ thống về tài khoản của bạn.', icon: 'warning', color: 'text-yellow-600' };
    // BỔ SUNG DÒNG BÊN DƯỚI DÀNH CHO BROADCAST
    case 'SYSTEM_BROADCAST': return { text: 'Thông báo từ Hệ thống:', icon: 'campaign', color: 'text-blue-600' };
    default: return { text: 'đã gửi một thông báo mới.', icon: 'notifications', color: 'text-gray-500' };
  }
};

export default function NotificationSidebar({ isOpen, onClose }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // ==========================================
  // 1. API: LỜI MỜI CỘNG TÁC (Giữ nguyên của bạn)
  // ==========================================
  const { data: pendingInvites } = useQuery({
    queryKey: ['pending-invites'],
    queryFn: async () => (await apiClient.get('/api/collaborators/pending')).data,
    enabled: isOpen,
  });

  const respondMutation = useMutation({
    mutationFn: ({ boardId, accept }) => apiClient.put(`/api/collaborators/respond/${boardId}?accept=${accept}`),
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pending-invites'] });
      queryClient.invalidateQueries({ queryKey: ['my-boards'] }); 
      alert(variables.accept ? "Đã tham gia bảng!" : "Đã từ chối lời mời");
    },
  });

  // ==========================================
  // 2. API: DANH SÁCH THÔNG BÁO CHUNG (Phân trang)
  // ==========================================
  const { 
    data: notifData, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage 
  } = useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: async ({ pageParam = 0 }) => {
      const response = await apiClient.get(`/api/notifications?page=${pageParam}&size=15`);
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.isLast ? undefined : lastPage.pageNumber + 1,
    enabled: isOpen,
  });

  const notifications = notifData?.pages.flatMap(page => page.content) || [];

  // ==========================================
  // 3. API: ĐÁNH DẤU ĐÃ ĐỌC
  // ==========================================
  const markReadMutation = useMutation({
    mutationFn: () => apiClient.put('/api/notifications/mark-read'),
    // 1. Chạy trước UI
    onMutate: () => {
      // Lưu lại con số hiện tại (ví dụ: 17) trước khi ép về 0
      const previousCount = queryClient.getQueryData(['unread-notification-count']);
      
      // Ép UI về 0
      queryClient.setQueryData(['unread-notification-count'], 0);
      
      // Truyền con số cũ này xuống cho các bước sau
      return { previousCount }; 
    },
    // 2. NẾU BACKEND LỖI -> Khôi phục lại con số cũ
    onError: (err, variables, context) => {
      queryClient.setQueryData(['unread-notification-count'], context.previousCount);
      console.error("Lỗi đánh dấu đã đọc:", err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notification-count'] }); // Clear chấm đỏ
    }
  });

  // ==========================================
  // 4. XỬ LÝ SỰ KIỆN CLICK VÀO THÔNG BÁO
  // ==========================================
  const handleNotificationClick = (notif) => {
    // Nếu chưa đọc thì khi click vào, tiện thể clear luôn chấm đỏ (Dù BE chưa có API đọc từng cái, ta cứ trigger Đọc tất cả cho tiện UX)
    if (!notif.read) markReadMutation.mutate();
    
    // Điều hướng dựa vào loại thông báo
    if (notif.type === 'NEW_FOLLOWER') {
      navigate(`/profile/${notif.referenceId}`);
    } else if (['NEW_COMMENT', 'REPLY_COMMENT', 'UPVOTE_MILESTONE'].includes(notif.type)) {
      navigate(`/pin/${notif.referenceId}`);
    }
    onClose(); // Đóng thanh Sidebar sau khi click
  };

  return (
    <div className={`h-full bg-white border-r border-gray-200 shadow-[10px_0_30px_rgba(0,0,0,0.05)] transition-all duration-300 ease-in-out overflow-hidden flex flex-col z-10 flex-shrink-0 ${isOpen ? 'w-[360px]' : 'w-0'}`}>
      {/* Thẻ div cố định chiều rộng để nội dung bên trong không bị ép méo khi đóng/mở */}
      <div className="w-[360px] flex flex-col h-full relative">
          {/* HEADER */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0 bg-white/80 backdrop-blur-md sticky top-0 z-20">
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">Thông báo</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => markReadMutation.mutate()} disabled={markReadMutation.isPending || notifications.length === 0} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-gray-500 transition-colors" title="Đánh dấu đã đọc tất cả">
              <span className="material-symbols-outlined text-[20px]">done_all</span>
            </button>
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 text-gray-500 transition-colors">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto hide-scrollbar">
        
          {/* PHẦN 1: LỜI MỜI CỘNG TÁC */}
          {pendingInvites && pendingInvites.length > 0 && (
            <div className="p-3 border-b border-gray-100 bg-red-50/30">
              <h3 className="px-2 text-xs font-bold text-[#b7001a] mb-2 uppercase tracking-wider">Lời mời đang chờ</h3>
              <div className="flex flex-col gap-2">
                {pendingInvites.map(invite => (
                  <div key={invite.boardId} className="bg-white p-3 rounded-2xl shadow-sm border border-red-100">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        <span className="material-symbols-outlined text-gray-400">group</span>
                      </div>
                      <div>
                        <p className="text-sm text-gray-800 leading-snug">
                          <span className="font-bold">{invite.inviterName}</span> đã mời bạn tham gia bảng <span className="font-bold">"{invite.boardName}"</span>
                        </p>
                        <p className="text-xs text-[#b7001a] font-semibold mt-1">Quyền: {invite.role === 'EDITOR' ? 'Chỉnh sửa' : 'Chỉ xem'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => respondMutation.mutate({ boardId: invite.boardId, accept: false })} disabled={respondMutation.isPending} className="flex-1 py-2 bg-gray-100 text-gray-700 font-bold text-xs rounded-full hover:bg-gray-200 transition-colors">
                        Từ chối
                      </button>
                      <button onClick={() => respondMutation.mutate({ boardId: invite.boardId, accept: true })} disabled={respondMutation.isPending} className="flex-1 py-2 bg-[#b7001a] text-white font-bold text-xs rounded-full hover:bg-red-800 transition-colors">
                        Chấp nhận
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PHẦN 2: THÔNG BÁO CHUNG */}
          <div className="p-2">
            {notifications.length > 0 ? (
              <div className="flex flex-col">
                {notifications.map((notif) => {
                  const details = getNotificationDetails(notif.type);
                  return (
                    <div 
                      key={notif.id} 
                      onClick={() => handleNotificationClick(notif)}
                      className={`flex items-start gap-3 p-3 rounded-2xl cursor-pointer transition-colors ${notif.read ? 'hover:bg-gray-50 opacity-70' : 'bg-blue-50/50 hover:bg-blue-50'}`}
                    >
                      {/* Avatar người gửi hoặc Icon hệ thống */}
                      <div className="relative flex-shrink-0 mt-1">
                        {notif.sender?.avatarUrl ? (
                          <img src={notif.sender.avatarUrl} alt="Avatar" className="w-12 h-12 rounded-full object-cover border border-gray-200" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className={`material-symbols-outlined ${details.color}`}>{details.icon}</span>
                          </div>
                        )}
                      
                        {/* Icon nhỏ chú thích góc dưới (Chỉ hiện nếu là thông báo từ User) */}
                        {notif.sender && (
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
                            <span className={`material-symbols-outlined text-[12px] ${details.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                              {details.icon}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* 1. In đoạn tiêu đề tĩnh */}
                        <p className="text-sm text-gray-900 leading-snug">
                          {notif.sender && <span className="font-bold mr-1">{notif.sender.username}</span>}
                          {details.text}
                        </p>
                        
                        {/* 2. MỚI: In trường "message" nếu Backend có trả về (Dùng cho Broadcast hoặc Ghi chú) */}
                        {notif.message && (
                          <div className="mt-1 p-2 bg-gray-100/80 rounded border-l-2 border-blue-400 text-xs text-gray-700 italic leading-relaxed whitespace-pre-wrap">
                            "{notif.message}"
                          </div>
                        )}
                        
                        {/* 3. In thời gian */}
                        <span className="text-[11px] font-semibold text-gray-500 mt-1 block">{timeAgo(notif.createdAt)}</span>
                      </div>

                      {/* Dấu chấm xanh biểu thị chưa đọc */}
                      {!notif.read && (
                        <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-2"></div>
                      )}
                    </div>
                  );
                })}
              
                {/* Nút tải thêm */}
                {hasNextPage && (
                  <button 
                    onClick={() => fetchNextPage()} 
                    disabled={isFetchingNextPage}
                    className="mt-2 w-full py-3 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    {isFetchingNextPage ? 'Đang tải...' : 'Xem thêm'}
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-20 px-4">
                <span className="material-symbols-outlined text-[48px] text-gray-200 mb-3 block">notifications_off</span>
                <p className="text-gray-500 text-sm font-semibold">Chưa có thông báo nào.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}