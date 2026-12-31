package com.letsagri.farmer;

import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class FarmerController {

    public interface ProfileRepo extends JpaRepository<FarmerProfile, UUID> {
        Optional<FarmerProfile> findByUserId(UUID userId);
    }

    public interface FarmRepo extends JpaRepository<Farm, UUID> {
        List<Farm> findByFarmerProfileIdOrderByCreatedAtDesc(UUID farmerProfileId);
    }

    public interface PlotRepo extends JpaRepository<FarmPlot, UUID> {
        List<FarmPlot> findByFarmIdOrderByCreatedAtDesc(UUID farmId);
    }

    private final ProfileRepo profileRepo;
    private final FarmRepo farmRepo;
    private final PlotRepo plotRepo;

    public FarmerController(ProfileRepo profileRepo, FarmRepo farmRepo, PlotRepo plotRepo) {
        this.profileRepo = profileRepo;
        this.farmRepo = farmRepo;
        this.plotRepo = plotRepo;
    }

    public record UpsertFarmerProfileRequest(
        @NotNull UUID userId,
        @NotBlank String state,
        @NotBlank String district,
        String villageOrTown,
        FarmerProfile.Visibility profileVisibility
    ) {}

    public record CreateFarmRequest(
        @NotNull UUID farmerProfileId,
        @NotBlank String farmName,
        @NotNull @Positive BigDecimal totalAreaAcres,
        String soilType,
        String irrigationType,
        String state,
        String district
    ) {}

    public record CreatePlotRequest(
        @NotBlank String plotName,
        @NotNull @Positive BigDecimal areaAcres,
        String cropName,
        String cropVariety,
        LocalDate sowingDate,
        String growthStage
    ) {}

    @PutMapping("/farmers/profile")
    @Transactional
    public FarmerProfile upsertProfile(@Valid @RequestBody UpsertFarmerProfileRequest req, Authentication auth) {
        assertSelfOrAdmin(req.userId(), auth);
        var existing = profileRepo.findByUserId(req.userId());
        if (existing.isPresent()) {
            var p = existing.get();
            p.setState(req.state());
            p.setDistrict(req.district());
            p.setVillageOrTown(req.villageOrTown());
            if (req.profileVisibility() != null) p.setProfileVisibility(req.profileVisibility());
            return profileRepo.save(p);
        }
        return profileRepo.save(new FarmerProfile(
            req.userId(), req.state(), req.district(), req.villageOrTown(), req.profileVisibility()
        ));
    }

    @GetMapping("/farmers/{userId}/farms")
    public List<Farm> listFarms(@PathVariable UUID userId, Authentication auth) {
        assertSelfOrAdmin(userId, auth);
        var profile = profileRepo.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found"));
        return farmRepo.findByFarmerProfileIdOrderByCreatedAtDesc(profile.getId());
    }

    @PostMapping("/farms")
    @Transactional
    public ResponseEntity<Farm> createFarm(@Valid @RequestBody CreateFarmRequest req, Authentication auth) {
        var profile = profileRepo.findById(req.farmerProfileId())
            .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found"));
        assertSelfOrAdmin(profile.getUserId(), auth);

        var saved = farmRepo.save(new Farm(
            req.farmerProfileId(), req.farmName(), req.totalAreaAcres(),
            req.soilType(), req.irrigationType(), req.state(), req.district()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/farms/{farmId}/plots")
    public List<FarmPlot> listPlots(@PathVariable UUID farmId, Authentication auth) {
        assertFarmOwnerOrAdmin(farmId, auth);
        return plotRepo.findByFarmIdOrderByCreatedAtDesc(farmId);
    }

    @PostMapping("/farms/{farmId}/plots")
    @Transactional
    public ResponseEntity<FarmPlot> createPlot(
        @PathVariable UUID farmId,
        @Valid @RequestBody CreatePlotRequest req,
        Authentication auth
    ) {
        assertFarmOwnerOrAdmin(farmId, auth);
        var saved = plotRepo.save(new FarmPlot(
            farmId, req.plotName(), req.areaAcres(), req.cropName(),
            req.cropVariety(), req.sowingDate(), req.growthStage()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private void assertFarmOwnerOrAdmin(UUID farmId, Authentication auth) {
        var farm = farmRepo.findById(farmId)
            .orElseThrow(() -> new ResourceNotFoundException("Farm not found"));
        var profile = profileRepo.findById(farm.getFarmerProfileId())
            .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found"));
        assertSelfOrAdmin(profile.getUserId(), auth);
    }

    private void assertSelfOrAdmin(UUID ownerUserId, Authentication auth) {
        if (auth == null) {
            throw new SecurityException("Authentication required.");
        }
        boolean isAdmin = auth.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && !ownerUserId.toString().equals(auth.getName())) {
            throw new AccessDeniedException("You do not have permission to access this resource.");
        }
    }
}
