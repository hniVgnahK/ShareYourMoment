package com.fabulous.shareyourmoment_finalproject_be.config;

import com.fabulous.shareyourmoment_finalproject_be.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Mở cổng "/ws" để Frontend gọi Handshake (Bắt tay)
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*") // Cho phép Frontend (React/Vue/Angular) ở port khác gọi sang
                .withSockJS(); // Cung cấp cơ chế Fallback phòng khi trình duyệt cũ không hỗ trợ WebSocket
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Khai báo các "Kênh" (Prefix) mà Backend sẽ dùng để ĐẨY tin nhắn về cho Frontend
        // "/topic": Thường dùng cho tin nhắn gửi đến nhiều người (Ví dụ: chat room)
        // "/queue": Thường dùng cho tin nhắn gửi đích danh 1 người (Ví dụ: thông báo cá nhân)
        registry.enableSimpleBroker("/topic", "/queue");

        // Khai báo tiền tố cho các tin nhắn mà Frontend chủ động GỬI LÊN Backend (Nếu có)
        registry.setApplicationDestinationPrefixes("/app");

        // Kích hoạt tiền tố "/user" để hỗ trợ gửi thông báo cá nhân cho đúng 1 người cụ thể
        registry.setUserDestinationPrefix("/user");
    }

    // Channel Interceptor
    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

                // Chỉ kiểm tra Token khi Frontend gửi lệnh CONNECT
                if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {

                    // Lấy Token từ header "Authorization" của gói tin STOMP
                    String authHeader = accessor.getFirstNativeHeader("Authorization");

                    if (authHeader != null && authHeader.startsWith("Bearer ")) {
                        String token = authHeader.substring(7);
                        String userEmail = jwtService.extractUsername(token); //

                        if (userEmail != null) {
                            UserDetails userDetails = userDetailsService.loadUserByUsername(userEmail);

                            // Xác thực Token
                            if (jwtService.isTokenValid(token, userDetails)) {
                                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                                        userDetails, null, userDetails.getAuthorities()
                                );
                                // Gắn thẻ thân phận vào kết nối WebSocket hiện tại
                                accessor.setUser(authentication);
                            }
                        }
                    }
                }
                return message;
            }
        });
    }
}
