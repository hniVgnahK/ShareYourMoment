import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom'; // MỚI: Import để render Modal ra toàn màn hình
import apiClient from '../services/apiClient';
import PinCard from '../components/pin/PinCard';
import useAuthStore from '../store/authStore';
import CommentSection from '../components/comment/CommentSection';
import SavePinModal from '../components/board/SavePinModal';
import SavePinDropdown from '../components/board/SavePinDropdown';
import ReportModal from '../components/common/ReportModal';
import PunishModal from '../components/common/PunishModal';

export default function PinDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // BỔ SUNG: Lấy thêm đối tượng user hiện tại để kiểm tra quyền
  const { isAuthenticated, user: currentUser } = useAuthStore();
  
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);

  // MỚI: State cho Menu 3 chấm và Modal Báo cáo
  const [showPinMenu, setShowPinMenu] = useState(false);
  const [reportConfig, setReportConfig] = useState(null); // Lưu thông tin { type, id }

  // MỚI: State điều khiển Phóng to ảnh (Zoom)
  const [showZoomModal, setShowZoomModal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const [punishConfig, setPunishConfig] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  const { data: pin, isLoading: isPinLoading, isError } = useQuery({
    queryKey: ['pin', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/pins/${id}`);
      return response.data;
    },
  });

  const { data: recommendations, isLoading: isRecLoading } = useQuery({
    queryKey: ['pin-recommendations', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/pins/${id}/recommendations`);
      return response.data;
    },
    enabled: !!id,
  });

  const { data: voteStatus } = useQuery({
    queryKey: ['pin-vote-status', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/votes/pin/${id}`);
      return response.data;
    },
    enabled: !!id && isAuthenticated,
  });

  const voteMutation = useMutation({
    mutationFn: (voteType) => apiClient.post('/api/votes', { pinId: id, voteType }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-vote-status', id] });
    }
  });

  // Kiểm tra quyền (Chỉ MOD hoặc ADMIN mới thấy nút)
  const isModOrAdmin = currentUser?.role === 'MOD' || currentUser?.role === 'ADMIN';

  // ==========================================
  // API KIỂM TRA TRẠNG THÁI FOLLOW
  // ==========================================
  const { data: isFollowing } = useQuery({
    queryKey: ['follow-status', pin?.authorId],
    queryFn: async () => {
      const response = await apiClient.get(`/api/users/${pin.authorId}/check-follow`);
      return response.data;
    },
    enabled: !!pin?.authorId && isAuthenticated, // Chỉ gọi khi đã đăng nhập và có authorId
  });

  // ==========================================
  // MỚI: API GỌI LỆNH TOGGLE FOLLOW
  // ==========================================
  const followMutation = useMutation({
    mutationFn: () => apiClient.post(`/api/users/${pin.authorId}/follow`),
    onSuccess: async () => { // Thêm chữ async
      // Thêm chữ await và rút gọn mảng queryKey
      await queryClient.invalidateQueries({ queryKey: ['follow-status'] });
    }
  });

  const handleFollowClick = () => {
    if (!isAuthenticated) return setShowLoginModal(true);
    followMutation.mutate();
  };

  const { data: comments } = useQuery({
    queryKey: ['pin-comments', id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/comments/pin/${id}`);
      return response.data;
    },
    enabled: !!id,
  });

  const handleVote = (type) => {
    if (!isAuthenticated) return setShowLoginModal(true);
    voteMutation.mutate(type);
  };

  const handleCommentClick = () => {
    if (!isAuthenticated) setShowLoginModal(true);
  };

  const voteScore = (voteStatus?.totalUpVotes || 0) - (voteStatus?.totalDownVotes || 0);
  const isUpvoted = voteStatus?.currentUserVoteType === 'UP';
  const isDownvoted = voteStatus?.currentUserVoteType === 'DOWN';

  const countTotalComments = (commentList) => {
    if (!commentList) return 0;
    return commentList.reduce((total, comment) => total + 1 + countTotalComments(comment.replies), 0);
  };
  const totalCommentsCount = countTotalComments(comments);

  const [rootCommentContent, setRootCommentContent] = useState('');
  
  const rootCommentMutation = useMutation({
    mutationFn: (content) => apiClient.post('/api/comments', { pinId: id, content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-comments', id] });
      setRootCommentContent(''); 
    }
  });

  const handleRootCommentSubmit = (e) => {
    e.preventDefault();
    if (!isAuthenticated) return setShowLoginModal(true);
    if (!rootCommentContent.trim()) return;
    rootCommentMutation.mutate(rootCommentContent);
  };

  // MỚI: Các hàm xử lý Zoom ảnh
  const handleZoomIn = (e) => {
    e.stopPropagation();
    setZoomLevel(prev => Math.min(prev + 0.5, 3)); // Zoom tối đa 3x
  };

  const handleZoomOut = (e) => {
    e.stopPropagation();
    setZoomLevel(prev => Math.max(prev - 0.5, 0.5)); // Thu nhỏ tối đa 0.5x
  };

  const closeZoomModal = () => {
    setShowZoomModal(false);
    setTimeout(() => setZoomLevel(1), 300); // Reset zoom sau khi animation đóng kết thúc
  };

  // MỚI: Hàm xử lý tải hình ảnh xuống
  const handleDownloadImage = async () => {
    try {
      // Gọi fetch để lấy dữ liệu ảnh dưới dạng Blob (dữ liệu thô)
      const response = await fetch(pin.imageUrl);
      const blob = await response.blob();
      
      // Tạo một URL tạm thời trên trình duyệt chứa dữ liệu ảnh
      const url = window.URL.createObjectURL(blob);
      
      // Tạo một thẻ <a> ẩn, gán link và giả lập thao tác click để tải về
      const link = document.createElement('a');
      link.href = url;
      // Đặt tên file tải về (dùng tiêu đề ảnh hoặc tên mặc định)
      const fileName = pin.title ? `${pin.title.replace(/\s+/g, '_')}.jpg` : `share-moments-${pin.id}.jpg`;
      link.download = fileName;
      
      document.body.appendChild(link);
      link.click(); // Ép trình duyệt tải file
      
      // Dọn dẹp thẻ <a> ẩn và URL tạm sau khi tải xong
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      // Đóng menu 3 chấm
      setShowPinMenu(false);
    } catch (error) {
      console.error("Lỗi khi tải ảnh:", error);
      alert("Không thể tải ảnh xuống. Vui lòng thử lại sau.");
    }
  };

  if (isPinLoading) {
    return (
      <div className="flex justify-center items-center h-full min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isError || !pin) {
    return (
      <div className="flex flex-col justify-center items-center h-full min-h-[50vh] gap-4">
        <p className="text-red-500 font-semibold">Không tìm thấy bài viết hoặc có lỗi xảy ra.</p>
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-gray-200 rounded-full font-semibold hover:bg-gray-300">Quay lại</button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#fbf9f9] text-gray-900 py-6 px-4 md:px-8 flex flex-col items-center pb-24 lg:pb-8 relative w-full">
      
      <div className="w-full max-w-[1024px] sticky top-6 z-20 h-0">
        <button onClick={() => navigate(-1)} className="absolute -left-2 md:-left-16 top-0 flex items-center justify-center w-12 h-12 rounded-full bg-white shadow-md hover:bg-gray-100 transition-colors border border-gray-100">
          <span className="material-symbols-outlined text-gray-700">arrow_back</span>
        </button>
      </div>

      <div className="w-full max-w-[1024px] bg-white rounded-[2rem] shadow-[0_15px_40px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col lg:flex-row relative z-10 border border-gray-100 h-fit mt-12 md:mt-0">
        
        {/* ========================================== */}
        {/* CỘT TRÁI: ẢNH (Đã bổ sung tính năng Click to Zoom) */}
        {/* ========================================== */}
        <div 
          className="w-full lg:w-1/2 flex items-start justify-center bg-white relative group cursor-zoom-in"
          onClick={() => setShowZoomModal(true)}
        >
          <img 
            src={pin.imageUrl} 
            alt={pin.title || 'Pin image'} 
            className="w-full h-auto lg:min-h-full max-h-[85vh] object-cover lg:object-contain rounded-t-[2rem] lg:rounded-t-none lg:rounded-l-[2rem]"
          />
          
          {/* Nút phóng to ở góc phải (Chỉ hiện khi rê chuột vào ảnh) */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowZoomModal(true);
            }}
            className="absolute bottom-6 right-6 w-11 h-11 bg-white/90 backdrop-blur-sm hover:bg-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300 text-gray-700 hover:scale-105"
            title="Xem chi tiết ảnh"
          >
            <span className="material-symbols-outlined text-[22px]">open_in_full</span>
          </button>
        </div>

        {/* CỘT PHẢI: CHI TIẾT */}
        <div className="w-full lg:w-1/2 flex flex-col h-auto lg:max-h-[85vh]">
          
          <div className="flex items-center justify-between p-6 pb-4 sticky top-0 bg-white/90 backdrop-blur-md z-10">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-gray-100 rounded-full px-2 py-1 mr-2">
                <button data-testid="btn-upvote" onClick={() => handleVote('UP')} disabled={voteMutation.isPending} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors group ${isUpvoted ? 'bg-[#b7001a] text-white' : 'text-gray-500 hover:bg-gray-200'}`}>
                  <span className={`material-symbols-outlined text-[20px] ${isUpvoted ? '' : 'group-hover:text-[#b7001a]'}`}>arrow_upward</span>
                </button>
                <span className="font-semibold text-sm text-gray-800 w-8 text-center">{voteScore}</span>
                <button onClick={() => handleVote('DOWN')} disabled={voteMutation.isPending} className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors group ${isDownvoted ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-200'}`}>
                  <span className={`material-symbols-outlined text-[20px] ${isDownvoted ? '' : 'group-hover:text-blue-600'}`}>arrow_downward</span>
                </button>
              </div>

              <button className="w-10 h-10 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 transition-colors">
                <span className="material-symbols-outlined">share</span>
              </button>
              {/* SỬA: Menu 3 chấm thành Dropdown chứa nút Báo Cáo */}
              <div className="relative">
                <button onClick={() => setShowPinMenu(!showPinMenu)} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${showPinMenu ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'}`}>
                  <span className="material-symbols-outlined">more_horiz</span>
                </button>
                
                {showPinMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                    {/* ========================================== */}
                    {/* MỚI: NÚT TẢI HÌNH ẢNH XUỐNG                  */}
                    {/* ========================================== */}
                    <button 
                      onClick={handleDownloadImage}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#b7001a] font-semibold flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">download</span>
                      Tải hình ảnh xuống
                    </button>
                    <button 
                      onClick={() => {
                        if (!isAuthenticated) return setShowLoginModal(true);
                        setReportConfig({ type: 'PIN', id: pin.id });
                        setShowPinMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#b7001a] font-semibold flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">flag</span>
                      Báo cáo ghim này
                    </button>
                    {/* MỚI: NÚT PHẠT TRỰC TIẾP (CHỈ MOD/ADMIN THẤY) */}
                    {isModOrAdmin && (
                      <button 
                        onClick={() => { setPunishConfig({ type: 'PIN', id: pin.id }); setShowPinMenu(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-bold flex items-center gap-2 border-t border-gray-100 mt-1 pt-2"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                        Gỡ vi phạm (Mod)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {isAuthenticated ? (
              <SavePinDropdown pinId={id} />
            ) : (
              <button onClick={() => setShowLoginModal(true)} className="bg-[#b7001a] hover:bg-red-800 text-white font-bold text-base px-6 py-3 rounded-full transition-colors shadow-sm">
                Save
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 pt-2 hide-scrollbar">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-4 tracking-tight leading-tight">{pin.title || 'Untitled'}</h1>
              <p className="text-base text-gray-600 leading-relaxed whitespace-pre-wrap">{pin.description || 'No description provided.'}</p>
              {/* ========================================== */}
              {/* MỚI: DANH SÁCH TAGS VÀ CHUYỂN HƯỚNG EXPLORE */}
              {/* ========================================== */}
              {pin.tags && pin.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {pin.tags.map((tag, index) => (
                    <button 
                      key={index}
                      // Khi bấm vào, chuyển hướng sang trang Khám phá kèm theo từ khóa (Ví dụ: /explore?q=nature)
                      onClick={() => navigate(`/explore?q=${encodeURIComponent(tag)}`)}
                      className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-[#b7001a] text-sm font-semibold rounded-full transition-colors"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ========================================== */}
            {/* CẬP NHẬT: KHỐI THÔNG TIN TÁC GIẢ VÀ FOLLOW */}
            {/* ========================================== */}
            <div className="flex items-center justify-between mb-10 p-4 bg-gray-50 rounded-2xl border border-gray-100">
              
              {/* Thêm onClick chuyển hướng sang trang Profile */}
              <div 
                onClick={() => navigate(`/profile/${pin.authorId}`)}
                className="flex items-center gap-4 cursor-pointer group"
              >
                <img src={pin.authorAvatar || 'https://via.placeholder.com/150'} alt="Creator" className="w-14 h-14 rounded-full object-cover shadow-sm border border-gray-200 group-hover:border-[#b7001a] transition-colors" />
                <div>
                  <p className="text-base font-bold text-gray-900 group-hover:text-[#b7001a] transition-colors">{pin.authorName || 'Unknown User'}</p>
                  <p className="text-sm text-gray-500">Người sáng tạo</p>
                </div>
              </div>
              
              {/* Chỉ hiển thị nút Follow nếu bức ảnh KHÔNG phải của chính người dùng hiện tại */}
              {pin.authorId !== currentUser?.id && (
                <button 
                  onClick={handleFollowClick}
                  disabled={followMutation.isPending}
                  className={`font-bold text-sm px-5 py-2.5 rounded-full transition-colors disabled:opacity-50 ${
                    isFollowing 
                      ? 'bg-gray-900 hover:bg-black text-white' 
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                  }`}
                >
                  {followMutation.isPending ? 'Đang xử lý...' : isFollowing ? 'Đang theo dõi' : 'Follow'}
                </button>
              )}

            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                Comments 
                <span className="bg-gray-100 text-gray-600 text-sm py-0.5 px-2.5 rounded-full">{totalCommentsCount}</span>
              </h2>
              <CommentSection comments={comments} pinId={id} onRequireAuth={() => setShowLoginModal(true)} />
            </div>
          </div>
          
          <div className="p-4 bg-white border-t border-gray-100 sticky bottom-0 z-10">
            <form onSubmit={handleRootCommentSubmit} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center overflow-hidden">
                {isAuthenticated && useAuthStore.getState().user?.avatarUrl ? (
                  <img src={useAuthStore.getState().user.avatarUrl} className="w-full h-full object-cover" />
                ) : (
                  <span className="material-symbols-outlined text-gray-500">person</span>
                )}
              </div>
              <div className="flex-1 relative">
                <input 
                  type="text" value={rootCommentContent} onChange={(e) => setRootCommentContent(e.target.value)}
                  data-testid="input-comment"
                  placeholder="Add a comment..." readOnly={!isAuthenticated} onClick={handleCommentClick}
                  className={`w-full bg-gray-100 border-none rounded-full py-3 px-5 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#b7001a]/50 focus:bg-white transition-all ${!isAuthenticated ? 'cursor-pointer' : ''}`}
                />
                <button type="submit" data-testid="btn-submit-comment" disabled={rootCommentMutation.isPending || !rootCommentContent.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[#b7001a] hover:bg-red-50 transition-colors disabled:opacity-50 disabled:text-gray-400 disabled:hover:bg-transparent">
                  <span className="material-symbols-outlined text-[20px]">send</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="w-full max-w-[1920px] mt-16 px-4 md:px-8">
        <div className="flex flex-col items-center mb-10">
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">More like this</h2>
          <span className="material-symbols-outlined text-[#b7001a] text-3xl mt-2 animate-bounce">
            keyboard_double_arrow_down
          </span>
        </div>
        {isRecLoading ? (
          <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
        ) : recommendations && recommendations.length > 0 ? (
          <div className="masonry-grid w-full">
            {recommendations.map(recPin => <PinCard key={`rec-${recPin.id}`} pin={recPin} />)}
          </div>
        ) : (
          <p className="text-center text-gray-500 font-medium pb-20">Chưa có đề xuất nào cho bài viết này.</p>
        )}
      </div>

      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm p-8 text-center transform transition-all duration-300 scale-100">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-[#b7001a] text-3xl">lock</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Yêu cầu đăng nhập</h3>
            <p className="text-gray-500 text-sm mb-8 leading-relaxed">Hãy tham gia cộng đồng để bình luận, thả tim và lưu các bức ảnh yêu thích của bạn!</p>
            <div className="flex flex-col gap-3">
              <button onClick={() => navigate('/login')} className="w-full bg-[#b7001a] hover:bg-red-800 text-white font-bold py-3.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-300">Đăng nhập ngay</button>
              <button onClick={() => setShowLoginModal(false)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3.5 rounded-full transition-colors">Để sau</button>
            </div>
          </div>
        </div>
      )}

      {showSaveModal && (
        <SavePinModal pinId={id} onClose={() => setShowSaveModal(false)} />
      )}

      {/* ========================================== */}
      {/* MODAL PHÓNG TO ẢNH (ZOOM LIGHTBOX)           */}
      {/* ========================================== */}
      {showZoomModal && createPortal(
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#111111]/90 backdrop-blur-sm animate-fade-in"
          onClick={closeZoomModal} // Click vùng ngoài để đóng
        >
          {/* Nút đóng (Góc trên trái) */}
          <button 
            onClick={(e) => { e.stopPropagation(); closeZoomModal(); }}
            className="absolute top-6 left-6 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-colors z-50"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>

          {/* Vùng hiển thị ảnh */}
          <div className="w-full h-full flex items-center justify-center overflow-auto hide-scrollbar p-12">
            <img 
              src={pin.imageUrl} 
              alt="Zoomed" 
              style={{ transform: `scale(${zoomLevel})`, transition: 'transform 0.3s ease-out' }}
              className="max-w-full max-h-full object-contain cursor-zoom-out rounded-lg shadow-2xl"
              onClick={(e) => {
                e.stopPropagation(); // Ngăn đóng Modal khi click vào ảnh
                if (zoomLevel > 1) {
                  setZoomLevel(1); // Click vào ảnh đang zoom thì reset về ban đầu
                } else {
                  handleZoomIn(e); // Click vào ảnh bình thường thì zoom lên
                }
              }}
            />
          </div>

          {/* Bộ điều khiển Zoom (Góc dưới phải) */}
          <div className="absolute bottom-8 right-8 flex flex-col gap-3 z-50">
            <button 
              onClick={handleZoomIn}
              disabled={zoomLevel >= 3}
              className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-gray-900 shadow-xl hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
              title="Phóng to"
            >
              <span className="material-symbols-outlined text-[24px] font-bold">add</span>
            </button>
            <button 
              onClick={handleZoomOut}
              disabled={zoomLevel <= 0.5}
              className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-gray-900 shadow-xl hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
              title="Thu nhỏ"
            >
              <span className="material-symbols-outlined text-[24px] font-bold">remove</span>
            </button>
          </div>
        </div>,
        document.body
      )}
      {/* MỚI: Gắn Modal Báo Cáo */}
      <ReportModal 
        isOpen={!!reportConfig} 
        onClose={() => setReportConfig(null)} 
        targetType={reportConfig?.type} 
        targetId={reportConfig?.id} 
      />
      <PunishModal 
        isOpen={!!punishConfig} 
        onClose={() => setPunishConfig(null)} 
        targetType={punishConfig?.type} 
        targetId={punishConfig?.id} 
        onSuccess={() => navigate('/')} // Phạt xong đá về Trang chủ
      />
    </main>
  );
}