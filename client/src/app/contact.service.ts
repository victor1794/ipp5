import { Injectable } from '@angular/core';

export interface Contact {
  _uid: string;
  username: string;
  email: string;
  telephone: { mobile: string; home: string };
}

export type ContactInput = Omit<Contact, '_uid'>;

@Injectable({ providedIn: 'root' })
export class ContactService {
  private url = '/v1/contact';

  private async request<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  getAll() {
    return this.request<Contact[]>(this.url);
  }

  getById(id: string) {
    return this.request<Contact>(`${this.url}/${id}`);
  }

  create(contact: ContactInput) {
    return this.request<Contact>(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact)
    });
  }

  update(id: string, contact: ContactInput) {
    return this.request<Contact>(`${this.url}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact)
    });
  }

  remove(id: string) {
    return this.request<{ message: string }>(`${this.url}/${id}`, {
      method: 'DELETE'
    });
  }

  removeAll() {
    return this.request<{ deletedCount: number }>(this.url, {
      method: 'DELETE'
    });
  }
}

