import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../services/apiClient';
import useAuthStore from '../../store/authStore';
import ReportModal from '../common/ReportModal';
import PunishModal from '../common/PunishModal';

const CommentItem = ({ comment, pinId, onRequireAuth, onReport, onPunish }) => {
  const [isReplying, setIsReplying] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  
  // Trạng thái cho tính năng Edit
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);

  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  // Kiểm tra quyền sở hữu bình luận
  const isOwner = isAuthenticated && user?.id === comment.authorId;

  // --- MUTATIONS ---
  const replyMutation = useMutation({
    mutationFn: (data) => apiClient.post('/api/comments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-comments', pinId] });
      setIsReplying(false);
      setReplyContent('');
    }
  });

  const editMutation = useMutation({
    mutationFn: (content) => apiClient.put(`/api/comments/${comment.id}`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-comments', pinId] });
      setIsEditing(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.delete(`/api/comments/${comment.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-comments', pinId] });
    }
  });

  // Tạm thời gọi API Vote mới (Sẽ hoạt động khi làm xong Backend)
  const voteMutation = useMutation({
    mutationFn: (voteType) => apiClient.post('/api/comment-votes', { commentId: comment.id, voteType }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pin-comments', pinId] });
    }
  });

  // Kiểm tra quyền MOD/ADMIN
  const isModOrAdmin = user?.role === 'MOD' || user?.role === 'ADMIN';

  // --- HANDLERS ---
  const handleReplyClick = () => {
    if (!isAuthenticated) return onRequireAuth();
    setIsReplying(!isReplying);
    setIsEditing(false);
  };

  const handleEditClick = () => {
    setIsEditing(true);
    setIsReplying(false);
  };

  const handleDeleteClick = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa bình luận này không?')) {
      deleteMutation.mutate();
    }
  };

  const handleVote = (type) => {
    if (!isAuthenticated) return onRequireAuth();
    voteMutation.mutate(type);
  };

  // Tính điểm
  const voteScore = (comment.totalUpVotes || 0) - (comment.totalDownVotes || 0);
  const isUpvoted = comment.currentUserVoteType === 'UP';
  const isDownvoted = comment.currentUserVoteType === 'DOWN';
  const dateStr = new Date(comment.createdAt).toLocaleDateString('vi-VN');

  return (
    <div className="flex gap-3 w-full animate-fade-in-up">
      <img 
        src={comment.authorAvatar || 'https://via.placeholder.com/150'} 
        alt="avatar" 
        className="w-8 h-8 rounded-full object-cover mt-1 flex-shrink-0 border border-gray-100" 
      />
      <div className="flex-1 flex flex-col min-w-0">
        
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-[13px] text-gray-900">{comment.authorName}</span>
          <span className="text-[11px] text-gray-500">{dateStr}</span>
        </div>
        
        {comment.deleted ? (
          <p className="text-[13px] text-gray-400 italic mt-1 bg-gray-50 px-3 py-1.5 rounded-lg inline-block w-fit border border-gray-100">
            Bình luận này đã bị xóa.
          </p>
        ) : isEditing ? (
          // Form Edit Bình Luận
          <div className="mt-2 flex flex-col gap-2 w-full pr-4">
             <input 
                type="text" value={editContent} onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:ring-1 focus:ring-[#b7001a] transition-all" autoFocus
             />
             <div className="flex gap-2 justify-end">
                <button onClick={() => setIsEditing(false)} className="text-xs font-semibold text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-full hover:bg-gray-100">Hủy</button>
                <button 
                  onClick={() => editMutation.mutate(editContent)} disabled={editMutation.isPending || !editContent.trim()}
                  className="bg-[#b7001a] text-white text-xs font-bold px-4 py-1.5 rounded-full disabled:opacity-50"
                >Lưu</button>
             </div>
          </div>
        ) : (
          <p className="text-[14px] text-gray-800 mt-0.5 whitespace-pre-wrap leading-relaxed break-words">
            {comment.content}
          </p>
        )}

        {/* Thanh công cụ: Reply, Vote, Edit, Delete */}
        {!comment.deleted && !isEditing && (
          <div className="flex items-center gap-4 mt-1.5 flex-wrap">
            <button onClick={handleReplyClick} className="text-[12px] font-bold text-gray-500 hover:text-gray-900 transition-colors">
              Trả lời
            </button>
            
            {/* Cụm Up/Down Vote cho Comment */}
            <div className="flex items-center gap-1">
              <button onClick={() => handleVote('UP')} disabled={voteMutation.isPending} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isUpvoted ? 'text-[#b7001a] bg-red-50' : 'text-gray-400 hover:bg-gray-100'}`}>
                <span className="material-symbols-outlined text-[14px] font-bold">arrow_upward</span>
              </button>
              <span className={`text-[12px] font-bold min-w-[12px] text-center ${isUpvoted ? 'text-[#b7001a]' : isDownvoted ? 'text-blue-600' : 'text-gray-500'}`}>
                {voteScore !== 0 ? voteScore : ''}
              </span>
              <button onClick={() => handleVote('DOWN')} disabled={voteMutation.isPending} className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isDownvoted ? 'text-blue-600 bg-blue-50' : 'text-gray-400 hover:bg-gray-100'}`}>
                <span className="material-symbols-outlined text-[14px] font-bold">arrow_downward</span>
              </button>
            </div>

            {/* MỚI: Menu Hành động (Sửa, Xóa, Báo cáo) */}
            <div className="flex items-center gap-3 ml-auto pr-4">
              {isOwner ? (
                // Nếu là chủ bình luận -> Hiện Sửa/Xóa
                <>
                  <button onClick={handleEditClick} className="text-gray-400 hover:text-blue-600 transition-colors" title="Sửa">
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                  </button>
                  <button onClick={handleDeleteClick} className="text-gray-400 hover:text-red-600 transition-colors" title="Xóa">
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </>
              ) : (
                // Nếu KHÔNG phải chủ bình luận -> Hiện Cờ Báo cáo
                <>
                  <button 
                    onClick={() => {
                      if (!isAuthenticated) return onRequireAuth();
                      onReport(comment.id);
                    }} 
                    className="text-gray-400 hover:text-[#b7001a] transition-colors" 
                    title="Báo cáo bình luận"
                  >
                    <span className="material-symbols-outlined text-[16px]">flag</span>
                  </button>

                  {/* ========================================== */}
                  {/* MỚI: NÚT XÓA TRỰC TIẾP (CHỈ MOD/ADMIN THẤY) */}
                  {/* ========================================== */}
                  {isModOrAdmin && (
                    <button 
                      onClick={() => onPunish(comment.id)}
                      className="text-red-400 hover:text-red-600 transition-colors disabled:opacity-50" 
                      title="Gỡ vi phạm (Mod)"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Form Reply */}
        {isReplying && (
          <form onSubmit={(e) => { e.preventDefault(); if(replyContent.trim()) replyMutation.mutate({ pinId, parentId: comment.id, content: replyContent }); }} className="mt-3 flex gap-2 w-full pr-4 items-center">
             <input type="text" value={replyContent} onChange={(e) => setReplyContent(e.target.value)} placeholder={`Trả lời ${comment.authorName}...`} className="flex-1 bg-gray-100 border-none rounded-full py-2 px-4 text-sm focus:ring-1 focus:ring-[#b7001a] transition-all" autoFocus />
             <button type="submit" disabled={replyMutation.isPending || !replyContent.trim()} className="bg-[#b7001a] text-white w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-50">
                <span className="material-symbols-outlined text-[16px]">send</span>
             </button>
          </form>
        )}

        {/* Đệ quy hiển thị bình luận con */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 flex flex-col gap-4 pl-4 border-l-[2px] border-gray-100/80">
            {comment.replies.map(reply => (
              <CommentItem key={reply.id} comment={reply} pinId={pinId} onRequireAuth={onRequireAuth} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function CommentSection({ comments, pinId, onRequireAuth }) {
  // State quản lý việc mở Modal Báo cáo
  const [reportCommentId, setReportCommentId] = useState(null);
  const [punishCommentId, setPunishCommentId] = useState(null);
  const queryClient = useQueryClient();

  if (!comments || comments.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
        <span className="material-symbols-outlined text-4xl text-gray-300 mb-2">forum</span>
        <p className="text-gray-500 text-sm font-medium">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {comments.map(comment => (
        <CommentItem 
          key={comment.id} 
          comment={comment} 
          pinId={pinId} 
          onRequireAuth={onRequireAuth}
          onReport={(id) => setReportCommentId(id)} // Truyền hàm xuống để con gọi lên
          onPunish={(id) => setPunishCommentId(id)}
        />
      ))}

      {/* MỚI: Render Modal Báo cáo ở đây */}
      <ReportModal 
        isOpen={!!reportCommentId}
        onClose={() => setReportCommentId(null)}
        targetType="COMMENT"
        targetId={reportCommentId}
      />
      <PunishModal 
        isOpen={!!punishCommentId}
        onClose={() => setPunishCommentId(null)}
        targetType="COMMENT"
        targetId={punishCommentId}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['pin-comments', pinId] })} // Cập nhật lại danh sách comment
      />
    </div>
  );
}