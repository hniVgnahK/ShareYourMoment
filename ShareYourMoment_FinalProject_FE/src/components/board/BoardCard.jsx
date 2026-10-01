import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import EditBoardModal from './EditBoardModal';

export default function BoardCard({ board }) {
  const navigate = useNavigate();
  const covers = board.coverImages || [];
  // Khai báo state bật/tắt Modal
  const [showEditModal, setShowEditModal] = useState(false);
  // Chỉ OWNER mới được thấy nút Edit
  const isOwner = board.currentUserRole === 'OWNER';

  return (
    <>
      <div 
        onClick={() => navigate(`/board/${board.id}`)}
        className="flex flex-col gap-2 cursor-pointer group"
      >
        <div className="relative w-full aspect-[4/3] rounded-[1.5rem] overflow-hidden flex gap-[2px] bg-gray-100">
          <div className="w-2/3 h-full bg-gray-200 overflow-hidden">
            {covers[0] && <img src={covers[0]} alt="cover 1" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />}
          </div>
          <div className="w-1/3 flex flex-col gap-[2px]">
            <div className="h-1/2 bg-gray-200 overflow-hidden">
               {covers[1] && <img src={covers[1]} alt="cover 2" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />}
            </div>
            <div className="h-1/2 bg-gray-200 overflow-hidden">
               {covers[2] && <img src={covers[2]} alt="cover 3" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" />}
            </div>
          </div>
          <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

          {/* ICON CÂY BÚT (Chỉ hiện khi hover và là OWNER) */}
          {isOwner && (
            <button 
              onClick={(e) => {
                e.stopPropagation(); // Tránh việc click vào nút bị tính là click vào cả thẻ Bảng
                setShowEditModal(true);
              }}
              className="absolute bottom-3 right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-gray-100 shadow-lg z-10"
            >
              <span className="material-symbols-outlined text-[20px] text-gray-700">edit</span>
            </button>
          )}
        </div>
        
        <div className="px-1 mt-1">
          <h3 className="text-[17px] font-bold text-gray-900 truncate tracking-tight">{board.name}</h3>
          <div className="flex items-center gap-2 text-xs text-gray-500 font-semibold mt-0.5">
            <span>{covers.length} Ghim</span>
            {board.isPrivate && <span className="material-symbols-outlined text-[14px]">lock</span>}
          </div>
        </div>
      </div>

      {/* RENDER MODAL */}
      {showEditModal && <EditBoardModal board={board} onClose={() => setShowEditModal(false)} />}
    </>
  );
}