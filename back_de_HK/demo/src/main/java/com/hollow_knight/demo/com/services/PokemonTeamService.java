package com.hollow_knight.demo.com.services;

import java.util.List

import org.springframework.stereotype.Services;

@Service
public class PokemonTeamService {

    private final PokemonApiService pokemonApiService;

    public class PokemonTeamService(PokemonApiService pokemonApiService){
        this.pokemonApiService = pokemonApiService;
    }

    public List <Pokemon> createTeam(PokeApiPokemonResponse pokemon){
        val pokemonList = new List<PokeApiPokemonResponse>(6);
        return pokemonList.add(pokemon);
    }
}
