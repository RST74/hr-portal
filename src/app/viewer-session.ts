import { Injectable, signal } from '@angular/core';
import type { Employee, Role } from './models';

export interface Viewer {
  employeeId: string;
  role: Role;
}

export interface Session {
  token: string;
  user: Viewer & { username: string };
}

const sessionKey = 'hr-portal.viewer';

function restoreSession(): Session | null {
  try {
    const saved = localStorage.getItem(sessionKey);
    if (!saved) return null;
    const session = JSON.parse(saved);
    const viewer = session?.user;
    if (
      typeof session?.token !== 'string' ||
      !session.token.trim() ||
      typeof viewer?.username !== 'string' ||
      !viewer.username.trim()
    )
      return null;
    if (typeof viewer?.employeeId !== 'string' || !viewer.employeeId.trim()) return null;
    if (viewer.role !== 'employee' && viewer.role !== 'hr') return null;
    return {
      token: session.token,
      user: { username: viewer.username, employeeId: viewer.employeeId, role: viewer.role },
    };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class ViewerSession {
  private readonly current = signal<Viewer | null>(restoreSession()?.user ?? null);
  readonly user = this.current.asReadonly();

  setUser(viewer: Viewer | null) {
    this.current.set(viewer);
  }

  save(session: Session | null) {
    this.setUser(session?.user ?? null);
    try {
      if (session) localStorage.setItem(sessionKey, JSON.stringify(session));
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
