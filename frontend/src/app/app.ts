import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  // Se inyecta aquí para aplicar el tema (claro/oscuro) desde el arranque, en cualquier ruta.
  protected readonly theme = inject(ThemeService);
}
