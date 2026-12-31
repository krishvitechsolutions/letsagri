package com.letsagri.notification;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
public class NotificationPreference {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "crop_reminders", nullable = false)
    private boolean cropReminders;

    @Column(name = "weather_alerts", nullable = false)
    private boolean weatherAlerts;

    @Column(name = "marketplace_updates", nullable = false)
    private boolean marketplaceUpdates;

    @Column(name = "community_updates", nullable = false)
    private boolean communityUpdates;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected NotificationPreference() {}

    public NotificationPreference(UUID userId) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.cropReminders = true;
        this.weatherAlerts = true;
        this.marketplaceUpdates = true;
        this.communityUpdates = false;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public boolean isCropReminders() { return cropReminders; }
    public void setCropReminders(boolean v) { this.cropReminders = v; this.updatedAt = Instant.now(); }
    public boolean isWeatherAlerts() { return weatherAlerts; }
    public void setWeatherAlerts(boolean v) { this.weatherAlerts = v; this.updatedAt = Instant.now(); }
    public boolean isMarketplaceUpdates() { return marketplaceUpdates; }
    public void setMarketplaceUpdates(boolean v) { this.marketplaceUpdates = v; this.updatedAt = Instant.now(); }
    public boolean isCommunityUpdates() { return communityUpdates; }
    public void setCommunityUpdates(boolean v) { this.communityUpdates = v; this.updatedAt = Instant.now(); }
    public Instant getUpdatedAt() { return updatedAt; }
}
