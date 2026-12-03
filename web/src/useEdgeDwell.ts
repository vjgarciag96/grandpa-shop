import { useEffect, useLayoutEffect, useRef } from 'react';
import type { TurnDirection } from './binder';
import { DRAG_TURN_DWELL_MS } from './tokens';

/**
 * While a held card waits at [edge] and [spread] stays open, turns that way every `motion.dragTurnDwellMs`.
 * Leaving the edge stops the wait; a new spread, or the edge coming back after a flip, starts it again.
 */
export function useEdgeDwell(
  edge: TurnDirection | null,
  spread: number,
  onTurn: (direction: TurnDirection) => void,
) {
  const handleTurn = useRef(onTurn);

  useLayoutEffect(() => {
    handleTurn.current = onTurn;
  }, [onTurn]);

  useEffect(() => {
    if (!edge) return;
    const dwell = setTimeout(() => handleTurn.current(edge), DRAG_TURN_DWELL_MS);
    return () => clearTimeout(dwell);
  }, [edge, spread]);
}
