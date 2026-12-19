package com.hollow_knight.demo.com.models;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Entrenador que inicia sesión. La tabla no se llama "user" porque es palabra reservada en Postgres. */
@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String nombre;

    /** Hash BCrypt; la contraseña en texto plano nunca se guarda. */
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    protected Usuario() {
    }

    public Usuario(String nombre, String passwordHash) {
        this.nombre = nombre;
        this.passwordHash = passwordHash;
        this.creadoEn = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }
}
