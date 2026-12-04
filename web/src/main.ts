import { Component, computed, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

interface Work {
  title: string;
  creator: string;
  medium: string;
  description: string;
}

interface Room {
  id: string;
  name: string;
  theme: string;
  connections: string[];
  works: Work[];
}

interface Museum {
  name: string;
  buildings: { name: string; floors: { name: string; rooms: Room[] }[] }[];
}

@Component({
  selector: 'museum-app',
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
  readonly rooms = computed(() => this.museum()?.buildings.flatMap(
    building => building.floors.flatMap(floor => floor.rooms)
  ) ?? []);
  readonly room = computed<Room | undefined>(() => this.rooms().find(room => room.id === this.roomId()) ?? this.rooms()[0]);
  readonly connections = computed(() => (this.room()?.connections ?? []).flatMap(id => {
    const target = this.rooms().find(room => room.id === id);
    return target ? [target] : [];
  }));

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
