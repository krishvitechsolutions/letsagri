import { expect, test } from "@playwright/test";

test.describe("LetsAgri Core User Journeys (Smoke E2E)", () => {
  test("homepage renders brand, EN/HI toggle works, and fixed Scroll Now label is present", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Grow Green, Grow Better");
    await expect(page.getByRole("link", { name: /Scroll Now/i })).toBeVisible();

    // Switch to Hindi and confirm localized hero heading renders
    await page.getByRole("button", { name: /Switch language/i }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("हरा उगाएं, बेहतर उगाएं");
  });

  test("farmer dashboard tabs (Overview, Calendar, Weather) render cleanly", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Farmer Dashboard/i })).toBeVisible();
    await page.getByRole("button", { name: "Calendar", exact: true }).click();
    await expect(page.getByText(/Wheat \(Rabi\)/i)).toBeVisible();
    await page.getByRole("button", { name: "Weather", exact: true }).click();
    await expect(page.getByText(/INDICATIVE_SAMPLE/i)).toBeVisible();
    await expect(page.getByText(/Notification Preferences/i)).toBeVisible();
  });

  test("marketplace enforces listings-and-enquiries model (no checkout) and displays INR", async ({ page, request }) => {
    await page.goto("/marketplace");
    await expect(page.getByText(/Listings & Direct Enquiries Only/i)).toBeVisible();
    await expect(page.getByText(/₹/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Post Listing/i })).toBeVisible();
    await expect(page.getByText(/listings? found/i)).toBeVisible();

    // Sort control and state filter work cleanly
    await page.getByLabel(/Sort by/i).selectOption("price_asc");
    await page.getByLabel(/State/i).selectOption("Maharashtra");
    await expect(page.getByText(/listings? found/i)).toBeVisible();

    // Unauthenticated listing reports must be rejected with HTTP 401
    const unauthReport = await request.post("/api/phase5", {
      data: { action: "REPORT_LISTING", payload: { listingId: "m-1", reason: "SCAM" } },
    });
    expect(unauthReport.status()).toBe(401);

    // Product detail permalink works, keeps Market active in Navbar, and missing IDs return 404
    await page.goto("/marketplace/m-1");
    await expect(page.getByRole("heading", { name: /Sharbati Wheat/i })).toBeVisible();
    await expect(page.getByText(/Related Listings/i)).toBeVisible();
    await expect(page.getByText(/Safety reminder/i)).toBeVisible();
    const marketLink = page.getByRole("navigation", { name: /Primary navigation/i }).getByRole("link", { name: "Market", exact: true });
    await expect(marketLink).toHaveClass(/bg-white/);
    const missingRes = await page.goto("/marketplace/does-not-exist");
    expect(missingRes?.status()).toBe(404);
  });

  test("communities renders public groups and protects private group posts", async ({ page, request }) => {
    await page.goto("/communities");
    await expect(page.getByRole("heading", { name: /Farmer Communities/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Sign In to Post/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Post Update/i })).toHaveCount(0);

    // Server-side guard must reject unauthenticated post mutations with 401
    const unauth = await request.post("/api/phase4", {
      data: { action: "CREATE_POST", payload: { communityId: "comm-1", body: "unauthorized test" } },
    });
    expect(unauth.status()).toBe(401);

    const unauthAdmin = await request.post("/api/admin", {
      data: { action: "CREATE_CATEGORY", payload: { slug: "test", nameEn: "Test", nameHi: "टेस्ट", requiresApproval: false } },
    });
    expect(unauthAdmin.status()).toBe(401);

    const unauthScan = await request.post("/api/phase6", {
      data: { action: "RUN_SCAN", payload: { cropName: "Wheat", imageQualityOk: true, confidencePct: 80, trainingConsentGranted: false } },
    });
    expect(unauthScan.status()).toBe(401);

    await page.getByRole("button", { name: /Sehore Cotton FPO Circle/i }).click();
    await expect(page.getByText(/Members-only group/i)).toBeVisible();
  });

  test("AI crop scan page clarifies Mobile App Only and keeps dosage ban", async ({ page }) => {
    await page.goto("/crop-scan");
    await expect(page.getByText(/Mobile App Only/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Run Safety-Gated Preliminary Check/i })).toHaveCount(0);
    await expect(page.getByText(/3-Photo Capture Protocol/i)).toBeVisible();
    await expect(page.getByText(/blanket pesticide\/fertiliser dosage/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Ask a Verified Expert on Web/i })).toHaveAttribute("href", "/advisory");
  });

  test("advisory, onboarding, and admin analytics pages load cleanly", async ({ page }) => {
    await page.goto("/advisory");
    await expect(page.getByText(/Verified Expert/i).first()).toBeVisible();

    await page.goto("/onboarding");
    await expect(page.getByText(/Privacy & Explicit Consents/i)).toBeVisible();

    await page.goto("/admin");
    await page.getByRole("button", { name: /Analytics & Languages/i }).click();
    await expect(page.getByText(/Regional Language Rollout/i)).toBeVisible();
  });

  test("login page, fixed homepage service links, and 404 boundary work cleanly", async ({ page }) => {
    await page.goto("/");
    const services = page.locator("#services");
    await expect(services.getByRole("link", { name: /Farmer Communities/i })).toHaveAttribute("href", "/communities");
    await expect(services.getByRole("link", { name: /Verified Expert Advisory/i })).toHaveAttribute("href", "/advisory");

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /Sign in to LetsAgri/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Staff \/ Admin/i })).toBeVisible();

    const resp = await page.goto("/this-route-does-not-exist");
    expect(resp?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /Page not found/i })).toBeVisible();
  });

  test("logged-out navbar shows only public links and hides private/admin routes", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: /Primary navigation/i });
    await expect(nav.getByRole("link", { name: "Home", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Market", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Groups", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Experts", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Knowledge", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Sign In", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Contact Us", exact: true })).toBeVisible();

    await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "My Farms", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Scan", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Admin CMS", exact: true })).toHaveCount(0);
  });

  test("crop explorer switches tabs and AgriAI chat enforces pesticide dosage safety gate", async ({ page, request }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Cotton", exact: true }).click();
    await expect(page.getByText(/Canopy & Boll Scouting/i)).toBeVisible();

    await page.getByRole("button", { name: /Open AgriAI Assistant chat/i }).click();
    const dialog = page.getByRole("dialog", { name: /AgriAI Assistant Chat/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /Can you suggest a pesticide dose\?/i }).click();
    await expect(dialog.getByText(/cannot recommend blanket pesticide/i)).toBeVisible();

    const apiRes = await request.post("/api/ai-chat", {
      data: { message: "Tell me the pesticide dose per litre", locale: "en" },
    });
    expect(apiRes.status()).toBe(200);
    const body = (await apiRes.json()) as { allowDosageGuidance: boolean; escalated: boolean };
    expect(body.allowDosageGuidance).toBe(false);
    expect(body.escalated).toBe(true);
  });
});
