import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Catalog } from './catalog';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  load() {
    return this.http.get<Catalog>('/api/catalog');
  }
}
