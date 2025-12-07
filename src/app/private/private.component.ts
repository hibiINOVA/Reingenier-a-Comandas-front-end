
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatSidenavModule} from '@angular/material/sidenav';
import { MenuComponent } from './menu/menu.component';
import {MatFormFieldModule } from '@angular/material/form-field';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { LocalstorageService } from '../services/localstorage.service';

@Component({
  selector: 'app-private',
  standalone: true,
  imports: [MatSidenavModule, MatIconModule, MenuComponent, MatFormFieldModule,RouterOutlet,RouterLink],
  templateUrl: './private.component.html',
  styleUrl: './private.component.scss'
})
export class PrivateComponent {
  private _localstorage: LocalstorageService = inject(LocalstorageService);
  private _router: Router = inject(Router);
  user: string = '';
  userId: string = '';
  rol: number = 0;

  ngOnInit(){

    this.user = this._localstorage.getItem('user').name;
    this.userId = this._localstorage.getItem('user').idusers;
    console.log('Valor del USERID:', this.userId);
    this.rol = this._localstorage.getItem('user').rol;
      console.log('Valor del ROL:', this.rol);
        console.log('Tipo de dato:', typeof this.rol);
  }
  logOut(){

    this._localstorage.clear();

    this._router.navigate(['/auth/sign-in'])
  }
}
