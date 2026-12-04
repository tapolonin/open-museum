import { Injectable, OnDestroy, signal } from '@angular/core';

export function roomKey(museumIndex: number, roomId: string): string {
  return museumIndex + ':' + encodeURIComponent(roomId);
}

@Injectable()
export class Presence implements OnDestroy {
  readonly adminCounts = signal<Record<string, number> | undefined>(undefined);
  readonly adminError = signal('');
  private readonly visitId = crypto.randomUUID();
  private currentRoom?: string;
  private reported = false;
  private adminKey = '';
  private generation = 0;
  private updating = false;
  private pending = false;
  private readonly heartbeat = window.setInterval(() => { void this.report(); }, 15_000);
  private readonly polling = window.setInterval(() => {
    if (this.adminKey) void this.refresh();
  }, 5_000);

  enter(room: string | undefined) {
    this.currentRoom = room;
    void this.report();
  }

  private async report() {
    this.pending = true;
    if (this.updating) return;
    this.updating = true;
    try {
      while (this.pending) {
        this.pending = false;
        const room = this.currentRoom;
        if (room) {
          const response = await fetch('/api/presence', {
            method: 'PUT',
            headers: { 'X-Museum-Visit': this.visitId, 'X-Museum-Room': room }
          }).catch(() => undefined);
          if (response?.ok) this.reported = true;
        } else if (this.reported) {
          const response = await fetch('/api/presence', {
            method: 'DELETE',
            headers: { 'X-Museum-Visit': this.visitId }
          }).catch(() => undefined);
          if (response?.ok) this.reported = false;
        }
      }
    } finally {
      this.updating = false;
    }
  }

  async connect(key: string) {
    this.generation++;
    this.adminCounts.set(undefined);
    this.adminKey = key;
    await this.refresh();
  }

  disconnect() {
    this.generation++;
    this.adminKey = '';
    this.adminCounts.set(undefined);
    this.adminError.set('');
  }

  private async refresh() {
    const generation = this.generation;
    try {
      const response = await fetch('/api/admin/occupancy', {
        headers: { Authorization: 'Bearer ' + this.adminKey },
        cache: 'no-store'
      });
      if (generation !== this.generation) return;
      if (response.status === 401 || response.status === 503) {
        this.disconnect();
        this.adminError.set(response.status === 401
          ? 'The admin key was rejected.' : 'Live occupancy is disabled on this server.');
        return;
      }
      if (!response.ok) throw new Error('Occupancy request failed');
      const counts: Record<string, number> = await response.json();
      if (generation !== this.generation) return;
      this.adminCounts.set(counts);
      this.adminError.set('');
    } catch {
      if (generation === this.generation) this.adminError.set('Live occupancy could not be refreshed.');
    }
  }

  ngOnDestroy() {
    window.clearInterval(this.heartbeat);
    window.clearInterval(this.polling);
    this.disconnect();
  }
}
