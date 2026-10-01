import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useInView } from 'react-intersection-observer'; // MỚI: Thêm hook theo dõi c
import apiClient from '../services/apiClient';
import BoardCard from '../components/board/BoardCard';
import UnorganizedPinsManager from '../components/board/UnorganizedPinsManager';
import PinCard from '../components/pin/PinCard'; // MỚI: Import thẻ ảnh
import InviteCollaboratorModal from '../components/board/InviteCollaboratorModal'; // MỚI: Thêm modal mời

export default function MyBoards() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('boards'); // Đổi tab mặc định sang 'pins' cho giống ảnh của bạn

  // States quản lý Bộ lọc Bảng
  const [boardSortOption, setBoardSortOption] = useState('last_saved');
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  // MỚI: State quản lý Dropdown nút [+] Tạo mới
  const [showAddDropdown, setShowAddDropdown] = useState(false);

  // States cho Modal "Tạo Bảng"
  const [showCreateBoardModal, setShowCreateBoardModal] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardIsPrivate, setNewBoardIsPrivate] = useState(false);

  // MỚI: State quản lý luồng tạo bảng kèm mời cộng tác viên
  const [wantsToInvite, setWantsToInvite] = useState(false); 
  const [newlyCreatedBoardId, setNewlyCreatedBoardId] = useState(null);

  // MỚI: State quản lý tìm kiếm và sắp xếp cho Tab Ghim
  const [pinSearchInput, setPinSearchInput] = useState('');
  const [pinSearchKeyword, setPinSearchKeyword] = useState('');
  const [pinSortOption, setPinSortOption] = useState('newest');
  const [showPinSortDropdown, setShowPinSortDropdown] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // 1. Lấy thông tin User hiện tại
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: async () => {
      const response = await apiClient.get('/api/users/me');
      return response.data;
    }
  });

  // 2. Lấy danh sách Bảng
  const { data: boards, isLoading: isBoardsLoading } = useQuery({
    queryKey: ['my-boards'],
    queryFn: async () => {
      const response = await apiClient.get('/api/boards/my-boards');
      return response.data;
    }
  });

  // Lấy danh sách Bản nháp Ảnh ghép
  const { data: drafts, isLoading: isDraftsLoading } = useQuery({
    queryKey: ['my-drafts'],
    queryFn: async () => {
      const response = await apiClient.get('/api/collages/my-drafts');
      return response.data;
    },
    enabled: activeTab === 'collages', // Tối ưu hóa: Chỉ gọi API khi User bấm vào tab Ảnh ghép
  });

  // MỚI: Lấy danh sách Ảnh ghép đã xuất bản
  const { data: publishedCollages, isLoading: isPublishedLoading } = useQuery({
    queryKey: ['my-published-collages'],
    queryFn: async () => {
      const response = await apiClient.get('/api/collages/my-published');
      return response.data;
    },
    enabled: activeTab === 'collages',
  });

  // MỚI: Lấy danh sách TẤT CẢ các Ghim (Đã tạo + Đã lưu)
  const {
    data: pinsData,
    isLoading: isPinsLoading,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    // Thêm keyword và sort vào QueryKey để API tự gọi lại khi chúng thay đổi
    queryKey: ['my-all-pins', profile?.id, pinSearchKeyword, pinSortOption],
    queryFn: async ({ pageParam = 0 }) => {
      // Truyền param q và sort xuống Backend
      const response = await apiClient.get(`/api/pins/user/${profile.id}?tab=all&q=${encodeURIComponent(pinSearchKeyword)}&sort=${pinSortOption}&page=${pageParam}&size=20`);
      return response.data;
    },
    getNextPageParam: (lastPage) => (!lastPage.isLast ? lastPage.pageNumber + 1 : undefined),
    enabled: !!profile?.id && activeTab === 'pins',
  });

  const allPins = pinsData?.pages.flatMap(page => page.content) || [];

  // MỚI: Thiết lập bộ theo dõi cho cuộn vô hạn ở tab Ghim
  const { ref: pinsRef, inView: pinsInView } = useInView({
    threshold: 0.1,
  });

  // MỚI: Gọi hàm fetchNextPage khi cuộn đến phần tử neo
  useEffect(() => {
    if (pinsInView && hasNextPage) {
      fetchNextPage();
    }
  }, [pinsInView, hasNextPage, fetchNextPage]);

  // API: Tạo Bảng
  const createBoardMutation = useMutation({
    mutationFn: (newBoardData) => apiClient.post('/api/boards', newBoardData),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      setShowCreateBoardModal(false);
      setNewBoardName('');
      setNewBoardIsPrivate(false);

      // MỚI: Nếu người dùng có bật cờ "Mời", thì lưu ID bảng lại để bật Modal Mời
      if (wantsToInvite) {
        setNewlyCreatedBoardId(response.data.id);
        setWantsToInvite(false); // Reset cờ
      }
    },
    onError: (error) => {
      alert("Lỗi tạo bảng: " + (error.response?.data?.message || "Vui lòng thử lại"));
    }
  });

  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    createBoardMutation.mutate({
      name: newBoardName,
      description: '', 
      isPrivate: newBoardIsPrivate
    });
  };

  const sortedBoards = boards ? [...boards].sort((a, b) => {
    if (boardSortOption === 'a_z') {
      return a.name.localeCompare(b.name);
    } else if (boardSortOption === 'last_saved') {
      const timeA = new Date(a.lastSavedAt || a.createdAt).getTime();
      const timeB = new Date(b.lastSavedAt || b.createdAt).getTime();
      return timeB - timeA;
    }
    return 0; 
  }) : [];

  if (isProfileLoading) {
    return <div className="flex justify-center items-center h-screen"><div className="w-10 h-10 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>;
  }

  return (
    <main className="min-h-screen bg-[#fbf9f9] text-gray-900 pb-20 pt-10 px-4 md:px-8 max-w-[1600px] mx-auto">
      
      {/* HEADER */}
      <section className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">Ý tưởng bạn đã lưu</h1>
        
        <div className="flex items-center gap-4">
          <div 
            onClick={() => navigate('/profile')}
            className="flex items-center gap-3 cursor-pointer p-1.5 pr-4 rounded-full hover:bg-gray-200 transition-colors"
            title="Đi tới Hồ sơ của bạn"
          >
            <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-300">
              <img src={profile?.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-gray-900 text-sm">{profile?.username || 'Người dùng'}</span>
              <span className="text-xs text-gray-500">{profile?.followerCount || 0} người đang theo dõi</span>
            </div>
          </div>

          <button onClick={() => alert('Chia sẻ hồ sơ!')} className="bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-sm px-4 py-2.5 rounded-full transition-colors">
            Chia sẻ hồ sơ
          </button>
        </div>
      </section>

      {/* THANH TABS VÀ NÚT TẠO */}
      <section className="mb-6 border-b border-gray-200 flex justify-between items-end">
        <div className="flex gap-8">
          <button 
            onClick={() => setActiveTab('pins')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'pins' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Ghim
          </button>
          <button 
            onClick={() => setActiveTab('boards')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'boards' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Bảng
          </button>
          <button 
            onClick={() => setActiveTab('collages')}
            className={`pb-3 border-b-[3px] font-bold text-sm transition-colors ${activeTab === 'collages' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
          >
            Ảnh ghép
          </button>
        </div>

        {/* MỚI: Nút (+) Dropdown đa năng */}
        <div className="relative mb-2">
          <button 
            onClick={() => setShowAddDropdown(!showAddDropdown)} 
            className={`w-10 h-10 rounded-full text-white flex items-center justify-center transition-colors shadow-md ${
              showAddDropdown 
                ? 'bg-gray-900 hover:bg-black' 
                : 'bg-[#b7001a] hover:bg-red-800'
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">add</span>
          </button>

          {showAddDropdown && (
            <div className="absolute top-12 right-0 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 py-2 animate-fade-in">
              <div className="px-4 py-2">
                <p className="text-xs font-semibold text-gray-500 mb-2">Tạo</p>
                
                <button 
                  onClick={() => { navigate('/create'); setShowAddDropdown(false); }} 
                  className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 transition-colors"
                >
                  Ghim
                </button>
                <button 
                  onClick={() => { setShowCreateBoardModal(true); setShowAddDropdown(false); }} 
                  className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 transition-colors"
                >
                  Bảng
                </button>
                <button 
                  onClick={() => { navigate('/create-collage'); setShowAddDropdown(false); }} 
                  className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 transition-colors"
                >
                  Ảnh ghép
                </button>
              </div>
            </div>
          )}
          {showAddDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowAddDropdown(false)}></div>}
        </div>
      </section>

      {/* NỘI DUNG TABS */}
      <section>
        {activeTab === 'pins' && (
          <div className="flex flex-col w-full">
            {/* ========================================== */}
            {/* MỚI: THANH TÌM KIẾM VÀ BỘ LỌC CHO GHIM       */}
            {/* ========================================== */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
              {/* Thanh Tìm kiếm */}
              <form 
                onSubmit={(e) => { e.preventDefault(); setPinSearchKeyword(pinSearchInput); }} 
                className="relative w-full sm:w-96"
              >
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
                <input 
                  type="text" 
                  value={pinSearchInput} 
                  onChange={(e) => setPinSearchInput(e.target.value)}
                  placeholder="Tìm kiếm ghim của bạn..." 
                  className="w-full bg-white border border-gray-200 text-gray-700 text-sm rounded-full py-2.5 pl-12 pr-4 focus:ring-2 focus:ring-[#b7001a]/50 outline-none transition-all shadow-sm"
                />
              </form>

              {/* Bộ lọc Sắp xếp */}
              <div className="relative">
                <button 
                  onClick={() => setShowPinSortDropdown(!showPinSortDropdown)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors z-20 shadow-sm ${showPinSortDropdown ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 hover:bg-gray-100 text-gray-700'}`}
                  title="Sắp xếp"
                >
                  <span className="material-symbols-outlined text-[20px]">tune</span>
                </button>
                
                {showPinSortDropdown && (
                  <div className="absolute top-12 right-0 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl z-30 py-2 animate-fade-in">
                    <div className="px-4 py-2">
                      <p className="text-xs font-semibold text-gray-500 mb-2">Sắp xếp theo</p>
                      <button onClick={() => {setPinSortOption('newest'); setShowPinSortDropdown(false)}} className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center text-sm transition-colors">
                        Mới nhất {pinSortOption === 'newest' && <span className="material-symbols-outlined text-[18px]">check</span>}
                      </button>
                      <button onClick={() => {setPinSortOption('a_z'); setShowPinSortDropdown(false)}} className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center text-sm transition-colors">
                        A đến Z {pinSortOption === 'a_z' && <span className="material-symbols-outlined text-[18px]">check</span>}
                      </button>
                      <button onClick={() => {setPinSortOption('z_a'); setShowPinSortDropdown(false)}} className="w-full text-left px-3 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center text-sm transition-colors">
                        Z đến A {pinSortOption === 'z_a' && <span className="material-symbols-outlined text-[18px]">check</span>}
                      </button>
                    </div>
                  </div>
                )}
                {showPinSortDropdown && <div className="fixed inset-0 z-20" onClick={() => setShowPinSortDropdown(false)}></div>}
              </div>
            </div>
            {/* Lưới ảnh Masonry */}
            {isPinsLoading ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
            ) : allPins.length > 0 ? (
              <>
                <div className="masonry-grid w-full">
                  {allPins.map(pin => <PinCard key={pin.id} pin={pin} />)}
                </div>
                {/* MỚI: Phần tử neo tự động tải dữ liệu cho tab Ghim */}
                {hasNextPage && (
                  <div ref={pinsRef} className="flex justify-center mt-10">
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
                <span className="material-symbols-outlined text-[48px] mb-4 opacity-50">push_pin</span>
                <p className="font-semibold">Bạn chưa có ghim nào.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'collages' && (
          <div className="flex flex-col w-full pt-4">
            {isDraftsLoading ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
            ) : (
              <div className="flex flex-col gap-12">
                
                {/* === KHU VỰC 1: BẢN NHÁP === */}
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Bản nháp ({drafts?.length || 0})</h2>
                  {drafts && drafts.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {drafts.map(draft => (
                        <div 
                          key={draft.id} 
                          onClick={() => navigate(`/create-collage/${draft.id}`)}
                          className="aspect-[3/4] bg-gray-100 rounded-2xl overflow-hidden cursor-pointer hover:shadow-lg transition-all group border border-gray-200"
                        >
                          {draft.previewImageUrl ? (
                            <img src={draft.previewImageUrl} alt="draft" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                              <span className="material-symbols-outlined text-[40px] mb-2">draft</span>
                              <span className="text-xs font-semibold">Trống</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm font-medium">Bạn chưa có bản nháp nào.</p>
                  )}
                </div>

                {/* === KHU VỰC 2: ĐÃ XUẤT BẢN === */}
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Đã xuất bản ({publishedCollages?.length || 0})</h2>
                  {isPublishedLoading ? (
                     <div className="flex justify-center py-5"><div className="w-6 h-6 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
                  ) : publishedCollages && publishedCollages.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {publishedCollages.map(item => (
                        <div 
                          key={item.id} 
                          // MỚI: Khi click vào thì dùng publishedPinId để bay sang trang chi tiết
                          onClick={() => navigate(`/pin/${item.publishedPinId}`)}
                          className="aspect-[3/4] bg-gray-100 rounded-2xl overflow-hidden cursor-pointer hover:shadow-lg transition-all group border border-gray-200"
                        >
                          {item.previewImageUrl && (
                            <img src={item.previewImageUrl} alt="published" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
                      <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                         <span className="material-symbols-outlined text-[48px] text-gray-300">content_cut</span>
                      </div>
                      <p className="font-bold text-gray-900">Bạn chưa xuất bản ảnh ghép nào</p>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        )}

        {activeTab === 'boards' && (
          <div className="flex flex-col">
            {/* Thanh công cụ phụ (Filter) */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex gap-2 relative">
                <button 
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors z-20 ${showSortDropdown ? 'bg-gray-900 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                >
                  <span className="material-symbols-outlined text-[20px]">tune</span>
                </button>
                
                {showSortDropdown && (
                  <div className="absolute top-12 left-0 w-64 bg-white border border-gray-100 rounded-2xl shadow-xl z-30 py-2 animate-fade-in">
                    <div className="px-4 py-2">
                      <p className="text-xs font-semibold text-gray-500 mb-2">Sắp xếp theo</p>
                      
                      <button onClick={() => {setBoardSortOption('a_z'); setShowSortDropdown(false)}} className="w-full text-left px-2 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center">
                        A đến Z {boardSortOption === 'a_z' && <span className="material-symbols-outlined text-[20px]">check</span>}
                      </button>
                      <button onClick={() => {setBoardSortOption('custom'); setShowSortDropdown(false)}} className="w-full text-left px-2 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center">
                        Tùy chỉnh {boardSortOption === 'custom' && <span className="material-symbols-outlined text-[20px]">check</span>}
                      </button>
                      <button onClick={() => {setBoardSortOption('last_saved'); setShowSortDropdown(false)}} className="w-full text-left px-2 py-2.5 hover:bg-gray-100 rounded-lg font-bold text-gray-900 flex justify-between items-center">
                        Đã thêm Ghim cuối cùng {boardSortOption === 'last_saved' && <span className="material-symbols-outlined text-[20px]">check</span>}
                      </button>
                    </div>
                  </div>
                )}
                {showSortDropdown && <div className="fixed inset-0 z-20" onClick={() => setShowSortDropdown(false)}></div>}
              </div>
            </div>

            {/* Danh sách Bảng */}
            {isBoardsLoading ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div></div>
            ) : sortedBoards && sortedBoards.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {sortedBoards.map(board => <BoardCard key={board.id} board={board} />)}
              </div>
            ) : (
              <div className="py-10 text-center text-gray-500 font-medium">Bạn chưa tạo bảng nào.</div>
            )}

            {/* TÍCH HỢP QUẢN LÝ Ý TƯỞNG CHƯA SẮP XẾP */}
            {profile && (
              <UnorganizedPinsManager 
                profileId={profile.id} 
                boards={boards} 
                isMyProfile={true} 
              />
            )}
          </div>
        )}
      </section>

      {/* ========================================== */}
      {/* MODAL TẠO BẢNG ĐẦY ĐỦ                      */}
      {/* ========================================== */}
      {showCreateBoardModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col transform scale-100 transition-all">
            
            <div className="p-6 pb-4 text-center relative flex-shrink-0 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 tracking-tight">Tạo bảng</h3>
              <button 
                onClick={() => setShowCreateBoardModal(false)}
                className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateBoard} className="p-6 flex flex-col gap-6 overflow-y-auto hide-scrollbar">
              
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2 ml-1">Tên bảng</label>
                <input 
                  type="text" autoFocus placeholder="Ví dụ: Thứ cần mua, Động vật..." 
                  value={newBoardName} onChange={(e) => setNewBoardName(e.target.value)}
                  className="w-full bg-white border-2 border-gray-200 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-0 transition-colors"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-gray-900">Đặt bảng này là bí mật</p>
                  <p className="text-xs text-gray-500 mt-0.5">Chỉ bạn và các cộng tác viên mới thấy bảng này.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" className="sr-only peer" checked={newBoardIsPrivate} onChange={(e) => setNewBoardIsPrivate(e.target.checked)} />
                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b7001a]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between gap-4 py-4 border-t border-gray-100">
                <div>
                  <p className="text-sm font-bold text-gray-900">Bảng nhóm</p>
                  <p className="text-xs text-gray-500 mt-0.5">Mời người khác cộng tác trên bảng này.</p>
                </div>
                {/* MỚI: Nút chuyển đổi trạng thái mời thay cho alert */}
                <button 
                  type="button" 
                  onClick={() => setWantsToInvite(!wantsToInvite)} 
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${wantsToInvite ? 'bg-red-50 text-[#b7001a]' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                >
                  <span className="material-symbols-outlined text-[20px]">person_add</span>
                </button>
              </div>

              <div className="mt-auto pt-4 border-t border-gray-100 flex-shrink-0">
                <button 
                  type="submit" 
                  disabled={createBoardMutation.isPending || !newBoardName.trim()}
                  className="w-full bg-[#b7001a] hover:bg-red-800 text-white font-bold text-base py-3.5 rounded-full transition-colors shadow-md disabled:opacity-50"
                >
                  {createBoardMutation.isPending ? 'Đang tạo...' : 'Tạo'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
      {/* ========================================== */}
      {/* MODAL MỜI CỘNG TÁC VIÊN (Bật lên sau khi tạo bảng) */}
      {/* ========================================== */}
      {newlyCreatedBoardId && (
        <InviteCollaboratorModal
          boardId={newlyCreatedBoardId}
          onClose={() => setNewlyCreatedBoardId(null)} 
        />
      )}
    </main>
  );
}