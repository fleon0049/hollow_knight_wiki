package com.hollow_knight.demo.com.models;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Pokémon dentro de un equipo. Guarda sprite y tipo para no consultar la PokeAPI al listar. */
@Embeddable
public class PokemonEnEquipo {

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(length = 500)
    private String sprite;

    @Column(length = 30)
    private String tipo;

    protected PokemonEnEquipo() {
    }

    public PokemonEnEquipo(String nombre, String sprite, String tipo) {
        this.nombre = nombre;
        this.sprite = sprite;
        this.tipo = tipo;
    }

    public String getNombre() {
        return nombre;
    }

    public String getSprite() {
        return sprite;
    }

    public String getTipo() {
        return tipo;
    }
}
