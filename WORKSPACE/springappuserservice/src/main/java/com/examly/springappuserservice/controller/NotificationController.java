package com.examly.springappuserservice.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.examly.springappuserservice.model.Notification;
import com.examly.springappuserservice.repository.NotificationRepository;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationRepository repo;

    // POST /api/notifications — create a notification
    // userId = 0 means broadcast to all staff (admin/manager)
    @PostMapping
    public ResponseEntity<Notification> create(@RequestBody Notification notification) {
        return ResponseEntity.status(201).body(repo.save(notification));
    }

    // GET /api/notifications/user/{userId}
    // Returns notifications for this user + any broadcast (userId=0) notifications
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Notification>> getByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(repo.findByUserIdOrBroadcast(userId));
    }

    // GET /api/notifications/user/{userId}/unread-count
    @GetMapping("/user/{userId}/unread-count")
    public ResponseEntity<Long> getUnreadCount(@PathVariable Long userId) {
        return ResponseEntity.ok(repo.countUnreadByUserId(userId));
    }

    // PUT /api/notifications/{id}/read — mark single notification as read
    @PutMapping("/{id}/read")
    public ResponseEntity<Notification> markRead(@PathVariable Long id) {
        return repo.findById(id).map(n -> {
            n.setRead(true);
            return ResponseEntity.ok(repo.save(n));
        }).orElse(ResponseEntity.notFound().build());
    }

    // PUT /api/notifications/user/{userId}/read-all — mark all as read for user
    @PutMapping("/user/{userId}/read-all")
    public ResponseEntity<Map<String, String>> markAllRead(@PathVariable Long userId) {
        List<Notification> list = repo.findByUserIdOrBroadcast(userId);
        list.forEach(n -> n.setRead(true));
        repo.saveAll(list);
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }
}

// package com.examly.springappuserservice.controller;

// import java.util.List;
// import java.util.Map;

// import org.springframework.beans.factory.annotation.Autowired;
// import org.springframework.http.ResponseEntity;
// import org.springframework.web.bind.annotation.GetMapping;
// import org.springframework.web.bind.annotation.PathVariable;
// import org.springframework.web.bind.annotation.PostMapping;
// import org.springframework.web.bind.annotation.PutMapping;
// import org.springframework.web.bind.annotation.RequestBody;
// import org.springframework.web.bind.annotation.RequestMapping;
// import org.springframework.web.bind.annotation.RestController;

// import com.examly.springappuserservice.model.Notification;
// import com.examly.springappuserservice.repository.NotificationRepository;

// @RestController
// @RequestMapping("/api/notifications")
// public class NotificationController {

// @Autowired
// private NotificationRepository repo;

// // POST /api/notifications — create a notification
// @PostMapping
// public ResponseEntity<Notification> create(@RequestBody Notification
// notification) {
// return ResponseEntity.status(201).body(repo.save(notification));
// }

// // GET /api/notifications/user/{userId} — get all notifications for user
// @GetMapping("/user/{userId}")
// public ResponseEntity<List<Notification>> getByUser(@PathVariable Long
// userId) {
// return ResponseEntity.ok(repo.findByUserIdOrderByCreatedAtDesc(userId));
// }

// // GET /api/notifications/user/{userId}/unread-count
// @GetMapping("/user/{userId}/unread-count")
// public ResponseEntity<Long> getUnreadCount(@PathVariable Long userId) {
// return ResponseEntity.ok(repo.countUnreadByUserId(userId));
// }

// // PUT /api/notifications/{id}/read — mark single notification as read
// @PutMapping("/{id}/read")
// public ResponseEntity<Notification> markRead(@PathVariable Long id) {
// return repo.findById(id).map(n -> {
// n.setRead(true);
// return ResponseEntity.ok(repo.save(n));
// }).orElse(ResponseEntity.notFound().build());
// }

// // PUT /api/notifications/user/{userId}/read-all — mark all as read
// @PutMapping("/user/{userId}/read-all")
// public ResponseEntity<Map<String, String>> markAllRead(@PathVariable Long
// userId) {
// List<Notification> list = repo.findByUserIdOrderByCreatedAtDesc(userId);
// list.forEach(n -> n.setRead(true));
// repo.saveAll(list);
// return ResponseEntity.ok(Map.of("message", "All notifications marked as
// read"));
// }
// }