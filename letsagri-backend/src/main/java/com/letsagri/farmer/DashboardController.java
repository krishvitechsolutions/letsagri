package com.letsagri.farmer;

import com.letsagri.cropcalendar.CropCalendarController;
import com.letsagri.cropcalendar.FarmerReminder;
import com.letsagri.identity.IdentityRepositories;
import com.letsagri.notification.NotificationController;
import com.letsagri.notification.NotificationPreference;
import com.letsagri.weather.WeatherProviderAdapter;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Single API-first dashboard aggregation endpoint shared by Next.js Web and KMP Mobile.
 * Strictly scoped to the authenticated caller's UUID identity.
 */
@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final IdentityRepositories.UserRepo userRepo;
    private final FarmerController.ProfileRepo profileRepo;
    private final FarmerController.FarmRepo farmRepo;
    private final CropCalendarController.ReminderRepo reminderRepo;
    private final NotificationController.Repo notificationRepo;
    private final WeatherProviderAdapter weatherAdapter;

    public DashboardController(
        IdentityRepositories.UserRepo userRepo,
        FarmerController.ProfileRepo profileRepo,
        FarmerController.FarmRepo farmRepo,
        CropCalendarController.ReminderRepo reminderRepo,
        NotificationController.Repo notificationRepo,
        WeatherProviderAdapter weatherAdapter
    ) {
        this.userRepo = userRepo;
        this.profileRepo = profileRepo;
        this.farmRepo = farmRepo;
        this.reminderRepo = reminderRepo;
        this.notificationRepo = notificationRepo;
        this.weatherAdapter = weatherAdapter;
    }

    public record DashboardSummary(
        UUID userId,
        String fullName,
        String locale,
        boolean verifiedBadge,
        FarmerProfile profile,
        List<Farm> farms,
        List<FarmerReminder> upcomingReminders,
        WeatherProviderAdapter.WeatherSummary weather,
        NotificationPreference notificationPreferences
    ) {}

    @GetMapping
    public DashboardSummary summary(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        UUID userId;
        try {
            userId = UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("Farmer dashboard requires a user account token.");
        }

        var user = userRepo.findById(userId)
            .orElseThrow(() -> new SecurityException("User not found."));
        var profile = profileRepo.findByUserId(userId).orElse(null);
        var farms = (profile == null)
            ? List.<Farm>of()
            : farmRepo.findByFarmerProfileIdOrderByCreatedAtDesc(profile.getId());
        var reminders = reminderRepo.findByUserIdOrderByDueDateAsc(userId);
        var weather = weatherAdapter.fetchSummary(
            profile == null ? "Madhya Pradesh" : profile.getState(),
            profile == null ? "Sehore" : profile.getDistrict()
        );
        var prefs = notificationRepo.findByUserId(userId).orElseGet(() -> new NotificationPreference(userId));

        return new DashboardSummary(
            user.getId(),
            user.getFullName(),
            user.getPreferredLocale(),
            user.isVerifiedBadge(),
            profile,
            farms,
            reminders,
            weather,
            prefs
        );
    }
}
