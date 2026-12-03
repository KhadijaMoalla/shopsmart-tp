package com.shopsmart.repository;

import com.shopsmart.entity.Commande;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommandeRepository extends JpaRepository<Commande, Long> {

    boolean existsByClientId(Long clientId);
}
