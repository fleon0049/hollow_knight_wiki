package com.hollow_knight.demo.com.dto;

import java.util.List;

/**
 * Un elemento de GET /api/megas. Misma forma que el tipo MegaEvolucion de src/combate/datos.ts.
 *
 * @param pokemon el Pokémon que puede megaevolucionar, con el nombre de la PokeAPI ("charizard")
 * @param formas  sus megaevoluciones ("charizard-mega-x", "charizard-mega-y"); se piden a /api/pokemon/{forma}
 */
public record MegaEvolucion(String pokemon, List<String> formas) {
}
