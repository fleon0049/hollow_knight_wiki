package com.hollow_knight.demo.com.models;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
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

    /** Hasta 4 movimientos, guardados en una sola columna separados por coma. */
    @Convert(converter = MovimientosConverter.class)
    @Column(length = 500)
    private List<String> moves = new ArrayList<>();

    @Column(length = 100)
    private String objeto;

    protected PokemonEnEquipo() {
    }

    public PokemonEnEquipo(String nombre, String sprite, String tipo) {
        this.nombre = nombre;
        this.sprite = sprite;
        this.tipo = tipo;
    }

    public void configurar(List<String> moves, String objeto) {
        this.moves = moves == null ? new ArrayList<>() : new ArrayList<>(moves);
        this.objeto = objeto;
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

    public List<String> getMoves() {
        return moves;
    }

    public String getObjeto() {
        return objeto;
    }
}
