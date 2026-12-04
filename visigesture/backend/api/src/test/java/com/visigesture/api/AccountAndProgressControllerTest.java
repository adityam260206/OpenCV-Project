package com.visigesture.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visigesture.api.repository.AppUserRepository;
import com.visigesture.api.repository.DetectionEventRepository;
import com.visigesture.api.repository.PasswordResetTokenRepository;
import com.visigesture.api.repository.UserProgressRepository;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class AccountAndProgressControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AppUserRepository userRepository;
    @Autowired private UserProgressRepository progressRepository;
    @Autowired private DetectionEventRepository detectionRepository;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;

    @BeforeEach
    void cleanDb() {
        detectionRepository.deleteAll();
        progressRepository.deleteAll();
        resetTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void profileCanBeUpdatedAndRejectsDuplicates() throws Exception {
        String token = register("casey@example.com", "+15550001111");
        register("taken@example.com", "+15550002222");

        mockMvc.perform(auth(put("/users/me"), token).content(json(Map.of(
                        "name", "Casey Updated", "email", "Casey.New@Example.com", "mobile", "+1 555 000 3333"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Casey Updated"))
                .andExpect(jsonPath("$.email").value("casey.new@example.com"))
                .andExpect(jsonPath("$.mobile").value("+15550003333"));

        mockMvc.perform(auth(put("/users/me"), token).content(json(Map.of(
                        "name", "Casey", "email", "taken@example.com", "mobile", "+15550003333"))))
                .andExpect(status().isConflict());
    }

    @Test
    void passwordChangeRequiresCurrentPassword() throws Exception {
        String token = register("pat@example.com", "+15550004444");

        mockMvc.perform(auth(post("/users/me/password"), token).content(json(Map.of(
                        "currentPassword", "WrongPass00", "newPassword", "BrandNewPass1"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(auth(post("/users/me/password"), token).content(json(Map.of(
                        "currentPassword", "StrongPass99", "newPassword", "BrandNewPass1"))))
                .andExpect(status().isOk());

        login("pat@example.com", "BrandNewPass1").andExpect(status().isOk());
        login("pat@example.com", "StrongPass99").andExpect(status().isUnauthorized());
    }

    @Test
    void passwordResetCodeIsSingleUse() throws Exception {
        register("sam@example.com", "+15550005555");

        MvcResult issued = mockMvc.perform(post("/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("identifier", "sam@example.com"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.devCode").isNotEmpty())
                .andReturn();
        String code = objectMapper.readTree(issued.getResponse().getContentAsString()).get("devCode").asText();

        // Unknown accounts get the same generic message and no code
        mockMvc.perform(post("/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("identifier", "nobody@example.com"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.devCode").doesNotExist());

        String confirm = json(Map.of("code", code, "newPassword", "ResetPass123"));
        mockMvc.perform(post("/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON).content(confirm))
                .andExpect(status().isOk());
        mockMvc.perform(post("/auth/password-reset/confirm").contentType(MediaType.APPLICATION_JSON).content(confirm))
                .andExpect(status().isBadRequest());

        login("sam@example.com", "ResetPass123").andExpect(status().isOk());
    }

    @Test
    void progressIsPersistedAndXpAwardedOncePerPose() throws Exception {
        String token = register("lee@example.com", "+15550006666");

        mockMvc.perform(auth(get("/progress"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demoXp").value(0));

        mockMvc.perform(auth(post("/progress/practice"), token).content(json(Map.of("pose", "A"))))
                .andExpect(jsonPath("$.demoXp").value(25));
        mockMvc.perform(auth(post("/progress/practice"), token).content(json(Map.of("pose", "A"))))
                .andExpect(jsonPath("$.demoXp").value(25));
        mockMvc.perform(auth(post("/progress/practice"), token).content(json(Map.of("pose", "I LOVE YOU"))))
                .andExpect(jsonPath("$.demoXp").value(50))
                .andExpect(jsonPath("$.practicedPoses.length()").value(2));

        mockMvc.perform(auth(post("/progress/quiz"), token).content(json(Map.of("score", 3, "total", 5))))
                .andExpect(jsonPath("$.quizBestScore").value(3));
        mockMvc.perform(auth(post("/progress/quiz"), token).content(json(Map.of("score", 2, "total", 5))))
                .andExpect(jsonPath("$.quizBestScore").value(3));
        mockMvc.perform(auth(post("/progress/quiz"), token).content(json(Map.of("score", 6, "total", 5))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(auth(post("/progress/practice"), token).content(json(Map.of("pose", "bad<script>"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void detectionHistoryIsStoredPerUser() throws Exception {
        String token = register("kim@example.com", "+15550007777");
        String other = register("ola@example.com", "+15550008888");

        mockMvc.perform(auth(post("/progress/detections"), token).content(json(Map.of(
                        "sign", "HELLO", "heuristicScore", 0.86, "engine", "rules", "source", "web"))))
                .andExpect(status().isCreated());
        mockMvc.perform(auth(post("/progress/detections"), token).content(json(Map.of(
                        "sign", "J", "heuristicScore", 0.7, "engine", "motion", "source", "web"))))
                .andExpect(status().isCreated());

        mockMvc.perform(auth(get("/progress/detections"), token))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].sign").value("J"));
        mockMvc.perform(auth(get("/progress/detections"), other))
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(auth(get("/progress"), token))
                .andExpect(jsonPath("$.detectionCount").value(2));

        mockMvc.perform(auth(delete("/progress/detections"), token))
                .andExpect(jsonPath("$.deleted").value(2));
        mockMvc.perform(get("/progress/detections")).andExpect(status().isUnauthorized());
    }

    @Test
    void glossTranslationFallsBackToRulesWithoutApiKey() throws Exception {
        String token = register("ana@example.com", "+15550009999");

        mockMvc.perform(auth(post("/translate/gloss"), token).content(json(Map.of(
                        "tokens", List.of("HELLO", "A", "N", "N")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.engine").value("rules"))
                .andExpect(jsonPath("$.text").value("Hello, Ann."));

        mockMvc.perform(auth(post("/translate/gloss"), token).content(json(Map.of("tokens", List.of()))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/translate/gloss").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("tokens", List.of("HELLO")))))
                .andExpect(status().isUnauthorized());
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder builder, String token) {
        return builder.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private org.springframework.test.web.servlet.ResultActions login(String identifier, String password) throws Exception {
        return mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("identifier", identifier, "password", password))));
    }

    private String register(String email, String mobile) throws Exception {
        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "Sample User", "email", email, "mobile", mobile,
                                "password", "StrongPass99", "confirmPassword", "StrongPass99"))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("token").asText();
    }
}
