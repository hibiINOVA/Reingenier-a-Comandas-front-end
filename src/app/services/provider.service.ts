import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { LocalstorageService } from './localstorage.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class ProviderService {
  private _http: HttpClient = inject(HttpClient);
  private _localstorage: LocalstorageService = inject(LocalstorageService);
  private _snackBar: MatSnackBar = inject(MatSnackBar);
  
  // Catálogo de excepciones para mostrar mensajes amigables
  excep: any = {
    '001': 'Método de petición incorrecto',
    '002': 'Clase incorrecta',
    '003': 'Método inexistente',
    '006': 'Token no enviado (o autenticación simple fallida)',
    '007': 'Parámetros vacíos',
    '004': 'El usuario no existe',
    '005': 'Credenciales inválidas',
  };

  /**
   * Realiza una solicitud HTTP a la API.
   * @param method Método HTTP (GET, POST, PUT, DELETE).
   * @param action Ruta de la API (ej: 'auth/signin').
   * @param data Datos a enviar (en el body para POST/PUT, en params para GET).
   * @returns Una promesa que resuelve con la respuesta de la API.
   */
  async request<T>(method: string, action: string, data?: any) {
  const PROTOCOL = typeof window !== 'undefined' ? window.location.protocol : 'http:'; 
  const DOMINIO = typeof window !== 'undefined' ? window.location.hostname : 'localhost'; 
  const ACCESS = '8000';
  let url = PROTOCOL + '//' + DOMINIO + ':' + ACCESS + '/';
  const finalAction = action.startsWith('public/') ? action.replace('public/', '') : action;

  return new Promise<T>((resolve, reject) =>
    this._http
      .request<any>(method, url + finalAction, {
        body: (method === 'POST' || method === 'PUT' || method === 'DELETE') ? data : null,
        params: method === 'GET' && data ? this.params(data) : undefined,
        headers: this.headers(),
        responseType: 'json',
      })
      .subscribe({
        next: (response: any) => {
          if (!response.error) resolve(response.msg);
          else {
            this._snackBar.open(this.excep[response.error_code] || 'Error desconocido', 'CERRAR', {duration: 3000});
            reject(response.msg);
          }
        },
        error: (error) => {
          console.error('Error HTTP:', error);
          const msg = error.status === 0
            ? 'Error de conexión o problema de CORS/Servidor PHP no iniciado'
            : 'Error del Servidor: ' + error.statusText;
          this._snackBar.open(msg, 'CERRAR', {duration: 5000});
          reject(error);
        }
      })
  );
}

  /**
   * Realiza una solicitud HTTP a la API y devuelve el objeto de respuesta COMPLETO.
   * Útil para endpoints que no usan la clave 'msg' (ej: favoritos).
   * @param method Método HTTP.
   * @param action Ruta de la API.
   * @param data Datos a enviar.
   * @returns Una promesa que resuelve con el objeto de respuesta JSON completo.
   */
  async requestRaw<T>(method: string, action: string, data?: any) {
    const PROTOCOL = typeof window !== 'undefined' ? window.location.protocol : 'http:'; 
    const DOMINIO = typeof window !== 'undefined' ? window.location.hostname : 'localhost'; 
    const ACCESS = '8000';
    let url = PROTOCOL + '//' + DOMINIO + ':' + ACCESS + '/';
    const finalAction = action.startsWith('public/') ? action.replace('public/', '') : action;

    return new Promise<T>((resolve, reject) =>
      this._http
        .request<any>(method, url + finalAction, {
          body: (method === 'POST' || method === 'PUT' || method === 'DELETE') ? data : null,
          params: method === 'GET' && data ? this.params(data) : undefined,
          headers: this.headers(),
          responseType: 'json',
        })
        .subscribe({
          next: (response: any) => {
            // 🔑 CAMBIO CLAVE: Devolvemos el objeto 'response' completo.
            if (!response.error) resolve(response as T); 
            else {
              this._snackBar.open(this.excep[response.error_code] || 'Error desconocido', 'CERRAR', {duration: 3000});
              reject(response.msg);
            }
          },
          error: (error) => {
            console.error('Error HTTP:', error);
            const msg = error.status === 0
              ? 'Error de conexión o problema de CORS/Servidor PHP no iniciado'
              : 'Error del Servidor: ' + error.statusText;
            this._snackBar.open(msg, 'CERRAR', {duration: 5000});
            reject(error);
          }
        })
    );
  }

  /**
   * Define los encabezados HTTP para la solicitud.
   */
  headers() {
    return new HttpHeaders()
      // ✅ CRÍTICO: El valor simple debe coincidir con el esperado en Router.php
      .set('simple','d5e4ff7d77e5a8b3303ef5b48a9150f0 ') 
      // Token de autorización JWT
      .set('authorization', this._localstorage.getItem('user') == null ? '' : this._localstorage.getItem('user').token)
      // Indica que el body es JSON
      .set('Content-Type', 'application/json');
  }

  /**
   * Codifica los parámetros en formato JSON para solicitudes GET.
   * @param params Objeto de parámetros.
   */
  params(params: any) {
    // Convierte el objeto de datos en una cadena JSON y lo pasa como un parámetro llamado 'params'
    return new HttpParams().set('params', JSON.stringify(params));
  }

  
}