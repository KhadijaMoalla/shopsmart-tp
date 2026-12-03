package com.shopsmart.mapper;

import com.shopsmart.dto.ClientRequestDTO;
import com.shopsmart.dto.ClientResponseDTO;
import com.shopsmart.entity.Client;
import org.springframework.stereotype.Component;

@Component
public class ClientMapper {

    public Client toEntity(ClientRequestDTO dto) {
        Client client = new Client();
        copy(dto, client);
        return client;
    }

    public void copy(ClientRequestDTO dto, Client client) {
        client.setNom(dto.nom());
        client.setPrenom(dto.prenom());
        client.setEmail(dto.email());
        client.setTelephone(dto.telephone());
    }

    public ClientResponseDTO toResponse(Client client) {
        return new ClientResponseDTO(
                client.getId(),
                client.getNom(),
                client.getPrenom(),
                client.getEmail(),
                client.getTelephone());
    }
}
