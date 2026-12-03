package com.visigesture.api.dto;

import com.visigesture.api.model.AppUser;
import java.time.Instant;

public record UserResponse(
        Long id,
        String name,
        String email,
        String mobile,
        Instant createdAt
) {
    public static UserResponse from(AppUser user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getMobile(),
                user.getCreatedAt()
        );
    }
}
