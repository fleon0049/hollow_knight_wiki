import { useEffect, useState } from "react";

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
    <fieldset>
      <legend>{nombre}</legend>
      {[0, 1, 2, 3].map((i) => (
        <select key={i} value={value.moves[i] ?? ""} onChange={(e) => elegirMove(i, e.target.value)}>
          <option value="">Movimiento {i + 1}</option>
          {moves.map((m) => (
            <option key={m} value={m} disabled={value.moves.includes(m) && value.moves[i] !== m}>
              {m}
            </option>
          ))}
        </select>
      ))}
      <select value={value.objeto ?? ""} onChange={(e) => onChange({ ...value, objeto: e.target.value || null })}>
        <option value="">Sin objeto</option>
        {objetos.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </fieldset>
  );
}
