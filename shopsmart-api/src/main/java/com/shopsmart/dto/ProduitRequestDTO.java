package com.shopsmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProduitRequestDTO(
        @NotBlank(message = "La référence est obligatoire")
        @Size(max = 30, message = "30 caractères maximum")
        String reference,

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 150, message = "150 caractères maximum")
        String nom,

        @Size(max = 500, message = "500 caractères maximum")
        String description,

        @NotNull(message = "Le prix est obligatoire")
        @Positive(message = "Le prix doit être strictement supérieur à 0")
        BigDecimal prix,

        @NotNull(message = "Le stock est obligatoire")
        @PositiveOrZero(message = "Le stock doit être supérieur ou égal à 0")
        Integer stock,

        @Size(max = 50, message = "50 caractères maximum")
        String categorie) {
}
