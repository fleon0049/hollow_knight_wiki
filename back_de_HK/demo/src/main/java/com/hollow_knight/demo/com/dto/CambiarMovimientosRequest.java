package com.hollow_knight.demo.com.dto;

import java.util.List;

/** Body de PUT /api/equipos/{equipoId}/pokemones/{posicion}. objeto = null significa sin objeto. */
public record CambiarMovimientosRequest(List<String> moves, String objeto) {
}
