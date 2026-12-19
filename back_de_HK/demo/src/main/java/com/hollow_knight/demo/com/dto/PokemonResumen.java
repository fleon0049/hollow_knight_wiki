package com.hollow_knight.demo.com.dto;

import java.util.List;

/**
 * Un Pokémon del catálogo de GET /api/pokemon. Misma forma que el tipo PokemonResumen de Pokedex.tsx.
 *
 * @param types tipos en orden: el principal primero
 */
public record PokemonResumen(long id, String name, String sprite, List<String> types) {
}
