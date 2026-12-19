package com.hollow_knight.demo.com.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hollow_knight.demo.com.models.Equipo;

@Repository
public interface EquipoRepository extends JpaRepository<Equipo, Long> {

    /** Equipos de un usuario, los más nuevos primero, con sus Pokémon en la misma consulta. */
    @EntityGraph(attributePaths = {"usuario", "pokemones"})
    List<Equipo> findByUsuarioNombreOrderByIdDesc(String nombreUsuario);

    /** Solo encuentra el equipo si pertenece a ese usuario. */
    Optional<Equipo> findByIdAndUsuarioNombre(Long id, String nombreUsuario);
}
