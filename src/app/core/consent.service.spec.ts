import { TestBed } from '@angular/core/testing';
import { ConsentService } from './consent.service';

const STORAGE_KEY = 'consentimento-anuncios-v1';

describe('ConsentService', () => {
  const createService = (): ConsentService => {
    TestBed.configureTestingModule({});
    return TestBed.inject(ConsentService);
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('começa sem decisão quando não há escolha salva', () => {
    const service = createService();
    expect(service.consent()).toBeNull();
    expect(service.decided()).toBe(false);
    expect(service.granted()).toBe(false);
  });

  it('retoma o aceite salvo no localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'granted');
    const service = createService();
    expect(service.consent()).toBe('granted');
    expect(service.decided()).toBe(true);
    expect(service.granted()).toBe(true);
  });

  it('retoma a recusa salva no localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'denied');
    const service = createService();
    expect(service.consent()).toBe('denied');
    expect(service.decided()).toBe(true);
    expect(service.granted()).toBe(false);
  });

  it('ignora valor inválido guardado no localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'talvez');
    expect(createService().consent()).toBeNull();
  });

  it('aceita e persiste o consentimento', () => {
    const service = createService();
    service.accept();
    expect(service.consent()).toBe('granted');
    expect(service.decided()).toBe(true);
    expect(service.granted()).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('granted');
  });

  it('recusa e persiste a decisão', () => {
    const service = createService();
    service.decline();
    expect(service.consent()).toBe('denied');
    expect(service.decided()).toBe(true);
    expect(service.granted()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('denied');
  });

  it('reabre o banner removendo a escolha salva', () => {
    const service = createService();
    service.accept();
    service.reopen();
    expect(service.consent()).toBeNull();
    expect(service.decided()).toBe(false);
    expect(service.granted()).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('segue funcionando por aba quando o localStorage está bloqueado', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('armazenamento bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('armazenamento bloqueado');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('armazenamento bloqueado');
    });

    const service = createService();
    expect(service.consent()).toBeNull();

    service.accept();
    expect(service.consent()).toBe('granted');
    expect(service.granted()).toBe(true);

    service.reopen();
    expect(service.consent()).toBeNull();
    expect(service.decided()).toBe(false);
  });
});
