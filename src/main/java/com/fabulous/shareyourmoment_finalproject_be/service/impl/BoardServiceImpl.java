package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.BulkSaveRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.PinResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.*;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorRole;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorStatus;
import com.fabulous.shareyourmoment_finalproject_be.repository.*;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BoardServiceImpl implements BoardService {
    private final BoardRepository boardRepository;
    private final UserRepository userRepository;
    private final PinRepository pinRepository;
    private final BoardPinRepository boardPinRepository;
    private final BoardCollaboratorRepository boardCollaboratorRepository;

    // lâ thông tin user từ JWT token
    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng hiện tại"));
    }

    @Override
    public BoardResponse createBoard(BoardRequest request) {
        User currentUser = getCurrentUser();
        // Tạo board mới
        Board board = Board.builder()
                .name(request.getName())
                .description(request.getDescription())
                .isPrivate(request.isPrivate())
                .user(currentUser)
                .build();
        Board savedBoard = boardRepository.save(board);
        return mapToResponse(savedBoard, currentUser.getId());
    }

    @Override
    public List<BoardResponse> getMyBoards() {
        User currentUser = getCurrentUser();
        // Tìm toàn bộ bảng thuộc về User này
        List<Board> boards = boardRepository.findAllMyBoardsAndCollaborations(currentUser.getId());
        // Chuyển danh sách Entity thành danh sách DTO
        return boards.stream().map(board -> mapToResponse(board, currentUser.getId())).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void savePinToBoard(SavePinRequest request) {
        User currentUser = getCurrentUser();
        // Tìm Bảng (Board) và kiểm tra xem nó có tồn tại không
        Board board = boardRepository.findById(request.getBoardId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng lưu trữ"));
        // Dùng hàm kiểm tra quyền tổng hợp (Hỗ trợ cả Chủ Bảng và EDITOR)
        validateBoardEditAccess(board, currentUser);
        // Tìm Ảnh (Pin) xem có tồn tại không
        Pin pin = pinRepository.findById(request.getPinId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy ảnh"));
        // Kiểm tra trùng lặp: Ảnh này đã có trong bảng chưa?
        if (boardPinRepository.existsByBoardIdAndPinId(board.getId(), pin.getId())) {
            throw new RuntimeException("Ảnh này đã được ghim trong bảng rồi");
        }
        // Khởi tạo đối tượng BoardPin (Tùy thuộc vào thiết kế @EmbeddedId của bạn)
        BoardPinId boardPinId = new BoardPinId(board.getId(), pin.getId());
        BoardPin boardPin = BoardPin.builder()
                .id(boardPinId)
                .board(board)
                .pin(pin)
                .saveAt(LocalDateTime.now())
                .build();
        boardPinRepository.save(boardPin);
    }

    @Override
    @Transactional
    public BoardResponse editBoard(Long boardId, EditBoardRequest request) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng!"));

        if(!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền chỉnh sửa bảng của người khác!");
        }

        board.setName(request.getName());
        board.setDescription(request.getDescription());
        board.setPrivate(request.isPrivate());

        Board updatedBoard = boardRepository.save(board);
        return mapToResponse(updatedBoard, currentUser.getId());
    }

    @Override
    @Transactional
    public void deleteBoard(Long boardId) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("KHng tìm thấy bảng!"));

        if(!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền xóa bảng của người khác!");
        }

        boardPinRepository.deleteAllByBoardId(board.getId());
        boardRepository.delete(board);
        // Xóa toàn bộ cộng tác viên của bảng (Tránh lỗi FK bảng board_collaborators)
        boardCollaboratorRepository.deleteAllByBoardId(board.getId());
    }

    @Override
    public BoardResponse getBoardById(Long boardId) {
        Long currentUserId = getCurrentUserIdSafely(); // Có thể là null nếu là Guest

        Board board = boardRepository.findByIdWithAccessControl(boardId, currentUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Bảng hoặc bạn không có quyền truy cập Bảng này"));

        return mapToResponse(board, currentUserId);
    }

    @Override
    public List<BoardResponse> getUserBoards(Long targetUserId) {
        Long currentUserId = getCurrentUserIdSafely();

        List<Board> boards = boardRepository.findVisibleBoardsByUserId(targetUserId, currentUserId);

        return boards.stream().map(board -> mapToResponse(board, currentUserId)).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void removePinFromBoard(Long boardId, Long pinId) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng lưu trữ"));

        // Tái sử dụng logic kiểm tra quyền (Chủ bảng và EDITOR mới được xóa ảnh khỏi bảng)
        validateBoardEditAccess(board, currentUser);

        BoardPinId boardPinId = new BoardPinId(boardId, pinId);

        BoardPin boardPin = boardPinRepository.findById(boardPinId)
                .orElseThrow(() -> new RuntimeException("Bức ảnh này không tồn tại trong bảng"));

        // Xóa liên kết (Bỏ ghim). Bức ảnh gốc trong bảng Pin vẫn an toàn.
        boardPinRepository.delete(boardPin);
    }

    @Override
    public List<PinResponse> getPinsByBoardId(Long boardId) {
        // Lấy ID người dùng (Nếu là GUEST thì trả về null)
        Long currentUserId = getCurrentUserIdSafely();

        // Nếu Bảng Private mà User không có quyền, nó sẽ văng lỗi ngay lập tức!
        boardRepository.findByIdWithAccessControl(boardId, currentUserId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy Bảng hoặc bạn không có quyền xem Bảng này"));

        // Lấy danh sách ảnh hợp lệ trong bảng
        List<Pin> pins = boardPinRepository.findPinsByBoardId(boardId);

        // Chuyển Entity sang DTO trả về cho Frontend
        return pins.stream()
                .map(this::mapToPinResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void savePinsInBulk(BulkSaveRequest request) {
        User currentUser = getCurrentUser();
        Board board = boardRepository.findById(request.getBoardId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng"));

        validateBoardEditAccess(board, currentUser);

        for (Long pinId : request.getPinIds()) {
            Pin pin = pinRepository.findById(pinId).orElse(null);
            // Chỉ lưu nếu ảnh tồn tại và chưa có trong bảng này
            if (pin != null && !boardPinRepository.existsByBoardIdAndPinId(board.getId(), pin.getId())) {
                BoardPinId boardPinId = new BoardPinId(board.getId(), pin.getId());
                BoardPin boardPin = BoardPin.builder()
                        .id(boardPinId).board(board).pin(pin)
                        .saveAt(LocalDateTime.now()).build();
                boardPinRepository.save(boardPin);
            }
        }
    }

    // Hàm phụ để convert Entity sang DTO cho gọn code
    private BoardResponse mapToResponse(Board board, Long currentUserId) {
        // Lấy danh sách ảnh trong Bảng này, chỉ lấy tối đa 3 ảnh đầu tiên để làm bìa
        List<String> covers = boardPinRepository.findPinsByBoardId(board.getId())
                .stream()
                .limit(3) // Lấy 3 ảnh
                .map(Pin::getImageUrl) // Trích xuất đường link ảnh
                .collect(Collectors.toList());

        LocalDateTime lastSaved = boardPinRepository.findLastSavedTimeByBoardId(board.getId());

        // Xác định quyền hạn của currentUserId đối với bảng này
        String role = null;
        if (currentUserId != null) {
            if (board.getUser().getId().equals(currentUserId)) {
                role = "OWNER";
            } else {
                Optional<BoardCollaborator> collab = boardCollaboratorRepository.findByBoardIdAndUserId(board.getId(), currentUserId);
                if (collab.isPresent() && collab.get().getStatus() == CollaboratorStatus.ACCEPTED) {
                    role = collab.get().getRole().name();
                }
            }
        }

        return BoardResponse.builder()
                .id(board.getId())
                .name(board.getName())
                .description(board.getDescription())
                .isPrivate(board.isPrivate())
                .createdAt(board.getCreatedAt())
                .coverImages(covers)
                // MỚI: Truy xuất thông tin từ User Entity
                .authorName(board.getUser().getActualUsername() != null ? board.getUser().getActualUsername() : board.getUser().getUsername())
                .authorAvatar(board.getUser().getAvatarUrl())
                .lastSavedAt(lastSaved != null ? lastSaved : board.getCreatedAt())
                .inviteToken(board.getInviteToken())
                .currentUserRole(role) // MỚI
                .build();
    }

    // Hàm phụ chuyển đổi Entity Pin sang DTO PinResponse
    private PinResponse mapToPinResponse(Pin pin) {
        return PinResponse.builder()
                .id(pin.getId())
                .imageUrl(pin.getImageUrl())
                .title(pin.getTitle())
                .description(pin.getDescription())
                .authorId(pin.getUser().getId())
                .authorName(pin.getUser().getUsername())
                .authorAvatar(pin.getUser().getAvatarUrl())
                .build();
    }

    // Nếu người dùng chưa đăng nhập (GUEST), nó không ném lỗi mà chỉ trả về null.
    private Long getCurrentUserIdSafely() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || authentication.getPrincipal().equals("anonymousUser")) {
            return null; // Là Guest
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .map(User::getId)
                .orElse(null);
    }

    // Hàm dùng chung để kiểm tra xem User có quyền thêm/xóa ảnh trong Bảng không
    private void validateBoardEditAccess(Board board, User currentUser) {
        // 1. Nếu là Chủ bảng -> Luôn luôn có quyền
        if (board.getUser().getId().equals(currentUser.getId())) {
            return;
        }

        // 2. Nếu không phải chủ bảng, kiểm tra xem có phải Cộng tác viên không
        BoardCollaborator collab = boardCollaboratorRepository
                .findByBoardIdAndUserId(board.getId(), currentUser.getId())
                .orElseThrow(() -> new RuntimeException("Bạn không có quyền chỉnh sửa bảng của người khác"));

        // 3. Kiểm tra trạng thái tham gia
        if (collab.getStatus() != CollaboratorStatus.ACCEPTED) {
            throw new RuntimeException("Bạn chưa chính thức chấp nhận lời mời tham gia bảng này");
        }

        // 4. Kiểm tra quyền hạn (Role)
        if (collab.getRole() != CollaboratorRole.EDITOR) {
            throw new RuntimeException("Bạn chỉ có quyền xem (VIEWER), không được phép thêm hoặc xóa ảnh khỏi bảng này");
        }
    }

    @Override
    public List<Long> getSavedBoardIdsForPin(Long pinId) {
        User currentUser = getCurrentUser();
        return boardPinRepository.findBoardIdsByPinAndUser(pinId, currentUser.getId());
    }

    // tạo bù hồ sơ
    @Override
    @Transactional
    public void backfillDefaultBoardsForOldUsers() {
        // 1. Lấy toàn bộ danh sách người dùng trong hệ thống
        List<User> allUsers = userRepository.findAll();

        int count = 0;
        // 2. Duyệt qua từng người dùng
        for (User user : allUsers) {
            // 3. Kiểm tra xem người này đã có bảng tên "Hồ sơ" chưa
            boolean hasDefaultBoard = boardRepository.existsByUserAndName(user, "Hồ sơ");

            // 4. Nếu chưa có, tiến hành tạo mới
            if (!hasDefaultBoard) {
                Board defaultBoard = Board.builder()
                        .name("Hồ sơ")
                        .description("Bảng lưu trữ mặc định")
                        .isPrivate(false)
                        .user(user)
                        .build();
                boardRepository.save(defaultBoard);
                count++;
            }
        }
        System.out.println("Đã quét và bổ sung thành công bảng 'Hồ sơ' cho " + count + " tài khoản cũ.");
    }
}
