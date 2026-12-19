package com.hollow_knight.demo.com.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hollow_knight.demo.com.dto.CredencialesRequest;
import com.hollow_knight.demo.com.dto.LoginResponse;
import com.hollow_knight.demo.com.services.PokemonLoginService;

/** Endpoints públicos (ver SecurityConfig): devuelven el JWT a usar en el resto de la API. */
@RestController
@RequestMapping("/api/auth")
public class PokemonLoginController {

    private final PokemonLoginService pokemonLoginService;

    public PokemonLoginController(PokemonLoginService pokemonLoginService) {
        this.pokemonLoginService = pokemonLoginService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse register(@RequestBody CredencialesRequest credenciales) {
        return pokemonLoginService.registrar(credenciales);
    }

    @PostMapping("/login")
    public LoginResponse login(@RequestBody CredencialesRequest credenciales) {
        return pokemonLoginService.login(credenciales);
    }
}
