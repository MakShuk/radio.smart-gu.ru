import { Injectable } from '@nestjs/common';

@Injectable()
export class ListenersService {
  private readonly ipToLastSeenMs: Map<string, number> = new Map();

  record(ipAddress: string): void {
    if (!ipAddress) return;
    this.ipToLastSeenMs.set(ipAddress, Date.now());
  }

  getActiveCount(windowMs = 30000): number {
    const now = Date.now();
    let count = 0;
    for (const lastSeen of this.ipToLastSeenMs.values()) {
      if (now - lastSeen <= windowMs) count++;
    }
    return count;
  }
}


