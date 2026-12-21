package com.aeris.repository;

import com.aeris.model.Notification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByRecipientIdOrderByCreatedAtDesc(String recipientId);
    Optional<Notification> findByIdAndRecipientId(String id, String recipientId);
}
