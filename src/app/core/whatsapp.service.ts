import { Injectable, inject } from '@angular/core';
import { DOCTOR, WHATSAPP_NUMBER } from './clinic-data';
import { FacebookPixelService } from './facebook-pixel.service';

const DEFAULT_MESSAGE = `Olá! Gostaria de agendar uma consulta com a ${DOCTOR.shortName}.`;

@Injectable({ providedIn: 'root' })
export class WhatsappService {
  private readonly pixel = inject(FacebookPixelService);

  /** Link do WhatsApp com a mensagem pré-preenchida. */
  url(message = DEFAULT_MESSAGE): string {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  /** Evento de conversão da Meta: sem consentimento o serviço não faz nada. */
  track(): void {
    this.pixel.track('Contact');
  }
}
