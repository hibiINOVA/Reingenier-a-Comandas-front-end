import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { OrderDetailComponent } from '../order-detail/order-detail.component';
import { ProviderService } from '../../services/provider.service';
import { WebSocketsService } from '../../services/web-sockets.service';
import { LocalstorageService } from '../../services/localstorage.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [MatDialogModule],
  templateUrl: './dialog.component.html',
  styleUrl: './dialog.component.scss'
})
export class DialogComponent {
  private dialog: MatDialog = inject(MatDialog);
  private dialogRef: MatDialogRef<DialogComponent> = inject(MatDialogRef<DialogComponent>);
  private _data = inject(MAT_DIALOG_DATA);
  private _provider: ProviderService = inject(ProviderService);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _localStorage: LocalstorageService = inject(LocalstorageService);
  private _snackBar: MatSnackBar = inject(MatSnackBar);

  async openOrderDetails() {
    try {
      
      const payload = {
        status: 1,  // ← NÚMERO LITERAL
        idorder: this._data.idorder,
        users_idusers: this._localStorage.getItem('user').idusers
      };
      
      console.log('=== PAYLOAD ANTES DE ENVIAR ===');
      console.log('Payload:', payload);
      console.log('Type of status:', typeof payload.status);
      console.log('JSON stringified:', JSON.stringify(payload));
      console.log('===============================');
      
      // ✅ CORRECCIÓN: Primero actualizar el status
      await this._provider.request('PUT', 'order/updateStatus', payload);

      this._snackBar.open("Pedido actualizado a en proceso", "", { duration: 3000, verticalPosition: 'top' });

      // ✅ Enviar por WebSocket
      let nStatus: object = {
        idorder: this._data.idorder,
        client: this._data.client,
        total: parseFloat(this._data.total || 0),
        mes: this._data.mes || new Date().getMonth() + 1,
        comments: this._data.comments,
        status: 1,
        users_idusers: this._localStorage.getItem('user').idusers
      };
      
      await this._wsService.request('comandas', nStatus);

      // ✅ Cerrar este diálogo primero
      this.dialogRef.close(true);

      // ✅ Luego abrir el modal de detalles
      setTimeout(() => {
        this.dialog.open(OrderDetailComponent, { data: this._data });
      }, 100);

    } catch (error) {
      console.error('Error al tomar la orden:', error);
      this._snackBar.open("Error al actualizar la orden", "Cerrar", { duration: 3000 });
    }
  }

  cancel() {
    this.dialogRef.close(false);
  }
}