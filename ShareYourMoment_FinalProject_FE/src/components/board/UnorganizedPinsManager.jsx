import { useState, useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useInView } from 'react-intersection-observer'; // MỚI: Thêm hook theo dõi cuộn
import apiClient from '../../services/apiClient';

export default function UnorganizedPinsManager({ profileId, boards }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedPinIds, setSelectedPinIds] = useState([]);
  const [showBoardModal, setShowBoardModal] = useState(false);

  // MỚI: Thiết lập bộ theo dõi cho cuộn vô hạn ở khu vực quản lý ảnh chưa sắp xếp
  const { ref, inView } = useInView({
    threshold: 0.1,
  });

  // Gọi API lấy Ý tưởng chưa sắp xếp (API ta đã tạo ở backend)
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['unorganized-pins', profileId],
    queryFn: async ({ pageParam = 0 }) => {
      const res = await apiClient.get(`/api/pins/user/${profileId}/unorganized?page=${pageParam}&size=20`);
      return res.data;
    },
    getNextPageParam: (lastPage) => (!lastPage.isLast ? lastPage.pageNumber + 1 : undefined),
    enabled: !!profileId,
  });

  const unorganizedPins = data?.pages.flatMap(page => page.content) || [];

  // MỚI: Gọi hàm fetchNextPage khi cuộn đến phần tử neo
  useEffect(() => {
    if (inView && hasNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, fetchNextPage]);

  // Gọi API Bulk Save
  const bulkSaveMutation = useMutation({
    mutationFn: (boardId) => apiClient.post('/api/boards/bulk-save', { boardId, pinIds: selectedPinIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unorganized-pins', profileId] });
      // Reset state sau khi di chuyển thành công
      setIsSelectMode(false);
      setSelectedPinIds([]);
      setShowBoardModal(false);
    },
    onError: (err) => alert('Lỗi: ' + (err.response?.data?.message || 'Không thể lưu ảnh'))
  });

  const togglePinSelection = (pinId) => {
    setSelectedPinIds(prev => 
      prev.includes(pinId) ? prev.filter(id => id !== pinId) : [...prev, pinId]
    );
  };

  const cancelSelection = () => {
    setIsSelectMode(false);
    setSelectedPinIds([]);
  };

  if (isLoading || unorganizedPins.length === 0) return null; // Ẩn nếu không có ảnh thừa

  return (
    <div className="mt-12 pt-8 border-t border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Ý tưởng chưa sắp xếp</h2>
        {!isSelectMode && (
          <button 
            onClick={() => setIsSelectMode(true)}
            className="bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold text-sm px-6 py-2.5 rounded-full transition-colors"
          >
            Sắp xếp
          </button>
        )}
      </div>

      {/* Lưới ảnh */}
      {/* Lưới ảnh Masonry đồng bộ */}
      <div className="masonry-grid w-full">
        {unorganizedPins.map(pin => {
          const isSelected = selectedPinIds.includes(pin.id);
          return (
            <div 
              key={pin.id} 
              // ĐÃ SỬA LỖI LOGIN: Dùng navigate() mượt mà thay vì window.open()
              onClick={() => isSelectMode ? togglePinSelection(pin.id) : navigate(`/pin/${pin.id}`)}
              className={`masonry-item relative group rounded-xl overflow-hidden cursor-pointer transition-all ${isSelectMode && isSelected ? 'ring-4 ring-[#b7001a] scale-[0.98]' : 'hover:z-20 border border-gray-100 shadow-[0_10px_30px_rgba(183,0,26,0.04)]'}`}
            >
              <img src={pin.imageUrl} alt="pin" className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500" />
              
              {/* Lớp phủ đen (Overlay) chỉ hiện khi rê chuột lúc KHÔNG bật chế độ Sắp xếp */}
              {!isSelectMode && (
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              )}

              {/* Dấu tick V khi chọn ảnh */}
              {isSelectMode && (
                <div className="absolute top-3 right-3 z-10">
                  <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-[#b7001a] border-[#b7001a]' : 'bg-black/20 border-white group-hover:bg-black/40'}`}>
                    {isSelected && <span className="material-symbols-outlined text-white text-[16px] font-bold">check</span>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MỚI: Phần tử neo tự động nạp dữ liệu */}
      {hasNextPage && (
        <div ref={ref} className="flex justify-center mt-8">
          {isFetchingNextPage ? (
            <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
          ) : (
            <div className="h-8"></div>
          )}
        </div>
      )}

      {/* THANH CÔNG CỤ NỔI KHI ĐANG CHỌN ẢNH */}
      {isSelectMode && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.2)] px-6 py-4 flex items-center gap-8 z-50 animate-fade-in-up border border-gray-100">
          <span className="font-bold text-gray-900">Đã chọn {selectedPinIds.length}</span>
          <div className="flex gap-3">
            <button onClick={cancelSelection} className="px-6 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold text-sm rounded-full transition-colors">
              Hủy
            </button>
            <button 
              onClick={() => setShowBoardModal(true)} 
              disabled={selectedPinIds.length === 0}
              className="px-6 py-3.5 bg-[#b7001a] hover:bg-red-800 text-white font-bold text-sm rounded-full transition-colors disabled:opacity-50"
            >
              Tiếp theo
            </button>
          </div>
        </div>
      )}

      {/* MODAL: CHỌN BẢNG ĐỂ DI CHUYỂN */}
      {showBoardModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md flex flex-col h-[70vh] max-h-[600px] overflow-hidden">
            <div className="p-6 relative text-center border-b border-gray-100 flex-shrink-0">
              <h3 className="text-xl font-bold text-gray-900">Di chuyển đến một bảng</h3>
              <button onClick={() => setShowBoardModal(false)} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto flex-1 hide-scrollbar">
              <p className="text-xs font-bold text-gray-500 mb-3 ml-2 uppercase">Tất cả các bảng</p>
              {boards?.map(board => (
                <div 
                  key={board.id} 
                  onClick={() => bulkSaveMutation.mutate(board.id)}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                     <span className="material-symbols-outlined text-gray-500">space_dashboard</span>
                  </div>
                  <span className="font-bold text-gray-900 flex-1">{board.name}</span>
                  {board.isPrivate && <span className="material-symbols-outlined text-[18px] text-gray-400">lock</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}