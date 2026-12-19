package com.hollow_knight.demo.com.api;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.hollow_knight.demo.com.api.PokeApiPokemonResponse.PokeApiNamedResource;

/**
 * Mapea GET https://pokeapi.co/api/v2/type/{nombre}: el tipo y todos los Pokémon que lo tienen.
 * "slot" es 1 si es el tipo principal del Pokémon y 2 si es el secundario.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PokeApiTypeResponse(String name, List<PokemonDelTipo> pokemon) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PokemonDelTipo(Integer slot, PokeApiNamedResource pokemon) {
    }
}
