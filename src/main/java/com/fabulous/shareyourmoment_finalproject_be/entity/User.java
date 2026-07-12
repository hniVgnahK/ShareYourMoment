package com.fabulous.shareyourmoment_finalproject_be.entity;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.Gender;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "users")
public class User extends BaseEntity implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String username;

    @Column(unique = true, nullable = false, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "cover_url")
    private String coverUrl;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "ban_reason", length = 500)
    private String banReason;

    // Lưu vết Admin nào đã thực hiện khóa tài khoản này
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banned_by_id")
    private User bannedBy;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(length = 500)
    private String bio;

    @Column(name = "phone_number", length = 15)
    private String phoneNumber;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Gender gender;

    @Column(name = "reset_otp", length = 6)
    private String resetOtp;

    @Column(name = "reset_otp_expiry")
    private LocalDateTime resetOtpExpiry;

    @Column(name = "is_phone_public", nullable = false)
    @Builder.Default
    private boolean isPhonePublic = false;

    @Column(name = "is_dob_public", nullable = false)
    @Builder.Default
    private boolean isDobPublic = false;

    @Column(name = "is_gender_public", nullable = false)
    @Builder.Default
    private boolean isGenderPublic = false;

    // Map Role của DB thành Quyền của Spring Security
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities(){
        return List.of(new SimpleGrantedAuthority("ROLE_" + this.role));
    }

    // Trả về email làm username để đăng nhập
    @Override
    public String getUsername(){
        return this.email;
    }

    // Các cấu hình khóa tài khoản
    @Override
    public boolean isAccountNonLocked() {
        if (this.status.equals("BANNED") || this.status.equals("DELETED")) {
            return false;
        }

        // -> Tài khoản đang trong thời gian chịu phạt (Bị khóa)
        if (this.lockedUntil != null && this.lockedUntil.isAfter(java.time.LocalDateTime.now())) {
            return false;
        }

        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    public String getActualUsername() {
        return this.username;
    }
}
