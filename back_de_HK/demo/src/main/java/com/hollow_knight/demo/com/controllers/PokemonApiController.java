package com.hollow_knight.demo.com.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hollow_knight.demo.com.dto.MegaEvolucion;
import com.hollow_knight.demo.com.dto.PokemonDetalle;
import com.hollow_knight.demo.com.dto.PokemonResumen;
import com.hollow_knight.demo.com.services.PokemonApiService;

@RestController
@RequestMapping("/api")
public class PokemonApiController {

    private final PokemonApiService pokemonApiService;

    public PokemonApiController(PokemonApiService pokemonApiService) {
        this.pokemonApiService = pokemonApiService;
    }

    /** Todos los Pokémon (id, nombre, imagen y tipos). El buscador y el filtro por tipo los aplica el front. */
    @GetMapping("/pokemon")
    public ResponseEntity<List<PokemonResumen>> getAllPokemons() {
        return ResponseEntity.ok(pokemonApiService.getAllPokemons());
    }

    /** Los Pokémon que pueden megaevolucionar, con el nombre de cada una de sus megas. Lo usan los combates. */
    @GetMapping("/megas")
    public ResponseEntity<List<MegaEvolucion>> getMegas() {
        return ResponseEntity.ok(pokemonApiService.getMegas());
    }

    /** Altura, peso y stats de un Pokémon, por nombre o número. 404 si no existe. */
    @GetMapping("/pokemon/{nombreOId}")
    public ResponseEntity<PokemonDetalle> getDetalle(@PathVariable String nombreOId) {
        return ResponseEntity.ok(pokemonApiService.getDetalle(nombreOId));
    }
}
