import { Component, TemplateRef, ViewChild, inject } from '@angular/core';
import { MatTable, MatTableModule } from '@angular/material/table';
import {
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose,
  MatDialogModule,
} from '@angular/material/dialog';
import { ProviderService } from '../../services/provider.service';
import { DialogComponent } from '../dialog/dialog.component';
import { WebSocketsService } from '../../services/web-sockets.service';
import { MatDrawer } from '@angular/material/sidenav';
import { LocalstorageService } from '../../services/localstorage.service';
import { OrderDetailComponent } from '../order-detail/order-detail.component';

@Component({
  selector: 'app-chef-order-view',
  standalone: true,
  imports: [MatTableModule, MatDialogModule],
  templateUrl: './chef-order-view.component.html',
  styleUrl: './chef-order-view.component.scss'
})
export class ChefOrderViewComponent {
  private _provider: ProviderService = inject(ProviderService);
  private dialog: MatDialog = inject(MatDialog);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _localStorage: LocalstorageService = inject(LocalstorageService);
  
  @ViewChild('chefTable') chefTable!: MatTable<any>;
  displayedColumns: string[] = ['client', 'comments', 'function'];
  
  order: any[] = [];
  eachOrderDetails = [];
  orderExist: any[] = [];

  async ngOnInit() {
    this.listenSocket();
    
    // 1. Cargar todas las órdenes pendientes para la tabla
    try {
      const response = await this._provider.request<any[]>('GET', 'order/viewOrders');
      this.order = Array.isArray(response) ? response : [];
    } catch (error) {
      this.order = [];
    }
    
    // 2. Verificar si el chef ya estaba trabajando en una orden (Persistencia)
    try {
      const userId = this._localStorage.getItem('user')?.idusers;
      
      if (userId) {
        this.orderExist = await this._provider.request('GET', 'order/lastOrder', { "iduser": userId });
        
        // VALIDACIÓN CLAVE: Solo abrir modal si realmente hay datos válidos en la posición 0
        if (this.orderExist && this.orderExist.length > 0 && this.orderExist[0]?.idorder) {
          this._localStorage.setItem('lastOrder', this.orderExist[0]);
          console.log("Restaurando orden pendiente del chef:", this.orderExist[0]);
          this.dialog.open(OrderDetailComponent, { data: this.orderExist[0] });
        }
      }
    } catch (error) {
      console.log("El chef no tiene orden activa asignada actualmente.");
    }
  }

  filterByStatus() {
    if (!this.order) return [];
    // Filtramos solo las que están en status 0 (Activas/Pendientes de tomar)
    return this.order.filter((eachOrder: any) => eachOrder.status == 0);
  }

  openConfirmDialog(data: string) {
    this.dialog.open(DialogComponent, { data: data });
  }

  listenSocket() {
    this._wsService.listen('comanda').subscribe((data) => {
      console.log("Socket Chef:", data.idorder);

      // Actualizar tabla creando una nueva referencia del array
      const ordenesPrevias = this.order.filter((item) => item.idorder != data.idorder);
      this.order = [data, ...ordenesPrevias];
    });
  }

}