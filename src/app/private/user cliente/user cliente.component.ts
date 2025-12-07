import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProviderService } from '../../services/provider.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { WebSocketsService } from '../../services/web-sockets.service';

@Component({
  selector: 'app-user-cliente',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './user cliente.component.html',
  styleUrl: './user cliente.component.scss',
})
export class UserClienteComponent {
  private _formbuilder: FormBuilder = inject(FormBuilder);
  private _provider: ProviderService = inject(ProviderService);
  private _snackBar: MatSnackBar = inject(MatSnackBar);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _router: Router = inject(Router);
  private _activedRouter: ActivatedRoute = inject(ActivatedRoute);

  id: string = '';

  roles = [
    { name: 'admin', value: 1 },
    { name: 'cajero', value: 2 },
    { name: 'cocinero', value: 3 },
  ];

  formulario = this._formbuilder.group({
    idusers: [null],
    name: [null, [Validators.required]],
    password: [null, [Validators.required]],
    phone: [null],
    rol: [null, Validators.required],
  });

  async ngOnInit() {
    if (this._router.url.includes('edit')) {
      this.formulario.get('password')?.clearValidators();
      this.formulario.get('password')?.updateValueAndValidity();

      this._activedRouter.params.subscribe(async (params: Params) => {
        this.id = params['id'];
        const dynamicURI = `user/getById/${this.id}`;

        try {
          const user: any = await this._provider.request('GET', dynamicURI);

          const userData = user;

          if (userData && userData.idusers) {
            const formValuesToPatch = {
              idusers: userData.idusers,
              name: userData.name,
              phone: userData.phone,
              rol: userData.rol,
            };
            this.formulario.patchValue(formValuesToPatch);
            
            this.formulario.get('password')?.setValue(null);

          } else {
            console.warn('La respuesta del usuario está vacía o mal formada.');
          }
        } catch (error) {
          console.error('Error al obtener usuario:', error);
          this._snackBar.open(
            'Error al obtener usuario, revisa la consola',
            '',
            { duration: 5000, verticalPosition: 'top' }
          );
        }
      });
    }
  }

async save() {    
    const isEditMode = this._router.url.includes('edit');

    if (isEditMode) {
        const nameControl = this.formulario.get('name');
        const rolControl = this.formulario.get('rol');
        
        if (nameControl?.invalid || rolControl?.invalid) {
            this._snackBar.open('Los campos Nombre y Rol son requeridos', '', {
                duration: 3000,
                verticalPosition: 'top',
            });
            nameControl?.markAsTouched();
            rolControl?.markAsTouched();
            return;
        }
    } else if (!this.formulario.valid) {
        this._snackBar.open('Formulario inválido', '', {
            duration: 3000,
            verticalPosition: 'top',
        });
        document
            .querySelectorAll('.ng-invalid, .mat-mdc-radio-group.unselect')
            .forEach((el) => el.classList.add('invalid'));
        return;
    }


    if (!this._wsService.socketStatus) {
      this._snackBar.open('No hay conexión con el servidor', '', {
        duration: 3000,
        verticalPosition: 'top',
      });
      return;
    }

    try {
      let data;
      if (isEditMode) {
        const updateURI = `user/update/${this.id}`; 
        
        const formValue: any = { ...this.formulario.value };
                delete formValue.idusers;
                if (!formValue.password || String(formValue.password).length === 0) {
            delete formValue.password;
        }

        console.log('Payload para actualización:', formValue);
        console.log('URI de actualización:', updateURI);
        console.log('ID de usuario:', this.id);
        data = await this._provider.request(
          'PUT',
          updateURI,
          formValue
        );
        console.log('✅ Respuesta EXITOSA del Backend:', data);

        if (data) {
          await this._wsService.request('usuarios', data);
          this._snackBar.open('Usuario Actualizado', '', {
            duration: 3000,
            verticalPosition: 'top',
          });
        }
      } else {
        data = await this._provider.request(
          'POST',
          'auth/signup',
          this.formulario.value
        );
        if (data) {
          await this._wsService.request('usuarios', data);
          this._snackBar.open('Usuario Creado', '', {
            duration: 3000,
            verticalPosition: 'top',
          });
        }
      }
      
      this._router.navigate(['/private/orders-view-cliente', this.id]);
      this.formulario.reset();
      
    } catch (error) {
      console.error('Error al guardar usuario:', error); 
      this._snackBar.open('Error al guardar usuario', '', {
        duration: 3000,
        verticalPosition: 'top',
      });
    }
  }
}