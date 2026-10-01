import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import SavePinDropdown from '../board/SavePinDropdown';
import useAuthStore from '../../store/authStore';
import QuickEditPinModal from './QuickEditPinModal';

export default function PinCard({ pin }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  // State quản lý việc ẩn/hiện Modal Edit
  const [showEditModal, setShowEditModal] = useState(false);

  return (
    <div className="masonry-item relative group rounded-xl bg-white shadow-[0_10px_30px_rgba(183,0,26,0.04)] hover:z-20 border border-gray-100">
      {/* Bao bọc ảnh bằng Link để sau này click vào sẽ sang trang Chi tiết */}
      <Link to={`/pin/${pin.id}`} data-testid="pin-card-item" className="relative block overflow-hidden rounded-xl cursor-zoom-in">
        <img 
          src={pin.imageUrl} 
          alt={pin.title || 'Pin image'} 
          className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105" 
        />
        {/* Lớp phủ đen (Overlay) hiện ra khi rê chuột */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
      </Link>
      {/* SỬA LỖI 1: Đặt Component Dropdown RA NGOÀI thẻ Link để tránh lỗi click bị nhảy trang */}
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
        {isAuthenticated ? (
          <SavePinDropdown pinId={pin.id} />
        ) : (
          <button 
            onClick={() => navigate('/login')}
            className="bg-[#b7001a] text-white font-bold text-sm px-5 py-2.5 rounded-full hover:bg-red-800 transition-colors shadow-md"
          >
            Save
          </button>
        )}
      </div>
      {/* MỚI: NÚT EDIT HÌNH CÂY BÚT (Góc dưới cùng bên phải) */}
      {isAuthenticated && (
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-[5] flex gap-2">
          {/* Nút chia sẻ (Giao diện phụ họa thêm cho giống Pinterest) */}
          <button 
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); alert('Copy link thành công!'); }}
            className="w-8 h-8 md:w-9 md:h-9 bg-white/90 hover:bg-white text-gray-800 rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105"
            title="Chia sẻ"
          >
            <span className="material-symbols-outlined text-[18px]">ios_share</span>
          </button>

          {/* Nút Cây Bút gọi Modal Edit */}
          <button 
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowEditModal(true); }}
            className="w-8 h-8 md:w-9 md:h-9 bg-white/90 hover:bg-white text-gray-800 rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105"
            title="Chỉnh sửa nhanh"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
        </div>
      )}
      {/* HIỂN THỊ MODAL EDIT NẾU ĐƯỢC BẬT */}
      {showEditModal && (
        <QuickEditPinModal 
          pin={pin} 
          onClose={() => setShowEditModal(false)} 
        />
      )}
    </div>
  );
}