/** The striped fill used for sporadic or approximate lineup bars. */
import { ctx } from './dom';
import { state } from './state';

/** Draw an 8x8 striped tile in the current theme colours and return it as a repeating canvas pattern. */
export function createHatchPattern() {
    const p = document.createElement('canvas');
    p.width = p.height = 8;
    const g = p.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = state.palette.hatchBg;
    g.fillRect(0, 0, 8, 8);
    g.strokeStyle = state.palette.hatchLine;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-2, 6);
    g.lineTo(6, -2);
    g.moveTo(2, 10);
    g.lineTo(10, 2);
    g.stroke();
    return ctx.createPattern(p, 'repeat');
}
