import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer'; 
import apiClient from '../services/apiClient';
import PinCard from '../components/pin/PinCard';

export default function Explore() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const searchQuery = searchParams.get('q') || ''; 
  const [activeTab, setActiveTab] = useState('pins');

  useEffect(() => {
    setActiveTab('pins');
  }, [searchQuery]);

  const { ref, inView } = useInView({
    threshold: 0.1, 
  });

  // ==========================================
  // PHẦN 1: API GIAO DIỆN MẶC ĐỊNH
  // ==========================================
  const { 
    data: pinsData, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading: isPinsLoading 
  } = useInfiniteQuery({
    queryKey: ['explore-pins'],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/pins?page=${pageParam}&size=20`)).data,
    // CẬP NHẬT: Thêm điều kiện kiểm tra số lượng mảng trả về (< 20) để đảm bảo không bị kẹt spinner
    getNextPageParam: (lastPage) => (lastPage.isLast || lastPage.content.length < 20) ? undefined : lastPage.pageNumber + 1,
    enabled: !searchQuery, 
  });

  const { data: trendingTags } = useQuery({
    queryKey: ['trending-tags'],
    queryFn: async () => (await apiClient.get('/api/tags/trending')).data,
    enabled: !searchQuery,
  });

  const { data: suggestedCreators } = useQuery({
    queryKey: ['suggested-creators'],
    queryFn: async () => (await apiClient.get('/api/users/suggested')).data,
    enabled: !searchQuery,
  });

  const pins = pinsData?.pages.flatMap(page => page.content) || [];

  // ==========================================
  // PHẦN 2: API CHẾ ĐỘ TÌM KIẾM
  // ==========================================
  const { 
    data: searchPinsData, fetchNextPage: fetchNextSearchPins, hasNextPage: hasNextSearchPins, isFetchingNextPage: isFetchingNextSearchPins, isLoading: isSearchPinsLoading 
  } = useInfiniteQuery({
    queryKey: ['search-pins', searchQuery],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/search/pins?q=${searchQuery}&page=${pageParam}&size=20`)).data,
    // CẬP NHẬT: Gia cố logic xác định trang cuối
    getNextPageParam: (lastPage) => (lastPage.isLast || lastPage.content.length < 20) ? undefined : lastPage.pageNumber + 1,
    enabled: !!searchQuery && activeTab === 'pins', 
  });

  const { 
    data: searchUsersData, fetchNextPage: fetchNextSearchUsers, hasNextPage: hasNextSearchUsers, isFetchingNextPage: isFetchingNextSearchUsers, isLoading: isSearchUsersLoading 
  } = useInfiniteQuery({
    queryKey: ['search-users', searchQuery],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/search/users?q=${searchQuery}&page=${pageParam}&size=20`)).data,
    // CẬP NHẬT: Gia cố logic xác định trang cuối
    getNextPageParam: (lastPage) => (lastPage.isLast || lastPage.content.length < 20) ? undefined : lastPage.pageNumber + 1,
    enabled: !!searchQuery && activeTab === 'users', 
  });

  const searchPins = searchPinsData?.pages.flatMap(page => page.content) || [];
  const searchUsersList = searchUsersData?.pages.flatMap(page => page.content) || [];

  useEffect(() => {
    if (inView) {
      if (searchQuery) {
        if (activeTab === 'pins' && hasNextSearchPins && !isFetchingNextSearchPins) {
          fetchNextSearchPins();
        } else if (activeTab === 'users' && hasNextSearchUsers && !isFetchingNextSearchUsers) {
          fetchNextSearchUsers();
        }
      } else if (hasNextPage && !isFetchingNextPage) {
         fetchNextPage();
      }
    }
  }, [inView, searchQuery, activeTab, hasNextSearchPins, fetchNextSearchPins, isFetchingNextSearchPins, hasNextSearchUsers, fetchNextSearchUsers, isFetchingNextSearchUsers, hasNextPage, fetchNextPage, isFetchingNextPage]);

  return (
    <div className="min-h-screen bg-[#fbf9f9] text-gray-900 px-4 md:px-8 py-8 w-full max-w-[1920px] mx-auto">
      
      {searchQuery ? (
        <div className="flex flex-col w-full max-w-[1920px] mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 border-b border-gray-200 pb-4">
             <h2 className="text-2xl font-bold text-gray-900">
               Kết quả tìm kiếm cho: <span className="text-[#b7001a]">"{searchQuery}"</span>
             </h2>
             
             <div className="flex bg-gray-200 p-1 rounded-full self-start md:self-auto">
               <button 
                 onClick={() => setActiveTab('pins')}
                 className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${activeTab === 'pins' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}
               >
                 Ghim
               </button>
               <button 
                 onClick={() => setActiveTab('users')}
                 className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 ${activeTab === 'users' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}
               >
                 Mọi người
               </button>
             </div>
          </div>

          {activeTab === 'pins' ? (
             isSearchPinsLoading ? (
               <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
             ) : searchPins.length > 0 ? (
               <>
                 <div className="masonry-grid w-full">
                   {searchPins.map(pin => <PinCard key={`search-pin-${pin.id}`} pin={pin} />)}
                 </div>
                 {/* CẬP NHẬT: Hiện spinner hoặc thông báo hoàn thành tùy theo trạng thái hasNext */}
                 {hasNextSearchPins ? (
                   <div ref={ref} className="flex justify-center mt-10 h-10">
                     {isFetchingNextSearchPins && (
                       <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
                     )}
                   </div>
                 ) : (
                   <div className="py-12 flex flex-col items-center justify-center text-gray-500 w-full mt-4 border-t border-gray-200/50">
                     <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">check_circle</span>
                     <p className="font-medium text-sm">Bạn đã xem hết kết quả!</p>
                   </div>
                 )}
               </>
             ) : (
               <div className="text-center py-20">
                 <span className="material-symbols-outlined text-[48px] text-gray-300 mb-4 block">search_off</span>
                 <p className="text-gray-500 font-medium">Không tìm thấy ghim nào phù hợp với "{searchQuery}".</p>
               </div>
             )
          ) : (
             isSearchUsersLoading ? (
               <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
             ) : searchUsersList.length > 0 ? (
               <>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                   {searchUsersList.map(u => (
                     <div key={`search-user-${u.id}`} onClick={() => navigate(`/profile/${u.id}`)} className="flex items-center p-4 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-gray-100 cursor-pointer hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:border-[#b7001a]/30 transition-all group">
                        <img src={u.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-16 h-16 rounded-full object-cover border border-gray-200" />
                        <div className="ml-4 flex-1">
                          <p className="text-base font-bold text-gray-900 group-hover:text-[#b7001a] transition-colors">{u.username}</p>
                          <p className="text-sm text-gray-500 line-clamp-1">Người dùng hệ thống</p>
                        </div>
                        <button className="bg-gray-100 group-hover:bg-red-50 text-gray-900 group-hover:text-[#b7001a] font-bold text-sm px-4 py-2 rounded-full transition-colors">Xem</button>
                     </div>
                   ))}
                 </div>
                 {/* CẬP NHẬT: Hiện spinner hoặc thông báo hoàn thành */}
                 {hasNextSearchUsers ? (
                   <div ref={ref} className="flex justify-center mt-10 h-10">
                     {isFetchingNextSearchUsers && (
                       <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
                     )}
                   </div>
                 ) : (
                   <div className="py-12 flex flex-col items-center justify-center text-gray-500 w-full mt-4 border-t border-gray-200/50">
                     <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">check_circle</span>
                     <p className="font-medium text-sm">Bạn đã xem hết kết quả!</p>
                   </div>
                 )}
               </>
             ) : (
               <div className="text-center py-20">
                 <span className="material-symbols-outlined text-[48px] text-gray-300 mb-4 block">group_off</span>
                 <p className="text-gray-500 font-medium">Không tìm thấy người dùng nào phù hợp với "{searchQuery}".</p>
               </div>
             )
          )}
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Khám phá ý tưởng</h1>
            {isPinsLoading ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
            ) : pins.length > 0 ? (
              <>
                <div className="masonry-grid w-full">
                  {pins.map(pin => <PinCard key={`explore-${pin.id}`} pin={pin} />)}
                </div>
                {/* CẬP NHẬT: Hiện spinner hoặc thông báo hoàn thành */}
                {hasNextPage ? (
                   <div ref={ref} className="flex justify-center mt-10 h-10">
                     {isFetchingNextPage && (
                       <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
                     )}
                   </div>
                ) : (
                   <div className="py-12 flex flex-col items-center justify-center text-gray-500 w-full mt-4 border-t border-gray-200/50">
                     <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">check_circle</span>
                     <p className="font-medium text-sm">Bạn đã khám phá hết ảnh!</p>
                   </div>
                )}
              </>
            ) : (
              <p className="text-center text-gray-500 py-10">Chưa có ảnh nào để khám phá.</p>
            )}
          </div>

          <div className="w-full lg:w-[320px] flex-shrink-0 flex flex-col gap-8 sticky top-4 h-fit">
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Trending Tags</h3>
              <div className="flex flex-wrap gap-2">
                {trendingTags?.map((tag, index) => (
                  <button 
                    key={index} 
                    onClick={() => navigate(`/explore?q=${encodeURIComponent(tag)}`)}
                    className="px-4 py-2 bg-gray-100 hover:bg-[#b7001a] hover:text-white text-gray-700 text-sm font-semibold rounded-full transition-colors"
                  >
                    #{tag}
                  </button>
                ))}
                {(!trendingTags || trendingTags.length === 0) && (
                  <p className="text-sm text-gray-500">Chưa có thẻ nào thịnh hành.</p>
                )}
              </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Suggested Creators</h3>
              <div className="flex flex-col gap-4">
                {suggestedCreators?.map(user => (
                  <div key={user.id} className="flex items-center justify-between group cursor-pointer" onClick={() => navigate(`/profile/${user.id}`)}>
                    <div className="flex items-center gap-3">
                      <img src={user.avatarUrl || 'https://via.placeholder.com/150'} alt={user.username} className="w-12 h-12 rounded-full object-cover border border-gray-100" />
                      <div>
                        <p className="text-sm font-bold text-gray-900 group-hover:text-[#b7001a] transition-colors">{user.username}</p>
                        <p className="text-xs text-gray-500 line-clamp-1">Người sáng tạo</p>
                      </div>
                    </div>
                    <button className="text-sm font-bold text-[#b7001a] hover:bg-red-50 px-3 py-1.5 rounded-full transition-colors">
                      Xem
                    </button>
                  </div>
                ))}
                {(!suggestedCreators || suggestedCreators.length === 0) && (
                  <p className="text-sm text-gray-500">Chưa có người dùng nào.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}