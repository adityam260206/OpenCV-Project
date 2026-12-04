package com.visigesture.api.repository;

import com.visigesture.api.model.PasswordResetToken;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    Optional<PasswordResetToken> findByCodeHash(String codeHash);

    List<PasswordResetToken> findByUserIdAndUsedFalse(Long userId);
}
