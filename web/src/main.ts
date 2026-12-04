import { Component, computed, effect, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { Presence, roomKey } from './presence';
import { MuseumMap } from './museum-map';
import { museumRooms, resolveRoom, connectedRooms } from './catalog';
import type { Museum } from './catalog';

@Component({
  selector: 'museum-app',
  imports: [MuseumMap],
  providers: [Presence],
  template: `
    <header>
      <span>Open Museum</span>
      <button type="button" (click)="toggleAdmin()">{{ adminView() ? 'Visitor view' : 'Admin view' }}</button>
    </header>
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
        @if (adminView()) {
          <section class="admin-panel" aria-label="Live occupancy">
            <h2>Live occupancy</h2>
            @if (presence.adminCounts()) {
              <p><strong>{{ activeVisitors() }}</strong> active visitors in this museum</p>
              <button type="button" (click)="presence.disconnect()">Lock admin view</button>
            } @else {
              <form (submit)="$event.preventDefault(); connectAdmin(key)">
                <label for="admin-key">Admin key</label>
                <input id="admin-key" #key type="password" required autocomplete="off">
                <button type="submit">Show occupancy</button>
              </form>
            }
            @if (presence.adminError(); as error) { <p role="status">{{ error }}</p> }
          </section>
        }
        <section class="map-section" aria-labelledby="map-title">
          <h2 id="map-title">Museum map</h2>
          <p>Outlined rooms connect directly to your current room. Select any room to open it.</p>
          <museum-map [museum]="currentMuseum" [current]="room()?.id" [nearby]="nearbyIds()" [counts]="roomCounts()"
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
  readonly presence = inject(Presence);
  readonly adminView = signal(false);
  readonly roomCounts = computed(() => {
    const counts = this.presence.adminCounts();
    if (!this.adminView() || !counts) return undefined;
    return Object.fromEntries(this.rooms().map(room => [
      room.id, counts[roomKey(this.museumIndex(), room.id)] ?? 0
    ]));
  });
  readonly activeVisitors = computed(() => Object.values(this.roomCounts() ?? {}).reduce(
    (total, count) => total + count, 0
  ));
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
    effect(() => {
      const room = this.room();
      const key = room && !this.adminView() ? roomKey(this.museumIndex(), room.id) : undefined;
      this.presence.enter(key);
    });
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

  toggleAdmin() {
    this.adminView.update(open => !open);
    if (!this.adminView()) this.presence.disconnect();
  }

  connectAdmin(input: HTMLInputElement) {
    void this.presence.connect(input.value);
    input.value = '';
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
