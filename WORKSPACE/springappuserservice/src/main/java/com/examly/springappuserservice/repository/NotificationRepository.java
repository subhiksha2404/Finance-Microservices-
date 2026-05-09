// package com.examly.springappuserservice.repository;

// import java.util.List;

// import org.springframework.data.jpa.repository.JpaRepository;
// import org.springframework.data.jpa.repository.Query;
// import org.springframework.data.repository.query.Param;

// import com.examly.springappuserservice.model.Notification;

// public interface NotificationRepository extends JpaRepository<Notification, Long> {

//     List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

//     @Query("SELECT COUNT(n) FROM Notification n WHERE n.userId = :userId AND n.read = false")
//     long countUnreadByUserId(@Param("userId") Long userId);
// }

package com.examly.springappuserservice.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.examly.springappuserservice.model.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    // Notifications for a specific user OR broadcast (userId = 0) for role-based
    // alerts
    @Query("SELECT n FROM Notification n WHERE (n.userId = :userId OR n.userId = 0) ORDER BY n.createdAt DESC")
    List<Notification> findByUserIdOrBroadcast(@Param("userId") Long userId);

    @Query("SELECT COUNT(n) FROM Notification n WHERE (n.userId = :userId OR n.userId = 0) AND n.read = false")
    long countUnreadByUserId(@Param("userId") Long userId);
}