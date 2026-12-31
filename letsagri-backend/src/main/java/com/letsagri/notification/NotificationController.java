package com.letsagri.notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications/preferences")
public class NotificationController {

    public interface Repo extends JpaRepository<NotificationPreference, UUID> {
        Optional<NotificationPreference> findByUserId(UUID userId);
    }

    public record UpdatePreferencesRequest(
        boolean cropReminders,
        boolean weatherAlerts,
        boolean marketplaceUpdates,
        boolean communityUpdates
    ) {}

    private final Repo repo;

    public NotificationController(Repo repo) {
        this.repo = repo;
    }

    @GetMapping
    public NotificationPreference getMine(Authentication auth) {
        UUID userId = requireUserUuid(auth);
        return repo.findByUserId(userId).orElseGet(() -> new NotificationPreference(userId));
    }

    @PutMapping
    @Transactional
    public NotificationPreference updateMine(@RequestBody UpdatePreferencesRequest req, Authentication auth) {
        UUID userId = requireUserUuid(auth);
        var pref = repo.findByUserId(userId).orElseGet(() -> new NotificationPreference(userId));
        pref.setCropReminders(req.cropReminders());
        pref.setWeatherAlerts(req.weatherAlerts());
        pref.setMarketplaceUpdates(req.marketplaceUpdates());
        pref.setCommunityUpdates(req.communityUpdates());
        return repo.save(pref);
    }

    private UUID requireUserUuid(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        try {
            return UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("User UUID identity required.");
        }
    }
}
