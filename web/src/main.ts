import { Component, computed, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { MuseumMap } from './museum-map';
import { museumRooms, resolveRoom, connectedRooms } from './catalog';
import type { Museum } from './catalog';

@Component({
  selector: 'museum-app',
  imports: [MuseumMap],
  template: `
    <header><span>Open Museum</span></header>
    <main>
      @if (loading()) {
        <p role="status">Loading the catalog…</p>
      } @else if (error()) {
        <p role="alert">The museum catalog could not be loaded.</p>
        <button type="button" (click)="load()">Try again</button>
      } @else if (museum(); as currentMuseum) {
        <h1>{{ currentMuseum.name }}</h1>
        @if (museums().length > 1) {
          <label for="museum">Museum</label>
          <select id="museum" #picker (change)="selectMuseum(picker.selectedIndex)">
            @for (item of museums(); track $index) { <option>{{ item.name }}</option> }
          </select>
        }
        <section class="map-section" aria-labelledby="map-title">
          <h2 id="map-title">Museum map</h2>
          <p>Outlined rooms connect directly to your current room. Select any room to open it.</p>
          <museum-map [museum]="currentMuseum" [current]="room()?.id" [nearby]="nearbyIds()"
            (select)="openRoom($event)" />
        </section>
        <div class="layout">
          <nav aria-label="Rooms">
            @for (building of currentMuseum.buildings; track $index) {
              <h2>{{ building.name }}</h2>
              @for (floor of building.floors; track $index) {
                <h3>{{ floor.name }}</h3>
                @for (item of floor.rooms; track item.id) {
                  <button type="button" [attr.aria-current]="room()?.id === item.id ? 'location' : null"
                    (click)="openRoom(item.id)">{{ item.name }}</button>
                }
              }
            }
          </nav>
          <section aria-label="Current room">
            @if (room(); as currentRoom) {
              <p class="theme">{{ currentRoom.theme }}</p>
              <h2 #heading tabindex="-1">{{ currentRoom.name }}</h2>
              @for (work of currentRoom.works; track $index) {
                <article>
                  <h3>{{ work.title }}</h3>
                  <p class="detail">{{ work.creator }} · {{ work.medium }}</p>
                  <p>{{ work.description }}</p>
                </article>
              } @empty {
                <p>This room has no works on display.</p>
              }
              @if (connections().length) {
                <h3>Connected rooms</h3>
                <div class="connections">
                  @for (item of connections(); track item.id) {
                    <button type="button" (click)="openRoom(item.id, heading)">{{ item.name }}</button>
                  }
                </div>
              }
            } @else {
              <p>This museum has no rooms to explore.</p>
            }
          </section>
        </div>
      } @else {
        <h1>Explore a museum</h1>
        <p>No catalog is loaded. Start the Java server with a museum catalog to open a collection.</p>
      }
    </main>
  `
})
class MuseumApp {
  readonly museums = signal<Museum[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly museumIndex = signal(0);
  readonly roomId = signal<string | undefined>(undefined);
  readonly museum = computed<Museum | undefined>(() => this.museums()[this.museumIndex()]);
  readonly rooms = computed(() => museumRooms(this.museum()));
  readonly room = computed(() => resolveRoom(this.rooms(), this.roomId(), this.museum()?.entranceRoomId));
  readonly nearbyIds = computed(() => this.room()?.connections ?? []);
  readonly connections = computed(() => connectedRooms(this.rooms(), this.room()));

  constructor() {
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set(false);
    try {
      const response = await fetch('/api/catalog');
      if (!response.ok) throw new Error('Catalog request failed');
      const catalog: { museums: Museum[] } = await response.json();
      this.museums.set(catalog.museums);
      this.selectMuseum(0);
    } catch {
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  selectMuseum(index: number) {
    this.museumIndex.set(index);
    this.roomId.set(undefined);
  }

  openRoom(id: string, focusTarget?: HTMLElement) {
    this.roomId.set(id);
    focusTarget?.focus();
  }
}

void bootstrapApplication(MuseumApp);
