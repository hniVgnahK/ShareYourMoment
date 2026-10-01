import { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import apiClient from '../services/apiClient';
import useAuthStore from '../store/authStore';
import PinCard from '../components/pin/PinCard';

export default function Home() {
  const { isAuthenticated } = useAuthStore();

  // 1. Cấu hình Intersection Observer (Bộ theo dõi phần tử)
  // Khi phần tử gắn 'ref' này xuất hiện trên màn hình, 'inView' sẽ biến thành true
  const { ref, inView } = useInView({
    threshold: 0.1, // Chạm mốc 10% phần tử là kích hoạt
  });

  // 2. Hàm gọi API lấy danh sách ảnh (nhận thêm tham số pageParam từ React Query)
  const fetchPins = async (pageParam) => {
    const endpoint = isAuthenticated ? '/api/pins/feed' : '/api/pins';
    const response = await apiClient.get(endpoint, {
      params: { 
        page: pageParam, // Sử dụng trang do React Query truyền vào
        size: 20 
      }
    });
    return response.data;
  };

  // 3. Sử dụng useInfiniteQuery thay vì useQuery
  const {
    data,
    isLoading,
    isError,
    fetchNextPage, // Hàm gọi trang tiếp theo
    hasNextPage,   // Cờ kiểm tra xem còn trang nào không (dựa vào hàm getNextPageParam bên dưới)
    isFetchingNextPage, // Trạng thái đang tải trang tiếp theo
  } = useInfiniteQuery({
    queryKey: ['pins', isAuthenticated ? 'personalized' : 'global'],
    queryFn: ({ pageParam = 0 }) => fetchPins(pageParam),
    // Hàm này quyết định xem trang tiếp theo là số mấy, nếu isLast = true thì trả về undefined (hết dữ liệu)
    getNextPageParam: (lastPage) => {
      if (lastPage.isLast) {
        return undefined;
      }
      return lastPage.pageNumber + 1;
    },
    // MỚI: Tắt tính năng tự động gọi lại API khi Component render lại (mount)
    refetchOnMount: false,
  });

  // 4. Lắng nghe sự kiện cuộn: Nếu cuộn tới đáy (inView = true) và còn trang tiếp theo, thì gọi API
  useEffect(() => {
    if (inView && hasNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, fetchNextPage]);

  return (
    <div className="flex max-w-[1920px] mx-auto p-4 md:p-12 min-h-screen bg-[#fbf9f9]">
      
      {/* KHU VỰC BẢNG TIN CHÍNH */}
      <main className="flex-1 w-full">
        {isLoading ? (
          // Hiệu ứng tải lần đầu tiên
          <div className="py-10 flex justify-center">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
          </div>
        ) : isError ? (
          <div className="text-center py-10 text-red-500 font-semibold">
            Không thể tải bảng tin. Vui lòng thử lại sau.
          </div>
        ) : (
          <>
            <div className="masonry-grid w-full">
              {/* Lưu ý: data của useInfiniteQuery là một mảng 'pages', mỗi page chứa DTO trả về */}
              {data?.pages.map((page, pageIndex) => (
                /* React Fragment để bọc các phần tử con */
                <span key={pageIndex} className="contents">
                  {page.content.map((pin) => (
                    <PinCard key={pin.id} pin={pin} />
                  ))}
                </span>
              ))}
            </div>

            {/* PHẦN TỬ NEO (ANCHOR ELEMENT) ĐỂ BẮT SỰ KIỆN CUỘN */}
            {/* Nếu còn trang tiếp theo, gắn 'ref' vào đây để theo dõi */}
            {hasNextPage && (
              <div ref={ref} className="py-8 flex justify-center w-full mt-4">
                {isFetchingNextPage ? (
                  // Đang tải thì hiện con quay
                  <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
                ) : (
                  // Đã tải xong nhưng chưa cuộn tới (ẩn đi cho mượt)
                  <div className="h-8"></div>
                )}
              </div>
            )}

            {/* Thông báo khi hết sạch dữ liệu */}
            {!hasNextPage && data?.pages[0]?.content.length > 0 && (
              <div className="py-12 flex flex-col items-center justify-center text-gray-500 w-full mt-4 border-t border-gray-200/50">
                <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">check_circle</span>
                <p className="font-medium text-sm">Bạn đã xem hết tất cả bài viết!</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}