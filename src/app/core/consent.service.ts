import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ConsentChoice = 'granted' | 'denied';

/**
 * Versão no nome da chave: se um dia o texto do banner mudar de forma relevante,
 * basta trocar o sufixo para o consentimento ser pedido de novo.
 */
const STORAGE_KEY = 'consentimento-anuncios-v1';

/**
 * Guarda a decisão sobre o pixel de anúncios da Meta.
 *
 * A escolha vai para o localStorage, não para um cookie: não viaja em nenhuma
 * requisição e não aumenta o que o navegador envia por acidente. Enquanto não houver
 * decisão, o pixel não é carregado por ninguém.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly document = inject(DOCUMENT);
  private readonly choice = signal<ConsentChoice | null>(this.read());

  readonly consent = this.choice.asReadonly();
  readonly decided = computed(() => this.choice() !== null);
  readonly granted = computed(() => this.choice() === 'granted');

  accept(): void {
    this.write('granted');
  }

  decline(): void {
    this.write('denied');
  }

  /** Volta ao estado "sem decisão" e reabre o banner (link de preferências no rodapé). */
  reopen(): void {
    this.choice.set(null);
    try {
      this.storage()?.removeItem(STORAGE_KEY);
    } catch {
      // armazenamento bloqueado: a decisão passa a valer só para esta aba
    }
  }

  private write(choice: ConsentChoice): void {
    this.choice.set(choice);
    try {
      this.storage()?.setItem(STORAGE_KEY, choice);
    } catch {
      // modo privado ou cota cheia: a decisão passa a valer só para esta aba
    }
  }

  private read(): ConsentChoice | null {
    try {
      const stored = this.storage()?.getItem(STORAGE_KEY);
      return stored === 'granted' || stored === 'denied' ? stored : null;
    } catch {
      return null;
    }
  }

  private storage(): Storage | null {
    return this.document.defaultView?.localStorage ?? null;
  }
}
