package com.letsagri.advisory;

import com.letsagri.admin.AdminAuditService;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class AdvisoryController {

    public interface ExpertRepo extends JpaRepository<ExpertProfile, UUID> {
        List<ExpertProfile> findByVerificationStatusOrderByFullNameAsc(ExpertProfile.Status status);
        Optional<ExpertProfile> findByUserId(UUID userId);
    }

    public interface QuestionRepo extends JpaRepository<AdvisoryQuestion, UUID> {
        List<AdvisoryQuestion> findByFarmerUserIdOrderByCreatedAtDesc(UUID farmerUserId);
    }

    public interface ResponseRepo extends JpaRepository<AdvisoryResponse, UUID> {
        List<AdvisoryResponse> findByQuestionIdOrderByCreatedAtAsc(UUID questionId);
    }

    public interface TrainingRepo extends JpaRepository<TrainingSession, UUID> {
        List<TrainingSession> findByStatusOrderBySessionDateAsc(TrainingSession.Status status);
    }

    public interface RegistrationRepo extends JpaRepository<TrainingRegistration, UUID> {
        Optional<TrainingRegistration> findBySessionIdAndUserId(UUID sessionId, UUID userId);
    }

    private final ExpertRepo expertRepo;
    private final QuestionRepo questionRepo;
    private final ResponseRepo responseRepo;
    private final TrainingRepo trainingRepo;
    private final RegistrationRepo registrationRepo;
    private final AdminAuditService auditService;

    public AdvisoryController(
        ExpertRepo expertRepo,
        QuestionRepo questionRepo,
        ResponseRepo responseRepo,
        TrainingRepo trainingRepo,
        RegistrationRepo registrationRepo,
        AdminAuditService auditService
    ) {
        this.expertRepo = expertRepo;
        this.questionRepo = questionRepo;
        this.responseRepo = responseRepo;
        this.trainingRepo = trainingRepo;
        this.registrationRepo = registrationRepo;
        this.auditService = auditService;
    }

    public record ApplyExpertRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Size(max = 200) String qualification,
        @NotBlank @Size(max = 160) String specialization,
        @NotBlank @Size(max = 200) String regions,
        String languages,
        int responseSlaHours,
        String disclosureNote
    ) {}

    public record ExpertDecisionRequest(@NotNull ExpertProfile.Status status) {}

    public record AskQuestionRequest(
        @NotBlank @Size(max = 80) String cropName,
        @NotBlank @Size(max = 180) String subject,
        @NotBlank @Size(min = 10, max = 2000) String questionBody,
        String state,
        String district
    ) {}

    public record RespondQuestionRequest(
        @NotBlank @Size(min = 10, max = 2000) String responseBody,
        @NotBlank @Size(max = 400) String evidenceSources,
        @NotBlank @Size(max = 400) String limitationsNote
    ) {}

    @GetMapping("/public/experts")
    public List<ExpertProfile> listApprovedExperts() {
        return expertRepo.findByVerificationStatusOrderByFullNameAsc(ExpertProfile.Status.APPROVED);
    }

    @PostMapping("/experts/apply")
    @Transactional
    public ResponseEntity<ExpertProfile> apply(@Valid @RequestBody ApplyExpertRequest req, Authentication auth) {
        UUID userId = requireUserUuid(auth);
        var existing = expertRepo.findByUserId(userId);
        if (existing.isPresent()) return ResponseEntity.ok(existing.get());

        var saved = expertRepo.save(new ExpertProfile(
            userId, req.fullName(), req.qualification(), req.specialization(),
            req.regions(), req.languages(), req.responseSlaHours() == 0 ? 24 : req.responseSlaHours(),
            req.disclosureNote()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/admin/experts/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ExpertProfile decideExpert(
        @PathVariable UUID id,
        @Valid @RequestBody ExpertDecisionRequest req,
        Authentication auth
    ) {
        var expert = expertRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Expert profile not found"));
        expert.setVerificationStatus(req.status());
        expertRepo.save(expert);
        auditService.record(
            auth.getName(),
            "EXPERT_STATUS_UPDATED",
            "EXPERT_PROFILE",
            id.toString(),
            "Set expert '" + expert.getFullName() + "' verification status to " + req.status()
        );
        return expert;
    }

    @PostMapping("/advisory/questions")
    @Transactional
    public ResponseEntity<AdvisoryQuestion> ask(@Valid @RequestBody AskQuestionRequest req, Authentication auth) {
        UUID farmerId = requireUserUuid(auth);
        return ResponseEntity.status(HttpStatus.CREATED).body(
            questionRepo.save(new AdvisoryQuestion(farmerId, req.cropName(), req.subject(), req.questionBody(), req.state(), req.district()))
        );
    }

    @GetMapping("/advisory/questions")
    public List<AdvisoryQuestion> myQuestions(Authentication auth) {
        return questionRepo.findByFarmerUserIdOrderByCreatedAtDesc(requireUserUuid(auth));
    }

    @PostMapping("/advisory/questions/{id}/respond")
    @Transactional
    public ResponseEntity<AdvisoryResponse> respond(
        @PathVariable UUID id,
        @Valid @RequestBody RespondQuestionRequest req,
        Authentication auth
    ) {
        boolean isAdmin = isAdmin(auth);
        UUID expertUserId = null;
        String label = auth.getName();

        if (!isAdmin) {
            expertUserId = requireUserUuid(auth);
            var profile = expertRepo.findByUserId(expertUserId);
            if (profile.isEmpty() || profile.get().getVerificationStatus() != ExpertProfile.Status.APPROVED) {
                throw new AccessDeniedException("Only verified approved experts can publish advisory responses.");
            }
            label = profile.get().getFullName();
        }

        var question = questionRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        question.setStatus(AdvisoryQuestion.Status.ANSWERED);
        questionRepo.save(question);

        var saved = responseRepo.save(new AdvisoryResponse(
            id, expertUserId, label, req.responseBody(), req.evidenceSources(), req.limitationsNote()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/public/training")
    public List<TrainingSession> listTraining() {
        return trainingRepo.findByStatusOrderBySessionDateAsc(TrainingSession.Status.UPCOMING);
    }

    @PostMapping("/training/{sessionId}/register")
    @Transactional
    public ResponseEntity<TrainingRegistration> registerTraining(@PathVariable UUID sessionId, Authentication auth) {
        UUID userId = requireUserUuid(auth);
        trainingRepo.findById(sessionId).orElseThrow(() -> new ResourceNotFoundException("Training session not found"));
        var existing = registrationRepo.findBySessionIdAndUserId(sessionId, userId);
        if (existing.isPresent()) return ResponseEntity.ok(existing.get());
        return ResponseEntity.status(HttpStatus.CREATED).body(registrationRepo.save(new TrainingRegistration(sessionId, userId)));
    }

    private boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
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
