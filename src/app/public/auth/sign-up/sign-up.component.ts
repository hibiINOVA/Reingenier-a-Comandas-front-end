import { Component, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ProviderService } from '../../../services/provider.service';
import { LocalstorageService } from '../../../services/localstorage.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sign-up',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.scss'
})
export class SignUpComponent {
  private _router: Router = inject(Router);
  private provider = inject(ProviderService);
  private snack = inject(MatSnackBar);
  private local = inject(LocalstorageService);

  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(4)]],
    phone: ['', [Validators.required, Validators.minLength(10)]],
    rol: 4
  });

  loading = false;

  async registrar() {
    if (this.form.invalid) {
      this.snack.open('Faltan datos... no me mientas 😒', 'OK', { duration: 3000 });
      return;
    }

    this.loading = true;

    try {
      const res = await this.provider.request('POST', 'auth/signup', this.form.value);

      this.snack.open('Registro exitoso 🎉', 'OK', { duration: 3000 });

      // si tu backend regresa ID dentro de msg, lo guardas
      this.local.setItem('user_temp', res);

      this._router.navigate(['auth/sign-in']);
      this.form.reset();
    } catch (err) {
      console.error(err);
    }

    this.loading = false;
  }
}
