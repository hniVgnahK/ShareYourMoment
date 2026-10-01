import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
// Bổ sung useInfiniteQuery để xử lý phân trang
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer'; // MỚI: Import hook theo dõi cuộn
import apiClient from '../services/apiClient';
import useAuthStore from '../store/authStore';
import PinCard from '../components/pin/PinCard'; // Import PinCard để hiển thị ảnh
import BoardCard from '../components/board/BoardCard';
import EditProfileModal from '../components/profile/EditProfileModal';
import ChangePasswordModal from '../components/profile/ChangePasswordModal';
import DeleteAccountModal from '../components/profile/DeleteAccountModal';
import ReportModal from '../components/common/ReportModal';
import PunishModal from '../components/common/PunishModal';
import FollowListModal from '../components/profile/FollowListModal';

export default function Profile() {
  const { id } = useParams(); 
  const navigate = useNavigate();

  // Khởi tạo queryClient ở đây để các hàm bên dưới có thể dùng
  const queryClient = useQueryClient();
  
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const isMyProfile = !id || (currentUser && Number(id) === currentUser.id);

  // SỬA: Đặt tab mặc định là 'all' (Tất cả)
  const [activeTab, setActiveTab] = useState('all');

  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  // MỚI: State cho modal báo cáo tài khoản
  const [showReportModal, setShowReportModal] = useState(false);

  const [showPunishModal, setShowPunishModal] = useState(false);

  // MỚI: State quản lý Modal danh sách Follow
  // Lưu trữ trạng thái mở Modal và Tab nào sẽ được mở mặc định (followers hoặc following)
  const [followModalConfig, setFollowModalConfig] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // MỚI: Khởi tạo bộ theo dõi vị trí cuộn
  const { ref, inView } = useInView({
    threshold: 0.1,
  });

  // 1. Lấy thông tin Header của Profile
  const { data: profile, isLoading: isProfileLoading, isError } = useQuery({
    queryKey: ['profile', id || 'me'],
    queryFn: async () => {
      const endpoint = isMyProfile ? '/api/users/me' : `/api/users/${id}`;
      const response = await apiClient.get(endpoint);
      return response.data;
    },
    enabled: isMyProfile ? isAuthenticated : !!id, 
  });

  // 2. Lấy danh sách Ảnh dựa theo Tab đang chọn (Phân trang)
  const {
    data: pinsData,
    isLoading: isPinsLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    // queryKey chứa activeTab để tự động gọi lại API khi chuyển tab
    queryKey: ['user-pins', profile?.id, activeTab], 
    queryFn: async ({ pageParam = 0 }) => {
      const response = await apiClient.get(`/api/pins/user/${profile.id}?tab=${activeTab}&page=${pageParam}&size=20`);
      return response.data; // Cấu trúc PageResponse
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.isLast) {
        return lastPage.pageNumber + 1;
      }
      return undefined;
    },
    // Không gọi API Pin nếu đang ở tab Bảng
    enabled: !!profile?.id && activeTab !== 'boards',
  });

  // API Lấy danh sách Bảng (Chỉ gọi khi chọn tab boards)
  const { data: boards, isLoading: isBoardsLoading } = useQuery({
    queryKey: ['user-boards', profile?.id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/boards/user/${profile.id}`);
      return response.data;
    },
    enabled: !!profile?.id && activeTab === 'boards',
  });

  // MỚI: Lắng nghe sự kiện cuộn tới phần tử neo và tự động tải trang tiếp theo
  useEffect(() => {
    if (inView && hasNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, fetchNextPage]);

  // ==========================================
  // MỚI: API KIỂM TRA & XỬ LÝ FOLLOW 
  // ==========================================
  const { data: isFollowing } = useQuery({
    queryKey: ['follow-status', profile?.id],
    queryFn: async () => {
      const response = await apiClient.get(`/api/users/${profile.id}/check-follow`);
      return response.data;
    },
    // Chỉ gọi khi đang xem profile người khác và đã đăng nhập
    enabled: !isMyProfile && !!profile?.id && isAuthenticated, 
  });

  const followMutation = useMutation({
    mutationFn: () => apiClient.post(`/api/users/${profile.id}/follow`),
    onSuccess: async () => {
      // SỬA: Thêm chữ 'async' ở trên và 'await' ở dưới.
      // Ép hệ thống chờ API làm mới dữ liệu xong xuôi rồi mới nhả nút
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['follow-status'] }),
        queryClient.invalidateQueries({ queryKey: ['profile'] })
      ]);
    }
  });

  // Kiểm tra quyền MOD/ADMIN
  const isModOrAdmin = currentUser?.role === 'MOD' || currentUser?.role === 'ADMIN';

  const handleFollowClick = () => {
    if (!isAuthenticated) return navigate('/login'); // Chưa đăng nhập thì đá văng ra Login
    followMutation.mutate();
  };

  useEffect(() => {
    if (isMyProfile && !isAuthenticated) {
      navigate('/login');
    }
  }, [isMyProfile, isAuthenticated, navigate]);

  if (isProfileLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <h2 className="text-xl font-bold text-gray-900">Không tìm thấy người dùng</h2>
        <button onClick={() => navigate('/')} className="px-6 py-2 bg-gray-200 rounded-full font-bold">Về trang chủ</button>
      </div>
    );
  }

  // Gom tất cả các trang ảnh thành một mảng duy nhất để render
  const pins = pinsData?.pages.flatMap(page => page.content) || [];

  return (
    <main className="min-h-screen bg-[#fbf9f9] text-gray-900 pb-20 pt-0">
      
      {!isMyProfile && (
        <div className="absolute top-24 left-4 md:left-8 z-10">
          <button onClick={() => navigate(-1)} className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-md hover:bg-gray-100 transition-colors">
            <span className="material-symbols-outlined text-gray-700">arrow_back</span>
          </button>
        </div>
      )}

      {/* ========================================== */}
      {/* PHẦN 1: THÔNG TIN NGƯỜI DÙNG (HEADER)        */}
      {/* ========================================== */}
      {/* KHỐI ẢNH BÌA VÀ AVATAR CHỒNG LÊN NHAU */}
      <section className="relative w-full max-w-[1920px] mx-auto mb-16 md:mb-20">
        
        {/* Ảnh bìa (Cover Image) */}
        <div className="w-full h-48 md:h-64 lg:h-[400px] bg-gray-200">
          {profile.coverUrl ? (
            <img src={profile.coverUrl} className="w-full h-full object-cover" alt="Cover" />
          ) : (
            // Dải gradient mặc định cực đẹp nếu user chưa có ảnh bìa
            <div className="w-full h-full bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-400"></div>
          )}
        </div>

        {/* Avatar đè lên Ảnh bìa (Nằm chính giữa) */}
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-16 md:-bottom-20 z-10">
          <div className="relative group p-1.5 bg-white rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.08)]">
            <img 
              src={profile.avatarUrl || 'https://via.placeholder.com/150'} 
              alt="Profile Avatar" 
              className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover bg-gray-100"
            />
            {isMyProfile && (
              <button 
                onClick={() => setShowEditModal(true)} 
                className="absolute bottom-2 right-2 w-10 h-10 bg-gray-900/80 hover:bg-black text-white rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 shadow-lg"
              >
                <span className="material-symbols-outlined text-[20px]">photo_camera</span>
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="px-4 max-w-4xl mx-auto flex flex-col items-center text-center mt-4">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-1">{profile.username}</h1>
        {/* CẬP NHẬT: Đổi mb-6 thành mb-3 để thu hẹp khoảng cách với dải thông tin bên dưới */}
        <p className="text-base text-gray-500 mb-3">{profile.email} {profile.bio ? `• ${profile.bio}` : ''}</p>
        
        {/* ========================================== */}
        {/* CẬP NHẬT: Dải hiển thị thông tin cá nhân (Tối giản & Thẩm mỹ) */}
        {/* ========================================== */}
        <div className="flex flex-wrap items-center justify-center gap-6 mb-8 text-[14px] font-medium text-gray-500">
          
          {/* Thẻ Số điện thoại */}
          {(profile.phoneNumber || (!profile.phonePublic && isMyProfile)) && (
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">call</span>
              <span>{profile.phoneNumber || 'SĐT (Đang ẩn)'}</span>
              {!profile.phonePublic && isMyProfile && (
                <span className="material-symbols-outlined text-[16px] opacity-70" title="Chỉ mình tôi">lock</span>
              )}
            </div>
          )}

          {/* Thẻ Ngày sinh */}
          {(profile.dateOfBirth || (!profile.dobPublic && isMyProfile)) && (
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">cake</span>
              <span>{profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('vi-VN') : 'Ngày sinh (Đang ẩn)'}</span>
              {!profile.dobPublic && isMyProfile && (
                <span className="material-symbols-outlined text-[16px] opacity-70" title="Chỉ mình tôi">lock</span>
              )}
            </div>
          )}

          {/* Thẻ Giới tính */}
          {(profile.gender || (!profile.genderPublic && isMyProfile)) && (
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">
                {profile.gender === 'MALE' ? 'male' : profile.gender === 'FEMALE' ? 'female' : 'transgender'}
              </span>
              <span>{profile.gender === 'MALE' ? 'Nam' : profile.gender === 'FEMALE' ? 'Nữ' : profile.gender === 'OTHER' ? 'Khác' : 'Giới tính (Đang ẩn)'}</span>
              {!profile.genderPublic && isMyProfile && (
                <span className="material-symbols-outlined text-[16px] opacity-70" title="Chỉ mình tôi">lock</span>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-8 md:gap-12 mb-8">
          <div 
            className={`flex flex-col items-center ${isMyProfile ? 'cursor-pointer hover:opacity-70 transition-opacity' : ''}`}
            onClick={() => isMyProfile && setFollowModalConfig({ isOpen: true, initialTab: 'followers' })}
            title={isMyProfile ? "Xem danh sách người theo dõi" : ""}
          >
            <span className="text-xl md:text-2xl font-bold text-gray-900">{profile.followerCount || 0}</span>
            <span className="text-xs text-gray-500 uppercase tracking-widest font-semibold mt-1">Người theo dõi</span>
          </div>

          <div 
            className={`flex flex-col items-center ${isMyProfile ? 'cursor-pointer hover:opacity-70 transition-opacity' : ''}`}
            onClick={() => isMyProfile && setFollowModalConfig({ isOpen: true, initialTab: 'following' })}
            title={isMyProfile ? "Xem danh sách đang theo dõi" : ""}
          >
            <span className="text-xl md:text-2xl font-bold text-gray-900">{profile.followingCount || 0}</span>
            <span className="text-xs text-gray-500 uppercase tracking-widest font-semibold mt-1">Đang theo dõi</span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-xl md:text-2xl font-bold text-gray-900">{profile.postCount || 0}</span>
            <span className="text-xs text-gray-500 uppercase tracking-widest font-semibold mt-1">Bài đăng</span>
          </div>
        </div>

        {isMyProfile ? (
          <div className="flex flex-wrap justify-center gap-3">
            <button
              data-testid="btn-edit-profile"
              onClick={() => setShowEditModal(true)} 
              className="bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-sm px-6 py-3 rounded-full transition-colors"
            >
              Chỉnh sửa hồ sơ
            </button>
            <button 
              onClick={() => {
                if (profile.hasPassword === false) {
                  alert("Tài khoản của bạn được đăng nhập thông qua Google nên không thể thực hiện đổi mật khẩu.");
                } else {
                  setShowPasswordModal(true);
                }
              }} 
              className="bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-sm px-6 py-3 rounded-full transition-colors"
            >
              Đổi mật khẩu
            </button>
            <button onClick={() => setShowDeleteModal(true)} className="bg-red-50 hover:bg-red-100 text-red-600 font-bold text-sm px-6 py-3 rounded-full transition-colors border border-red-200">
              Xóa tài khoản
            </button>
          </div>
        ) : (
          <div className="flex gap-3">
            <button 
              onClick={handleFollowClick}
              disabled={followMutation.isPending}
              className={`font-bold text-sm px-8 py-3 rounded-full transition-colors shadow-md disabled:opacity-50 ${
                isFollowing 
                  ? 'bg-gray-900 hover:bg-black text-white' 
                  : 'bg-[#b7001a] hover:bg-red-800 text-white'
              }`}
            >
              {followMutation.isPending ? 'Đang xử lý...' : isFollowing ? 'Đang theo dõi' : 'Follow'}
            </button>
            
            <button className="bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-sm px-6 py-3 rounded-full transition-colors">
              Nhắn tin
            </button>

            {isModOrAdmin && (
              <button 
                onClick={() => setShowPunishModal(true)}
                className="bg-red-50 hover:bg-red-100 text-red-600 w-[44px] h-[44px] flex items-center justify-center rounded-full transition-colors disabled:opacity-50 border border-red-100"
                title="Khóa tài khoản (Mod)"
              >
                <span className="material-symbols-outlined text-[20px]">gavel</span>
              </button>
            )}

            <button 
              onClick={() => {
                if (!isAuthenticated) return navigate('/login');
                setShowReportModal(true);
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-[#b7001a] w-[44px] h-[44px] flex items-center justify-center rounded-full transition-colors"
              title="Báo cáo người dùng này"
            >
              <span className="material-symbols-outlined text-[20px]">flag</span>
            </button>
          </div>
        )}
      </section>

      {/* ========================================== */}
      {/* PHẦN 2: THANH CHUYỂN HƯỚNG TABS               */}
      {/* ========================================== */}
      <section className="mt-10 border-b border-gray-200 px-4 max-w-4xl mx-auto">
        <div className="flex justify-center gap-6 md:gap-10">
          {/* MỚI: Thêm Tab Tất cả */}
          <button 
            onClick={() => setActiveTab('all')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'all' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Tất cả
          </button>
          <button 
            onClick={() => setActiveTab('created')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'created' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Đã tạo
          </button>
          <button 
            onClick={() => setActiveTab('saved')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'saved' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Đã lưu
          </button>
          {/* MỚI: Nút chuyển sang Tab Bảng */}
          <button onClick={() => setActiveTab('boards')} className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'boards' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>
            Bảng
          </button>
        </div>
      </section>

      {/* HIỂN THỊ NỘI DUNG DỰA VÀO TAB */}
      <section className="px-4 md:px-8 py-8 max-w-[1920px] mx-auto min-h-[400px]">
        {activeTab === 'boards' ? (
          // === HIỂN THỊ DANH SÁCH BẢNG (GRID) ===
          isBoardsLoading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
          ) : boards && boards.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
              {boards.map(board => <BoardCard key={board.id} board={board} />)}
            </div>
          ) : (
            <div className="flex flex-col items-center py-20 text-gray-500">
              <span className="material-symbols-outlined text-[48px] mb-4 opacity-50">space_dashboard</span>
              <p className="font-semibold">Người dùng này chưa tạo bảng nào.</p>
            </div>
          )
        ) : (
          // === HIỂN THỊ DANH SÁCH ẢNH (MASONRY) CHO CÁC TAB CÒN LẠI ===
          isPinsLoading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
          ) : pins.length > 0 ? (
            <>
              <div className="masonry-grid w-full">
                {pins.map(pin => <PinCard key={`${activeTab}-${pin.id}`} pin={pin} />)}
              </div>
              {/* MỚI: Phần tử neo thay thế nút Tải thêm ảnh thủ công */}
              {hasNextPage && (
                <div ref={ref} className="flex justify-center mt-10">
                  {isFetchingNextPage ? (
                    <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
                  ) : (
                    <div className="h-8"></div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-gray-500">
              <span className="material-symbols-outlined text-[48px] mb-4 opacity-50">photo_library</span>
              <p className="font-semibold">Chưa có ảnh nào được tìm thấy.</p>
            </div>
          )
        )}
      </section>
      {/* MODAL CHỈNH SỬA HỒ SƠ */}
      {showEditModal && (
        <EditProfileModal 
          profile={profile} 
          onClose={() => setShowEditModal(false)} 
        />
      )}
      {/* MỚI: Tích hợp FollowListModal */}
      {followModalConfig?.isOpen && (
        <FollowListModal 
          isOpen={followModalConfig.isOpen}
          onClose={() => setFollowModalConfig(null)}
          initialTab={followModalConfig.initialTab}
          profileId={profile.id}
        />
      )}
      {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />}
      {showDeleteModal && <DeleteAccountModal onClose={() => setShowDeleteModal(false)} />}
      {/* MỚI: Gắn Modal Báo Cáo */}
      <ReportModal 
        isOpen={showReportModal} 
        onClose={() => setShowReportModal(false)} 
        targetType="USER" 
        targetId={profile.id} 
      />
      <PunishModal 
        isOpen={showPunishModal} 
        onClose={() => setShowPunishModal(false)} 
        targetType="USER" 
        targetId={profile.id} 
        onSuccess={() => navigate('/')}
      />
    </main>
  );
}