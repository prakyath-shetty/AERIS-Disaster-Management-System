package com.aeris.config;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.aeris.repository.UserRepository;
import com.aeris.security.JwtService;
import io.jsonwebtoken.Claims;
import java.security.Principal;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class WebSocketConfigTest {
    private final JwtService jwtService = mock(JwtService.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final WebSocketConfig config =
        new WebSocketConfig(jwtService, userRepository, "http://localhost:5173");
    private final MessageChannel channel = mock(MessageChannel.class);

    @Test
    void authenticatedConnectPersistsUserPrincipalForSubscriptions() {
        Claims claims = mock(Claims.class);
        when(jwtService.parseToken("valid-token")).thenReturn(claims);
        when(claims.getSubject()).thenReturn("authority-id");
        when(claims.get("role")).thenReturn("AUTHORITY");
        when(userRepository.existsById("authority-id")).thenReturn(true);

        StompHeaderAccessor connect = StompHeaderAccessor.create(StompCommand.CONNECT);
        connect.addNativeHeader("Authorization", "Bearer valid-token");
        AtomicReference<Principal> connectedPrincipal = new AtomicReference<>();
        connect.setUserChangeCallback(connectedPrincipal::set);
        Message<?> authenticatedConnect = intercept(connect);
        StompHeaderAccessor authenticatedAccessor =
            SimpMessageHeaderAccessor.getAccessor(authenticatedConnect, StompHeaderAccessor.class);

        assertNotNull(authenticatedAccessor);
        assertNotNull(authenticatedAccessor.getUser());
        assertSame(authenticatedAccessor.getUser(), connectedPrincipal.get());
        StompHeaderAccessor subscribe = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        subscribe.setDestination("/topic/incidents");
        subscribe.setUser(authenticatedAccessor.getUser());
        assertNotNull(intercept(subscribe));
    }

    @Test
    void subscriptionCanAuthenticateWhenSessionPrincipalIsMissing() {
        Claims claims = mock(Claims.class);
        when(jwtService.parseToken("valid-token")).thenReturn(claims);
        when(claims.getSubject()).thenReturn("authority-id");
        when(claims.get("role")).thenReturn("AUTHORITY");
        when(userRepository.existsById("authority-id")).thenReturn(true);

        StompHeaderAccessor subscribe = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        subscribe.setDestination("/topic/incidents");
        subscribe.addNativeHeader("Authorization", "Bearer valid-token");

        Message<?> authenticatedSubscribe = intercept(subscribe);
        StompHeaderAccessor authenticatedAccessor =
            SimpMessageHeaderAccessor.getAccessor(authenticatedSubscribe, StompHeaderAccessor.class);

        assertNotNull(authenticatedAccessor);
        assertNotNull(authenticatedAccessor.getUser());
    }

    @Test
    void authenticatedClientsCannotPublishStompMessages() {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(StompCommand.SEND);
        accessor.setDestination("/topic/incidents");
        accessor.setUser(new UsernamePasswordAuthenticationToken(
            "citizen-id", null, List.of(new SimpleGrantedAuthority("ROLE_CITIZEN"))));

        assertThrows(AccessDeniedException.class, () -> intercept(accessor));
    }

    @Test
    void citizensCannotSubscribeToIncidentBroadcasts() {
        StompHeaderAccessor accessor = subscription(
            "/topic/incidents", "citizen-id", "ROLE_CITIZEN");

        assertThrows(AccessDeniedException.class, () -> intercept(accessor));
    }

    @Test
    void authoritiesMaySubscribeToIncidentBroadcasts() {
        StompHeaderAccessor accessor = subscription(
            "/topic/incidents", "authority-id", "ROLE_AUTHORITY");

        assertNotNull(intercept(accessor));
    }

    @Test
    void citizensMaySubscribeToPersonalIncidentUpdates() {
        StompHeaderAccessor accessor = subscription(
            "/user/queue/incident-updates", "citizen-id", "ROLE_CITIZEN");

        assertNotNull(intercept(accessor));
    }

    private StompHeaderAccessor subscription(String destination, String userId, String role) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        accessor.setDestination(destination);
        accessor.setUser(new UsernamePasswordAuthenticationToken(
            userId, null, List.of(new SimpleGrantedAuthority(role))));
        return accessor;
    }

    private Message<?> intercept(StompHeaderAccessor accessor) {
        accessor.setLeaveMutable(true);
        Message<?> message = MessageBuilder.createMessage("", accessor.getMessageHeaders());
        return config.stompSecurityInterceptor().preSend(message, channel);
    }
}
