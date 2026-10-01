import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Stage, Layer, Image as KonvaImage, Transformer, Text, Rect, Group, Line } from 'react-konva';
import useImage from 'use-image';
import { v4 as uuidv4 } from 'uuid';
import { useQuery, useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';

// === 1. COMPONENT ẢNH ===
const URLImage = ({ imageProps, isSelected, onSelect, onChange, tool }) => {
  const isExternal = imageProps.src && imageProps.src.startsWith('http');
  const [img] = useImage(imageProps.src, isExternal ? 'anonymous' : undefined);
  const shapeRef = useRef();
  const trRef = useRef();

  useEffect(() => {
    if (isSelected && trRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  return (
    <>
      <KonvaImage
        onClick={onSelect} onTap={onSelect} ref={shapeRef} {...imageProps} image={img} 
        draggable={tool === 'select'}
        onDragEnd={(e) => { onChange({ ...imageProps, x: e.target.x(), y: e.target.y() }); }}
        onTransformEnd={() => {
          const node = shapeRef.current;
          const scaleX = node.scaleX(); const scaleY = node.scaleY();
          node.scaleX(1); node.scaleY(1);
          onChange({
            ...imageProps, x: node.x(), y: node.y(),
            width: Math.max(5, node.width() * scaleX), height: Math.max(5, node.height() * scaleY),
            rotation: node.rotation()
          });
        }}
      />
      {isSelected && <Transformer ref={trRef} boundBoxFunc={(oldBox, newBox) => newBox} />}
    </>
  );
};

// === 2. COMPONENT CHỮ CÓ NỀN ===
const URLText = ({ textProps, isSelected, onSelect, onDblClick, onChange, tool, isEditing }) => {
  const shapeRef = useRef();
  const trRef = useRef();

  useEffect(() => {
    if (isSelected && trRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  return (
    <>
      <Group
        onClick={onSelect} onTap={onSelect} onDblClick={onDblClick} onDblTap={onDblClick}
        ref={shapeRef}
        x={textProps.x} y={textProps.y} rotation={textProps.rotation}
        scaleX={textProps.scaleX} scaleY={textProps.scaleY}
        draggable={tool === 'select'}
        onDragEnd={(e) => { onChange({ ...textProps, x: e.target.x(), y: e.target.y() }); }}
        onTransformEnd={() => {
          const node = shapeRef.current;
          onChange({ ...textProps, x: node.x(), y: node.y(), scaleX: node.scaleX(), scaleY: node.scaleY(), rotation: node.rotation() });
        }}
      >
        <Rect
          width={textProps.width} height={textProps.height}
          fill={textProps.bgColor}
          cornerRadius={8}
          opacity={isEditing ? 0 : 1} 
        />
        <Text
          text={textProps.text} // Nếu rỗng, Canvas sẽ không vẽ gì cả (Đúng ý đồ)
          width={textProps.width} height={textProps.height}
          fill={textProps.color}
          fontSize={textProps.fontSize}
          fontFamily={textProps.fontFamily || 'sans-serif'} // Hỗ trợ Font chữ
          align={textProps.align || 'center'} // Hỗ trợ Căn lề
          verticalAlign="middle"
          padding={10}
          opacity={isEditing ? 0 : 1} 
        />
      </Group>
      {isSelected && !isEditing && (
        <Transformer ref={trRef} boundBoxFunc={(oldBox, newBox) => newBox} />
      )}
    </>
  );
};

// === COMPONENT CHÍNH ===
export default function CreateCollage() {
  const navigate = useNavigate();
  const { id: urlDraftId } = useParams(); 
  const queryClient = useQueryClient();
  const stageRef = useRef(null);
  
  const [currentDraftId, setCurrentDraftId] = useState(urlDraftId || null);

  // === DỮ LIỆU CANVAS ===
  const [images, setImages] = useState([]);
  const [texts, setTexts] = useState([]);
  const [lines, setLines] = useState([]);
  const [selectedId, selectShape] = useState(null);

  // === QUẢN LÝ NHẬP VĂN BẢN (INLINE EDITING) ===
  const [editingTextId, setEditingTextId] = useState(null);

  // === CÔNG CỤ (TOOLS) ===
  const [tool, setTool] = useState('select'); 
  const [brushColor, setBrushColor] = useState('#b7001a');
  const [brushSize, setBrushSize] = useState(5);
  const [eraserSize, setEraserSize] = useState(20);
  const isDrawing = useRef(false);

  // === TÌM KIẾM Ý TƯỞNG (CỘT PHẢI) ===
  const [activeSidebarTab, setActiveSidebarTab] = useState('personal'); // 'personal' | 'global'
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearchKeyword, setAppliedSearchKeyword] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // === STATES FORM XUẤT BẢN ===
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [base64Image, setBase64Image] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isBoardDropdownOpen, setIsBoardDropdownOpen] = useState(false);

  // === API CALLS MỚI ===
  const { data: profile } = useQuery({ queryKey: ['my-profile'], queryFn: async () => (await apiClient.get('/api/users/me')).data });
  
  // 1. API Tab Của Bạn
  const { data: pinsData, fetchNextPage: fetchPersonalNext, hasNextPage: hasPersonalNext } = useInfiniteQuery({
    queryKey: ['my-all-pins', profile?.id],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/pins/user/${profile.id}?tab=all&page=${pageParam}&size=20`)).data,
    initialPageParam: 0, getNextPageParam: (lastPage) => (!lastPage.isLast ? lastPage.pageNumber + 1 : undefined), enabled: !!profile?.id,
  });
  const myIdeaPins = pinsData?.pages.flatMap(page => page.content) || [];

  // 2. API Tab Khám Phá (Chưa Search - Global Feed)
  const { data: globalFeedData, fetchNextPage: fetchGlobalFeedNext, hasNextPage: hasGlobalFeedNext } = useInfiniteQuery({
    queryKey: ['global-feed'],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/pins?page=${pageParam}&size=20`)).data,
    initialPageParam: 0, getNextPageParam: (lastPage) => (!lastPage.isLast ? lastPage.pageNumber + 1 : undefined),
    enabled: activeSidebarTab === 'global' && appliedSearchKeyword === '',
  });

  // 3. API Tab Khám Phá (Đã Search - Global Search)
  const { data: globalSearchData, fetchNextPage: fetchGlobalSearchNext, hasNextPage: hasGlobalSearchNext } = useInfiniteQuery({
    queryKey: ['global-search', appliedSearchKeyword],
    queryFn: async ({ pageParam = 0 }) => (await apiClient.get(`/api/search/pins?q=${appliedSearchKeyword}&page=${pageParam}&size=20`)).data,
    initialPageParam: 0, getNextPageParam: (lastPage) => (!lastPage.isLast ? lastPage.pageNumber + 1 : undefined),
    enabled: activeSidebarTab === 'global' && appliedSearchKeyword !== '',
  });

  // 4. API Dropdown Gợi Ý (Quick Search)
  const { data: quickSearchData } = useQuery({
    queryKey: ['quick-search', searchInput],
    queryFn: async () => (await apiClient.get(`/api/search/quick?q=${searchInput}`)).data,
    enabled: activeSidebarTab === 'global' && searchInput.trim().length > 0,
  });

  const { data: draftData } = useQuery({
    queryKey: ['draft', currentDraftId],
    queryFn: async () => (await apiClient.get(`/api/collages/${currentDraftId}`)).data,
    enabled: !!currentDraftId,
  });

  useEffect(() => {
    if (draftData && draftData.canvasData) {
      try {
        const parsed = JSON.parse(draftData.canvasData);
        if (Array.isArray(parsed)) {
          setImages(parsed); setTexts([]); setLines([]);
        } else {
          setImages(parsed.images || []); setTexts(parsed.texts || []); setLines(parsed.lines || []);
        }
      } catch (error) { console.error("Lỗi khi đọc dữ liệu Canvas", error); }
    }
  }, [draftData]);

  const { data: boards } = useQuery({ queryKey: ['my-boards'], queryFn: async () => (await apiClient.get('/api/boards/my-boards')).data });
  const { data: suggestedTags } = useQuery({ queryKey: ['tag-suggestions', tagInput], queryFn: async () => { if (!tagInput.trim()) return []; return (await apiClient.get(`/api/tags/suggest?q=${tagInput}`)).data; }, enabled: tagInput.trim().length > 0 });

  const saveDraftMutation = useMutation({ mutationFn: (draftData) => apiClient.post('/api/collages/draft', draftData), onSuccess: () => { alert('Lưu nháp thành công!'); navigate('/my-boards'); }, onError: (err) => alert("Lỗi: " + (err.response?.data?.message || "Không thể lưu nháp")) });
  const publishMutation = useMutation({ mutationFn: (publishData) => apiClient.post('/api/collages/publish', publishData), onSuccess: (res) => navigate(`/pin/${res.data.id}`), onError: (err) => alert("Lỗi: " + (err.response?.data?.message || "Không thể xuất bản")) });
  const deleteDraftMutation = useMutation({ mutationFn: (id) => apiClient.delete(`/api/collages/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-drafts'] }); navigate('/my-boards'); }, onError: (err) => alert("Lỗi: " + (err.response?.data?.message || "Không thể xóa bản nháp")) });

  // === XỬ LÝ SỰ KIỆN SEARCH ===
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setShowSearchDropdown(false);
      if (activeSidebarTab === 'global') {
        setAppliedSearchKeyword(searchInput.trim());
      }
    }
  };

  const handleSelectSuggestion = (keyword) => {
    setSearchInput(keyword);
    setAppliedSearchKeyword(keyword);
    setShowSearchDropdown(false);
  };

  const handleTabChange = (tab) => {
    setActiveSidebarTab(tab);
    setSearchInput('');
    setAppliedSearchKeyword('');
    setShowSearchDropdown(false);
  };

  // === CHUẨN BỊ DỮ LIỆU HIỂN THỊ CỘT PHẢI ===
  // Tab Của Bạn: Lọc bằng Frontend
  const displayPersonalPins = searchInput.trim() === '' 
    ? myIdeaPins 
    : myIdeaPins.filter(pin => 
        (pin.title && pin.title.toLowerCase().includes(searchInput.toLowerCase())) || 
        (pin.description && pin.description.toLowerCase().includes(searchInput.toLowerCase()))
      );

  // Tab Khám Phá: Nếu đã Enter/Chọn gợi ý thì lấy Data từ Search, chưa thì lấy từ Feed
  const displayGlobalPins = appliedSearchKeyword !== ''
    ? (globalSearchData?.pages.flatMap(page => page.content) || [])
    : (globalFeedData?.pages.flatMap(page => page.content) || []);
    
  const currentGlobalHasNext = appliedSearchKeyword !== '' ? hasGlobalSearchNext : hasGlobalFeedNext;
  const currentGlobalFetchNext = appliedSearchKeyword !== '' ? fetchGlobalSearchNext : fetchGlobalFeedNext;

  // === XỬ LÝ CANVAS EVENT ===
  const handleMouseDown = (e) => {
    if (editingTextId) setEditingTextId(null); 
    
    if (tool === 'select') {
      const clickedOnEmpty = e.target === e.target.getStage();
      if (clickedOnEmpty) selectShape(null);
      return;
    }
    selectShape(null); 
    isDrawing.current = true;
    const pos = e.target.getStage().getPointerPosition();
    setLines([...lines, { tool, points: [pos.x, pos.y], color: brushColor, strokeWidth: tool === 'eraser' ? eraserSize : brushSize }]);
  };

  const handleMouseMove = (e) => {
    if (tool === 'select' || !isDrawing.current) return;
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    let lastLine = lines[lines.length - 1];
    lastLine.points = lastLine.points.concat([point.x, point.y]);
    lines.splice(lines.length - 1, 1, lastLine);
    setLines(lines.concat());
  };
  const handleMouseUp = () => { isDrawing.current = false; };

  // === THAO TÁC ẢNH VÀ CHỮ ===
  const addImageToCanvas = (src) => setImages([...images, { id: uuidv4(), src: src, x: 50, y: 50, width: 200, height: 200, rotation: 0 }]);
  const handleImageChange = (newAttrs, i) => { const imgs = images.slice(); imgs[i] = newAttrs; setImages(imgs); };
  
  const handleAddText = () => {
    setTool('select');
    const newTextId = uuidv4();
    setTexts([...texts, { 
      id: newTextId, 
      text: "", // Đổi thành chuỗi rỗng để chừa chỗ cho Placeholder HTML
      x: 100, y: 150, width: 280, height: 80, 
      fontSize: 28, color: '#000000', bgColor: 'transparent', 
      rotation: 0, scaleX: 1, scaleY: 1,
      fontFamily: 'sans-serif', align: 'center' // Mặc định
    }]);
    selectShape(newTextId);
    setEditingTextId(newTextId); 
  };

  const handleTextChange = (newAttrs, i) => { const txts = texts.slice(); txts[i] = newAttrs; setTexts(txts); };
  
  const handleTextDblClick = (txtId) => {
    if (tool !== 'select') return;
    setEditingTextId(txtId);
  };

  const handleUploadLocalImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => { addImageToCanvas(reader.result); e.target.value = null; };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedId) {
      setImages(images.filter(img => img.id !== selectedId));
      setTexts(texts.filter(txt => txt.id !== selectedId));
      selectShape(null);
      setEditingTextId(null);
    }
  };

  // === LƯU & XUẤT BẢN ===
  const handleDeleteDraft = () => { if (window.confirm("Bạn có chắc chắn muốn vĩnh viễn xóa bản nháp này không?")) deleteDraftMutation.mutate(currentDraftId); };
  const handleSaveDraft = () => {
    setEditingTextId(null); selectShape(null);
    setTimeout(() => {
      if (stageRef.current) saveDraftMutation.mutate({ collageId: currentDraftId, canvasData: JSON.stringify({ images, texts, lines }), imageBase64: stageRef.current.toDataURL({ pixelRatio: 2 }) });
    }, 100);
  };
  const handleNextStep = () => {
    if (images.length === 0 && texts.length === 0 && lines.length === 0) return alert("Bảng vẽ trống!");
    setEditingTextId(null); selectShape(null);
    setTimeout(() => {
      if (stageRef.current) { setBase64Image(stageRef.current.toDataURL({ pixelRatio: 2 })); setShowPublishModal(true); }
    }, 100);
  };

  const handlePublish = (e) => {
    e.preventDefault();
    if (!selectedBoardId) return alert('Vui lòng chọn một Bảng để lưu ảnh!');
    publishMutation.mutate({ collageId: currentDraftId, canvasData: JSON.stringify({ images, texts, lines }), imageBase64: base64Image, title, description, boardId: selectedBoardId, userTags: tags });
  };
  const handleAddTag = (tagToAdd) => { const standardized = tagToAdd.trim().toLowerCase(); if (standardized && !tags.includes(standardized)) setTags([...tags, standardized]); setTagInput(''); setShowSuggestions(false); };
  const handleTagKeyDown = (e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput); } };
  const removeTag = (tagToRemove) => setTags(tags.filter(t => t !== tagToRemove));

  const selectedTextElement = texts.find(t => t.id === selectedId);

  return (
    <div className="bg-[#fbf9f9] text-gray-900 min-h-screen flex flex-col overflow-hidden">
      <header className="sticky top-0 w-full z-40 flex justify-between items-center px-4 py-4 md:px-8 bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-700 hover:bg-gray-100 px-4 py-2 rounded-full font-bold transition-colors"><span className="material-symbols-outlined">close</span> Hủy</button>
          {currentDraftId && (<button onClick={handleDeleteDraft} disabled={deleteDraftMutation.isPending} className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50" title="Xóa bản nháp này"><span className="material-symbols-outlined text-[22px]">delete</span></button>)}
        </div>
        <h1 className="text-xl font-bold text-gray-900">{currentDraftId ? 'Sửa ảnh ghép' : 'Tạo ảnh ghép'}</h1>
        <div className="flex gap-3">
          <button onClick={handleSaveDraft} disabled={saveDraftMutation.isPending} className="bg-gray-100 text-gray-900 font-bold px-6 py-2 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50">{saveDraftMutation.isPending ? 'Đang lưu...' : 'Lưu nháp'}</button>
          <button onClick={handleNextStep} className="bg-[#b7001a] text-white font-bold px-6 py-2 rounded-full hover:bg-red-800 transition-colors shadow-md">Tiếp theo</button>
        </div>
      </header>

      <main className="flex-grow flex h-[calc(100vh-73px)] w-full">
        <div className="flex-grow bg-gray-100 flex flex-col items-center justify-start p-8 relative overflow-y-auto">
          
          {/* TOOLBAR NỔI CAO CẤP */}
          {selectedId && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg px-6 py-2 flex flex-wrap items-center justify-center gap-4 z-10 animate-fade-in-up border border-gray-100 min-w-max">
              {selectedTextElement && (
                <>
                  {/* Font Chữ */}
                  <select 
                    value={selectedTextElement.fontFamily || 'sans-serif'} 
                    onChange={e => handleTextChange({...selectedTextElement, fontFamily: e.target.value}, texts.findIndex(t => t.id === selectedId))} 
                    className="bg-gray-100 text-gray-700 text-xs font-bold rounded px-2 py-1.5 border-none outline-none cursor-pointer"
                  >
                    <option value="sans-serif">Mặc định</option>
                    <option value="serif">Cổ điển (Serif)</option>
                    <option value="monospace">Máy đánh chữ</option>
                    <option value="Arial">Arial</option>
                    <option value="'Times New Roman', Times, serif">Times New Roman</option>
                    <option value="Impact, fantasy">Impact</option>
                  </select>

                  {/* Cỡ chữ */}
                  <div className="flex items-center bg-gray-100 rounded">
                    <button onClick={() => handleTextChange({...selectedTextElement, fontSize: Math.max(10, selectedTextElement.fontSize - 2)}, texts.findIndex(t => t.id === selectedId))} className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 text-gray-700 font-bold">-</button>
                    <input type="text" value={Math.round(selectedTextElement.fontSize)} onChange={e => handleTextChange({...selectedTextElement, fontSize: Number(e.target.value) || 10}, texts.findIndex(t => t.id === selectedId))} className="w-8 text-center bg-transparent border-none text-xs font-bold outline-none" />
                    <button onClick={() => handleTextChange({...selectedTextElement, fontSize: selectedTextElement.fontSize + 2}, texts.findIndex(t => t.id === selectedId))} className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 text-gray-700 font-bold">+</button>
                  </div>

                  {/* Căn lề */}
                  <div className="flex items-center bg-gray-100 rounded p-0.5">
                    <button onClick={() => handleTextChange({...selectedTextElement, align: 'left'}, texts.findIndex(t => t.id === selectedId))} className={`w-6 h-6 flex items-center justify-center rounded ${selectedTextElement.align === 'left' ? 'bg-gray-300' : 'hover:bg-gray-200'} text-gray-700`} title="Căn trái"><span className="material-symbols-outlined text-[14px]">format_align_left</span></button>
                    <button onClick={() => handleTextChange({...selectedTextElement, align: 'center'}, texts.findIndex(t => t.id === selectedId))} className={`w-6 h-6 flex items-center justify-center rounded ${selectedTextElement.align === 'center' ? 'bg-gray-300' : 'hover:bg-gray-200'} text-gray-700`} title="Căn giữa"><span className="material-symbols-outlined text-[14px]">format_align_center</span></button>
                    <button onClick={() => handleTextChange({...selectedTextElement, align: 'right'}, texts.findIndex(t => t.id === selectedId))} className={`w-6 h-6 flex items-center justify-center rounded ${selectedTextElement.align === 'right' ? 'bg-gray-300' : 'hover:bg-gray-200'} text-gray-700`} title="Căn phải"><span className="material-symbols-outlined text-[14px]">format_align_right</span></button>
                  </div>

                  {/* Màu chữ và Nền */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Chữ:</span>
                    <input type="color" value={selectedTextElement.color} onChange={e => handleTextChange({...selectedTextElement, color: e.target.value}, texts.findIndex(t => t.id === selectedId))} className="w-6 h-6 rounded cursor-pointer border-0 p-0" title="Đổi màu chữ"/>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-2">Nền:</span>
                    <input type="color" value={selectedTextElement.bgColor === 'transparent' ? '#ffffff' : selectedTextElement.bgColor} onChange={e => handleTextChange({...selectedTextElement, bgColor: e.target.value}, texts.findIndex(t => t.id === selectedId))} className="w-6 h-6 rounded cursor-pointer border-0 p-0" title="Đổi màu nền" />
                    <button onClick={() => handleTextChange({...selectedTextElement, bgColor: 'transparent'}, texts.findIndex(t => t.id === selectedId))} className="text-[10px] font-semibold text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-1.5 py-1 rounded transition-colors uppercase tracking-wider">Bỏ nền</button>
                  </div>
                  <div className="w-px h-6 bg-gray-200 hidden lg:block"></div>
                </>
              )}
              <button onClick={handleDeleteSelected} className="flex items-center gap-1 text-gray-600 hover:text-red-600 font-semibold transition-colors"><span className="material-symbols-outlined text-[20px]">delete</span> Xóa mục</button>
            </div>
          )}

          <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-300 relative flex-shrink-0" style={{ width: '540px', height: '810px' }}>
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
            
            <Stage 
              width={540} height={810} 
              onMouseDown={handleMouseDown} onMousemove={handleMouseMove} onMouseup={handleMouseUp}
              onTouchStart={handleMouseDown} onTouchMove={handleMouseMove} onTouchEnd={handleMouseUp}
              ref={stageRef}
            >
              <Layer>
                {images.map((img, i) => (
                  <URLImage key={img.id} imageProps={img} tool={tool} isSelected={img.id === selectedId} onSelect={() => tool === 'select' && selectShape(img.id)} onChange={(newAttrs) => handleImageChange(newAttrs, i)} />
                ))}
                {texts.map((txt, i) => (
                  <URLText key={txt.id} textProps={txt} tool={tool} isEditing={editingTextId === txt.id} isSelected={txt.id === selectedId} onSelect={() => tool === 'select' && selectShape(txt.id)} onDblClick={() => handleTextDblClick(txt.id)} onChange={(newAttrs) => handleTextChange(newAttrs, i)} />
                ))}
              </Layer>
              <Layer>
                {lines.map((line, i) => (<Line key={i} points={line.points} stroke={line.color} strokeWidth={line.strokeWidth} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={line.tool === 'eraser' ? 'destination-out' : 'source-over'} />))}
              </Layer>
            </Stage>

            {/* OVERLAY NHẬP TEXT ĐÃ ĐƯỢC NÂNG CẤP */}
            {editingTextId && (
              <textarea
                autoFocus
                placeholder="Nhập văn bản..."
                className="absolute z-50 bg-transparent outline-none border-2 border-dashed border-[#b7001a] resize-none overflow-hidden"
                value={texts.find(t => t.id === editingTextId)?.text}
                onChange={(e) => handleTextChange({...texts.find(t => t.id === editingTextId), text: e.target.value}, texts.findIndex(t => t.id === editingTextId))}
                onBlur={() => {
                  // Xóa chữ nếu trống không nhập gì
                  const currentText = texts.find(t => t.id === editingTextId);
                  if (currentText && !currentText.text.trim()) {
                    setTexts(texts.filter(t => t.id !== editingTextId));
                    if (selectedId === editingTextId) selectShape(null);
                  }
                  setEditingTextId(null);
                }}
                style={{
                  top: `${texts.find(t => t.id === editingTextId)?.y}px`,
                  left: `${texts.find(t => t.id === editingTextId)?.x}px`,
                  width: `${texts.find(t => t.id === editingTextId)?.width * texts.find(t => t.id === editingTextId)?.scaleX}px`,
                  height: `${texts.find(t => t.id === editingTextId)?.height * texts.find(t => t.id === editingTextId)?.scaleY}px`,
                  fontSize: `${texts.find(t => t.id === editingTextId)?.fontSize * texts.find(t => t.id === editingTextId)?.scaleY}px`,
                  color: texts.find(t => t.id === editingTextId)?.color,
                  backgroundColor: texts.find(t => t.id === editingTextId)?.bgColor,
                  fontFamily: texts.find(t => t.id === editingTextId)?.fontFamily || 'sans-serif',
                  textAlign: texts.find(t => t.id === editingTextId)?.align || 'center',
                  transform: `rotate(${texts.find(t => t.id === editingTextId)?.rotation}deg)`,
                  transformOrigin: 'top left',
                  padding: '10px'
                }}
              />
            )}
          </div>

          {/* THANH CÔNG CỤ DƯỚI CÙNG ... (Giữ nguyên) */}
          <div className="fixed bottom-6 left-1/2 md:left-[calc(50%-175px)] -translate-x-1/2 bg-white rounded-full shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-gray-200 px-6 py-3 flex items-center gap-4 z-20">
            <button onClick={() => setTool('select')} className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${tool === 'select' ? 'bg-[#b7001a] text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`} title="Chọn & Kéo thả"><span className="material-symbols-outlined text-[20px]">near_me</span></button>
            <div className="w-px h-6 bg-gray-200"></div>
            <button onClick={handleAddText} className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors" title="Thêm văn bản"><span className="material-symbols-outlined text-[20px]">title</span></button>
            <label className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors cursor-pointer" title="Tải ảnh từ máy tính"><span className="material-symbols-outlined text-[20px]">upload</span><input type="file" accept="image/*" className="hidden" onChange={handleUploadLocalImage} /></label>
            <div className="w-px h-6 bg-gray-200"></div>
            <div className="flex items-center gap-2">
              <button onClick={() => setTool('pen')} className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${tool === 'pen' ? 'bg-[#b7001a] text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`} title="Bút vẽ"><span className="material-symbols-outlined text-[20px]">brush</span></button>
              {tool === 'pen' && (<div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200 animate-fade-in"><input type="color" value={brushColor} onChange={e => setBrushColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 p-0" title="Chọn màu" /><input type="range" min="1" max="50" value={brushSize} onChange={e => setBrushSize(parseInt(e.target.value))} className="w-20 accent-[#b7001a]" title="Kích thước cọ" /></div>)}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setTool('eraser')} className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${tool === 'eraser' ? 'bg-gray-800 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`} title="Cục tẩy"><span className="material-symbols-outlined text-[20px]">ink_eraser</span></button>
              {tool === 'eraser' && (<div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200 animate-fade-in"><span className="material-symbols-outlined text-[16px] text-gray-400">radio_button_unchecked</span><input type="range" min="5" max="100" value={eraserSize} onChange={e => setEraserSize(parseInt(e.target.value))} className="w-20 accent-gray-400" title="Kích thước tẩy" /></div>)}
            </div>
          </div>
        </div>

        {/* CỘT TÌM KIẾM Ý TƯỞNG BÊN PHẢI (NÂNG CẤP) */}
        <div className="w-[350px] bg-white border-l border-gray-200 flex flex-col flex-shrink-0 relative z-30 shadow-[-10px_0_30px_rgba(0,0,0,0.02)]">
          
          {/* TABS CỦA BẠN / KHÁM PHÁ */}
          <div className="flex border-b border-gray-200 px-4 pt-2 shrink-0">
            <button onClick={() => handleTabChange('personal')} className={`flex-1 pb-3 text-sm font-bold transition-colors border-b-2 ${activeSidebarTab === 'personal' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>Của bạn</button>
            <button onClick={() => handleTabChange('global')} className={`flex-1 pb-3 text-sm font-bold transition-colors border-b-2 ${activeSidebarTab === 'global' ? 'border-[#b7001a] text-[#b7001a]' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>Khám phá</button>
          </div>

          <div className="p-4 border-b border-gray-100 relative shrink-0">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">search</span>
              <input 
                type="text" 
                placeholder={activeSidebarTab === 'personal' ? "Tìm trong ghim của bạn..." : "Tìm kiếm ý tưởng toàn cầu..."} 
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (activeSidebarTab === 'global') setShowSearchDropdown(true);
                }}
                onKeyDown={handleSearchKeyDown}
                onFocus={() => { if (activeSidebarTab === 'global' && searchInput.trim()) setShowSearchDropdown(true); }}
                onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)} // setTimeout để kịp click vào dropdown
                className="w-full bg-gray-100 rounded-full py-3 pl-10 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#b7001a]/50" 
              />
            </div>

            {/* DROPDOWN GỢI Ý TÌM KIẾM (Dùng API /quick) */}
            {activeSidebarTab === 'global' && showSearchDropdown && quickSearchData?.pins && quickSearchData.pins.length > 0 && (
              <div className="absolute top-[100%] left-4 right-4 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                 <div className="p-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider bg-gray-50 border-b border-gray-100">Gợi ý ý tưởng</div>
                 {quickSearchData.pins.map(pin => (
                    <div 
                       key={pin.id} 
                       onClick={() => handleSelectSuggestion(pin.title || "Ghim")}
                       className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-3 transition-colors"
                    >
                       <img src={pin.imageUrl} alt="thumb" className="w-8 h-8 object-cover rounded-md shadow-sm" />
                       <span className="text-sm font-semibold text-gray-800 truncate">{pin.title || "Ghim không tên"}</span>
                    </div>
                 ))}
              </div>
            )}
          </div>

          {/* KHU VỰC HIỂN THỊ ẢNH THEO TAB */}
          <div className="p-4 overflow-y-auto flex-1 hide-scrollbar bg-gray-50">
            
            {/* Render Tab CỦA BẠN (Lọc bằng FE) */}
            {activeSidebarTab === 'personal' && (
              <>
                {displayPersonalPins.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {displayPersonalPins.map((pin) => (
                      <div key={pin.id} onClick={() => addImageToCanvas(pin.imageUrl)} className="aspect-[3/4] rounded-xl overflow-hidden cursor-pointer group relative shadow-sm hover:shadow-md transition-all">
                        <img src={pin.imageUrl} alt="idea" className="w-full h-full object-cover group-hover:scale-105 transition-transform bg-white" />
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                          <span className="material-symbols-outlined text-white text-3xl drop-shadow-md">add_circle</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center mt-10 opacity-60">
                     <span className="material-symbols-outlined text-4xl mb-2">search_off</span>
                     <p className="text-center text-sm font-medium">Không tìm thấy ghim nào phù hợp.</p>
                  </div>
                )}
                {hasPersonalNext && searchInput.trim() === '' && (
                   <button onClick={() => fetchPersonalNext()} className="w-full mt-4 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition-colors">Tải thêm</button>
                )}
              </>
            )}

            {/* Render Tab KHÁM PHÁ (Dùng API /pins và /search/pins) */}
            {activeSidebarTab === 'global' && (
              <>
                {displayGlobalPins.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {displayGlobalPins.map((pin) => (
                      <div key={pin.id} onClick={() => addImageToCanvas(pin.imageUrl)} className="aspect-[3/4] rounded-xl overflow-hidden cursor-pointer group relative shadow-sm hover:shadow-md transition-all">
                        <img src={pin.imageUrl} alt="idea" className="w-full h-full object-cover group-hover:scale-105 transition-transform bg-white" />
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                          <span className="material-symbols-outlined text-white text-3xl drop-shadow-md">add_circle</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center mt-10 opacity-60">
                     <span className="material-symbols-outlined text-4xl mb-2">image_not_supported</span>
                     <p className="text-center text-sm font-medium">Không tìm thấy ý tưởng nào.</p>
                  </div>
                )}
                {currentGlobalHasNext && (
                   <button onClick={() => currentGlobalFetchNext()} className="w-full mt-4 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition-colors">Tải thêm</button>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* MODAL XUẤT BẢN ... (Giữ nguyên như cũ) */}
      {showPublishModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden max-h-[90vh]">
            <header className="p-4 md:px-8 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-4">
                <button onClick={() => setShowPublishModal(false)} className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors text-gray-700"><span className="material-symbols-outlined">arrow_back</span></button>
                <h2 className="text-xl font-bold text-gray-900">Đăng lên bảng của bạn</h2>
              </div>
              <button onClick={handlePublish} disabled={publishMutation.isPending || !selectedBoardId} className="bg-[#b7001a] hover:bg-red-800 text-white font-bold px-6 py-2.5 rounded-full transition-colors disabled:opacity-50 flex items-center gap-2">
                {publishMutation.isPending ? <><span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span> Đang tạo...</> : 'Đăng'}
              </button>
            </header>
            <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
              <div className="w-full md:w-5/12 bg-gray-50 flex items-center justify-center p-8 border-r border-gray-100">
                <div className="w-full max-w-[300px] aspect-[2/3] rounded-2xl overflow-hidden shadow-xl border border-gray-200 bg-white">
                  {base64Image && <img src={base64Image} alt="Preview" className="w-full h-full object-cover" />}
                </div>
              </div>
              <div className="w-full md:w-7/12 p-6 md:p-8 overflow-y-auto hide-scrollbar">
                <div className="max-w-md mx-auto flex flex-col gap-8">
                  <div className="flex flex-col gap-2"><label className="text-xs font-semibold text-gray-600">Tiêu đề</label><input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Thêm tiêu đề..." className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-[#b7001a] focus:ring-0 outline-none font-bold text-lg" /></div>
                  <div className="flex flex-col gap-2"><label className="text-xs font-semibold text-gray-600">Mô tả</label><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Thêm mô tả cho bức ảnh này..." rows="3" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-[#b7001a] focus:ring-0 outline-none resize-none font-medium"></textarea></div>
                  <div className="flex flex-col gap-2 relative">
                    <label className="text-xs font-semibold text-[#b7001a]">Bảng *</label>
                    <div onClick={() => setIsBoardDropdownOpen(!isBoardDropdownOpen)} className="w-full bg-white border-2 border-gray-200 hover:border-gray-300 rounded-xl px-4 py-3 text-gray-900 focus:outline-none transition-all font-semibold flex justify-between items-center cursor-pointer"><span>{selectedBoardId && boards ? boards.find(b => b.id === selectedBoardId)?.name : '-- Hãy chọn một bảng --'}</span><span className="material-symbols-outlined text-gray-500">expand_more</span></div>
                    {isBoardDropdownOpen && (<div className="absolute top-[100%] left-0 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl z-20 flex flex-col overflow-hidden animate-fade-in"><div className="max-h-[220px] overflow-y-auto p-2 hide-scrollbar"><p className="text-xs font-bold text-gray-400 mb-2 px-2 uppercase tracking-wide">Tất cả các bảng</p>{boards?.map(board => (<div key={board.id} onClick={() => { setSelectedBoardId(board.id); setIsBoardDropdownOpen(false); }} className={`px-3 py-3 rounded-xl cursor-pointer flex justify-between items-center transition-colors ${selectedBoardId === board.id ? 'bg-red-50' : 'hover:bg-gray-100'}`}><span className={`font-semibold ${selectedBoardId === board.id ? 'text-[#b7001a]' : 'text-gray-800'}`}>{board.name}</span>{board.isPrivate && <span className="material-symbols-outlined text-[18px] text-gray-400">lock</span>}</div>))}</div></div>)}
                    {isBoardDropdownOpen && <div className="fixed inset-0 z-10" onClick={() => setIsBoardDropdownOpen(false)}></div>}
                  </div>
                  <div className="flex flex-col gap-2 relative"><label className="text-xs font-semibold text-gray-600">Thẻ (Tags)</label><div className="flex flex-wrap gap-2 mb-1">{tags.map(tag => (<span key={tag} className="bg-gray-900 text-white text-sm font-semibold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-sm">{tag} <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-300 flex items-center"><span className="material-symbols-outlined text-[14px]">close</span></button></span>))}</div><input type="text" value={tagInput} onChange={(e) => { setTagInput(e.target.value); setShowSuggestions(true); }} onKeyDown={handleTagKeyDown} placeholder="Tìm kiếm hoặc thêm thẻ..." className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-[#b7001a] outline-none font-medium" />{showSuggestions && suggestedTags && suggestedTags.length > 0 && (<div className="absolute top-[100%] left-0 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden">{suggestedTags.map((sugTag) => (<div key={sugTag} onMouseDown={(e) => { e.preventDefault(); handleAddTag(sugTag); }} className="px-4 py-3 hover:bg-gray-100 cursor-pointer text-gray-800 font-semibold transition-colors">{sugTag}</div>))}</div>)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}