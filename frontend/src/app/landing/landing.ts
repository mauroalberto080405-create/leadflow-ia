import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import {
  LeadService,
  NuevoLead,
  Presupuesto,
  demoConectada,
  normalizarTelefono,
  origenDesdeUtm,
} from '../core/lead.service';
import { ThemeService } from '../core/theme.service';
import { Reveal } from '../shared/reveal';
import { Turnstile } from '../shared/turnstile/turnstile';
import { BENEFICIOS, HERO, LOTES, PREGUNTAS, PRESUPUESTOS, unsplash } from './contenido';
import { DemoResultado } from './demo-resultado';

function telefonoPeruano(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) return null; // de "obligatorio" se encarga Validators.required
  return normalizarTelefono(control.value) ? null : { telefono: true };
}

@Component({
  selector: 'app-landing',
  imports: [ReactiveFormsModule, RouterLink, Reveal, Turnstile, DemoResultado],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Landing {
  private readonly fb = inject(FormBuilder);
  private readonly leads = inject(LeadService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  protected readonly theme = inject(ThemeService);

  protected readonly hero = HERO;
  protected readonly beneficios = BENEFICIOS;
  protected readonly lotes = LOTES;
  protected readonly preguntas = PREGUNTAS;
  protected readonly presupuestos = PRESUPUESTOS;
  protected readonly creditos = [HERO, ...LOTES];
  protected readonly unsplash = unsplash;
  protected readonly siteKey = environment.turnstileSiteKey;
  protected readonly anio = new Date().getFullYear();

  protected readonly menuAbierto = signal(false);
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);
  protected readonly tokenCaptcha = signal<string | null>(null);
  protected readonly captchaPendiente = signal(false);
  /** false en la demo pública: n8n no está conectado y el envío se simula en el navegador. */
  protected readonly conectada = demoConectada();
  protected readonly leadSimulado = signal<NuevoLead | null>(null);

  private readonly captcha = viewChild(Turnstile);

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    telefono: ['', [Validators.required, telefonoPeruano]],
    presupuesto: ['' as Presupuesto | '', Validators.required],
    mensaje: ['', Validators.maxLength(1000)],
    sitioWeb: [''], // honeypot: invisible para personas; si viene lleno, es un bot
  });

  /** Rellena el formulario con un caso caliente, para probar la demo en un clic. */
  protected usarEjemplo(): void {
    this.form.patchValue({
      nombre: 'Lucía Ramos',
      email: 'lucia@ejemplo.com',
      telefono: '987 654 321',
      presupuesto: '>100k',
      mensaje:
        'Quiero visitar el Lote Mirador este sábado y conocer las opciones de financiamiento.',
    });
  }

  /** Lleva al formulario con el lote ya escrito, sin pisar lo que la persona haya redactado. */
  protected preguntarPor(lote: string): void {
    const mensaje = this.form.controls.mensaje;
    if (!mensaje.dirty) mensaje.setValue(`Me interesa el ${lote} y quisiera más información.`);
    this.leadSimulado.set(null);
  }

  protected onToken(token: string | null): void {
    this.tokenCaptcha.set(token);
    if (token) this.captchaPendiente.set(false);
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected async enviar(): Promise<void> {
    this.errorEnvio.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const token = this.tokenCaptcha();
    if (this.conectada && !token) {
      this.captchaPendiente.set(true);
      return;
    }

    const v = this.form.getRawValue();
    if (v.sitioWeb) {
      // Bot detectado: fingimos éxito sin enviar nada.
      await this.router.navigate(['/gracias']);
      return;
    }

    const lead: NuevoLead = {
      nombre: v.nombre.trim(),
      email: v.email.trim().toLowerCase(),
      telefono: normalizarTelefono(v.telefono)!,
      presupuesto: v.presupuesto as Presupuesto,
      mensaje: v.mensaje.trim(),
      origen: origenDesdeUtm(this.ruta.snapshot.queryParamMap.get('utm_source')),
      turnstileToken: token ?? '',
    };
    if (!this.conectada) {
      this.leadSimulado.set(lead);
      return;
    }

    this.enviando.set(true);
    try {
      await this.leads.enviar(lead);
      await this.router.navigate(['/gracias'], {
        state: { nombre: v.nombre.trim().split(' ')[0] },
      });
    } catch {
      this.errorEnvio.set(
        'No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo en unos segundos.',
      );
      this.captcha()?.reiniciar(); // el token ya se usó: hace falta uno nuevo
    } finally {
      this.enviando.set(false);
    }
  }
}
