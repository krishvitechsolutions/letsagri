package com.letsagri.content;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ContentRepositories {
    interface SettingsRepo extends JpaRepository<PlatformSettings, UUID> {}

    interface BannerRepo extends JpaRepository<CmsBanner, UUID> {
        List<CmsBanner> findByLocaleAndActiveTrueOrderByDisplayOrderAsc(String locale);
    }

    interface ArticleRepo extends JpaRepository<Article, UUID> {
        Page<Article> findByLocaleAndStatusOrderByUpdatedAtDesc(String locale, Article.Status status, Pageable pageable);
        Page<Article> findByLocaleAndStatusAndCategoryOrderByUpdatedAtDesc(String locale, Article.Status status, String category, Pageable pageable);
        List<Article> findAllByOrderByUpdatedAtDesc();
    }

    interface FaqRepo extends JpaRepository<FaqItem, UUID> {
        List<FaqItem> findByLocaleAndPublishedTrueOrderByDisplayOrderAsc(String locale);
    }

    interface CategoryRepo extends JpaRepository<ProductCategory, UUID> {
        List<ProductCategory> findByActiveTrueOrderByDisplayOrderAsc();
        List<ProductCategory> findAllByOrderByDisplayOrderAsc();
    }

    interface EnquiryRepo extends JpaRepository<ContactEnquiry, UUID> {
        List<ContactEnquiry> findByStatusOrderByCreatedAtDesc(ContactEnquiry.Status status);
        List<ContactEnquiry> findAllByOrderByCreatedAtDesc();
    }
}
