// File: src/components/profile/FollowListModal.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import apiClient from '../../services/apiClient';

export default function FollowListModal({ isOpen, onClose, initialTab, profileId }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(initialTab || 'followers');

  // Cập nhật tab nếu initialTab thay đổi từ bên ngoài
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || 'followers');
    }
  }, [isOpen, initialTab]);

  // Bộ theo dõi cuộn vô hạn
  const { ref, inView } = useInView({ threshold: 0.1 });

  // 1. API: Lấy danh sách Người theo dõi (Followers)
  const {
    data: followersData, fetchNextPage: fetchNextFollowers, hasNextPage: hasNextFollowers,
    isFetchingNextPage: isFetchingNextFollowers, isLoading: isFollowersLoading
  } = useInfiniteQuery({
    queryKey: ['followers-list', profileId],
    queryFn: async ({ pageParam = 0 }) => {
      const res = await apiClient.get(`/api/users/${profileId}/followers?page=${pageParam}&size=20`);
      return res.data;
    },
    getNextPageParam: (lastPage) => (lastPage.isLast || lastPage.content.length < 20) ? undefined : lastPage.pageNumber + 1,
    enabled: isOpen && activeTab === 'followers',
  });

  // 2. API: Lấy danh sách Đang theo dõi (Following)
  const {
    data: followingData, fetchNextPage: fetchNextFollowing, hasNextPage: hasNextFollowing,
    isFetchingNextPage: isFetchingNextFollowing, isLoading: isFollowingLoading
  } = useInfiniteQuery({
    queryKey: ['following-list', profileId],
    queryFn: async ({ pageParam = 0 }) => {
      const res = await apiClient.get(`/api/users/${profileId}/following?page=${pageParam}&size=20`);
      return res.data;
    },
    getNextPageParam: (lastPage) => (lastPage.isLast || lastPage.content.length < 20) ? undefined : lastPage.pageNumber + 1,
    enabled: isOpen && activeTab === 'following',
  });

  // Kích hoạt tự động nạp trang tiếp theo khi cuộn
  useEffect(() => {
    if (inView) {
      if (activeTab === 'followers' && hasNextFollowers && !isFetchingNextFollowers) {
        fetchNextFollowers();
      } else if (activeTab === 'following' && hasNextFollowing && !isFetchingNextFollowing) {
        fetchNextFollowing();
      }
    }
  }, [inView, activeTab, hasNextFollowers, fetchNextFollowers, isFetchingNextFollowers, hasNextFollowing, fetchNextFollowing, isFetchingNextFollowing]);

  if (!isOpen) return null;

  // Lấy dữ liệu tùy thuộc vào Tab đang chọn
  const currentData = activeTab === 'followers' 
    ? followersData?.pages.flatMap(page => page.content) || []
    : followingData?.pages.flatMap(page => page.content) || [];

  const isLoading = activeTab === 'followers' ? isFollowersLoading : isFollowingLoading;
  const hasNext = activeTab === 'followers' ? hasNextFollowers : hasNextFollowing;
  const isFetchingNext = activeTab === 'followers' ? isFetchingNextFollowers : isFetchingNextFollowing;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in" onClick={onClose}>
      
      {/* Container Modal (Ngăn chặn sự kiện onClick truyền ra lớp phủ đen) */}
      <div 
        className="bg-white rounded-[2rem] shadow-2xl w-full max-w-[480px] h-[75vh] min-h-[500px] flex flex-col overflow-hidden transform transition-all scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER: Chuyển hướng Tab */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2 relative flex-shrink-0">
          <div className="flex gap-6 w-full justify-center">
            <button 
              onClick={() => setActiveTab('followers')}
              className={`pb-3 font-bold text-base transition-colors border-b-[3px] ${activeTab === 'followers' ? 'text-gray-900 border-gray-900' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
            >
              Người theo dõi
            </button>
            <button 
              onClick={() => setActiveTab('following')}
              className={`pb-3 font-bold text-base transition-colors border-b-[3px] ${activeTab === 'following' ? 'text-gray-900 border-gray-900' : 'text-gray-400 border-transparent hover:text-gray-600'}`}
            >
              Đang theo dõi
            </button>
          </div>
          
          {/* Nút Đóng */}
          <button onClick={onClose} className="absolute right-4 top-4 w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* NỘI DUNG DANH SÁCH (Có thanh cuộn) */}
        <div className="flex-1 overflow-y-auto px-2 py-4 hide-scrollbar">
          {isLoading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
          ) : currentData.length > 0 ? (
            <div className="flex flex-col">
              {currentData.map((user) => (
                <div 
                  key={user.id} 
                  onClick={() => {
                    onClose(); // Đóng modal trước khi chuyển trang
                    navigate(`/profile/${user.id}`);
                  }}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 rounded-xl cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <img src={user.avatarUrl || 'https://via.placeholder.com/150'} alt={user.username} className="w-12 h-12 rounded-full object-cover border border-gray-200" />
                    <div>
                      <p className="font-bold text-sm text-gray-900 group-hover:text-[#b7001a] transition-colors">{user.username}</p>
                      <p className="text-xs text-gray-500">Người dùng</p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Phần tử neo cho cuộn vô hạn */}
              {hasNext ? (
                <div ref={ref} className="flex justify-center mt-6 h-10">
                  {isFetchingNext && <div className="w-6 h-6 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>}
                </div>
              ) : (
                <div className="py-6 text-center text-gray-400 text-xs font-semibold">
                  Hết danh sách
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
               <span className="material-symbols-outlined text-[48px] mb-2 opacity-30">group_off</span>
               <p className="font-semibold text-sm">Chưa có ai ở đây cả.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}