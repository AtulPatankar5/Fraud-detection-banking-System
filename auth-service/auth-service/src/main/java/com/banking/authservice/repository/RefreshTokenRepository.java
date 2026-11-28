
package com.banking.authservice.repository;

import com.banking.authservice.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository
        extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    List<RefreshToken> findAllByFamilyId(UUID familyId);

    /**
     * This performs a conditional database update, helping prevent concurrent requests from successfully rotating the same token.
     *
     * @param id
     * @param revokedAt
     * @return
     */
    @Modifying
    @Query("""
                UPDATE RefreshToken r
                SET r.revokedAt = :revokedAt
                WHERE r.id = :id
                  AND r.revokedAt IS NULL
            """)
    int revokeToken(
            @Param("id") Long id,
            @Param("revokedAt") Instant revokedAt
    );


    @Modifying(
            flushAutomatically = true,
            clearAutomatically = true
    )
    @Query("""
                UPDATE RefreshToken r
                SET r.revokedAt = :revokedAt
                WHERE r.familyId = :familyId
                  AND r.revokedAt IS NULL
            """)
    int revokeAllByFamilyId(
            @Param("familyId") UUID familyId,
            @Param("revokedAt") Instant revokedAt
    );

}
