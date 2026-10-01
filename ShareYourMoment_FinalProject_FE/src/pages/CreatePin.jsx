import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';

export default function CreatePin() {
  const navigate = useNavigate();
  // Khai báo hook để đọc URL
  const [searchParams] = useSearchParams(); 
  const initialBoardId = searchParams.get('boardId');
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  // States cho form
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Đặt giá trị mặc định từ URL (nếu có)
  const [selectedBoardId, setSelectedBoardId] = useState(initialBoardId ? Number(initialBoardId) : '');
  
  // States cho Custom Dropdown "Chọn Bảng"
  const [isBoardDropdownOpen, setIsBoardDropdownOpen] = useState(false);

  // States cho Modal "Tạo Bảng Nhanh"
  const [showCreateBoardModal, setShowCreateBoardModal] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardIsPrivate, setNewBoardIsPrivate] = useState(false);

  // States cho Tags
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // States quản lý Loading
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. API: Lấy danh sách Bảng của user hiện tại
  const { data: boards } = useQuery({
    queryKey: ['my-boards'],
    queryFn: async () => {
      const response = await apiClient.get('/api/boards/my-boards');
      return response.data;
    }
  });

  // 2. API: Lấy gợi ý Tags (Chỉ gọi khi tagInput có độ dài > 0)
  const { data: suggestedTags } = useQuery({
    queryKey: ['tag-suggestions', tagInput],
    queryFn: async () => {
      if (!tagInput.trim()) return [];
      const response = await apiClient.get(`/api/tags/suggest?q=${tagInput}`);
      return response.data;
    },
    enabled: tagInput.trim().length > 0,
  });

  // 3. API: Tạo Bảng Nhanh (MỚI)
  const createBoardMutation = useMutation({
    mutationFn: (newBoardData) => apiClient.post('/api/boards', newBoardData),
    onSuccess: (response) => {
      // Làm mới danh sách bảng
      queryClient.invalidateQueries({ queryKey: ['my-boards'] });
      // Tự động chọn bảng vừa tạo
      setSelectedBoardId(response.data.id);
      // Đóng modal và reset form
      setShowCreateBoardModal(false);
      setNewBoardName('');
      setNewBoardIsPrivate(false);
    },
    onError: (error) => {
      alert("Lỗi tạo bảng: " + (error.response?.data?.message || "Vui lòng thử lại"));
    }
  });

  // --- XỬ LÝ ẢNH (KÉO THẢ & CHỌN) ---
  const handleFile = (selectedFile) => {
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
    } else {
      alert('Vui lòng chọn file hình ảnh hợp lệ (JPG, PNG, GIF...).');
    }
  };

  const handleDragOver = (e) => { e.preventDefault(); };
  const handleDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  };
  const removeImage = () => {
    setFile(null);
    setPreviewUrl(null);
  };

  // --- XỬ LÝ TAGS ---
  const handleAddTag = (tagToAdd) => {
    const standardized = tagToAdd.trim().toLowerCase();
    if (standardized && !tags.includes(standardized)) {
      setTags([...tags, standardized]);
    }
    setTagInput('');
    setShowSuggestions(false);
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Ngăn form submit
      handleAddTag(tagInput);
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  // --- SUBMIT TẠO BẢNG NHANH ---
  const handleCreateBoard = (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    createBoardMutation.mutate({
      name: newBoardName,
      description: '', 
      isPrivate: newBoardIsPrivate
    });
  };

  // --- SUBMIT FORM ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Vui lòng tải lên một bức ảnh!');
    if (!selectedBoardId) return alert('Vui lòng chọn một Bảng để lưu ảnh!');

    try {
      setIsSubmitting(true);

      // Bước 1: Upload Ảnh lên Cloudinary
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await apiClient.post('/api/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const imageUrl = uploadRes.data.url;

      // Bước 2: Tạo Pin mới trong hệ thống
      const pinRes = await apiClient.post('/api/pins', {
        imageUrl: imageUrl,
        title: title,
        description: description,
        userTags: tags
      });
      const newPinId = pinRes.data.id;

      // Bước 3: Ghim Pin vừa tạo vào Bảng đã chọn
      await apiClient.post('/api/boards/save-pin', {
        boardId: selectedBoardId,
        pinId: newPinId
      });

      // Thành công -> Đá sang trang chi tiết ảnh
      navigate(`/pin/${newPinId}`);

    } catch (error) {
      // 1. Lấy dữ liệu lỗi từ phản hồi của Backend
      const errorData = error.response?.data;
      
      // 2. Trích xuất đúng thông báo (Kiểm tra xem nó là object chứa 'message' hay là chuỗi thuần)
      const errorMessage = errorData?.message || (typeof errorData === 'string' ? errorData : 'Có lỗi xảy ra khi tạo ảnh');
      
      // 3. Hiển thị thông báo lên hộp thoại
      alert("Lỗi: " + errorMessage);
      
      // Dừng vòng quay loading
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#fbf9f9] text-gray-900 min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-red-100/50 rounded-full blur-[120px] pointer-events-none -z-10"></div>
      
      {/* Header */}
      <header className="sticky top-0 w-full z-50 flex justify-between items-center px-4 py-4 md:px-8 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors group">
          <span className="material-symbols-outlined group-hover:-translate-x-1 transition-transform">arrow_back</span>
          <span className="hidden sm:inline font-semibold">Hủy</span>
        </button>
        <h1 className="text-xl font-bold text-gray-900 absolute left-1/2 -translate-x-1/2">Tạo mới</h1>
        <div className="w-10"></div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-start justify-center p-4 md:p-8 w-full max-w-[1200px] mx-auto">
        <div className="w-full flex flex-col lg:flex-row gap-8">
          
          {/* CỘT TRÁI: UPLOAD ẢNH */}
          <div className="w-full lg:w-5/12 flex flex-col gap-4">
            {!previewUrl ? (
              <div 
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current.click()}
                className="w-full aspect-[3/4] rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 flex flex-col items-center justify-center p-6 text-center transition-all hover:bg-gray-100 hover:border-[#b7001a] cursor-pointer group"
              >
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-[#b7001a] text-[32px]">upload</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Kéo thả hoặc nhấp để tải ảnh lên</h3>
                <p className="text-sm text-gray-500 mb-6">Đề xuất sử dụng tệp .jpg chất lượng cao kích thước dưới 20MB</p>
                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={(e) => handleFile(e.target.files[0])} />
              </div>
            ) : (
              <div className="w-full flex flex-col gap-4">
                <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden shadow-lg group bg-gray-100 flex items-center justify-center">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={removeImage} className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center text-gray-700 hover:text-red-600 shadow-sm transition-all">
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: FORM ĐIỀN THÔNG TIN */}
          <div className="w-full lg:w-7/12 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 flex flex-col">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6 flex-grow">
              
              {/* Tiêu đề */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-gray-700 ml-1">Tiêu đề</label>
                <input 
                  type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="Thêm tiêu đề cho bức ảnh..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all font-bold text-lg"
                />
              </div>

              {/* Mô tả */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-gray-700 ml-1">Mô tả chi tiết</label>
                <textarea 
                  value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kể cho mọi người nghe về câu chuyện của bức ảnh này..." rows="4"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all resize-none"
                ></textarea>
              </div>

              {/* === BẢNG (CUSTOM DROPDOWN MATCHING PINTEREST) === */}
              <div className="flex flex-col gap-2 relative">
                <label className="text-sm font-semibold text-gray-700 ml-1 text-[#b7001a]">Chọn bảng để lưu *</label>
                
                {/* Khung hiển thị thả xuống */}
                <div 
                  onClick={() => setIsBoardDropdownOpen(!isBoardDropdownOpen)}
                  className="w-full bg-white border-2 border-gray-200 hover:border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none transition-all font-semibold flex justify-between items-center cursor-pointer"
                >
                  <span>
                    {selectedBoardId && boards ? boards.find(b => b.id === selectedBoardId)?.name : '-- Hãy chọn một bảng --'}
                  </span>
                  <span className="material-symbols-outlined text-gray-500">expand_more</span>
                </div>

                {/* Danh sách thả xuống */}
                {isBoardDropdownOpen && (
                  <div className="absolute top-[100%] left-0 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 flex flex-col overflow-hidden animate-fade-in">
                    
                    {/* Phần 1: Danh sách các bảng (Cuộn được, hiển thị tối đa ~4 item) */}
                    <div className="max-h-[220px] overflow-y-auto hide-scrollbar p-2">
                      <p className="text-xs font-bold text-gray-400 mb-2 px-2 uppercase tracking-wide">Tất cả các bảng</p>
                      {boards?.map(board => {
                        // Nhận diện Bảng chỉ có quyền xem
                        const isViewer = board.currentUserRole === 'VIEWER'; 
                        
                        return (
                          <div 
                            key={board.id} 
                            onClick={() => { 
                              // Chỉ cho phép chọn nếu KHÔNG PHẢI là VIEWER
                              if (!isViewer) {
                                setSelectedBoardId(board.id); 
                                setIsBoardDropdownOpen(false); 
                              }
                            }}
                            className={`px-3 py-3 rounded-xl flex justify-between items-center transition-colors ${
                              isViewer ? 'opacity-50 cursor-not-allowed bg-gray-50' : 
                              selectedBoardId === board.id ? 'bg-red-50 cursor-pointer' : 'hover:bg-gray-100 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={`font-semibold ${selectedBoardId === board.id && !isViewer ? 'text-[#b7001a]' : 'text-gray-800'}`}>
                                {board.name}
                              </span>
                              {/* Icon Cảnh báo Không có quyền */}
                              {isViewer && <span className="material-symbols-outlined text-[16px] text-red-500" title="Bạn chỉ có quyền xem bảng này">visibility_off</span>}
                            </div>
                            {board.isPrivate && <span className="material-symbols-outlined text-[18px] text-gray-400">lock</span>}
                          </div>
                        )
                      })}
                    </div>

                    {/* Phần 2: Nút Tạo bảng (Cố định ở đáy dropdown) */}
                    <div 
                      onClick={() => { setShowCreateBoardModal(true); setIsBoardDropdownOpen(false); }}
                      className="px-4 py-4 border-t border-gray-100 hover:bg-gray-50 cursor-pointer flex items-center gap-3 text-gray-900 font-bold transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#b7001a] text-white flex items-center justify-center">
                        <span className="material-symbols-outlined text-[20px]">add</span>
                      </div>
                      Tạo bảng
                    </div>
                  </div>
                )}
                {/* Lớp phủ tàng hình để click ra ngoài thì đóng dropdown */}
                {isBoardDropdownOpen && (
                  <div className="fixed inset-0 z-10" onClick={() => setIsBoardDropdownOpen(false)}></div>
                )}
              </div>

              {/* Tag (Từ khóa) */}
              <div className="flex flex-col gap-1 relative">
                <label className="text-sm font-semibold text-gray-700 ml-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-gray-500">sell</span> 
                  Gắn thẻ (Tags)
                </label>
                
                {/* Khu vực hiển thị thẻ đã chọn */}
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map(tag => (
                    <span key={tag} className="bg-gray-100 text-gray-800 text-sm font-medium px-3 py-1 rounded-full flex items-center gap-1 border border-gray-200">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="text-gray-500 hover:text-red-500 flex items-center">
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </span>
                  ))}
                </div>

                {/* Input nhập thẻ */}
                <input 
                  type="text" value={tagInput}
                  onChange={(e) => { setTagInput(e.target.value); setShowSuggestions(true); }}
                  onKeyDown={handleTagKeyDown}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)} // Delay để click dropdown hoạt động
                  placeholder="Nhập từ khóa và nhấn Enter..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:outline-none focus:border-[#b7001a] focus:ring-1 focus:ring-[#b7001a] transition-all"
                />

                {/* Dropdown Gợi ý Thẻ */}
                {showSuggestions && suggestedTags && suggestedTags.length > 0 && (
                  <div className="absolute top-[100%] left-0 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-10 overflow-hidden">
                    {suggestedTags.map((sugTag) => (
                      <div 
                        key={sugTag} 
                        onClick={() => handleAddTag(sugTag)}
                        className="px-4 py-2 hover:bg-red-50 cursor-pointer text-gray-700 font-medium transition-colors"
                      >
                        {sugTag}
                      </div>
                    ))}
                  </div>
                )}
                <span className="text-xs text-gray-500 ml-1 mt-1">Hệ thống AI sẽ tự động phân tích ảnh và thêm các thẻ khác.</span>
              </div>

              {/* Spacer */}
              <div className="flex-grow"></div>

              {/* Nút Đăng */}
              <div className="mt-6 flex justify-end">
                <button 
                  type="submit" 
                  disabled={isSubmitting || !file || !selectedBoardId}
                  className="bg-[#b7001a] text-white font-bold text-base px-8 py-3.5 rounded-full hover:bg-red-800 transition-all shadow-md disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <><span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> Đang xử lý...</>
                  ) : (
                    <>Đăng Ảnh <span className="material-symbols-outlined text-[18px]">send</span></>
                  )}
                </button>
              </div>

            </form>
          </div>

        </div>
      </main>
      {/* ========================================== */}
      {/* MODAL TẠO BẢNG NHANH                           */}
      {/* ========================================== */}
      {showCreateBoardModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Tạo bảng</h3>
            <form onSubmit={handleCreateBoard} className="flex flex-col gap-5">
              
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-gray-700">Tên bảng</label>
                <input 
                  type="text" 
                  value={newBoardName} 
                  onChange={(e) => setNewBoardName(e.target.value)}
                  placeholder="Ví dụ: Công thức nấu ăn" 
                  required
                  className="w-full border-2 border-gray-200 rounded-xl py-3 px-4 text-sm focus:border-[#b7001a] focus:ring-0 focus:outline-none transition-colors font-semibold" 
                />
              </div>

              <div className="flex items-center justify-between mt-2">
                <div className="flex flex-col">
                  <span className="font-bold text-gray-900 text-sm">Giữ bí mật bảng này</span>
                  <span className="text-xs text-gray-500">Chỉ có bạn và cộng tác viên mới có thể xem.</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={newBoardIsPrivate} onChange={() => setNewBoardIsPrivate(!newBoardIsPrivate)} />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b7001a]"></div>
                </label>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreateBoardModal(false)} className="px-5 py-3 rounded-full bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 transition-colors">
                  Hủy
                </button>
                <button type="submit" disabled={!newBoardName.trim() || createBoardMutation.isPending} className="px-5 py-3 rounded-full bg-[#b7001a] hover:bg-red-800 font-bold text-white transition-colors disabled:opacity-50">
                  {createBoardMutation.isPending ? 'Đang tạo...' : 'Tạo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}