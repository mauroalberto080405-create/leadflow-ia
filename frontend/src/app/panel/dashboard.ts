import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  resource,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { LeadsService } from './leads.service';
import { calcularMetricas } from './metricas';

// Registro explícito: solo se empaqueta lo que se usa de Chart.js (tree-shaking).
Chart.register(
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly servicio = inject(LeadsService);

  protected readonly nombre = computed(() => {
    const u = this.auth.usuario();
    const nombre = (u?.user_metadata?.['nombre'] ??
      u?.user_metadata?.['full_name'] ??
      '') as string;
    return nombre.split(' ')[0] || u?.email?.split('@')[0] || 'equipo';
  });

  protected readonly datos = resource({ loader: () => this.servicio.paraDashboard() });
  protected readonly m = computed(() => calcularMetricas(this.datos.value() ?? []));

  private readonly lienzoDias = viewChild<ElementRef<HTMLCanvasElement>>('dias');
  private readonly lienzoTemp = viewChild<ElementRef<HTMLCanvasElement>>('temperatura');
  private readonly lienzoOrigen = viewChild<ElementRef<HTMLCanvasElement>>('origen');
  private graficos: Chart[] = [];

  constructor() {
    // Redibuja cuando llegan los datos o cambia el tema (los colores salen de las variables CSS).
    effect(() => {
      const m = this.m();
      this.theme.tema();
      const [d, t, o] = [this.lienzoDias(), this.lienzoTemp(), this.lienzoOrigen()];
      if (!d || !t || !o) return;
      queueMicrotask(() => this.dibujar(m, d.nativeElement, t.nativeElement, o.nativeElement));
    });
  }

  private dibujar(
    m: ReturnType<typeof calcularMetricas>,
    lienzoDias: HTMLCanvasElement,
    lienzoTemp: HTMLCanvasElement,
    lienzoOrigen: HTMLCanvasElement,
  ) {
    this.destruir();
    const css = getComputedStyle(document.documentElement);
    const color = (v: string) => css.getPropertyValue(v).trim();
    const texto = color('--muted');
    const rejilla = color('--border');
    Chart.defaults.font.family = 'Inter, Segoe UI, sans-serif';
    Chart.defaults.color = texto;

    const fmtDia = (iso: string) => {
      const [, mes, dia] = iso.split('-');
      return `${dia}/${mes}`;
    };

    this.graficos.push(
      new Chart(lienzoDias, {
        type: 'bar',
        data: {
          labels: m.porDia.map((x) => fmtDia(x.dia)),
          datasets: [
            {
              label: 'Leads',
              data: m.porDia.map((x) => x.cantidad),
              backgroundColor: color('--accent'),
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: rejilla } },
          },
        },
      }),
      new Chart(lienzoTemp, {
        type: 'doughnut',
        data: {
          labels: ['Caliente', 'Tibio', 'Frío'],
          datasets: [
            {
              data: [m.porTemperatura.caliente, m.porTemperatura.tibio, m.porTemperatura.frio],
              backgroundColor: ['#e5533d', color('--dorado'), '#3b82c4'],
              borderColor: color('--surface'),
              borderWidth: 3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: { legend: { position: 'bottom' } },
        },
      }),
      new Chart(lienzoOrigen, {
        type: 'bar',
        data: {
          labels: ['Landing', 'Meta Ads', 'WhatsApp'],
          datasets: [
            {
              label: 'Leads',
              data: [m.porOrigen.landing, m.porOrigen.meta_ads, m.porOrigen.whatsapp],
              backgroundColor: [color('--verde-600'), '#1877f2', '#25d366'],
              borderRadius: 6,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: rejilla } },
            y: { grid: { display: false } },
          },
        },
      }),
    );
  }

  private destruir() {
    this.graficos.forEach((g) => g.destroy());
    this.graficos = [];
  }

  ngOnDestroy() {
    this.destruir();
  }
}
