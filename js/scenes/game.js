// In-game scene (Phase 2/3).
import { Scene } from './scene.js';

export class GameScene extends Scene {
  enter() { this.makeRoot(); }
  render(ctx) { ctx.fillStyle = '#123'; ctx.fillRect(0, 0, this.app.width, this.app.height); }
}
