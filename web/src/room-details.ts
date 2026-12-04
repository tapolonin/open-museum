import { Component, input, output } from '@angular/core';
import type { Room } from './catalog';

@Component({
  selector: 'museum-room-details',
  template: `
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
              <button type="button" (click)="selectRoom(item.id, heading)">{{ item.name }}</button>
            }
          </div>
        }
      } @else {
        <p>This museum has no rooms to explore.</p>
      }
    </section>
  `
})
export class RoomDetails {
  readonly room = input<Room>();
  readonly connections = input<Room[]>([]);
  readonly select = output<string>();

  selectRoom(id: string, heading: HTMLElement) {
    this.select.emit(id);
    heading.focus();
  }
}
