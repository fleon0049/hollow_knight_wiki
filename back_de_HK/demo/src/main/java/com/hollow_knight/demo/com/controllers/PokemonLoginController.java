package com.hollow_knight.demo.com.controllers;

import com.hollow_knight.demo.com.services.PokemonLoginService;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;

@RestController
@RequestMapping("/login")
public class PokemonLoginController {
	
  private final PokemonLoginService pokemonLoginService;
  public PokemonLoginController(PokemonLoginService loginService) {
	  this.pokemonLoginService = loginService;
  }
  @PostMapping("/login")
  public class ResponseEntity<LoginResponse> login(String username, String password) {
    return ResponseEntity.ok(pokemonLoginService.login(username, password));
  }
}