package com.hollow_knight.demo.com.api;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.hollow_knight.demo.com.api.PokeApiPokemonResponse.PokeApiNamedResource;

/**
 * Listado paginado de la PokeAPI (GET /pokemon, GET /type, ...).
 * Cada resultado trae solo { name, url }: el id hay que sacarlo de la url.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PokeApiListResponse(Integer count, String next, String previous, List<PokeApiNamedResource> results) {
}
