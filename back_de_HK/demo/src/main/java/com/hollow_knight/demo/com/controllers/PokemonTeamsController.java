packpackage com.hollow_knight.demo.com.controllers;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;

@RestController
@RequestMapping(/teams)
public class PokemonTeamsController{

    private final PokemonTeamService pokemonTeamService;

    public PokemonTeamsController(PokemonTeamService teamService){
        this.PokemonTeamsService = teamService;
    }

    @PostMapping
    public class ResponseEntity<List<TeamDto>> createTeam(string pokemon ){
        val pokemon = pokeApiClient.getPokemon(pokemon);
        val pokemonList = pokemonTeamService.createTeam(pokemon);
        return ResponseEntity.ok(pokemonList);
    }

}
