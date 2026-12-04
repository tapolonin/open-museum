import { Component, computed, input, output } from '@angular/core';
import type { Museum } from './catalog';

@Component({
  selector: 'museum-map',
  template: `
    <div class="map-scroll" tabindex="0" aria-label="Scrollable museum map">
      <div class="map" [style.width.px]="layout().width" [style.height.px]="layout().height">
        @for (band of layout().bands; track $index) {
          <strong class="map-building" [style.left.px]="band.x">{{ band.name }}</strong>
          @for (floor of band.floors; track $index) {
            <span class="map-floor" [style.left.px]="band.x" [style.top.px]="floor.y">{{ floor.name }}</span>
          }
        }
        @for (edge of edges(); track $index) {
          <span aria-hidden="true" class="map-edge" [class.nearby]="edge.nearby"
            [style.left.px]="edge.x" [style.top.px]="edge.y" [style.width.px]="edge.length"
            [style.transform]="edge.rotation"></span>
        }
        @for (node of layout().nodes; track node.room.id) {
          <button type="button" class="map-node" [class.connected]="nearby().includes(node.room.id)"
            [attr.aria-current]="node.room.id === current() ? 'location' : null"
            [style.left.px]="node.x" [style.top.px]="node.y" (click)="select.emit(node.room.id)">
            {{ node.room.name }}
            @if (node.room.id === current()) { <small>You are here</small> }
            @if (counts(); as roomCounts) { <small>{{ roomCounts[node.room.id] || 0 }} active</small> }
          </button>
        }
      </div>
    </div>
  `
})
export class MuseumMap {
  readonly museum = input.required<Museum>();
  readonly current = input<string>();
  readonly nearby = input<string[]>([]);
  readonly counts = input<Record<string, number>>();
  readonly select = output<string>();

  readonly layout = computed(() => {
    const buildings = this.museum().buildings;
    let x = 20;
    let height = 80;
    const bands = buildings.map(building => {
      const columns = 2;
      let y = 55;
      const floors = building.floors.map(floor => {
        const floorY = y;
        const nodes = floor.rooms.map((room, index) => ({
          room,
          x: x + (index % columns) * 158,
          y: floorY + 34 + Math.floor(index / columns) * 80
        }));
        y += 46 + Math.max(1, Math.ceil(nodes.length / columns)) * 80;
        height = Math.max(height, y);
        return { name: floor.name, y: floorY, nodes };
      });
      const band = { name: building.name, x, floors };
      x += columns * 158 + 30;
      return band;
    });
    return { bands, nodes: bands.flatMap(band => band.floors.flatMap(floor => floor.nodes)), width: x, height };
  });

  readonly edges = computed(() => {
    const nodes = this.layout().nodes;
    const byId = new Map(nodes.map(node => [node.room.id, node]));
    const drawn = new Set<string>();
    return nodes.flatMap(from => from.room.connections.flatMap(id => {
      const to = byId.get(id);
      const key = JSON.stringify([from.room.id, id].sort());
      if (!to || to === from || drawn.has(key)) return [];
      drawn.add(key);
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      return [{
        x: from.x + 71, y: from.y + 32, length: Math.hypot(dx, dy),
        rotation: 'rotate(' + Math.atan2(dy, dx) + 'rad)',
        nearby: (from.room.id === this.current() && this.nearby().includes(id))
          || (id === this.current() && this.nearby().includes(from.room.id))
      }];
    }));
  });
}
