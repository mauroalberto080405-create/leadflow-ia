import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ESTADOS,
  ETIQUETA_ESTADO,
  ETIQUETA_ORIGEN,
  FILTROS_VACIOS,
  Filtros,
  LeadsService,
} from './leads.service';

const POR_PAGINA = 10;

@Component({
  selector: 'app-leads-lista',
  imports: [RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './leads-lista.html',
  styleUrl: './leads-lista.css',
})
export class LeadsLista {
  private readonly servicio = inject(LeadsService);

  protected readonly estados = ESTADOS;
  protected readonly etiquetaEstado = ETIQUETA_ESTADO;
  protected readonly etiquetaOrigen = ETIQUETA_ORIGEN;

  protected readonly filtros = signal<Filtros>({ ...FILTROS_VACIOS });
  protected readonly pagina = signal(1);
  private temporizador?: ReturnType<typeof setTimeout>;

  /** resource(): vuelve a consultar Supabase cada vez que cambian los filtros o la página. */
  protected readonly datos = resource({
    params: () => ({ filtros: this.filtros(), pagina: this.pagina() }),
    loader: ({ params }) => this.servicio.listar(params.filtros, params.pagina, POR_PAGINA),
  });

  protected readonly leads = computed(() => this.datos.value()?.leads ?? []);
  protected readonly total = computed(() => this.datos.value()?.total ?? 0);
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.total() / POR_PAGINA)),
  );
  protected readonly rango = computed(() => {
    const inicio = (this.pagina() - 1) * POR_PAGINA + 1;
    return {
      inicio: this.total() ? inicio : 0,
      fin: Math.min(inicio + POR_PAGINA - 1, this.total()),
    };
  });
  protected readonly hayFiltros = computed(() =>
    Object.entries(this.filtros()).some(([, v]) => v !== ''),
  );

  protected cambiar<K extends keyof Filtros>(campo: K, valor: Filtros[K]) {
    this.filtros.update((f) => ({ ...f, [campo]: valor }));
    this.pagina.set(1);
  }

  /** La búsqueda espera 300 ms sin teclear antes de consultar (evita una petición por letra). */
  protected buscar(texto: string) {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.cambiar('busqueda', texto), 300);
  }

  protected limpiar() {
    this.filtros.set({ ...FILTROS_VACIOS });
    this.pagina.set(1);
  }

  protected irA(p: number) {
    this.pagina.set(Math.min(Math.max(1, p), this.totalPaginas()));
  }
}
