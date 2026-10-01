import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../services/apiClient';

const REPORT_REASONS = [
  { value: 'SPAM', label: 'Rác / Quảng cáo', icon: 'delete' },
  { value: 'INAPPROPRIATE_CONTENT', label: 'Nội dung không phù hợp', icon: 'visibility_off' },
  { value: 'VIOLENCE', label: 'Bạo lực', icon: 'warning' },
  { value: 'HARASSMENT', label: 'Quấy rối / Bắt nạt', icon: 'person_off' },
  { value: 'COPYRIGHT_VIOLATION', label: 'Vi phạm bản quyền', icon: 'copyright' },
  { value: 'OTHER', label: 'Khác', icon: 'more_horiz' }
];

export default function PunishModal({ isOpen, onClose, targetType, targetId, onSuccess }) {
  const [selectedReason, setSelectedReason] = useState('');
  const [modNote, setModNote] = useState('');

  const punishMutation = useMutation({
    mutationFn: () => apiClient.post(`/api/reports/direct-punish?targetType=${targetType}&targetId=${targetId}&reason=${selectedReason}&modNote=${encodeURIComponent(modNote)}`),
    onSuccess: () => {
      toast.success('🚨 Đã thực thi lệnh phạt thành công!');
      if (onSuccess) onSuccess(); // Gọi hàm dọn dẹp (chuyển trang/tải lại dữ liệu)
      handleClose();
    },
    onError: () => toast.error('Có lỗi xảy ra khi thực thi lệnh phạt!')
  });

  const handleClose = () => {
    setSelectedReason('');
    setModNote('');
    onClose();
  };

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedReason) return toast.error('Vui lòng chọn lý do vi phạm');
    punishMutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden animate-fade-in-up">
        <div className="px-6 py-4 border-b border-red-100 flex items-center justify-between bg-red-50">
          <h2 className="text-xl font-bold text-red-800 flex items-center gap-2">
            <span className="material-symbols-outlined">gavel</span> Xử phạt trực tiếp
          </h2>
          <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-200 text-red-500 transition-colors">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm font-bold text-gray-700 mb-4">
            Chọn lý do bạn muốn gỡ bỏ {targetType === 'PIN' ? 'ghim' : targetType === 'USER' ? 'tài khoản' : 'bình luận'} này:
          </p>
          
          <div className="flex flex-col gap-2 mb-6 max-h-[35vh] overflow-y-auto hide-scrollbar">
            {REPORT_REASONS.map((reason) => (
              <label key={reason.value} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border-2 transition-all ${selectedReason === reason.value ? 'border-red-500 bg-red-50' : 'border-gray-100 hover:bg-gray-50'}`}>
                <input type="radio" name="punishReason" value={reason.value} checked={selectedReason === reason.value} onChange={(e) => setSelectedReason(e.target.value)} className="hidden" />
                <span className={`material-symbols-outlined ${selectedReason === reason.value ? 'text-red-600' : 'text-gray-400'}`}>{reason.icon}</span>
                <span className={`font-semibold text-sm ${selectedReason === reason.value ? 'text-red-900' : 'text-gray-600'}`}>{reason.label}</span>
                {selectedReason === reason.value && <span className="material-symbols-outlined text-red-600 ml-auto">check_circle</span>}
              </label>
            ))}
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Ghi chú của Mod (Bắt buộc)</label>
            <textarea 
               value={modNote} 
               onChange={(e) => setModNote(e.target.value)} 
               placeholder="Nhập mô tả vi phạm để lưu vào lịch sử..." 
               className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:bg-white transition-all resize-none text-sm font-medium" 
               rows="3" required
            ></textarea>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={handleClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-full transition-colors">Hủy</button>
            <button type="submit" disabled={punishMutation.isPending} className="flex-1 py-3 bg-red-600 hover:bg-red-800 text-white font-bold text-sm rounded-full transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {punishMutation.isPending ? 'Đang xử lý...' : 'Thực thi lệnh'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}