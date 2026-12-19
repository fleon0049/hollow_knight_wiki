package com.hollow_knight.demo.com.services;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.hollow_knight.demo.com.api.PokeApiClient;
import com.hollow_knight.demo.com.api.PokeApiPokemonResponse;
import com.hollow_knight.demo.com.api.PokeApiPokemonResponse.PokeApiNamedResource;
import com.hollow_knight.demo.com.api.PokeApiTypeResponse;
import com.hollow_knight.demo.com.api.PokeApiTypeResponse.PokemonDelTipo;
import com.hollow_knight.demo.com.dto.MegaEvolucion;
import com.hollow_knight.demo.com.dto.PokemonDetalle;
import com.hollow_knight.demo.com.dto.PokemonResumen;

/**
 * Datos de la Pokédex: el catálogo con todos los Pokémon (id, imagen y tipos) y el detalle de cada uno.
 *
 * El listado de la PokeAPI trae solo nombre y url, y pedir el detalle de cada Pokémon serían
 * más de mil pedidos. En cambio, los tipos salen de GET /type/{tipo} (unos 20 pedidos), y la
 * imagen se arma con el id. El resultado se guarda en memoria: estos datos no cambian.
 */
@Service
public class PokemonApiService {

    /** Los ids desde 10001 son formas alternativas (megas, gigamax, regionales...), no especies. */
    private static final long PRIMER_ID_DE_FORMA = 10_001;
    /** La misma imagen que "sprites.front_default" en el detalle de cada Pokémon. */
    private static final String URL_SPRITE =
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/%d.png";

    /** "charizard-mega-x" → "charizard". Las megas de la PokeAPI terminan en "-mega", "-mega-x", "-mega-y" o "-mega-z". */
    private static final Pattern SUFIJO_MEGA = Pattern.compile("-mega(-[xyz])?$");

    private final PokeApiClient pokeApiClient;
    private volatile List<PokemonResumen> catalogo;
    private volatile List<MegaEvolucion> megas;
    private final Map<String, PokemonDetalle> detalles = new ConcurrentHashMap<>();

    public PokemonApiService(PokeApiClient pokeApiClient) {
        this.pokeApiClient = pokeApiClient;
    }

    /**
     * Los Pokémon que pueden megaevolucionar y sus megas (unas 90), por número de Pokédex.
     * Sale del listado de la PokeAPI, sin pedir el detalle de cada forma. Se guarda en memoria como el catálogo.
     */
    public List<MegaEvolucion> getMegas() {
        List<MegaEvolucion> actual = megas;
        if (actual == null) {
            synchronized (this) {
                actual = megas;
                if (actual == null) {
                    actual = armarMegas();
                    megas = actual;
                }
            }
        }
        return actual;
    }

    /** Las especies (1025 hoy) ordenadas por número de Pokédex. Si la PokeAPI falla, no se guarda nada y se reintenta en el próximo pedido. */
    public List<PokemonResumen> getAllPokemons() {
        List<PokemonResumen> actual = catalogo;
        if (actual == null) {
            synchronized (this) {
                actual = catalogo;
                if (actual == null) {
                    actual = armarCatalogo();
                    catalogo = actual;
                }
            }
        }
        return actual;
    }

    /**
     * Altura, peso y stats de un Pokémon, por nombre ("pikachu") o número ("25").
     * Se guarda en memoria cada uno que se pide: como mucho son unos miles y no cambian.
     */
    public PokemonDetalle getDetalle(String nombreOId) {
        String clave = nombreOId == null ? "" : nombreOId.trim().toLowerCase(Locale.ROOT);
        if (!PokeApiClient.NOMBRE_O_ID.matcher(clave).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nombre o número de Pokémon inválido");
        }

        PokemonDetalle guardado = detalles.get(clave);
        if (guardado != null) {
            return guardado;
        }
        // Sin computeIfAbsent a propósito: no conviene bloquear el mapa mientras se espera a la PokeAPI.
        // Si dos pedidos llegan a la vez se consulta dos veces, que no hace daño.
        PokeApiPokemonResponse pokemon = pokeApiClient.getPokemon(clave);
        if (pokemon == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe el Pokémon \"" + clave + "\"");
        }
        PokemonDetalle detalle = armarDetalle(pokemon);
        detalles.put(clave, detalle);
        return detalle;
    }

    private static PokemonDetalle armarDetalle(PokeApiPokemonResponse pokemon) {
        List<String> tipos = pokemon.getTypes() == null ? List.of() : pokemon.getTypes().stream()
                .filter(slot -> slot.getType() != null && slot.getType().getName() != null)
                .sorted(Comparator.comparingInt(slot -> slot.getSlot() == null ? Integer.MAX_VALUE : slot.getSlot()))
                .map(slot -> slot.getType().getName())
                .toList();

        List<PokemonDetalle.Stat> stats = pokemon.getStats() == null ? List.of() : pokemon.getStats().stream()
                .filter(stat -> stat.getStat() != null && stat.getStat().getName() != null)
                .map(stat -> new PokemonDetalle.Stat(
                        stat.getStat().getName(), stat.getBaseStat() == null ? 0 : stat.getBaseStat()))
                .toList();

        PokeApiPokemonResponse.PokeApiSprites sprites = pokemon.getSprites();
        return new PokemonDetalle(
                pokemon.getId() == null ? -1 : pokemon.getId(),
                pokemon.getName(),
                sprites == null ? null : sprites.getFrontDefault(),
                sprites == null ? null : sprites.getArtwork(),
                sprites == null ? null : sprites.getBackDefault(),
                sprites == null ? null : sprites.getAnimado(),
                sprites == null ? null : sprites.getAnimadoBack(),
                tipos,
                // La PokeAPI da la altura en decímetros y el peso en hectogramos
                pokemon.getHeight() == null ? 0 : pokemon.getHeight() / 10.0,
                pokemon.getWeight() == null ? 0 : pokemon.getWeight() / 10.0,
                stats);
    }

    private List<PokemonResumen> armarCatalogo() {
        Map<String, List<String>> tiposPorPokemon = tiposPorPokemon();
        List<PokemonResumen> especies = new ArrayList<>();
        for (PokeApiNamedResource recurso : pokeApiClient.listarPokemon()) {
            long id = idDesdeUrl(recurso.getUrl());
            if (id < 1 || id >= PRIMER_ID_DE_FORMA) {
                continue;
            }
            especies.add(new PokemonResumen(id, recurso.getName(), URL_SPRITE.formatted(id),
                    tiposPorPokemon.getOrDefault(recurso.getName(), List.of())));
        }
        especies.sort(Comparator.comparingLong(PokemonResumen::id));
        return List.copyOf(especies);
    }

    private List<MegaEvolucion> armarMegas() {
        List<PokeApiNamedResource> todos = pokeApiClient.listarPokemon();
        Map<String, Long> idPorNombre = new HashMap<>();
        for (PokeApiNamedResource recurso : todos) {
            if (recurso.getName() != null) {
                idPorNombre.put(recurso.getName(), idDesdeUrl(recurso.getUrl()));
            }
        }

        Map<String, List<String>> formasPorPokemon = new HashMap<>();
        for (PokeApiNamedResource recurso : todos) {
            String nombre = recurso.getName();
            Matcher sufijo = nombre == null ? null : SUFIJO_MEGA.matcher(nombre);
            if (sufijo == null || !sufijo.find()) {
                continue;
            }
            String base = pokemonDeLaMega(nombre.substring(0, sufijo.start()), idPorNombre);
            if (base != null) {
                formasPorPokemon.computeIfAbsent(base, n -> new ArrayList<>()).add(nombre);
            }
        }

        return formasPorPokemon.entrySet().stream()
                .sorted(Comparator.comparingLong((Map.Entry<String, List<String>> e) -> idPorNombre.get(e.getKey()))
                        .thenComparing(Map.Entry::getKey))
                .map(e -> new MegaEvolucion(e.getKey(), e.getValue().stream().sorted().toList()))
                .toList();
    }

    /**
     * El nombre del Pokémon que megaevoluciona, como figura en los equipos. Casi siempre es el nombre de la mega
     * sin el sufijo, pero hay especies cuya forma por defecto tiene otro nombre: "zygarde-mega" sale de "zygarde-50".
     */
    private static String pokemonDeLaMega(String sinSufijo, Map<String, Long> idPorNombre) {
        if (idPorNombre.containsKey(sinSufijo)) {
            return sinSufijo;
        }
        return idPorNombre.entrySet().stream()
                .filter(e -> e.getKey().startsWith(sinSufijo + "-")
                        && e.getValue() >= 1 && e.getValue() < PRIMER_ID_DE_FORMA)
                .min(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);
    }

    /** nombre del Pokémon → sus tipos, el principal primero. */
    private Map<String, List<String>> tiposPorPokemon() {
        Map<String, List<TipoEnSlot>> slots = new HashMap<>();
        for (PokeApiTypeResponse tipo : pedirTipos(pokeApiClient.listarTipos())) {
            if (tipo.pokemon() == null) {
                continue;
            }
            for (PokemonDelTipo entrada : tipo.pokemon()) {
                PokeApiNamedResource pokemon = entrada.pokemon();
                if (pokemon == null || pokemon.getName() == null) {
                    continue;
                }
                int slot = entrada.slot() == null ? Integer.MAX_VALUE : entrada.slot();
                slots.computeIfAbsent(pokemon.getName(), n -> new ArrayList<>())
                        .add(new TipoEnSlot(slot, tipo.name()));
            }
        }

        Map<String, List<String>> resultado = new HashMap<>();
        slots.forEach((pokemon, tipos) -> resultado.put(pokemon, tipos.stream()
                .sorted(Comparator.comparingInt(TipoEnSlot::slot))
                .map(TipoEnSlot::tipo)
                .toList()));
        return resultado;
    }

    /** Pide todos los tipos en paralelo, para que la primera carga tarde lo que tarda un pedido y no veinte. */
    private List<PokeApiTypeResponse> pedirTipos(List<String> nombres) {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<CompletableFuture<PokeApiTypeResponse>> pedidos = nombres.stream()
                    .map(nombre -> CompletableFuture.supplyAsync(() -> pokeApiClient.getTipo(nombre), executor))
                    .toList();
            return pedidos.stream().map(CompletableFuture::join).toList();
        } catch (CompletionException ex) {
            // join() envuelve la excepción original (por ej. PokeApiException, que se responde como 502)
            if (ex.getCause() instanceof RuntimeException causa) {
                throw causa;
            }
            throw ex;
        }
    }

    /** "https://pokeapi.co/api/v2/pokemon/25/" → 25. Devuelve -1 si la url no termina en un número. */
    private static long idDesdeUrl(String url) {
        if (url == null) {
            return -1;
        }
        String sinBarraFinal = url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
        String ultimoSegmento = sinBarraFinal.substring(sinBarraFinal.lastIndexOf('/') + 1);
        try {
            return Long.parseLong(ultimoSegmento);
        } catch (NumberFormatException ex) {
            return -1;
        }
    }

    private record TipoEnSlot(int slot, String tipo) {
    }
}
