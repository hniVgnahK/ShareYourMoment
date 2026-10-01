import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query'; // MỚI IMPORT
import useAuthStore from '../../store/authStore';
import apiClient from '../../services/apiClient'; // MỚI IMPORT

export default function Topbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  // SỬA: Khởi tạo biến queryClient để can thiệp vào bộ nhớ đệm
  const queryClient = useQueryClient();
  // State cho Avatar Dropdown
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // ==========================================
  // MỚI: STATE VÀ LOGIC CHO THANH TÌM KIẾM
  // ==========================================
  const searchRef = useRef(null);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  // 1. Kỹ thuật Debounce: Tránh gọi API liên tục khi user đang gõ nhanh
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 500); // Đợi user dừng gõ 0.5s rồi mới cập nhật từ khóa để gọi API
    return () => clearTimeout(timer);
  }, [keyword]);

  // 2. Gọi API Quick Search
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['quick-search', debouncedKeyword],
    queryFn: async () => (await apiClient.get(`/api/search/quick?q=${debouncedKeyword}`)).data,
    enabled: debouncedKeyword.trim().length > 0, // Chỉ gọi API khi có từ khóa
  });

  // 3. Xử lý khi nhấn Enter
  const handleSearchEnter = (e) => {
    if (e.key === 'Enter' && keyword.trim()) {
      setShowSearchDropdown(false);
      // Chuyển hướng sang trang Explore và truyền từ khóa lên URL
      navigate(`/explore?q=${encodeURIComponent(keyword.trim())}`);
      // Lựa chọn: Có thể setKeyword('') nếu bạn muốn xóa chữ sau khi search, 
      // nhưng thường để lại chữ sẽ tốt cho UX hơn.
    }
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login');
  };

  // ==========================================
  // XỬ LÝ CLICK RA NGOÀI ĐỂ ĐÓNG CÁC DROPDOWN
  // ==========================================
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Đóng menu Avatar
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
      // Đóng menu Tìm kiếm nhanh
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-[72px] w-full bg-white flex items-center justify-between px-6 z-[60] flex-shrink-0 border-b border-gray-100">
      
      {/* ========================================== */}
      {/* KHU VỰC SEARCH BAR (Đã tích hợp Dropdown)    */}
      {/* ========================================== */}
      <div className="flex-1 max-w-3xl relative" ref={searchRef}>
        <div className="flex items-center bg-[#efeded] hover:bg-[#e3e2e2] rounded-full px-4 py-3 focus-within:ring-2 focus-within:ring-[#b7001a]/50 focus-within:bg-white transition-all duration-200">
          <span className="material-symbols-outlined text-gray-500 mr-2 text-[22px]">search</span>
          <input 
            type="text" 
            placeholder="Tìm kiếm ý tưởng, người dùng hoặc thẻ..." 
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setShowSearchDropdown(true); // Hiển thị dropdown khi bắt đầu gõ
            }}
            onFocus={() => {
              if (keyword.trim()) setShowSearchDropdown(true);
            }}
            onKeyDown={handleSearchEnter}
            className="w-full bg-transparent border-none outline-none text-[15px] font-medium text-gray-900 placeholder-gray-500 focus:ring-0"
          />
          {keyword && (
            <button 
              onClick={() => { setKeyword(''); setShowSearchDropdown(false); }} 
              className="flex items-center justify-center w-6 h-6 rounded-full hover:bg-gray-300 text-gray-500 transition-colors ml-2"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        {/* BẢNG DROPDOWN TÌM KIẾM NHANH */}
        {showSearchDropdown && keyword.trim().length > 0 && (
          <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden z-[100] max-h-[80vh] overflow-y-auto hide-scrollbar">
            {isSearching ? (
              <div className="flex justify-center items-center py-10">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-[#b7001a] rounded-full animate-spin"></div>
              </div>
            ) : searchResults ? (
              <div className="p-4">
                
                {/* 1. KẾT QUẢ: MỌI NGƯỜI */}
                {searchResults.users && searchResults.users.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">Mọi người</h3>
                    <div className="flex flex-col gap-1">
                      {searchResults.users.map(u => (
                        <div 
                          key={`user-${u.id}`} 
                          onClick={() => { setShowSearchDropdown(false); navigate(`/profile/${u.id}`); }}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 cursor-pointer transition-colors"
                        >
                          <img src={u.avatarUrl || 'https://via.placeholder.com/150'} alt="avatar" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                          <span className="text-sm font-bold text-gray-900">{u.username}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. KẾT QUẢ: ẢNH (GHIM) */}
                {searchResults.pins && searchResults.pins.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">Ghim</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {searchResults.pins.map(p => (
                        <div 
                          key={`pin-${p.id}`} 
                          onClick={() => { setShowSearchDropdown(false); navigate(`/pin/${p.id}`); }}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 cursor-pointer transition-colors group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-gray-200 flex-shrink-0 overflow-hidden">
                             <img src={p.imageUrl} alt="pin" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate group-hover:text-[#b7001a] transition-colors">{p.title || 'Untitled'}</p>
                            <p className="text-xs text-gray-500 truncate mt-0.5">Bởi {p.authorName}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. NẾU KHÔNG CÓ KẾT QUẢ */}
                {(!searchResults.users?.length && !searchResults.pins?.length) && (
                  <div className="text-center py-8">
                    <span className="material-symbols-outlined text-[40px] text-gray-300 mb-2">search_off</span>
                    <p className="text-sm font-medium text-gray-500">Không tìm thấy kết quả nào cho "{keyword}"</p>
                  </div>
                )}

                {/* NÚT XEM TẤT CẢ KẾT QUẢ */}
                {(searchResults.users?.length > 0 || searchResults.pins?.length > 0) && (
                   <button 
                     onClick={() => handleSearchEnter({ key: 'Enter' })} // Giả lập nhấn Enter
                     className="w-full mt-4 py-3 bg-gray-50 hover:bg-gray-100 text-[#b7001a] font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
                   >
                     <span className="material-symbols-outlined text-[20px]">search</span>
                     Nhấn Enter để xem tất cả kết quả
                   </button>
                )}

              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* ========================================== */}
      {/* Right Side: Avatar & Dropdown (GIỮ NGUYÊN)   */}
      {/* ========================================== */}
      <div className="ml-6 relative" ref={dropdownRef}>
        <button 
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center justify-center w-11 h-11 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-[#b7001a]/50"
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="Avatar" className="w-full h-full rounded-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-gray-600">person</span>
          )}
        </button>

        {showDropdown && (
          <div className="absolute right-0 mt-3 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
            <div className="px-5 py-3 border-b border-gray-100 mb-2">
              <p className="text-sm font-bold text-gray-900 truncate">{user?.email || 'User'}</p>
              <p className="text-xs text-gray-500 mt-1 font-medium">{user?.role === 'ADMIN' ? 'Administrator' : 'Community Member'}</p>
            </div>
            
            {user?.role === 'ADMIN' && (
              <button 
                onClick={() => { setShowDropdown(false); navigate('/admin/dashboard'); }}
                className="w-full flex items-center gap-3 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#b7001a] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
                Admin Dashboard
              </button>
            )}

            {/* MỚI: Dành cho MOD */}
            {user?.role === 'MOD' && (
              <button 
                onClick={() => { setShowDropdown(false); navigate('/mod/dashboard'); }}
                className="w-full flex items-center gap-3 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#b7001a] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>shield</span>
                Mod Dashboard
              </button>
            )}
            
            <button 
              onClick={() => { setShowDropdown(false); navigate('/profile'); }}
              className="w-full flex items-center gap-3 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#b7001a] transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">account_circle</span>
              Edit Profile
            </button>

            <div className="my-2 border-t border-gray-100"></div>

            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}