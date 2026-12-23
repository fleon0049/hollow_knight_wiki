package com.hollow_knight.demo.com.services;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hollow_knight.demo.com.api.PokeApiClient;
import com.hollow_knight.demo.com.api.PokeApiPokemonResponse;
import com.hollow_knight.demo.com.dto.CambiarMovimientosRequest;
import com.hollow_knight.demo.com.dto.CrearEquipoRequest;
import com.hollow_knight.demo.com.dto.EquipoResponse;
import com.hollow_knight.demo.com.models.Equipo;
import com.hollow_knight.demo.com.models.PokemonEnEquipo;
import com.hollow_knight.demo.com.models.Usuario;
import com.hollow_knight.demo.com.repositories.EquipoRepository;
import com.hollow_knight.demo.com.repositories.UsuarioRepository;

@Service
public class PokemonTeamService {

    public static final int MAX_POKEMON = 6;
    private static final int NOMBRE_MAX = 50;
    private static final int MAX_MOVIMIENTOS = 4;
    // Formato de la PokeAPI: "thunder-punch", "leftovers"
    private static final Pattern NOMBRE_POKEAPI = Pattern.compile("[a-z0-9-]{1,50}");

    private final EquipoRepository equipoRepository;
    private final UsuarioRepository usuarioRepository;
    private final PokeApiClient pokeApiClient;

    public PokemonTeamService(EquipoRepository equipoRepository,
                              UsuarioRepository usuarioRepository,
                              PokeApiClient pokeApiClient) {
        this.equipoRepository = equipoRepository;
        this.usuarioRepository = usuarioRepository;
        this.pokeApiClient = pokeApiClient;
    }

    @Transactional(readOnly = true)
    public List<EquipoResponse> listarEquipos(String usuario) {
        return equipoRepository.findByUsuarioNombreOrderByIdDesc(usuario).stream()
                .map(EquipoResponse::from)
                .toList();
    }

    /**
     * Sin @Transactional a propósito: las consultas a la PokeAPI pueden tardar y no conviene
     * tener una conexión a la base tomada mientras tanto. El save() abre su propia transacción.
     */
    public EquipoResponse crearEquipo(String usuario, CrearEquipoRequest request) {
        String nombre = request == null || request.nombre() == null ? "" : request.nombre().trim();
        if (nombre.isEmpty()) {
            throw badRequest("Ponele un nombre al equipo");
        }
        if (nombre.length() > NOMBRE_MAX) {
            throw badRequest("El nombre del equipo puede tener hasta " + NOMBRE_MAX + " caracteres");
        }

        List<CrearEquipoRequest.PokemonRequest> pedidos =
                request.pokemones() == null ? List.of() : request.pokemones();
        List<String> nombres = pedidos.stream()
                .map(p -> p == null || p.nombre() == null ? "" : p.nombre().trim().toLowerCase(Locale.ROOT))
                .toList();
        if (nombres.isEmpty()) {
            throw badRequest("Agregá al menos un Pokémon");
        }
        if (nombres.size() > MAX_POKEMON) {
            throw badRequest("Un equipo puede tener hasta " + MAX_POKEMON + " Pokémon");
        }
        if (new HashSet<>(nombres).size() != nombres.size()) {
            throw badRequest("No se puede repetir un Pokémon en el equipo");
        }

        // Validamos todo antes de consultar la base o la PokeAPI
        for (CrearEquipoRequest.PokemonRequest pedido : pedidos) {
            if (pedido != null) {
                validarConfig(pedido.moves(), pedido.objeto());
            }
        }

        // Si el token es válido pero el usuario ya no existe (por ej. se borró la base), forzamos re-login.
        Usuario duenio = usuarioRepository.findByNombre(usuario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tu sesión ya no es válida"));

        Equipo equipo = new Equipo(nombre, duenio);
        for (int i = 0; i < nombres.size(); i++) {
            String nombrePokemon = nombres.get(i);
            if (!PokeApiClient.NOMBRE_O_ID.matcher(nombrePokemon).matches()) {
                throw badRequest("Nombre de Pokémon inválido: \"" + nombrePokemon + "\"");
            }
            PokeApiPokemonResponse pokemon = pokeApiClient.getPokemon(nombrePokemon);
            if (pokemon == null) {
                throw badRequest("No existe el Pokémon \"" + nombrePokemon + "\"");
            }
            PokemonEnEquipo nuevo = new PokemonEnEquipo(pokemon.getName(), sprite(pokemon), tipoPrincipal(pokemon));
            nuevo.configurar(pedidos.get(i).moves(), pedidos.get(i).objeto());
            equipo.agregarPokemon(nuevo);
        }

        return EquipoResponse.from(equipoRepository.save(equipo));
    }

    @Transactional
    public EquipoResponse cambiarMovimientos(String usuario, Long id, int posicion,
                                             CambiarMovimientosRequest request) {
        validarConfig(request.moves(), request.objeto());
        Equipo equipo = equipoRepository.findByIdAndUsuarioNombre(id, usuario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));
        if (posicion < 0 || posicion >= equipo.getPokemones().size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No hay un Pokémon en esa posición");
        }
        // No hace falta save(): al terminar la transacción, Hibernate guarda los cambios
        equipo.getPokemones().get(posicion).configurar(request.moves(), request.objeto());
        return EquipoResponse.from(equipo);
    }

    private static void validarConfig(List<String> moves, String objeto) {
        if (moves != null) {
            if (moves.size() > MAX_MOVIMIENTOS) {
                throw badRequest("Cada Pokémon puede tener hasta " + MAX_MOVIMIENTOS + " movimientos");
            }
            if (moves.stream().anyMatch(m -> m == null || !NOMBRE_POKEAPI.matcher(m).matches())) {
                throw badRequest("Hay un movimiento inválido");
            }
            if (new HashSet<>(moves).size() != moves.size()) {
                throw badRequest("No se pueden repetir movimientos");
            }
        }
        if (objeto != null && !NOMBRE_POKEAPI.matcher(objeto).matches()) {
            throw badRequest("Objeto inválido");
        }
    }

    @Transactional
    public void eliminarEquipo(String usuario, Long id) {
        // Si el equipo es de otro usuario respondemos 404, igual que si no existiera.
        Equipo equipo = equipoRepository.findByIdAndUsuarioNombre(id, usuario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipo no encontrado"));
        equipoRepository.delete(equipo);
    }

    private static String sprite(PokeApiPokemonResponse pokemon) {
        return pokemon.getSprites() == null ? null : pokemon.getSprites().getFrontDefault();
    }

    private static String tipoPrincipal(PokeApiPokemonResponse pokemon) {
        if (pokemon.getTypes() == null || pokemon.getTypes().isEmpty()) {
            return null;
        }
        PokeApiPokemonResponse.PokeApiTypeSlot primero = pokemon.getTypes().get(0);
        return primero.getType() == null ? null : primero.getType().getName();
    }

    private static ResponseStatusException badRequest(String mensaje) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
    }
}
