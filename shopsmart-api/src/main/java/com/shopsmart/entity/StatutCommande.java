package com.shopsmart.entity;

public enum StatutCommande {
    EN_ATTENTE,
    VALIDEE,
    EXPEDIEE,
    LIVREE,
    ANNULEE;

    /**
     * Indique si la commande peut passer de son statut actuel vers le statut cible.
     */
    public boolean peutPasserA(StatutCommande cible) {
        if (cible == null) {
            return false;
        }
        return switch (this) {
            case EN_ATTENTE -> cible == VALIDEE || cible == ANNULEE;
            case VALIDEE -> cible == EXPEDIEE || cible == ANNULEE;
            case EXPEDIEE -> cible == LIVREE;
            case LIVREE, ANNULEE -> false;
        };
    }
}
