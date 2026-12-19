package com.hollow_knight.demo.com.api;

import java.util.List;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import com.hollow_knight.demo.com.api.PokeApiPokemonResponse.PokeApiNamedResource;

@Component
public class PokeApiClient {

    /** Mayor que la cantidad de resultados de cualquier listado de la PokeAPI, para traerlos en un solo pedido. */
    private static final int LIMITE_LISTADO = 100_000;

    /** Nombres de la PokeAPI ("mr-mime") o ids numéricos. Validarlo antes evita armar URLs raras hacia la PokeAPI. */
    public static final Pattern NOMBRE_O_ID = Pattern.compile("^[a-z0-9-]{1,100}$");

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public PokeApiClient(RestTemplate restTemplate,
                          @Value("${pokeapi.base-url:https://pokeapi.co/api/v2}") String baseUrl) {
        this.restTemplate = restTemplate;
        this.baseUrl = baseUrl;
    }

    /**
     * Nombre y url de todos los Pokémon, formas alternativas incluidas (~1350).
     * Sin "limit" la PokeAPI devuelve solo los primeros 20, por eso se pide un límite alto.
     */
    public List<PokeApiNamedResource> listarPokemon() {
        return listar("/pokemon?limit=" + LIMITE_LISTADO, "la lista de Pokémon");
    }

    /** Nombres de todos los tipos ("normal", "fire", ...). Algunos, como "stellar", no tienen Pokémon. */
    public List<String> listarTipos() {
        return listar("/type?limit=" + LIMITE_LISTADO, "la lista de tipos").stream()
                .map(PokeApiNamedResource::getName)
                .toList();
    }

    /** Un tipo con todos los Pokémon que lo tienen. */
    public PokeApiTypeResponse getTipo(String nombre) {
        String url = baseUrl + "/type/" + nombre;
        try {
            PokeApiTypeResponse response = restTemplate.getForObject(url, PokeApiTypeResponse.class);
            if (response == null) {
                throw new PokeApiException("La PokeAPI no devolvió el tipo '" + nombre + "'", null);
            }
            return response;
        } catch (RestClientException ex) {
            throw new PokeApiException("Error al consultar la PokeAPI para el tipo '" + nombre + "'", ex);
        }
    }

    private List<PokeApiNamedResource> listar(String ruta, String queSePide) {
        try {
            PokeApiListResponse response = restTemplate.getForObject(baseUrl + ruta, PokeApiListResponse.class);
            if (response == null || response.results() == null) {
                throw new PokeApiException("La PokeAPI no devolvió " + queSePide, null);
            }
            return response.results();
        } catch (RestClientException ex) {
            throw new PokeApiException("Error al consultar la PokeAPI para obtener " + queSePide, ex);
        }
    }

    /**
     * Trae un Pokemon de la PokeAPI por nombre (en minuscula, ej "ditto") o por id.
     * Devuelve null si no existe (404).
     */
    public PokeApiPokemonResponse getPokemon(String nombreOId) {
        String url = baseUrl + "/pokemon/" + nombreOId.toLowerCase();
        try {
            return restTemplate.getForObject(url, PokeApiPokemonResponse.class);
        } catch (HttpClientErrorException.NotFound ignored) {
            return null;
        } catch (RestClientException ex) {
            throw new PokeApiException("Error al consultar la PokeAPI para '" + nombreOId + "'", ex);
        }
    }

    public static class PokeApiException extends RuntimeException {
        public PokeApiException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}