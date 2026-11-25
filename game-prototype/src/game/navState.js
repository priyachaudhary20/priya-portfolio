// Click-to-move state shared between the player and the destination marker.
export const navState = {
  path: null, // [{x, z}, ...] remaining waypoints
  target: null, // final {x, z}
  onArrive: null, // optional callback (e.g. open a location)
  markerTime: 0, // performance.now() of last click, drives marker fade
  request: null, // {x, z, onArrive} queued by UI (e.g. clicking a prompt)
}
export function clearNav() {
  navState.path = null
  navState.target = null
  navState.onArrive = null
}
