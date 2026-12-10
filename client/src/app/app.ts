import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Contact, ContactInput, ContactService } from './contact.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private service = inject(ContactService);

  contacts = signal<Contact[]>([]);
  selectedId = signal<string | null>(null);
  error = signal('');
  busy = signal(false);

  form: ContactInput = this.emptyForm();

  private emptyForm(): ContactInput {
    return {
      username: '',
      email: '',
      telephone: { mobile: '', home: '' }
    };
  }

  ngOnInit() {
    void this.load();
  }

  async load() {
    try {
      this.contacts.set(await this.service.getAll());
    } catch (e) {
      this.error.set('Failed to load contacts');
    }
  }

  reset() {
    this.selectedId.set(null);
    this.form = this.emptyForm();
    this.error.set('');
  }

  async edit(contact: Contact) {
    try {
      const data = await this.service.getById(contact._uid);
      this.form = {
        username: data.username,
        email: data.email,
        telephone: { ...data.telephone }
      };
      this.selectedId.set(data._uid);
      this.error.set('');
    } catch (e) {
      this.error.set('Failed to load contact');
    }
  }

  async save() {
    if (!this.form.username.trim() || !this.form.email.trim()) return;

    this.busy.set(true);
    this.error.set('');

    try {
      const id = this.selectedId();

      if (id) {
        await this.service.update(id, this.form);
      } else {
        await this.service.create(this.form);
      }

      this.reset();
      await this.load();
    } catch (e) {
      this.error.set('Failed to save contact');
    } finally {
      this.busy.set(false);
    }
  }

  async remove(contact: Contact) {
    if (!confirm(`Delete ${contact.username}?`)) return;

    try {
      await this.service.remove(contact._uid);
      this.reset();
      await this.load();
    } catch (e) {
      this.error.set('Failed to delete contact');
    }
  }

  async clearAll() {
    if (!confirm('Delete ALL contacts?')) return;

    try {
      await this.service.removeAll();
      this.reset();
      await this.load();
    } catch (e) {
      this.error.set('Failed to clear contacts');
    }
  }
}
