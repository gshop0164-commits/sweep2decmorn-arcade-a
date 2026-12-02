// Star Salvage — all drawing. One job: turn the world state into pixels,
// including the HUD, title screen and game-over panel.
const Render = {
  draw(ctx) {
    ctx.save();
    if (World.shake > 0) {
      ctx.translate((Math.random() - 0.5) * World.shake, (Math.random() - 0.5) * World.shake);
    }
    this.drawBackground(ctx);
    if (World.screen === 'title') {
      this.drawTitle(ctx);
    } else {
      this.drawCrystals(ctx);
      this.drawAsteroids(ctx);
      this.drawBullets(ctx);
      if (World.screen !== 'over') this.drawPlayer(ctx);
      this.drawParticles(ctx);
      this.drawFloats(ctx);
      this.drawHUD(ctx);
      if (World.screen === 'over') this.drawGameOver(ctx);
      if (World.screen === 'paused') this.drawPaused(ctx);
    }
    if (World.flash > 0) {
      ctx.fillStyle = 'rgba(255, 77, 94, ' + (World.flash * 0.5).toFixed(3) + ')';
      ctx.fillRect(0, 0, CFG.width, CFG.height);
    }
    ctx.restore();
  },

  drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.height);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, CFG.width + 40, CFG.height + 40);
    // Nebula blobs.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#7a2bff';
    ctx.beginPath(); ctx.ellipse(180, 130, 220, 90, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e7a8a';
    ctx.beginPath(); ctx.ellipse(800, 480, 260, 110, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    for (const s of World.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(World.time * 1.5 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  },

  drawPlayer(ctx) {
    const p = World.player;
    if (p.invincible > 0 && Math.floor(World.time * 12) % 2 === 0) return; // blink while invincible
    ctx.save();
    ctx.translate(p.x, p.y);
    // Engine flame.
    const flame = 14 + Math.sin(World.time * 30) * 5;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-7, 12); ctx.lineTo(0, 12 + flame); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
    // Hull: sleek arrow ship.
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(5, 7); ctx.lineTo(-5, 7); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.shipCore;
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    // Cockpit.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  drawBullets(ctx) {
    ctx.fillStyle = PALETTE.bullet;
    for (const b of World.bullets) {
      ctx.fillRect(b.x - 2, b.y - 10, 4, 16);
      ctx.globalAlpha = 0.5;
      ctx.fillRect(b.x - 1, b.y - 20, 2, 12);
      ctx.globalAlpha = 1;
    }
  },

  drawAsteroids(ctx) {
    for (const a of World.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.fillStyle = PALETTE.asteroid;
      ctx.beginPath();
      a.verts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.asteroidDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Craters.
      ctx.fillStyle = PALETTE.asteroidDark;
      ctx.beginPath(); ctx.arc(-a.radius * 0.25, -a.radius * 0.15, a.radius * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(a.radius * 0.3, a.radius * 0.25, a.radius * 0.15, 0, Math.PI * 2); ctx.fill();
      if (a.hp > 1) {
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, a.radius + 4, -0.6, 0.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, a.radius + 4, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
      }
      ctx.restore();
    }
  },

  drawCrystals(ctx) {
    for (const c of World.crystals) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(Math.sin(c.spin) * 0.4);
      ctx.fillStyle = PALETTE.crystal;
      ctx.beginPath();
      ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 13); ctx.lineTo(-9, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.crystalCore;
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(4, 0); ctx.lineTo(0, 7); ctx.lineTo(-4, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  },

  drawParticles(ctx) {
    for (const pt of World.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawFloats(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New", monospace';
    for (const f of World.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  },

  drawShipIcon(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(-7, 7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  drawHUD(ctx) {
    // Top bar.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.66)';
    ctx.fillRect(0, 0, CFG.width, 46);
    ctx.fillStyle = PALETTE.ship;
    ctx.fillRect(0, 46, CFG.width, 2);
    // Lives, top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('LIVES', 16, 20);
    for (let i = 0; i < Math.max(0, World.lives); i++) this.drawShipIcon(ctx, 82 + i * 26, 15, 1);
    // Score, top-center.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('SCORE', CFG.width / 2, 16);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(String(World.score).padStart(6, '0'), CFG.width / 2, 40);
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('WAVE', CFG.width - 16, 16);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(String(World.wave), CFG.width - 16, 40);
    // Wave progress: kills toward the next wave, so the player can see the goal.
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('KILLS ' + World.killsThisWave + '/' + CFG.waveAsteroidQuota, CFG.width - 16, 68);
    // Combo meter.
    if (World.combo > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.crystal;
      ctx.font = 'bold 17px "Courier New", monospace';
      ctx.fillText('COMBO x' + World.combo, CFG.width / 2, 72);
    }
  },

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.45)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ship;
    ctx.font = 'bold 64px "Courier New", monospace';
    ctx.fillText('STAR SALVAGE', CFG.width / 2, 190);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('— BLAST ROCKS • GRAB SALVAGE • SURVIVE THE BELT —', CFG.width / 2, 228);
    // Hero ship.
    ctx.save();
    ctx.translate(CFG.width / 2, 310);
    ctx.scale(2.4, 2.4);
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath(); ctx.moveTo(-7, 12); ctx.lineTo(0, 26); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(5, 7); ctx.lineTo(-5, 7); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillText('ARROWS / WASD or MOUSE to fly  •  SPACE or CLICK to shoot', CFG.width / 2, 420);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('Smash asteroids for points. Catch pink salvage crystals.', CFG.width / 2, 452);
    ctx.fillText('Chain kills to raise your COMBO multiplier. Near misses pay too.', CFG.width / 2, 476);
    ctx.fillStyle = Math.floor(World.time * 2) % 2 === 0 ? PALETTE.gold : PALETTE.hud;
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('PRESS ENTER TO LAUNCH', CFG.width / 2, 540);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText('3 lives • wave bonus every ' + CFG.waveAsteroidQuota + ' kills • good luck, salvager', CFG.width / 2, 580);
  },

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 58px "Courier New", monospace';
    ctx.fillText('GAME OVER', CFG.width / 2, 220);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillText('THE BELT CLAIMS ANOTHER SALVAGER', CFG.width / 2, 254);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillText('FINAL SCORE', CFG.width / 2, 320);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px "Courier New", monospace';
    ctx.fillText(String(World.score), CFG.width / 2, 378);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText('WAVE REACHED: ' + World.wave, CFG.width / 2, 424);
    ctx.fillStyle = Math.floor(World.time * 2) % 2 === 0 ? PALETTE.gold : PALETTE.hud;
    ctx.font = 'bold 21px "Courier New", monospace';
    ctx.fillText('PRESS R TO FLY AGAIN', CFG.width / 2, 500);
  },

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 44px "Courier New", monospace';
    ctx.fillText('PAUSED', CFG.width / 2, CFG.height / 2);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '17px "Courier New", monospace';
    ctx.fillText('Press P to resume', CFG.width / 2, CFG.height / 2 + 36);
  },
};
