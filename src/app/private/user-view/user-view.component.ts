import { Component, inject, ViewChild, AfterViewInit } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ProviderService } from '../../services/provider.service';

@Component({
  selector: 'app-user-view',
  standalone: true,
  imports: [
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    RouterLink,
    MatIcon
  ],
  templateUrl: './user-view.component.html',
  styleUrl: './user-view.component.scss'
})
export class UserViewComponent implements AfterViewInit {

  displayedColumns: string[] = ['name', 'phone', 'rol', 'actions'];
  dataSource!: MatTableDataSource<any>;

  private _provider = inject(ProviderService);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  roles = [
    { name: 'admin', value: 1 },
    { name: 'cajero', value: 2 },
    { name: 'cocinero', value: 3 },
  ];

  async ngAfterViewInit() {
    const users: any[] = await this._provider.request('GET', 'user/getAll');
    const filteredUsers = users.filter(user => user.rol !== 4);

    this.dataSource = new MatTableDataSource(filteredUsers);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  async deleteUser(id: number) {
      if (!confirm("¿Seguro que quieres eliminar este usuario?")) return;

      try {
          console.log("Intentando eliminar usuario con ID:", id);

          const response = await this._provider.request(
              "DELETE",
              "user/delete",
              { id } // ahora sí llegará al backend
          );

          console.log("Respuesta del servidor:", response);

          alert(response); // o cualquier manejo que quieras
          location.reload();
      } catch (err) {
          console.error("Fallo en la petición DELETE:", err);
          alert("Ocurrió un error al eliminar el usuario. Revisa la consola.");
      }
  }

  editUser(id: number) {
    window.location.href = `/private/user-edit/${id}`;
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;

    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  mapRol(id: number) {
    return this.roles.find((r) => r.value === id)?.name ?? 'Desconocido';
  }
}
