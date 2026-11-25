// Dev-only diagnostic switches, e.g. http://localhost:5180/?off=reflect,shadow,post,clouds,petals,curtains,lights
const params = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null
const off = new Set((params?.get('off') || '').split(',').filter(Boolean))
export const devOff = (name) => off.has(name)
