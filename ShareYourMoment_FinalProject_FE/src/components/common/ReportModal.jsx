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

export default function ReportModal({ isOpen, onClose, targetType, targetId }) {
  // Thay đổi: Sử dụng Mảng (Array) để lưu trữ danh sách các lý do được chọn
  const [selectedReasons, setSelectedReasons] = useState([]);
  const [description, setDescription] = useState('');

  const reportMutation = useMutation({
    mutationFn: (data) => apiClient.post('/api/reports', data),
    onSuccess: (res) => {
      toast.success(res.data || 'Báo cáo đã được gửi thành công!');
      handleClose();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || err.response?.data || 'Có lỗi xảy ra khi gửi báo cáo!');
    }
  });

  const handleClose = () => {
    setSelectedReasons([]);
    setDescription('');
    onClose();
  };

  if (!isOpen) return null;

  // Hàm xử lý việc Chọn / Bỏ chọn một lý do
  const handleToggleReason = (value) => {
    setSelectedReasons((prev) => 
      prev.includes(value) 
        ? prev.filter((r) => r !== value) // Nếu đã chọn thì gỡ ra
        : [...prev, value]                // Nếu chưa chọn thì thêm vào mảng
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedReasons.length === 0) {
      toast.error('Vui lòng chọn ít nhất một lý do báo cáo');
      return;
    }

    // Lấy lý do đầu tiên làm Lý do chính cho Backend
    const primaryReason = selectedReasons[0];

    // Xử lý các lý do phụ (nếu có) để gộp vào phần Mô tả
    const otherReasons = selectedReasons.slice(1);
    let finalDescription = description;

    if (otherReasons.length > 0) {
      const otherLabels = otherReasons
        .map((val) => REPORT_REASONS.find((r) => r.value === val)?.label)
        .join(', ');
      
      // Nối các vi phạm khác vào kèm theo nội dung mô tả của người dùng
      finalDescription = `Các vi phạm bổ sung: ${otherLabels}\n\nChi tiết: ${description}`;
    }

    reportMutation.mutate({
      targetType,
      targetId,
      reason: primaryReason,
      description: finalDescription
    });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden transform transition-all">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h2 className="text-xl font-bold text-gray-900">Báo cáo vi phạm</h2>
          <button 
            type="button"
            onClick={handleClose} 
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm font-semibold text-gray-600 mb-4">
            Tại sao bạn muốn báo cáo {targetType === 'PIN' ? 'ghim' : targetType === 'USER' ? 'người dùng' : 'bình luận'} này?
          </p>

          {/* Danh sách lý do (Đã chuyển thành Checkbox ẩn) */}
          <div className="flex flex-col gap-2 mb-6 max-h-[40vh] overflow-y-auto hide-scrollbar">
            {REPORT_REASONS.map((reason) => {
              const isSelected = selectedReasons.includes(reason.value);

              return (
                <label 
                  key={reason.value} 
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border-2 transition-all ${
                    isSelected 
                      ? 'border-[#b7001a] bg-red-50' 
                      : 'border-transparent hover:bg-gray-50'
                  }`}
                >
                  <input 
                    type="checkbox" 
                    name="reportReason" 
                    value={reason.value} 
                    checked={isSelected}
                    onChange={() => handleToggleReason(reason.value)}
                    className="hidden"
                  />
                  <span className={`material-symbols-outlined ${isSelected ? 'text-[#b7001a]' : 'text-gray-400'}`}>
                    {reason.icon}
                  </span>
                  <span className={`font-semibold text-sm ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>
                    {reason.label}
                  </span>
                  
                  {isSelected && (
                     <span className="material-symbols-outlined text-[#b7001a] ml-auto">check_circle</span>
                  )}
                </label>
              );
            })}
          </div>

          {/* Mô tả thêm */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Chi tiết thêm (Tùy chọn)</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cung cấp thêm thông tin để giúp chúng tôi xử lý nhanh hơn..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#b7001a]/50 focus:bg-white transition-all resize-none text-sm font-medium"
              rows="3"
            ></textarea>
          </div>

          {/* Nút hành động */}
          <div className="flex gap-3 mt-4">
            <button 
              type="button" 
              onClick={handleClose} 
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-full transition-colors"
            >
              Hủy
            </button>
            <button 
              type="submit" 
              disabled={reportMutation.isPending}
              className="flex-1 py-3 bg-[#b7001a] hover:bg-red-800 text-white font-bold text-sm rounded-full transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {reportMutation.isPending ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Gửi báo cáo'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}