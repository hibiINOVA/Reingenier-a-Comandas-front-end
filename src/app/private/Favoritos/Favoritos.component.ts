import { Component, ViewChild, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ProviderService } from '../../services/provider.service';
import { Product } from '../../interfaces/product.model';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { CurrencyPipe, KeyValuePipe, NgClass, NgStyle } from '@angular/common';
import { MatSelectModule } from '@angular/material/select';
import { Ingredient } from '../../interfaces/ingredient.model';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { OrderService } from '../../services/order.service';
import { RouterLink } from '@angular/router';
import { Router, ActivatedRoute, Params } from '@angular/router';

@Component({
  selector: 'app-Favoritos',
  standalone: true,
  imports: [
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    FormsModule,
    ReactiveFormsModule,
    MatSidenavModule,
    KeyValuePipe,
    MatSelectModule,
    MatCheckboxModule,
    NgStyle,
    CurrencyPipe,
    NgClass,
    RouterLink,
  ],
  templateUrl: './Favoritos.component.html',
  styleUrl: './Favoritos.component.scss',
})
export class FavoritosComponent {
  private _provider: ProviderService = inject(ProviderService);
  private _form_builder: FormBuilder = inject(FormBuilder);
  public _order: OrderService = inject(OrderService);
  private _router: Router = inject(Router);
  private _activatedRoute: ActivatedRoute = inject(ActivatedRoute);

  @ViewChild('barraComentarios') barraComentarios!: MatDrawer;

  id: string = '';
  menu: Product[] = [];

  favoriteProducts: Product[] = [];

  // --------------------------------------------------------------------------
  // MAPA DE IMÁGENES — Ajusta a tus assets reales si hace falta
  // --------------------------------------------------------------------------
  imageMap: Record<string, string> = {
    'Aros de Cebolla': 'Cebolla.png',
    'Papas Fritas': 'Orden de papas.png',
    'Nuggets Pollo': 'Nuggets de pollo.png',
    'Orden de papas': 'Orden de papas.png',
    'Orden de salchipapas': 'Orden de salchipapas.png',
  };

  getImage(name?: string): string {
    try {
      if (!name || typeof name !== 'string') {
        console.warn('[getImage] name vacío o no es string, usando fallback Snack.png');
        return 'assets/Snack.png';
      }
      const fixed = this.imageMap[name] || name;
      const path = `assets/${fixed}`;
      console.log('[getImage] resolviendo imagen:', { requested: name, resolved: fixed, path });
      return path;
    } catch (err) {
      console.error('[getImage] ERROR:', err);
      return 'assets/Snack.png';
    }
  }

  // --------------------------------------------------------------------------

  // FavoritosComponent.ts

async ngOnInit() {
    console.log('[ngOnInit] 🚀 Iniciando componente FavoritosComponent');

    // 1) Obtener menú completo desde backend (usando la función request original)
    try {
        console.log('[ngOnInit] Solicitando menú al provider...');
        this.menu = await this._provider.request('GET', 'menu/viewIngredients');
        console.log('[ngOnInit] Menú recibido - items:', this.menu?.length ?? 0);
    } catch (error) {
        console.error('[ngOnInit] ERROR al obtener menú:', error);
        this.menu = [];
    }

    // 2) Suscribir a parámetros de ruta para obtener el ID y cargar favoritos
    this._activatedRoute.params.subscribe(async (params: Params) => {
        this.id = params['idCliente'];
        console.log("ID recibido desde la ruta:", this.id);
        
        if (this.id && String(this.id).trim() !== '') {
            try {
                console.log('[ngOnInit] ID disponible. Cargando favoritos y marcando productos...');
                await this.loadFavoritesAndMark();
                
                // 🔑 PASO CRÍTICO: Filtrar solo los productos marcados como favoritos
                this.favoriteProducts = this.menu.filter((p: any) => !!p.isFavorite);
                console.log(`[ngOnInit] Productos favoritos filtrados: ${this.favoriteProducts.length}`);
                
            } catch (err) {
                console.error('[ngOnInit] Error cargando favoritos:', err);
            }
        } else {
            console.log('[ngOnInit] ID no válido en la ruta -> no cargo favoritos');
            // Si no hay ID, la lista de favoritos debe estar vacía
            this.favoriteProducts = [];
        }
    });

    // 3) Validar estructura del formOrder y order_details control
    try {
        console.log('[ngOnInit] Estado inicial del formOrder:', this._order?.formOrder?.value);
    } catch (err) {
        console.error('[ngOnInit] ERROR accediendo a formOrder.value:', err);
    }

    if (!this._order || !this._order.formOrder) {
        console.error('[ngOnInit] ERROR: _order o formOrder indefinido. _order:', this._order);
        return;
    }

    const orderDetailsControl = (this._order.formOrder.controls as any)['order_details'];
    if (!orderDetailsControl) {
        console.error('[ngOnInit] ERROR: order_details no existe dentro del formOrder.controls', this._order.formOrder.controls);
    } else {
        console.log('[ngOnInit] order_details existe correctamente');
    }

    // 4) Suscripción a cambios de order_details
    try {
        console.log('[ngOnInit] Creando suscripción a valueChanges de order_details...');
        orderDetailsControl.valueChanges.subscribe(
            (value: any) => {
                console.log('[valueChanges] Nuevo valor:', value);
                if (!Array.isArray(value)) {
                    console.error('[valueChanges] ERROR: value no es un array', value);
                    return;
                }
                if (!value.length) {
                    console.log('[valueChanges] Sin elementos → cerrando barraComentarios');
                    try {
                        if (this.barraComentarios) this.barraComentarios.close();
                    } catch (err) {
                        console.error('[valueChanges] ERROR cerrando barraComentarios:', err);
                    }
                }
            },
            (err: any) => {
                console.error('[valueChanges] ERROR en la suscripción:', err);
            }
        );
    } catch (err) {
        console.error('[ngOnInit] ERROR al subscribirse a valueChanges:', err);
    }

    // 5) Verificar estado inicial de los detalles y abrir barra si corresponde
    let details: any[] = [];
    try {
        details = this.orderDetailsArray().value;
        console.log('[ngOnInit] orderDetailsArray inicial:', details);
    } catch (err) {
        console.error('[ngOnInit] ERROR obteniendo orderDetailsArray inicial:', err);
        details = [];
    }

    let isEmpty = false;
    try {
        isEmpty = this.orderEmpty();
        console.log('[ngOnInit] Resultado orderEmpty():', isEmpty);
    } catch (err) {
        console.error('[ngOnInit] ERROR en orderEmpty():', err);
        isEmpty = true;
    }

    try {
        if (details?.length && !isEmpty) {
            if (this.barraComentarios) this.barraComentarios.open();
        } 
    } catch (err) {
        console.error('[ngOnInit] ERROR al intentar abrir barraComentarios:', err);
    }

    console.log('[ngOnInit] Finalizado ngOnInit');
}

  filterByCategory(id_category: string): Product[] {
    try {
      const out = this.menu.filter((product: Product) => product.category_idcategory == id_category);
      return out;
    } catch (err) {
      console.error('[filterByCategory] ERROR:', err, 'category:', id_category);
      return [];
    }
  }

  filterByProduct(id_product: string): Product {
    try {
      const found = this.menu.find((product: Product) => product.idproducts == id_product) || ({} as Product);
      return found;
    } catch (err) {
      console.error('[filterByProduct] ERROR:', err, 'id:', id_product);
      return {} as Product;
    }
  }

  filterByIngredient(
    key: 'required' | 'extra',
    value: 0 | 1,
    ingredients: Ingredient[] | undefined,
    idproduct: string,
    amount: number
  ): Ingredient[] | undefined {
    const type = value == 0 ? 1 : 0;
    try {
      const out = ingredients?.filter(
        (ingredient: Ingredient) =>
          ingredient[key] == value &&
          !this.filterExtraExceptions(idproduct, amount, type).includes(ingredient.idingredients)
      );
      return out;
    } catch (err) {
      console.error('[filterByIngredient] ERROR:', err, { key, value, idproduct, amount, ingredients });
      return undefined;
    }
  }

  addProduct(products_idproducts: string, price: number, name: string, name_category: string) {
    console.log('[addProduct] adding', products_idproducts, price, name, name_category);
    try {
      if (!this.barraComentarios) console.warn('[addProduct] barraComentarios undefined, seguiré igual');
      this.barraComentarios?.open();
      (this._order.formOrder.controls['order_details'] as FormArray).push(
        this._order.orderDetails(products_idproducts, price, name, name_category)
      );
      console.log('[addProduct] formOrder después de push:', this._order.formOrder.value);
    } catch (err) {
      console.error('[addProduct] ERROR:', err);
    }
  }

  removeProduct(idproduct: string) {
    console.log('[removeProduct] removing', idproduct);
    try {
      const index = this._order.formOrder.controls['order_details'].value.findIndex(
        (product: any) => product.products_idproducts == idproduct
      );
      console.log('[removeProduct] index encontrado:', index);
      if (index != -1) {
        (this._order.formOrder.controls['order_details'] as FormArray).removeAt(index);
        console.log('[removeProduct] eliminado. Estado actual:', this._order.formOrder.value);
      } else {
        console.warn('[removeProduct] index no encontrado, no se hizo nada.');
      }
    } catch (err) {
      console.error('[removeProduct] ERROR:', err);
    }
  }

  getIncludedIngredients(productIngredients: any[] | undefined): any[] {
    if (!productIngredients) {
        return [];
    }
    // Asumiendo que 'any' tiene una propiedad 'extra'
    return productIngredients.filter(ing => ing.extra === 0);
  }

  getExtraIngredients(productIngredients: any[] | undefined): any[] {
      if (!productIngredients) {
          return [];
      }
      // Asumiendo que 'any' tiene una propiedad 'extra'
      return productIngredients.filter(ing => ing.extra !== 0);
  }

  addIngredient(
    idproduct: string,
    idingredient: string,
    type: 0 | 1,
    event: any,
    amount: number,
    name: string,
    price: number
  ) {
    console.log('[addIngredient] called', { idproduct, idingredient, type, event, amount, name, price });
    try {
      const index = this._order.formOrder.controls['order_details'].value.findIndex(
        (product: any) => product.products_idproducts == idproduct && product.amount == amount
      );
      if (index === -1) {
        return;
      }

      if (event) {
        (
          (
            (this._order.formOrder.controls['order_details'] as FormArray).at(index) as FormGroup
          ).controls['not_ingredient'] as FormArray
        ).push(this._order.notIngredients(idingredient, type, name, price));
      } else {
        const indexIngredient = (
          (this._order.formOrder.controls['order_details'] as FormArray).at(index) as FormGroup
        ).controls['not_ingredient'].value.findIndex(
          (ingredient: any) => ingredient.ingredients_idingredients == idingredient
        );
        if (indexIngredient != -1) {
          (
            (
              (this._order.formOrder.controls['order_details'] as FormArray).at(index) as FormGroup
            ).controls['not_ingredient'] as FormArray
          ).removeAt(indexIngredient);
          console.log('[addIngredient] ingredient removed at', indexIngredient);
        } else {
          console.warn('[addIngredient] ingredient index not found:', indexIngredient);
        }
      }
    } catch (err) {
      console.error('[addIngredient] ERROR:', err);
    }
  }

  filterExtraExceptions(idproduct: string, amount: number, type: 0 | 1): string[] {
    try {
      const index = this._order.formOrder.controls['order_details'].value.findIndex(
        (product: any) => product.products_idproducts == idproduct && product.amount == amount
      );

      if (index === -1) return [];

      const arr = ((this._order.formOrder.controls['order_details'] as FormArray).at(index) as FormGroup)
        .controls['not_ingredient'] as FormArray;

      const out = arr.value
        .filter((ingredient: any) => ingredient.type == type)
        .map((ingredient: any) => ingredient.ingredients_idingredients);

      return out;
    } catch (err) {
      console.error('[filterExtraExceptions] ERROR:', err);
      return [];
    }
  }

  amount(id: string): number {
    try {
      const out = this._order.formOrder.controls['order_details'].value.filter(
        (product: any) => product.products_idproducts == id
      ).length;
      return out;
    } catch (err) {
      console.error('[amount] ERROR:', err);
      return 0;
    }
  }

  orderDetailsArray() {
    try {
      return this._order.formOrder.controls['order_details'] as FormArray;
    } catch (err) {
      // devolver un FormArray vacío para evitar crash
      return this._form_builder.array([]);
    }
  }

  ingredientsSelected(index: number, type: 0 | 1, name: string) {
    try {
      const arr = (this.orderDetailsArray().at(index) as FormGroup)?.controls['not_ingredient'] as FormArray;
      const out = arr?.value
        ?.map((ingredientSelected: any) => (ingredientSelected.type == type ? ingredientSelected.name : undefined))
        .filter((id: any) => id != undefined)
        .includes(name);
      return !!out;
    } catch (err) {
      return false;
    }
  }

  orderEmpty() {
    try {
      const arr = this.orderDetailsArray().value;
      const out = arr
        .map((order: any) => Object.values(order))
        .flat()
        .filter((item: any) => !Array.isArray(item))
        .every((item: any) => item == null);
      return out;
    } catch (err) {
      return true;
    }
  }

private async loadFavoritesAndMark(): Promise<void> {
  if (!this.id) return;

  try {
    // 🔑 CAMBIO CLAVE: Usamos requestRaw() para obtener el objeto completo {error: false, favorites: [...]}
    const raw: any = await this._provider.requestRaw('GET', `favorites/list/${this.id}`);
    console.log('[FAVORITOS] 🔎 Respuesta cruda del backend (De ProviderService):', raw); 

    // 1. DEFINICIÓN y NORMALIZACIÓN DE LA RESPUESTA a favArray
    let favArray: any[] = [];
    
    // Asumimos que raw es el objeto completo y buscamos la clave 'favorites'
    if (raw?.favorites && Array.isArray(raw.favorites)) {
      favArray = raw.favorites;
      console.log('[FAVORITOS] Extracción: Encontrado bajo "favorites".');
    } else if (Array.isArray(raw)) {
      // Respaldo por si requestRaw devuelve directamente el array (menos probable)
      favArray = raw;
      console.log('[FAVORITOS] Extracción: Encontrado directamente como array.');
    } else {
      console.warn('[FAVORITOS] No se pudo extraer el array de favoritos del objeto de respuesta.');
    }
    
    console.log(`[FAVORITOS] Array extraído para IDs: ${favArray?.length ?? 0} items.`, favArray);


    // 2. EXTRAER IDs de favoritos y NORMALIZARLOS
    const favIds = favArray.map((item: any) => { 
      if (!item) return null;
      if (typeof item === 'string') return item;
      // Usamos products_idproducts (visto en tu código de backend)
      if (item.products_idproducts) return item.products_idproducts; 
      // Respaldo para otras posibles claves
      if (item.product_id) return item.product_id;
      if (item.idproducts) return item.idproducts;
      if (item.productId) return item.productId;
      return null;
    }).filter(Boolean) as string[];

    // 3. Normalizar la lista de IDs a minúsculas y sin espacios (para la comparación segura)
    const normalizedFavIds = favIds.map(id => id.trim().toLowerCase());
    console.log('[FAVORITOS] 🔎 IDs de favoritos normalizados (limpios):', normalizedFavIds);

    // 4. Marcar el menú comparando IDs normalizados
    this.menu = (this.menu || []).map(p => {
        const productId = (p as any).idproducts;
        if (!productId) return p;
        
        // Compara el ID limpio del producto (p.idproducts) con la lista limpia de favoritos
        const isFavorite = normalizedFavIds.includes(productId.trim().toLowerCase()); 

        return {
            ...(p as any),
            isFavorite: isFavorite
        };
    });

    // 5. Log de confirmación de marcado
    const markedCount = this.menu.filter(p => (p as any).isFavorite).length;
    console.log(`[FAVORITOS] ✅ Productos marcados en la UI: ${markedCount}`); 

  } catch (err) {
    console.error('[FAVORITOS] ❌ Error al obtener favoritos del backend:', err);
    this.menu = (this.menu || []).map(p => ({ ...(p as any), isFavorite: false }));
  }
}

async toggleFavorite(productId: string) {
  if (!this.id) {
    console.warn('[toggleFavorite] No hay idCliente, no se permiten favoritos.');
    return;
  }

  // Advertencia de que el producto no se encontró en el menú.
  const prod = this.menu.find((m: any) => m.idproducts === productId) as any;
  if (!prod) {
    console.warn('[toggleFavorite] Producto no encontrado en menu:', productId);
    return;
  }

  // No hacemos un cambio optimista en la UI. Esperamos la confirmación del backend.
  
  try {
    const body = { user_id: this.id, product_id: productId };
    
    // 🛑 ATENCIÓN: res es la CADENA, ej: "added" o "removed"
    const res: any = await this._provider.request('POST', 'favorites/toggle', body);
    console.log(`[toggleFavorite] Respuesta backend (cadena): "${res}"`);

    // Verificación de éxito (si devuelve la cadena 'added' o 'removed')
    const cleanRes = (typeof res === 'string' ? res.trim().toLowerCase() : '');
    
    if (cleanRes === 'added' || cleanRes === 'removed') {
        console.log(`[toggleFavorite] Operación exitosa (${cleanRes}). Actualizando vista de favoritos.`);
        
        await this.updateFavoritesView(); 

    } else {
      console.warn('[toggleFavorite] Backend no devolvió estado de forma esperada. Se asume que la operación no fue confirmada.');
    }

  } catch (err) {
    console.error('[toggleFavorite] Error backend, la operación falló:', err);
    // Mostrar mensaje de error al usuario si es necesario (ej: usando MatSnackBar)
  }
}

async updateFavoritesView(): Promise<void> {
    if (!this.id) {
        console.warn('[updateFavoritesView] ID no disponible, no se actualiza la vista de favoritos.');
        return;
    }
    
    // 1. Recargar el estado de favoritos (llama al backend y marca 'isFavorite' en this.menu)
    // Usamos loadFavoritesAndMark, que ya hemos corregido para que funcione
    await this.loadFavoritesAndMark();
    
    // 2. Re-filtrar los productos marcados para la vista de favoritos
    this.favoriteProducts = this.menu.filter((p: any) => !!p.isFavorite);
    console.log(`[updateFavoritesView] Lista de favoritos actualizada: ${this.favoriteProducts.length} productos.`);
    
    // Gracias a la detección de cambios de Angular, la plantilla se actualizará automáticamente.
}

isFavorite(productId: string): boolean {
  const p = this.menu.find((m: any) => m.idproducts === productId) as any;
  return !!p?.isFavorite;
}

filterFavoriteByCategory(id_category: string): Product[] {
    try {
        const out = this.favoriteProducts.filter( // <-- ¡Esto es correcto!
            (product: Product) => product.category_idcategory == id_category
        );
        return out;
    } catch (err) {
        return [];
    }
}

}
