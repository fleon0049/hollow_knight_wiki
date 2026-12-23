package com.hollow_knight.demo.com.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hollow_knight.demo.com.dto.CambiarMovimientosRequest;
import com.hollow_knight.demo.com.dto.CrearEquipoRequest;
import com.hollow_knight.demo.com.dto.EquipoResponse;
import com.hollow_knight.demo.com.services.PokemonTeamService;

/**
 * Requiere JWT. El entrenador sale del "sub" del token, así nadie puede ver
 * ni tocar equipos de otro mandando otro nombre en el request.
 */
@RestController
@RequestMapping("/api/equipos")
public class PokemonTeamsController {

    private final PokemonTeamService pokemonTeamService;

    public PokemonTeamsController(PokemonTeamService pokemonTeamService) {
        this.pokemonTeamService = pokemonTeamService;
    }

    @GetMapping
    public List<EquipoResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return pokemonTeamService.listarEquipos(jwt.getSubject());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EquipoResponse crear(@AuthenticationPrincipal Jwt jwt, @RequestBody CrearEquipoRequest request) {
        return pokemonTeamService.crearEquipo(jwt.getSubject(), request);
    }

    @PutMapping("/{id}/pokemones/{posicion}")
    public EquipoResponse cambiarMovimientos(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @PathVariable int posicion, @RequestBody CambiarMovimientosRequest request) {
        return pokemonTeamService.cambiarMovimientos(jwt.getSubject(), id, posicion, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        pokemonTeamService.eliminarEquipo(jwt.getSubject(), id);
    }
}
