import { Diamond, Flower, Heart, Moon, Snowflake, Sparkle, Star, type LucideIcon } from 'lucide-react'

// A piece and its destination use the same paths, even on phones that
// substitute an emoji or have no glyph for one of the marks.
const marks: Record<string, LucideIcon> = {
  '★': Star,
  '♥': Heart,
  '❄': Snowflake,
  '◆': Diamond,
  '✿': Flower,
  '☾': Moon,
  '✦': Sparkle,
}

export function GameSymbol({ mark }: { mark: string }) {
  const Shape = marks[mark]
  if (!Shape) return null
  const outline = Shape === Snowflake || Shape === Flower
  return (
    <Shape
      className="gameSymbol"
      fill={outline ? 'none' : 'currentColor'}
      strokeWidth={outline ? 2.3 : 1.6}
      role="img"
      aria-label={mark}
      focusable="false"
    />
  )
}
