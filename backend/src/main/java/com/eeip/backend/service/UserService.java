package com.eeip.backend.service;

import com.eeip.backend.dto.request.ChangePasswordRequest;
import com.eeip.backend.dto.request.UpdateProfileRequest;
import com.eeip.backend.dto.response.ProfileResponse;
import com.eeip.backend.entity.User;
import com.eeip.backend.exception.BadRequestException;
import com.eeip.backend.exception.ResourceNotFoundException;
import com.eeip.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileResponse getProfile(String email) {
        User user = getUser(email);
        return toResponse(user);
    }

    public ProfileResponse updateProfile(UpdateProfileRequest request, String email) {
        User user = getUser(email);
        user.setName(request.getName());
        userRepository.save(user);
        return toResponse(user);
    }

    public void changePassword(ChangePasswordRequest request, String email) {
        User user = getUser(email);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private ProfileResponse toResponse(User user) {
        return ProfileResponse.builder()
                .name(user.getName())
                .email(user.getEmail())
                .build();
    }
}