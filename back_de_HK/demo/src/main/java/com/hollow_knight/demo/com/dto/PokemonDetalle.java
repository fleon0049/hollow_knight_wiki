package com.hollow_knight.demo.com.dto;

import java.util.List;

/**
 * Respuesta de GET /api/pokemon/{nombreOId}. Misma forma que el tipo PokemonDetalle de src/pokemon/pokemon.ts.
 *
 * @param sprite            imagen chica (96x96); puede ser null en algunas formas alternativas
 * @param artwork           ilustración oficial grande; puede ser null
 * @param spriteBack        el Pokémon de espaldas (96x96), para el lado propio en los combates; puede ser null
 * @param spriteAnimado     GIF animado de frente; null en las formas que todavía no lo tienen
 * @param spriteAnimadoBack GIF animado de espaldas; puede ser null
 * @param types             tipos en orden: el principal primero
 * @param heightM           altura en metros (la PokeAPI la da en decímetros)
 * @param weightKg          peso en kilos (la PokeAPI lo da en hectogramos)
 * @param stats             stats base en el orden de la PokeAPI: hp, attack, defense, special-attack, special-defense, speed
 */
public record PokemonDetalle(long id, String name, String sprite, String artwork, String spriteBack,
        String spriteAnimado, String spriteAnimadoBack, List<String> types, double heightM, double weightKg,
        List<Stat> stats) {

    public record Stat(String name, int base) {
    }
}
