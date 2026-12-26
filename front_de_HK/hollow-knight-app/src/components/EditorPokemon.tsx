import { useEffect, useState } from "react";
import { nombreLegible } from "../pokemon/pokemon";

export type Config = { moves: string[]; objeto: string | null };

type Props = { nombre: string; value: Config; onChange: (c: Config) => void };

export default function EditorPokemon({ nombre, value, onChange }: Props) {
  const [moves, setMoves] = useState<string[]>([]);
  const [objetos, setObjetos] = useState<string[]>([]);

  useEffect(() => {
    fetch(`https://pokeapi.co/api/v2/pokemon/${nombre.toLowerCase()}`)
      .then((r) => r.json())
      .then((d) => setMoves((d as { moves: { move: { name: string } }[] }).moves.map((m) => m.move.name).sort()))
      .catch(() => setMoves([]));
  }, [nombre]);

  useEffect(() => {
    fetch("https://pokeapi.co/api/v2/item-attribute/holdable-active")
      .then((r) => r.json())
      .then((d) => setObjetos((d as { items: { name: string }[] }).items.map((i) => i.name).sort()))
      .catch(() => setObjetos([]));
  }, []);

  const elegirMove = (i: number, move: string) => {
    const nuevos = [0, 1, 2, 3].map((n) => value.moves[n] ?? "");
    nuevos[i] = move;
    onChange({ ...value, moves: nuevos });
  };

  return (
    <fieldset className="pokemon-editor">
      <legend>Movimientos y objeto de {nombreLegible(nombre)}</legend>
      {[0, 1, 2, 3].map((i) => (
        <label key={i}>
          Movimiento {i + 1}
          <select value={value.moves[i] ?? ""} onChange={(e) => elegirMove(i, e.target.value)}>
            <option value="">Sin movimiento</option>
            {moves.map((m) => (
              <option key={m} value={m} disabled={value.moves.includes(m) && value.moves[i] !== m}>
                {nombreLegible(m)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="editor-objeto">
        Objeto
        <select value={value.objeto ?? ""} onChange={(e) => onChange({ ...value, objeto: e.target.value || null })}>
          <option value="">Sin objeto</option>
          {objetos.map((o) => (
            <option key={o} value={o}>{nombreLegible(o)}</option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}
