package com.letsagri.cropcalendar;

import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class CropCalendarController {

    public interface TemplateRepo extends JpaRepository<CropCalendarTemplate, UUID> {
        List<CropCalendarTemplate> findByActiveTrueOrderByCropNameAsc();
    }

    public interface ActivityRepo extends JpaRepository<CropStageActivity, UUID> {
        List<CropStageActivity> findByTemplateIdOrderByDayOffsetAsc(UUID templateId);
    }

    public interface ReminderRepo extends JpaRepository<FarmerReminder, UUID> {
        List<FarmerReminder> findByUserIdOrderByDueDateAsc(UUID userId);
    }

    private final TemplateRepo templateRepo;
    private final ActivityRepo activityRepo;
    private final ReminderRepo reminderRepo;

    public CropCalendarController(TemplateRepo templateRepo, ActivityRepo activityRepo, ReminderRepo reminderRepo) {
        this.templateRepo = templateRepo;
        this.activityRepo = activityRepo;
        this.reminderRepo = reminderRepo;
    }

    public record TemplateView(
        CropCalendarTemplate template,
        List<CropStageActivity> activities
    ) {}

    public record CreateReminderRequest(
        UUID farmPlotId,
        @NotBlank @Size(max = 180) String title,
        @Size(max = 400) String notes,
        @NotNull LocalDate dueDate,
        FarmerReminder.SourceType sourceType
    ) {}

    public record UpdateReminderRequest(
        FarmerReminder.Status status,
        @Size(max = 180) String title,
        @Size(max = 400) String notes,
        LocalDate dueDate
    ) {}

    @GetMapping("/public/crop-calendar/templates")
    public List<TemplateView> publicTemplates() {
        return templateRepo.findByActiveTrueOrderByCropNameAsc().stream()
            .map(t -> new TemplateView(t, activityRepo.findByTemplateIdOrderByDayOffsetAsc(t.getId())))
            .toList();
    }

    @GetMapping("/reminders")
    public List<FarmerReminder> listMyReminders(Authentication auth) {
        UUID userId = requireUserUuid(auth);
        return reminderRepo.findByUserIdOrderByDueDateAsc(userId);
    }

    @PostMapping("/reminders")
    @Transactional
    public ResponseEntity<FarmerReminder> createReminder(
        @Valid @RequestBody CreateReminderRequest req,
        Authentication auth
    ) {
        UUID userId = requireUserUuid(auth);
        var saved = reminderRepo.save(new FarmerReminder(
            userId, req.farmPlotId(), req.title(), req.notes(), req.dueDate(), req.sourceType()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/reminders/{id}")
    @Transactional
    public FarmerReminder updateReminder(
        @PathVariable UUID id,
        @Valid @RequestBody UpdateReminderRequest req,
        Authentication auth
    ) {
        var reminder = reminderRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Reminder not found"));
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && (auth == null || !reminder.getUserId().toString().equals(auth.getName()))) {
            throw new AccessDeniedException("Cannot modify another user's reminder.");
        }
        if (req.status() != null) reminder.setStatus(req.status());
        if (req.title() != null && !req.title().isBlank()) reminder.setTitle(req.title());
        if (req.notes() != null) reminder.setNotes(req.notes());
        if (req.dueDate() != null) reminder.setDueDate(req.dueDate());
        return reminderRepo.save(reminder);
    }

    private UUID requireUserUuid(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        try {
            return UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("User UUID identity required for personal reminders.");
        }
    }
}
