package com.hollow_knight.demo.com.services;

import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Emite los JWT. La validación de los tokens entrantes la hace Spring Security (ver SecurityConfig). */
@Service
public class JwtService {

    public static final String ISSUER = "pokemon-web";

    private final JwtEncoder jwtEncoder;
    private final Duration expiracion;

    public JwtService(JwtEncoder jwtEncoder,
                      @Value("${jwt.expiration-ms:3600000}") long expiracionMs) {
        this.jwtEncoder = jwtEncoder;
        this.expiracion = Duration.ofMillis(expiracionMs);
    }

    public TokenEmitido emitir(String usuario) {
        Instant ahora = Instant.now();
        Instant vence = ahora.plus(expiracion);

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(usuario)
                .issuedAt(ahora)
                .expiresAt(vence)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new TokenEmitido(token, vence);
    }

    public record TokenEmitido(String token, Instant vence) {
    }
}
