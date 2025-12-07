import { Component, inject } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ProviderService } from '../../services/provider.service';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { DialogComponent } from '../dialog/dialog.component';
import { OrderDetailComponent } from '../order-detail/order-detail.component';
import { DialogCompleteComponent } from '../dialog-complete/dialog-complete.component';
import { DialogCancelComponent } from '../dialog-cancel/dialog-cancel.component';
import { WebSocketsService } from '../../services/web-sockets.service';
import { ActivatedRoute, Params, Router } from '@angular/router';

@Component({
  selector: 'app-orders-view-cliente',
  standalone: true,
  imports: [MatTabsModule, MatDialogModule, MatTableModule],
  templateUrl: './orders-view-cliente.component.html',
  styleUrl: './orders-view-cliente.component.scss'
})
export class OrdersViewClienteComponent {

  private _provider: ProviderService = inject(ProviderService);
  private dialog: MatDialog = inject(MatDialog);
  private _wsService: WebSocketsService = inject(WebSocketsService);
  private _router: Router = inject(Router);
  private _activedRouter: ActivatedRoute = inject(ActivatedRoute);


  order: any[] = [];
  id: string = '';
  userData: any = null;


  status = [
    { name: "Activas", value: 0 },
    { name: "En proceso", value: 1 },
    { name: "Ordenes Listas", value: 2 },
    { name: "Completadas", value: 3 },
    { name: "Canceladas", value: 4 }
  ];

  displayedColumns = ['client', 'total', 'comments', 'function'];

async ngOnInit() {

  // 1. Primero obtenemos el ID del cliente desde la ruta
  this._activedRouter.params.subscribe(async (params: Params) => {
    this.id = params['idCliente'];

    console.log("ID recibido desde la ruta:", this.id);

    if (!this.id) {
      console.error("No se recibió un ID válido en la ruta.");
      return;
    }

    const dynamicURI = `user/getById/${this.id}`;

    try {
      this.userData = await this._provider.request('GET', dynamicURI);
      console.log("Usuario cargado:", this.userData);

      // Una vez que YA tienes el usuario, entonces filtras las órdenes
      this.filterOrders();

    } catch (error) {
      console.error("Error al obtener usuario:", error);
    }
  });

  // 2. Cargar órdenes del backend
  try {
    const response = await this._provider.request<any[]>('GET', 'order/viewOrders');
    this.order = Array.isArray(response) ? response : [];
    console.log("Órdenes cargadas correctamente:", this.order);

    // Si el usuario ya estaba cargado, filtramos
    if (this.userData) this.filterOrders();

  } catch (error) {
    console.error("Error al cargar órdenes:", error);
    this.order = [];
  }

  this.listenSocket();
}




  filterByStatus(status: number) {
    if (!this.order) return [];
    return this.order.filter((eachOrder: any) => eachOrder.status == status);
  }

  openOrderDetailDialog(idorder: string) {
    this.dialog.open(OrderDetailComponent, { data: idorder });
  }

  openConfirmDialog(data: string) {
    this.dialog.open(DialogCompleteComponent, { data: data });
    console.log(data);
  }

  openCancelDialog(data: any) {
    this.dialog.open(DialogCancelComponent, { data: data });
  }

  listenSocket() {
    this._wsService.listen('comanda').subscribe((data) => {
      console.log("Nueva orden recibida por socket:", data);

      const ordenesPrevias = this.order.filter((item) => item.idorder != data.idorder);
      
      this.order = [data, ...ordenesPrevias];
    });
  }

  filterOrders() {
    if (!this.userData || !this.order) return;

    const username = this.userData.name;

    this.order = this.order.filter(o => o.client === username);

    console.log("Órdenes filtradas por cliente:", username, this.order);
  }
}