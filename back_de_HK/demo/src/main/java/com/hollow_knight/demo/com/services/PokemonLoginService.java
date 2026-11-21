package com.hollow_knight.demo.com.services;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class PokemonLoginService {
    
    private final PokemonApiService pokemonApiService;
    
    public PokemonLoginService(PokemonApiService pokemonApiService) {
        this.pokemonApiService = pokemonApiService;
    }
}