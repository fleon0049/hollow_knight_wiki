package com.hollow_knight.demo.com.dto;

/** Body de POST /api/auth/login y /api/auth/register. */
public record CredencialesRequest(String usuario, String password) {
}
