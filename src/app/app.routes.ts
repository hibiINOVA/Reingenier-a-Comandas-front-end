import { Routes } from '@angular/router';
import { PrivateComponent } from './private/private.component';
import { ChefOrderViewComponent } from './private/chef-order-view/chef-order-view.component';
import { MenuComponent } from './private/menu/menu.component';
import { PublicComponent } from './public/public.component';
import { Component } from '@angular/core';
import { SignInComponent } from './public/auth/sign-in/sign-in.component';
import { OrderViewComponent } from './private/order-view/order-view.component';
import { OrdersViewComponent } from './private/orders-view/orders-view.component';
import { DashAdminComponent } from './private/dash-admin/dash-admin.component';
import { UserViewComponent } from './private/user-view/user-view.component';
import { UserComponent } from './private/user/user.component';
import { SignUpComponent } from './public/auth/sign-up/sign-up.component';
import { OrdersViewClienteComponent } from './private/orders-view-cliente/orders-view-cliente.component';
import { UserClienteComponent } from './private/user cliente/user cliente.component';
import { FavoritosComponent } from './private/Favoritos/Favoritos.component';
export const routes: Routes = [
  {
    path: 'auth/sign-in',
    component: SignInComponent,
  },
  {
    path: '',
    redirectTo: 'auth/sign-in',
    pathMatch: 'prefix',
  },
  {
    path: 'auth/sign-up',
    component: SignUpComponent,
  },
  {
    path: 'private',
    component: PrivateComponent,
    children: [
      {
        path: 'chef-order-view',
        component: ChefOrderViewComponent,
      },
      {
        path: 'menu',
        component: MenuComponent,
      },
      {
        path: 'menu/:idCliente',
        component: MenuComponent,
      },
      {
        path: 'favoritos/:idCliente',
        component: FavoritosComponent,
      },
      {
        path: 'order-view',
        component: OrderViewComponent,
      },
      {
        path: 'orders-view',
        component: OrdersViewComponent,
      },
      {
        path: 'order-view-cliente/:idCliente',
        component: OrderViewComponent,
      },
      {
        path: 'orders-view-cliente/:idCliente',
        component: OrdersViewClienteComponent,
      },
      {
        path: 'dash-admin',
        component: DashAdminComponent,
      },
      {
        path: 'user-view',
        component: UserViewComponent,
      },
      {
        path: 'user-create',
        component: UserComponent,
      },
      {
        path: 'user-edit/:id',
        component: UserComponent,
      },
      {
        path: 'user-cliente-edit/:id',
        component: UserClienteComponent,
      },
    ],
  },
];
