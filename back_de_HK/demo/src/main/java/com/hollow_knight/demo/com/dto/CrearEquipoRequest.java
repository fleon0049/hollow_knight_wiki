package com.hollow_knight.demo.com.dto;

import java.util.List;

/** Body de POST /api/equipos. El dueño sale del JWT, no del body. */
public record CrearEquipoRequest(String nombre, List<String> pokemones) {
}
