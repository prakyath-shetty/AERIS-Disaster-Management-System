package com.aeris.config;

import com.aeris.repository.UserRepository;
import com.aeris.security.JwtService;
import io.jsonwebtoken.Claims;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final String frontendUrl;

    public WebSocketConfig(JwtService jwtService, UserRepository userRepository,
                           @Value("${FRONTEND_URL:http://localhost:5173}") String frontendUrl) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(stompSecurityInterceptor());
    }

    ChannelInterceptor stompSecurityInterceptor() {
        return new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor =
                    SimpMessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null) {
                    throw new IllegalStateException("STOMP message is missing its header accessor");
                }
                if (StompCommand.SEND.equals(accessor.getCommand())) {
                    throw new AccessDeniedException("Client messages are not allowed");
                }
                if (StompCommand.CONNECT.equals(accessor.getCommand())) {
                    accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization")));
                    return message;
                }
                if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
                    String destination = accessor.getDestination();
                    Authentication authentication = accessor.getUser() instanceof Authentication principal
                        ? principal
                        : authenticate(accessor.getFirstNativeHeader("Authorization"));
                    accessor.setUser(authentication);
                    if (!StringUtils.hasText(destination)) {
                        throw new AccessDeniedException("Authenticated subscription required");
                    }
                    boolean broadcast = destination.equals("/topic/incidents")
                        && authentication.getAuthorities().stream().anyMatch(authority ->
                            List.of("ROLE_AUTHORITY", "ROLE_ADMIN").contains(authority.getAuthority()));
                    boolean personal = destination.equals("/user/queue/incident-updates");
                    if (!broadcast && !personal) {
                        throw new AccessDeniedException("Subscription is not allowed");
                    }
                    return message;
                }
                return message;
            }
        };
    }

    private Authentication authenticate(String authHeader) {
        if (!StringUtils.hasText(authHeader) || !authHeader.startsWith("Bearer ")) {
            throw new AccessDeniedException("Authentication required");
        }
        try {
            Claims claims = jwtService.parseToken(authHeader.substring(7));
            String userId = claims.getSubject();
            String role = String.valueOf(claims.get("role")).toUpperCase();
            if (!StringUtils.hasText(userId)
                || !userRepository.existsById(userId)
                || !List.of("CITIZEN", "AUTHORITY", "ADMIN").contains(role)) {
                throw new AccessDeniedException("Authenticated account required");
            }
            return new UsernamePasswordAuthenticationToken(
                userId, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
        } catch (AccessDeniedException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new AccessDeniedException("Invalid WebSocket credentials");
        }
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws").setAllowedOriginPatterns(frontendUrl, "http://localhost:*", "http://127.0.0.1:*");
        registry.addEndpoint("/ws").setAllowedOriginPatterns(frontendUrl, "http://localhost:*", "http://127.0.0.1:*").withSockJS();
    }
}
