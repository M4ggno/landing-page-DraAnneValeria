import { TestBed } from '@angular/core/testing';
import { DOCTOR, WHATSAPP_NUMBER } from './clinic-data';
import { FacebookPixelService } from './facebook-pixel.service';
import { WhatsappService } from './whatsapp.service';

describe('WhatsappService', () => {
  let service: WhatsappService;
  let pixel: FacebookPixelService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WhatsappService);
    pixel = TestBed.inject(FacebookPixelService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('monta o link com a mensagem padrão codificada', () => {
    const message = `Olá! Gostaria de agendar uma consulta com a ${DOCTOR.shortName}.`;
    expect(WHATSAPP_NUMBER).toBe('5583982349308');
    expect(service.url()).toBe(
      `https://wa.me/5583982349308?text=${encodeURIComponent(message)}`,
    );
    expect(service.url()).not.toContain(' ');
  });

  it('codifica caracteres especiais da mensagem personalizada', () => {
    const message = 'Olá! Quero agendar Espirometria & Revisão?';
    expect(service.url(message)).toBe(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
    );
    expect(service.url(message)).toContain('Espirometria%20%26%20Revis%C3%A3o%3F');
  });

  it('dispara o evento Contact do pixel ao clicar no CTA', () => {
    const trackSpy = vi.spyOn(pixel, 'track');
    service.track();
    expect(trackSpy).toHaveBeenCalledTimes(1);
    expect(trackSpy).toHaveBeenCalledWith('Contact');
  });
});
