package com.hollow_knight.demo.com.models;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Convierte la lista de movimientos a texto para la base de datos y viceversa. */
@Converter
public class MovimientosConverter implements AttributeConverter<List<String>, String> {

    @Override
    public String convertToDatabaseColumn(List<String> moves) {
        return moves == null || moves.isEmpty() ? null : String.join(",", moves);
    }

    @Override
    public List<String> convertToEntityAttribute(String texto) {
        return texto == null || texto.isBlank()
                ? new ArrayList<>()
                : new ArrayList<>(Arrays.asList(texto.split(",")));
    }
}
