package com.shopsmart.mapper;

import com.shopsmart.dto.ProduitRequestDTO;
import com.shopsmart.dto.ProduitResponseDTO;
import com.shopsmart.entity.Produit;
import org.springframework.stereotype.Component;

@Component
public class ProduitMapper {

    public Produit toEntity(ProduitRequestDTO dto) {
        Produit produit = new Produit();
        copy(dto, produit);
        return produit;
    }

    public void copy(ProduitRequestDTO dto, Produit produit) {
        produit.setReference(dto.reference());
        produit.setNom(dto.nom());
        produit.setDescription(dto.description());
        produit.setPrix(dto.prix());
        produit.setStock(dto.stock());
        produit.setCategorie(dto.categorie());
    }

    public ProduitResponseDTO toResponse(Produit produit) {
        return new ProduitResponseDTO(
                produit.getId(),
                produit.getReference(),
                produit.getNom(),
                produit.getDescription(),
                produit.getPrix(),
                produit.getStock(),
                produit.getCategorie());
    }
}
