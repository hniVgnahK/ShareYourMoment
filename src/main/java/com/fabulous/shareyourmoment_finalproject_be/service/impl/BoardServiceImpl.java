package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.fabulous.shareyourmoment_finalproject_be.dto.request.BoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.EditBoardRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.request.SavePinRequest;
import com.fabulous.shareyourmoment_finalproject_be.dto.response.BoardResponse;
import com.fabulous.shareyourmoment_finalproject_be.entity.*;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardPinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.BoardRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.PinRepository;
import com.fabulous.shareyourmoment_finalproject_be.repository.UserRepository;
import com.fabulous.shareyourmoment_finalproject_be.service.BoardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BoardServiceImpl implements BoardService {
    private final BoardRepository boardRepository;
    private final UserRepository userRepository;
    private final PinRepository pinRepository;
    private final BoardPinRepository boardPinRepository;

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
        return mapToResponse(savedBoard);
    }

    @Override
    public List<BoardResponse> getMyBoards() {
        User currentUser = getCurrentUser();
        // Tìm toàn bộ bảng thuộc về User này
        List<Board> boards = boardRepository.findByUser(currentUser);
        // Chuyển danh sách Entity thành danh sách DTO
        return boards.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void savePinToBoard(SavePinRequest request) {
        User currentUser = getCurrentUser();
        // Tìm Bảng (Board) và kiểm tra xem nó có tồn tại không
        Board board = boardRepository.findById(request.getBoardId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bảng lưu trữ"));
        // Kiểm tra xem Bảng này có thuộc về User đang đăng nhập không?
        if (!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền ghim ảnh vào bảng của người khác");
        }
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
        return mapToResponse(updatedBoard);
    }

    @Override
    @Transactional
    public void deleteBoard(Long boardId) {
        User currentUser = getCurrentUser();

        Board board = boardRepository.findById(boardId)
                .orElseThrow(() -> new RuntimeException("KHng tìm thấy bảng!"));

        if(!board.getUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Bạn không có quyền xóa của người khác!");
        }

        boardPinRepository.deleteAllByBoardId(board.getId());
        boardRepository.delete(board);
    }

    // Hàm phụ để convert Entity sang DTO cho gọn code
    private BoardResponse mapToResponse(Board board) {
        return BoardResponse.builder()
                .id(board.getId())
                .name(board.getName())
                .description(board.getDescription())
                .isPrivate(board.isPrivate())
                .createdAt(board.getCreatedAt())
                .build();
    }
}
