import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ProviderService } from '../../services/provider.service';
import { WebSocketsService } from '../../services/web-sockets.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LocalstorageService } from '../../services/localstorage.service';

@Component({
  selector: 'app-dialog-complete',
  standalone: true,
  imports: [MatDialogModule],
  templateUrl: './dialog-complete.component.html',
  styleUrl: './dialog-complete.component.scss'
})
export class DialogCompleteComponent {
  private dialog: MatDialog = inject(MatDialog);
  private dialogRef: MatDialogRef<DialogCompleteComponent> = inject(MatDialogRef<DialogCompleteComponent>);
  private _data = inject(MAT_DIALOG_DATA);
  private _provider: ProviderService = inject(ProviderService);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _snackBar: MatSnackBar = inject(MatSnackBar);
  private _localStorage: LocalstorageService = inject(LocalstorageService);

  ngOnInit() {
    console.log(this._data);
  }

  async updateStatus() {
    if (!this._wsService.socketStatus) {
      this._snackBar.open("No hay conexión con el servidor", "", { duration: 3000, verticalPosition: 'top' });
      return;
    }

    try {
      // ✅ CORRECCIÓN: Actualizar primero
      await this._provider.request('PUT', 'order/updateStatus', {
        status: 3,  // ← NÚMERO
        idorder: this._data.idorder,
        users_idusers: this._localStorage.getItem('user').idusers
      });

      this._snackBar.open("Pedido actualizado a completada", "", { duration: 3000, verticalPosition: 'top' });

      // ✅ Enviar por WebSocket
      let nStatus: object = {
        idorder: this._data.idorder,
        client: this._data.client,
        total: parseFloat(this._data.total || 0),
        mes: this._data.mes || new Date().getMonth() + 1,
        comments: this._data.comments,
        status: 3,
        users_idusers: this._localStorage.getItem('user').idusers
      };

      await this._wsService.request('comandas', nStatus);

      // ✅ Enviar datos de venta para gráficas
      let sale: object = {
        mes: this._data.mes || new Date().getMonth() + 1,
        total: parseFloat(this._data.total || 0)
      };

      await this._wsService.request('graficas', sale);

      // ✅ Cerrar el diálogo
      this.dialogRef.close(true);

    } catch (error) {
      console.error('Error al completar la orden:', error);
      this._snackBar.open("Error al completar la orden", "Cerrar", { duration: 3000 });
    }
  }

  cancel() {
    this.dialogRef.close(false);
  }
}