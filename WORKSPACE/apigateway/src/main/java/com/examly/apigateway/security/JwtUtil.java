package com.examly.apigateway.security;

import java.security.Key;
import java.util.Date;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;

@Component
public class JwtUtil {

    // Must match the secret in UserService exactly
    private static final String SECRET = "finance-secret-key-which-is-long-enough-for-hs256";
    private static final long EXPIRATION = 86400000L; // 24 hours

    private Key getKey() {
        return Keys.hmacShaKeyFor(SECRET.getBytes());
    }

    // ── Token generation (used only if gateway needs to issue tokens) ──
    public String generateToken(String username, String role) {
        return Jwts.builder()
                .setSubject(username)
                .claim("role", role)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION))
                .signWith(getKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    // ── Extract all claims ──
    public Claims extractClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    // ── Extract username (subject) ──
    public String extractUsername(String token) {
        return extractClaims(token).getSubject();
    }

    // ── Extract role claim ──
    public String extractRole(String token) {
        return extractClaims(token).get("role", String.class);
    }

    // ── Validate token (checks signature + expiry) ──
    public boolean validateToken(String token) {
        try {
            Claims claims = extractClaims(token);
            return !claims.getExpiration().before(new Date());
        } catch (ExpiredJwtException e) {
            System.err.println("JWT expired: " + e.getMessage());
            return false;
        } catch (JwtException e) {
            System.err.println("Invalid JWT: " + e.getMessage());
            return false;
        } catch (Exception e) {
            System.err.println("JWT validation error: " + e.getMessage());
            return false;
        }
    }

    // ── Helper: extract role from raw Authorization header ──
    // e.g. header = "Bearer eyJ..."
    public String extractRoleFromHeader(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7);
        if (!validateToken(token))
            return null;
        return extractRole(token);
    }

    // ── Helper: extract username from raw Authorization header ──
    public String extractUsernameFromHeader(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7);
        if (!validateToken(token))
            return null;
        return extractUsername(token);
    }
}