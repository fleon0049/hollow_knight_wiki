package com.hollow_knight.demo.com.dto;

/**
 * @param token    JWT a mandar como "Authorization: Bearer <token>"
 * @param usuario  nombre del entrenador
 * @param expiraEn vencimiento del token en milisegundos epoch
 */
public record LoginResponse(String token, String usuario, long expiraEn) {
}
