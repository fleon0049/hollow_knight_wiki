import { useState, type CSSProperties } from 'react'

/** Las imágenes de más de este ancho son ilustraciones, no sprites: se muestran con un ancho fijo. */
const ANCHO_MAXIMO_SPRITE = 200
const ANCHO_ILUSTRACION = 80

type SpriteCombateProps = {
  /** En orden de preferencia; si una falla se prueba la siguiente */
  urls: Array<string | null>
  alt: string
}

/**
 * Muestra el sprite con su tamaño real multiplicado por --escala (lo define el CSS de la arena),
 * así los Pokémon grandes se ven más grandes que los chicos, como en los juegos.
 * Usar con key={nombre de la forma} para que al megaevolucionar arranque de cero.
 */
export default function SpriteCombate({ urls, alt }: SpriteCombateProps) {
  const candidatas = urls.filter((u): u is string => Boolean(u))
  const [indice, setIndice] = useState(0)
  const [ancho, setAncho] = useState<number | null>(null)
  const src = candidatas[indice]

  if (!src) return <div className="sprite-vacio" aria-label={alt} role="img" />

  const ilustracion = ancho !== null && ancho > ANCHO_MAXIMO_SPRITE
  return (
    <img
      src={src}
      alt={alt}
      className={`sprite-combate${ancho === null ? ' cargando' : ''}${ilustracion ? ' ilustracion' : ''}`}
      style={{ '--ancho': `${ilustracion ? ANCHO_ILUSTRACION : (ancho ?? 96)}px` } as CSSProperties}
      onLoad={(e) => setAncho(e.currentTarget.naturalWidth)}
      onError={() => {
        setIndice((i) => i + 1)
        setAncho(null)
      }}
      draggable={false}
    />
  )
}
