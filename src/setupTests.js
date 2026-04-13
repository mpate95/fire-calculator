import '@testing-library/jest-dom'

// Recharts uses ResizeObserver which is not available in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// SVG methods used by recharts are not available in jsdom
window.SVGElement.prototype.getBBox = () => ({
  x: 0, y: 0, width: 0, height: 0,
})
