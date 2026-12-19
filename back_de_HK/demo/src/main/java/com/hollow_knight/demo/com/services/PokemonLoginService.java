package com.hollow_knight.demo.com.services;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hollow_knight.demo.com.dto.CredencialesRequest;
import com.hollow_knight.demo.com.dto.LoginResponse;
import com.hollow_knight.demo.com.models.Usuario;
import com.hollow_knight.demo.com.repositories.UsuarioRepository;

@Service
public class PokemonLoginService {

    // Mismas reglas que src/validaciones/credenciales.ts en el front.
    private static final Pattern USUARIO_VALIDO = Pattern.compile("^[a-zA-Z0-9_]{3,30}$");
    private static final int PASSWORD_MIN = 6;
    // BCrypt solo usa los primeros 72 bytes y Spring Security rechaza contraseñas más largas.
    private static final int PASSWORD_MAX_BYTES = 72;

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public PokemonLoginService(UsuarioRepository usuarioRepository,
                               PasswordEncoder passwordEncoder,
                               JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public LoginResponse registrar(CredencialesRequest credenciales) {
        String usuario = usuarioDe(credenciales);
        String password = passwordDe(credenciales);

        if (!USUARIO_VALIDO.matcher(usuario).matches()) {
            throw error(HttpStatus.BAD_REQUEST,
                    "El usuario debe tener entre 3 y 30 caracteres: letras, números o guion bajo");
        }
        if (password.length() < PASSWORD_MIN) {
            throw error(HttpStatus.BAD_REQUEST, "La contraseña debe tener al menos " + PASSWORD_MIN + " caracteres");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > PASSWORD_MAX_BYTES) {
            throw error(HttpStatus.BAD_REQUEST, "La contraseña es demasiado larga");
        }
        if (usuarioRepository.existsByNombreIgnoreCase(usuario)) {
            throw error(HttpStatus.CONFLICT, "Ese nombre de entrenador ya está en uso");
        }

        usuarioRepository.save(new Usuario(usuario, passwordEncoder.encode(password)));
        return emitirToken(usuario);
    }

    @Transactional(readOnly = true)
    public LoginResponse login(CredencialesRequest credenciales) {
        String usuario = usuarioDe(credenciales);
        String password = passwordDe(credenciales);

        // Mismo mensaje si no existe el usuario o si la contraseña está mal, para no revelar cuál falló.
        Usuario encontrado = usuarioRepository.findByNombreIgnoreCase(usuario)
                .filter(u -> password.getBytes(StandardCharsets.UTF_8).length <= PASSWORD_MAX_BYTES)
                .filter(u -> passwordEncoder.matches(password, u.getPasswordHash()))
                .orElseThrow(() -> error(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos"));

        return emitirToken(encontrado.getNombre());
    }

    private LoginResponse emitirToken(String usuario) {
        JwtService.TokenEmitido token = jwtService.emitir(usuario);
        return new LoginResponse(token.token(), usuario, token.vence().toEpochMilli());
    }

    private static String usuarioDe(CredencialesRequest credenciales) {
        return credenciales == null || credenciales.usuario() == null ? "" : credenciales.usuario().trim();
    }

    private static String passwordDe(CredencialesRequest credenciales) {
        return credenciales == null || credenciales.password() == null ? "" : credenciales.password();
    }

    private static ResponseStatusException error(HttpStatus status, String mensaje) {
        return new ResponseStatusException(status, mensaje);
    }
}
