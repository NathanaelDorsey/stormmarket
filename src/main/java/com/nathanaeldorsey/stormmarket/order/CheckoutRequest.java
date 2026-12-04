package com.nathanaeldorsey.stormmarket.order;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Unified checkout request for both authenticated and guest users.
 * Authenticated users can optionally provide shipping info to override their saved address.
 * Guest users must provide all shipping information.
 */
@Getter
@Setter
public class CheckoutRequest {

    // For guest users - all required
    @Email(message = "Valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name must be 100 characters or less")
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name must be 100 characters or less")
    private String lastName;

    @Pattern(regexp = "^[+]?[0-9\\s-]{7,20}$", message = "Valid phone number is required")
    @NotBlank(message = "Phone is required")
    private String phone;

    // Address fields - can be single line or split
    @NotBlank(message = "Address is required")
    @Size(max = 500, message = "Address must be 500 characters or less")
    private String address;

    // Optional address breakdown (for more structured shipping)
    private String addressLine1;
    private String addressLine2;
    private String city;
    private String state;
    private String postalCode;
    private String country = "USA";

    // For authenticated users: use their cart (no additional fields needed)
    // For guests: this is the complete order info

    public boolean isGuest() {
        return guestEmail != null;
    }

    // Legacy guest fields for backward compatibility
    private String guestEmail;
    private String guestFirstName;
    private String guestLastName;
    private String guestPhone;
    private String guestAddress;

    // Getters for legacy fields
    public String getGuestEmail() {
        return guestEmail;
    }

    public void setGuestEmail(String guestEmail) {
        this.guestEmail = guestEmail;
    }

    public String getGuestFirstName() {
        return guestFirstName;
    }

    public void setGuestFirstName(String guestFirstName) {
        this.guestFirstName = guestFirstName;
    }

    public String getGuestLastName() {
        return guestLastName;
    }

    public void setGuestLastName(String guestLastName) {
        this.guestLastName = guestLastName;
    }

    public String getGuestPhone() {
        return guestPhone;
    }

    public void setGuestPhone(String guestPhone) {
        this.guestPhone = guestPhone;
    }

    public String getGuestAddress() {
        return guestAddress;
    }

    public void setGuestAddress(String guestAddress) {
        this.guestAddress = guestAddress;
    }

    // Normalize address fields from single-line address if not provided
    public void normalizeAddress() {
        if ((addressLine1 == null || addressLine1.isBlank()) && address != null && !address.isBlank()) {
            this.addressLine1 = address;
        }
    }
}
