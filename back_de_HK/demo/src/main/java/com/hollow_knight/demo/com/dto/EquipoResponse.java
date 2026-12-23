package com.hollow_knight.demo.com.dto;

import java.util.List;

import com.hollow_knight.demo.com.models.Equipo;

/** Misma forma que el tipo Equipo de Team.tsx. */
public record EquipoResponse(Long id, String nombre, String entrenador, List<PokemonResponse> pokemones) {

    public record PokemonResponse(String nombre, String sprite, String tipo, List<String> moves, String objeto) {
    }

    public static EquipoResponse from(Equipo equipo) {
        List<PokemonResponse> pokemones = equipo.getPokemones().stream()
                .map(p -> new PokemonResponse(p.getNombre(), p.getSprite(), p.getTipo(),
                        List.copyOf(p.getMoves()), p.getObjeto()))
                .toList();
        return new EquipoResponse(equipo.getId(), equipo.getNombre(), equipo.getUsuario().getNombre(), pokemones);
    }
}
