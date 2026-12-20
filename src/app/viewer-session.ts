import { Injectable, signal } from '@angular/core';
import type { Employee, Role } from './models';

export interface Viewer {
  employeeId: string;
  role: Role;
}

const sessionKey = 'hr-portal.viewer';

function restoreViewer(): Viewer | null {
  try {
    const saved = localStorage.getItem(sessionKey);
    if (!saved) return null;
    const viewer = JSON.parse(saved);
    if (typeof viewer?.employeeId !== 'string' || !viewer.employeeId.trim()) return null;
    if (viewer.role !== 'employee' && viewer.role !== 'hr') return null;
    return { employeeId: viewer.employeeId, role: viewer.role };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class ViewerSession {
  private readonly current = signal<Viewer | null>(restoreViewer());
  readonly user = this.current.asReadonly();

  setUser(viewer: Viewer | null) {
    const user = viewer && { employeeId: viewer.employeeId, role: viewer.role };
    this.current.set(user);
    try {
      if (user) localStorage.setItem(sessionKey, JSON.stringify(user));
      else localStorage.removeItem(sessionKey);
    } catch {
      // Если браузер блокирует хранилище, сессия живёт до обновления страницы.
    }
  }

  canEdit(person: Employee | null): boolean {
    const user = this.user();
    return user?.role === 'hr' || (!!person && user?.employeeId === person.employeeId);
  }

  canViewSalary(person: Employee): boolean {
    const user = this.user();
    return user?.role === 'hr' || person.employeeId === user?.employeeId;
  }
}
