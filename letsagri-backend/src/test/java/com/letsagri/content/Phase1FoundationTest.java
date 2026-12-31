package com.letsagri.content;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class Phase1FoundationTest {

    @Test
    void enquiryStartsInNewLifecycleStatus() {
        var enquiry = new ContactEnquiry(
            "Asha Patel",
            "asha@example.com",
            "Gujarat",
            ContactEnquiry.EnquiryType.FARMER,
            "Looking for crop calendar guidance for cotton."
        );
        assertEquals(ContactEnquiry.Status.NEW, enquiry.getStatus());
        assertEquals("Gujarat", enquiry.getState());
    }

    @Test
    void categorySupportsApprovalGatingFlag() {
        var seeds = new ProductCategory("seeds", "Approved Seeds", "प्रमाणित बीज", true, 5, true);
        var grains = new ProductCategory("grains", "Grains", "अनाज", false, 1, true);
        assertEquals(true, seeds.isRequiresApproval());
        assertFalse(grains.isRequiresApproval());
    }
}
