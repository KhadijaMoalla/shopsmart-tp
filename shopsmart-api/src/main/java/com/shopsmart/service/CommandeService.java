package com.shopsmart.service;

import com.shopsmart.dto.CommandeRequestDTO;
import com.shopsmart.dto.CommandeResponseDTO;
import com.shopsmart.dto.LigneCommandeRequestDTO;
import com.shopsmart.entity.Client;
import com.shopsmart.entity.Commande;
import com.shopsmart.entity.LigneCommande;
import com.shopsmart.entity.Produit;
import com.shopsmart.entity.StatutCommande;
import com.shopsmart.exception.BusinessException;
import com.shopsmart.exception.ResourceNotFoundException;
import com.shopsmart.exception.StockInsuffisantException;
import com.shopsmart.mapper.CommandeMapper;
import com.shopsmart.repository.ClientRepository;
import com.shopsmart.repository.CommandeRepository;
import com.shopsmart.repository.ProduitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CommandeService {

    private final CommandeRepository commandeRepository;
    private final ClientRepository clientRepository;
    private final ProduitRepository produitRepository;
    private final CommandeMapper mapper;

    public CommandeService(CommandeRepository commandeRepository,
                           ClientRepository clientRepository,
                           ProduitRepository produitRepository,
                           CommandeMapper mapper) {
        this.commandeRepository = commandeRepository;
        this.clientRepository = clientRepository;
        this.produitRepository = produitRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CommandeResponseDTO> findAll() {
        return commandeRepository.findAll().stream()
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CommandeResponseDTO findById(Long id) {
        return mapper.toResponse(getCommande(id));
    }

    @Transactional
    public CommandeResponseDTO create(CommandeRequestDTO dto) {
        Client client = clientRepository.findById(dto.clientId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Client introuvable avec l'id " + dto.clientId()));

        Commande commande = new Commande();
        commande.setDateCommande(LocalDateTime.now());
        commande.setStatut(StatutCommande.EN_ATTENTE);
        commande.setClient(client);

        for (LigneCommandeRequestDTO ligneDto : dto.lignes()) {
            Produit produit = produitRepository.findById(ligneDto.produitId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Produit introuvable avec l'id " + ligneDto.produitId()));

            Integer quantiteDemandee = ligneDto.quantite();
            if (quantiteDemandee == null || quantiteDemandee <= 0) {
                throw new BusinessException("La quantité doit être strictement supérieure à 0");
            }
            int quantite = quantiteDemandee;

            if (produit.getStock() < quantite) {
                throw new StockInsuffisantException(
                        "Stock insuffisant pour le produit " + produit.getNom()
                                + " : demandé " + quantite
                                + ", disponible " + produit.getStock());
            }

            produit.setStock(produit.getStock() - quantite);

            LigneCommande ligne = new LigneCommande();
            ligne.setProduit(produit);
            ligne.setQuantite(quantite);
            ligne.setPrixUnitaire(produit.getPrix());
            commande.addLigne(ligne);
        }

        commandeRepository.save(commande);
        return mapper.toResponse(commande);
    }

    @Transactional
    public CommandeResponseDTO changerStatut(Long id, StatutCommande cible) {
        Commande commande = getCommande(id);

        if (!commande.getStatut().peutPasserA(cible)) {
            throw new BusinessException(
                    "Transition interdite : " + commande.getStatut() + " -> " + cible);
        }

        if (cible == StatutCommande.ANNULEE) {
            for (LigneCommande ligne : commande.getLignes()) {
                Produit produit = ligne.getProduit();
                produit.setStock(produit.getStock() + ligne.getQuantite());
            }
        }

        commande.setStatut(cible);
        commandeRepository.save(commande);
        return mapper.toResponse(commande);
    }

    private Commande getCommande(Long id) {
        return commandeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable avec l'id " + id));
    }
}
