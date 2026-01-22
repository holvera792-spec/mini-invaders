(() => {
  const root = document.querySelector(".wpinv-wrap");
  const stage = root.querySelector(".wpinv-stage");
  const cv = root.querySelector(".wpinv-cv");
  const ctx = cv.getContext("2d");
  const elScore = root.querySelector("[data-score]");
  const elLives = root.querySelector("[data-lives]");

  const btnLeft = root.querySelector('[data-act="left"]');
  const btnRight = root.querySelector('[data-act="right"]');
  const btnFire = root.querySelector('[data-act="fire"]');
  const btnReset = root.querySelector('[data-act="reset"]');

  const W = cv.width, H = cv.height;

  stage.addEventListener("pointerdown", () => stage.focus());

  let score=0, lives=3, running=true;
  const ship = { x: W/2, y: H-55, w: 70, h: 16, vx:0, speed: 520 };
  let bullets=[], inv=[], invDir=1, invSpeed=18, invSideSpeed=90;
  let last=0, cooldown=0;

  function updateUI(){ elScore.textContent=String(score); elLives.textContent=String(lives); }

  function reset(){
    score=0; lives=3; running=true;
    ship.x=W/2; ship.vx=0;
    bullets=[]; inv=[]; invDir=1;
    invSpeed=18; invSideSpeed=90;
    const rows=4, cols=10, pad=14, iw=36, ih=20;
    const startX=(W-(cols*iw+(cols-1)*pad))/2, startY=80;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++)
      inv.push({ x:startX+c*(iw+pad), y:startY+r*(ih+pad), w:iw, h:ih, alive:true });
    updateUI();
  }

  const keys=new Set();
  window.addEventListener("keydown",(e)=>{
    if(document.activeElement!==stage) return;
    if(["ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
    keys.add(e.key);
    if(e.key===" " || e.code==="Space") shoot();
  },{passive:false});
  window.addEventListener("keyup",(e)=>keys.delete(e.key));

  let holdL=false, holdR=false;
  function hold(btn, on, off){
    btn.addEventListener("pointerdown",(e)=>{ e.preventDefault(); stage.focus(); on(); btn.setPointerCapture(e.pointerId); });
    btn.addEventListener("pointerup",off);
    btn.addEventListener("pointercancel",off);
  }
  hold(btnLeft, ()=>holdL=true, ()=>holdL=false);
  hold(btnRight, ()=>holdR=true, ()=>holdR=false);
  btnFire.addEventListener("click", ()=>{ stage.focus(); shoot(); });
  btnReset.addEventListener("click", ()=>{ stage.focus(); reset(); });

  function shoot(){
    if(!running) return;
    if(cooldown>0) return;
    cooldown=0.22;
    bullets.push({ x: ship.x, y: ship.y-10, r:3, vy:-720 });
  }

  function rectHitCircle(rx,ry,rw,rh,cx,cy,cr){
    const nx=Math.max(rx, Math.min(cx, rx+rw));
    const ny=Math.max(ry, Math.min(cy, ry+rh));
    const dx=cx-nx, dy=cy-ny;
    return (dx*dx+dy*dy) <= cr*cr;
  }

  function step(ts){
    if(!last) last=ts;
    const dt=Math.min((ts-last)/1000, 0.033);
    last=ts;

    if(running){
      cooldown=Math.max(0, cooldown-dt);

      const left=keys.has("ArrowLeft")||keys.has("a")||holdL;
      const right=keys.has("ArrowRight")||keys.has("d")||holdR;
      ship.vx=(left?-1:0)+(right?1:0);
      ship.x=Math.max(ship.w/2, Math.min(W-ship.w/2, ship.x+ship.vx*ship.speed*dt));

      for(const b of bullets) b.y += b.vy*dt;
      bullets = bullets.filter(b => b.y > -20);

      let minX=Infinity, maxX=-Infinity, maxY=-Infinity;
      for(const a of inv) if(a.alive){
        a.x += invDir * invSideSpeed * dt;
        minX=Math.min(minX,a.x);
        maxX=Math.max(maxX,a.x+a.w);
        maxY=Math.max(maxY,a.y+a.h);
      }
      if(minX<30 || maxX>W-30){
        invDir*=-1;
        for(const a of inv) if(a.alive) a.y += 18;
        invSpeed += 1.2;
        invSideSpeed += 10;
      }
      for(const a of inv) if(a.alive) a.y += invSpeed*dt;

      for(const b of bullets){
        for(const a of inv){
          if(!a.alive) continue;
          if(rectHitCircle(a.x,a.y,a.w,a.h,b.x,b.y,b.r)){
            a.alive=false;
            b.y=-9999;
            score += 10;
            updateUI();
            break;
          }
        }
      }
      bullets = bullets.filter(b => b.y > -20);

      const alive = inv.some(a=>a.alive);
      if(!alive) running=false;

      if(maxY > H-90){
        lives -= 1; updateUI();
        if(lives<=0) running=false;
        else{
          const s=score, l=lives;
          reset(); score=s; lives=l; updateUI();
        }
      }
    }

    draw();
    requestAnimationFrame(step);
  }

  function draw(){
    ctx.clearRect(0,0,W,H);

    const grd=ctx.createLinearGradient(0,0,W,H);
    grd.addColorStop(0,"rgba(0,224,255,.10)");
    grd.addColorStop(0.5,"rgba(138,92,255,.08)");
    grd.addColorStop(1,"rgba(255,209,90,.06)");
    ctx.fillStyle="rgba(10,18,18,.55)";
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle=grd;
    ctx.fillRect(0,0,W,H);

    for(const a of inv) if(a.alive){
      ctx.fillStyle="rgba(123,255,155,.92)";
      ctx.shadowColor="rgba(123,255,155,.55)";
      ctx.shadowBlur=16;
      ctx.fillRect(a.x,a.y,a.w,a.h);
      ctx.shadowBlur=0;
      ctx.fillStyle="rgba(0,0,0,.45)";
      ctx.fillRect(a.x+9,a.y+7,5,5);
      ctx.fillRect(a.x+a.w-14,a.y+7,5,5);
    }

    ctx.fillStyle="rgba(0,224,255,.86)";
    ctx.shadowColor="rgba(0,224,255,.55)";
    ctx.shadowBlur=18;
    ctx.fillRect(ship.x-ship.w/2, ship.y, ship.w, ship.h);
    ctx.fillRect(ship.x-10, ship.y-10, 20, 10);
    ctx.shadowBlur=0;

    for(const b of bullets){
      ctx.beginPath();
      ctx.fillStyle="rgba(255,255,255,.92)";
      ctx.shadowColor="rgba(255,255,255,.35)";
      ctx.shadowBlur=10;
      ctx.arc(b.x,b.y,b.r,0,Math.PI*2);
      ctx.fill();
      ctx.shadowBlur=0;
    }

    if(!running){
      ctx.textAlign="center";
      ctx.fillStyle="rgba(255,255,255,.92)";
      ctx.font="900 26px system-ui, sans-serif";
      const alive = inv.some(a=>a.alive);
      const msg = (lives<=0) ? "Fin del juego" : (alive ? "Pausa / Reinicio" : "¡Nivel completado!");
      ctx.fillText(msg, W/2, H/2);
      ctx.font="700 14px system-ui, sans-serif";
      ctx.fillStyle="rgba(255,255,255,.75)";
      ctx.fillText("RESET para volver a jugar. (Clic al área para usar el teclado)", W/2, H/2 + 26);
    }
  }

  reset();
  requestAnimationFrame(step);
})();
