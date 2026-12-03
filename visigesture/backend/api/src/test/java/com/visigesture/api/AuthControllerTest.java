package com.visigesture.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visigesture.api.model.AppUser;
import com.visigesture.api.repository.AppUserRepository;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository userRepository;

    @BeforeEach
    void cleanDb() {
        userRepository.deleteAll();
    }

    @Test
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/hello"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.service").value("VisiGesture API"));
    }

    @Test
    void registerCreatesUserWithHashedPasswordAndReturnsJwt() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "name", "Avery Quinn",
                "email", "Avery@Example.com",
                "mobile", "+1 555-010-2020",
                "password", "SecurePass123",
                "confirmPassword", "SecurePass123"
        ));

        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.name").value("Avery Quinn"))
                .andExpect(jsonPath("$.user.email").value("avery@example.com"))
                .andExpect(jsonPath("$.user.mobile").value("+15550102020"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();

        AppUser saved = userRepository.findByEmailIgnoreCase("avery@example.com").orElseThrow();
        assertThat(saved.getPasswordHash()).isNotEqualTo("SecurePass123");
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(result.getResponse().getContentAsString()).doesNotContain("SecurePass123");
    }

    @Test
    void registerRejectsDuplicateEmailAndMismatchedPasswords() throws Exception {
        registerSampleUser("jordan@example.com", "+15551112222");

        String duplicatePayload = objectMapper.writeValueAsString(Map.of(
                "name", "Jordan Clone",
                "email", "JORDAN@example.com",
                "mobile", "+15559998888",
                "password", "SecurePass123",
                "confirmPassword", "SecurePass123"
        ));

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicatePayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("An account with this email already exists."));

        String mismatchPayload = objectMapper.writeValueAsString(Map.of(
                "name", "Mismatch User",
                "email", "mismatch@example.com",
                "mobile", "+15553334444",
                "password", "SecurePass123",
                "confirmPassword", "DifferentPass123"
        ));

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mismatchPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Passwords do not match."));
    }

    @Test
    void loginWorksWithEmailOrMobileAndRejectsInvalidCredentials() throws Exception {
        registerSampleUser("sam@example.com", "+15552223333");

        String emailLogin = objectMapper.writeValueAsString(Map.of(
                "identifier", "sam@example.com",
                "password", "StrongPass99"
        ));
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(emailLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("sam@example.com"));

        String mobileLogin = objectMapper.writeValueAsString(Map.of(
                "identifier", "+1 555-222-3333",
                "password", "StrongPass99"
        ));
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mobileLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.mobile").value("+15552223333"));

        String wrongPassword = objectMapper.writeValueAsString(Map.of(
                "identifier", "sam@example.com",
                "password", "WrongPassword"
        ));
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongPassword))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meEndpointValidatesBearerToken() throws Exception {
        String token = registerSampleUser("riley@example.com", "+15554445555");

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("riley@example.com"))
                .andExpect(jsonPath("$.name").value("Sample User"));

        mockMvc.perform(get("/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());
    }

    private String registerSampleUser(String email, String mobile) throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "name", "Sample User",
                "email", email,
                "mobile", mobile,
                "password", "StrongPass99",
                "confirmPassword", "StrongPass99"
        ));

        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
