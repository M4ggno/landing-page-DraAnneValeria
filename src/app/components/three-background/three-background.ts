import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  inject,
  viewChild,
} from '@angular/core';
import type * as Three from './three-lite';

type ThreeLite = typeof Three;

/** Abaixo dessa largura o layout é mobile (barra de endereço altera só a altura). */
const MOBILE_MAX_WIDTH = 768;
/** Variações de altura menores que isso em mobile são UI do navegador, não resize real. */
const RESIZE_HEIGHT_TOLERANCE = 0.15;

@Component({
  imports: [],
  selector: 'app-three-background',
  styleUrl: './three-background.css',
  templateUrl: './three-background.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreeBackground implements OnInit {
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  private THREE?: ThreeLite;
  private renderer?: Three.WebGLRenderer;
  private scene?: Three.Scene;
  private camera?: Three.PerspectiveCamera;
  private particles?: Three.Points;
  private mouse = { x: 0, y: 0 };
  private animId = 0;
  private running = false;
  private destroyed = false;
  private reducedMotion = false;
  /** true enquanto o Hero (#inicio) intersecta a viewport; abaixo dele o fundo está coberto. */
  private inView = true;
  private lastWidth = 0;
  private lastHeight = 0;
  private heroObserver?: IntersectionObserver;
  private idleId?: number;
  private idleTimeout?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    if (typeof window === 'undefined') return;
    this.destroyRef.onDestroy(() => this.dispose());
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.lastWidth = window.innerWidth;
    this.lastHeight = window.innerHeight;

    // Listeners nativos e passivos: não disparam change detection a cada pixel de mousemove.
    const onMouseMove = (e: MouseEvent): void => this.onMouseMove(e);
    const onResize = (): void => this.onResize();
    const onVisibilityChange = (): void => this.onVisibilityChange();
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });

    this.scheduleLoad();
  }

  /** Carrega o three.js só quando o navegador estiver ocioso, sem competir com o conteúdo inicial. */
  private scheduleLoad(): void {
    const load = async (): Promise<void> => {
      this.idleId = undefined;
      this.idleTimeout = undefined;
      if (this.destroyed) return;
      this.observeHero();
      try {
        const mod = await import('./three-lite');
        if (this.destroyed) return;
        this.THREE = mod;
        this.init();
      } catch {
        // Chunk indisponível (offline/rede): o site segue com o fundo CSS.
      }
    };

    if (typeof requestIdleCallback === 'function') {
      this.idleId = requestIdleCallback(() => void load(), { timeout: 2500 });
    } else {
      this.idleTimeout = setTimeout(() => void load(), 1200);
    }
  }

  /**
   * Pausa o loop quando o Hero sai da viewport: as seções seguintes são opacas e
   * cobrem o canvas fixo, então renderizar WebGL ali é só gasto de CPU/GPU e bateria.
   */
  private observeHero(): void {
    if (typeof IntersectionObserver === 'undefined' || this.heroObserver) return;
    const hero = document.getElementById('inicio');
    if (!hero) return;
    this.heroObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) this.inView = entry.isIntersecting;
        this.syncLoop();
      },
      { threshold: 0 },
    );
    this.heroObserver.observe(hero);
  }

  private init(): void {
    const T = this.THREE;
    if (!T || this.destroyed) return;
    const canvas = this.canvasRef().nativeElement;

    try {
      this.renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'low-power',
      });
    } catch {
      // Sem WebGL (contexto indisponível/bloqueado): mantém o fundo estático.
      this.renderer = undefined;
      return;
    }

    this.lastWidth = window.innerWidth;
    this.lastHeight = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    // Sem updateStyle: o tamanho visual vem do CSS (w-full h-dvh), que acompanha a
    // barra de endereço mobile mesmo quando o resize é ignorado.
    this.renderer.setSize(this.lastWidth, this.lastHeight, false);

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(60, this.lastWidth / this.lastHeight, 0.1, 200);
    this.camera.position.z = 30;

    const count = window.innerWidth < 768 ? 360 : 680;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(positions, 3));

    const mat = new T.PointsMaterial({
      color: 0xc9933a,
      size: 0.22,
      transparent: true,
      opacity: 0.35,
      sizeAttenuation: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });

    this.particles = new T.Points(geo, mat);
    this.scene.add(this.particles);

    // Pulmão (favicon.svg, mesma arte usada como ícone do site) estático no plano de fundo
    const img = new Image();
    img.onload = () => {
      if (this.destroyed || !this.scene) return;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 512, 512);
      const tex = new T.CanvasTexture(c);
      const plane = new T.Mesh(
        new T.PlaneGeometry(26, 26 * (303.75 / 358.5)),
        new T.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.1,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      plane.position.z = -8;
      this.scene.add(plane);
      if (this.reducedMotion) this.renderFrame();
    };
    img.src = 'icons/favicon.svg';

    const ringMat = new T.LineBasicMaterial({
      color: 0xc16738,
      transparent: true,
      opacity: 0.07,
      blending: T.AdditiveBlending,
    });
    for (let r = 0; r < 3; r++) {
      const pts: Three.Vector3[] = [];
      const segs = 96;
      const radius = 18 + r * 9;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        pts.push(new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius * 0.28, (r - 1) * 6));
      }
      this.scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), ringMat));
    }

    if (this.reducedMotion) {
      this.renderFrame();
    } else {
      this.syncLoop();
    }
  }

  private start(): void {
    if (this.running || this.reducedMotion || !this.renderer) return;
    this.running = true;
    const loop = (): void => {
      if (!this.running) return;
      this.renderFrame();
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  private stop(): void {
    this.running = false;
    cancelAnimationFrame(this.animId);
    this.animId = 0;
  }

  /** Loop ativo apenas com canvas criado, aba visível e Hero na viewport. */
  private syncLoop(): void {
    if (!this.renderer || this.reducedMotion) return;
    if (this.inView && !document.hidden) this.start();
    else this.stop();
  }

  private renderFrame(): void {
    if (!this.renderer || !this.scene || !this.camera) return;

    const t = performance.now() * 0.0004;
    if (this.particles) {
      this.particles.rotation.y = t * 0.08 + this.mouse.x * 0.12;
      this.particles.rotation.x = t * 0.04 + this.mouse.y * 0.06;
    }
    // pulmão fica estático (sem rotação/pulso): só as partículas se movem
    this.renderer.render(this.scene, this.camera);
  }

  private onMouseMove(e: MouseEvent): void {
    this.mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    this.mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }

  private onResize(): void {
    if (!this.renderer || !this.camera) return;
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Em mobile a barra de endereço muda só a altura (<15%); ignora para não redimensionar o WebGL.
    if (
      width < MOBILE_MAX_WIDTH &&
      width === this.lastWidth &&
      this.lastHeight > 0 &&
      Math.abs(height - this.lastHeight) < this.lastHeight * RESIZE_HEIGHT_TOLERANCE
    ) {
      return;
    }

    this.lastWidth = width;
    this.lastHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.reducedMotion || !this.running) this.renderFrame();
  }

  /** Pausa o loop quando a aba fica em segundo plano (economiza CPU/GPU e bateria). */
  private onVisibilityChange(): void {
    this.syncLoop();
  }

  private dispose(): void {
    this.destroyed = true;
    this.stop();
    if (this.idleId !== undefined && typeof cancelIdleCallback === 'function') {
      cancelIdleCallback(this.idleId);
    }
    if (this.idleTimeout !== undefined) clearTimeout(this.idleTimeout);
    this.heroObserver?.disconnect();
    this.heroObserver = undefined;

    const T = this.THREE;
    if (!T) return;
    this.scene?.traverse((obj) => {
      if (obj instanceof T.Points || obj instanceof T.Line || obj instanceof T.Mesh) {
        obj.geometry.dispose();
        const material = obj.material as Three.Material & { map?: { dispose(): void } | null };
        material.map?.dispose();
        material.dispose();
      }
    });
    this.renderer?.dispose();
  }
}
