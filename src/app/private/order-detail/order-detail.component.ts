import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ProviderService } from '../../services/provider.service';
import { Router } from '@angular/router';
import { WebSocketsService } from '../../services/web-sockets.service';
import { LocalstorageService } from '../../services/localstorage.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [MatDialogModule, CurrencyPipe],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss'
})
export class OrderDetailComponent {
  public _data = inject(MAT_DIALOG_DATA);
  private _provider: ProviderService = inject(ProviderService);
  public _router: Router = inject(Router);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _localStorage: LocalstorageService = inject(LocalstorageService);
  private _snackBar: MatSnackBar = inject(MatSnackBar);
  private dialogRef: MatDialogRef<OrderDetailComponent> = inject(MatDialogRef<OrderDetailComponent>);
  
  orderDetails: any = [];

  async ngOnInit() {
    console.log("Modal abierto con datos:", this._data); 

    try {
      this.orderDetails = await this._provider.request(
        'GET',
        `order/viewOrder/${this._data.idorder}`
      );

      console.log("Detalles obtenidos del servidor:", this.orderDetails);
    } catch (error) {
      console.error("Error obteniendo detalles:", error);
      this.orderDetails = [];
    }
  }

  async updateStatus() {
    try {
      // ✅ CORRECCIÓN: Enviar status como NUMBER, no string
      await this._provider.request('PUT', 'order/updateStatus', { 
        "status": 2,  // Ya es número, no "2"
        "idorder": this._data.idorder, 
        "users_idusers": this._localStorage.getItem('user').idusers 
      });

      this._snackBar.open("Pedido actualizado a orden lista", "", { duration: 3000, verticalPosition: 'top' });

      // Preparar datos para el Socket con validación de mes
      let mesSocket = 0;
      if (this.orderDetails && this.orderDetails.length > 0 && this.orderDetails[0].mes) {
        mesSocket = parseInt(this.orderDetails[0].mes); // Asegurar que sea número
      } else {
        mesSocket = new Date().getMonth() + 1;
      }

      let nStatus: object = {
        "idorder": this._data.idorder,
        "client": this._data.client,
        "total": parseFloat(this._data.total), // Asegurar número
        "mes": mesSocket,
        "comments": this._data.comments,
        "status": 2, // Número
        "users_idusers": this._localStorage.getItem('user').idusers
      };
      
      console.log("Enviando al socket:", nStatus); 
      await this._wsService.request('comandas', nStatus);
      
      // Cerrar el diálogo después de completar
      this.dialogRef.close(true);

    } catch (error) {
      console.error("Error al completar la orden:", error);
      this._snackBar.open("Error al actualizar la orden", "Cerrar", { duration: 3000 });
    }
  }
}