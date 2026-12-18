/**
 * Dados clínicos, de contato e do catálogo de serviços da Dra. Anne Valéria.
 *
 * Módulo puro (sem imports do Angular): é consumido tanto pela aplicação
 * (`seo.ts`, `whatsapp.service.ts`, `about.ts`, `locations.ts`, `services.ts`)
 * quanto por `scripts/seo-inject.mjs` no pós-build.
 */

/** Número no formato internacional, sem símbolos (usado no wa.me e no Schema.org). */
export const WHATSAPP_NUMBER = '5583982349308';

export const DOCTOR = {
  name: 'Dra. Anne Valéria Macedo Faustino',
  shortName: 'Dra. Anne Valéria',
  instagram: 'https://www.instagram.com/draannevaleria_/',
} as const;

/** Registros profissionais por estado de atuação. */
export const CRMS = ['CRM PB 3738', 'CRM PE 20972', 'CRM BA 28449', 'CRM RN 2940'] as const;

export interface Clinic {
  readonly city: string;
  readonly state: string;
  readonly clinic: string;
  /** Endereço ou coordenadas usados no mapa; ausente quando a cidade não tem mapa. */
  readonly query?: string;
  /** Rótulo em `areaServed` do Schema.org (padrão: "Cidade, UF"). */
  readonly areaLabel?: string;
}

/**
 * Unidades de atendimento presencial.
 * O rótulo "Bahia" (Nucleovida) foi validado pela médica — não renomear sem confirmação.
 */
export const CLINICS: readonly Clinic[] = [
  {
    city: 'Patos',
    state: 'PB',
    clinic: 'CLINAP — Medical Empresarial Center',
    query: '-7.023823,-37.274273',
  },
  {
    city: 'Sousa',
    state: 'PB',
    clinic: 'Instituto YSO — Av. João Bôsco M. de Souza',
    query: 'Instituto YSO Sousa PB',
  },
  {
    city: 'Pombal',
    state: 'PB',
    clinic: "Clínica D'Posture",
    query: "Clínica D'Posture Pombal PB",
  },
  {
    city: 'Caicó',
    state: 'RN',
    clinic: 'Clínica Santana',
    query: 'Clínica Santana Caicó RN',
  },
  {
    city: 'Afogados da Ingazeira',
    state: 'PE',
    clinic: 'Clinical Center',
    query: 'Clinical Center Afogados da Ingazeira PE',
  },
  {
    city: 'Bahia',
    state: 'BA',
    clinic: 'Nucleovida',
    query: '-9.398199,-38.225540',
    areaLabel: 'Bahia',
  },
];

export type ServiceSchemaType = 'MedicalProcedure' | 'MedicalTest' | 'MedicalTherapy';

export interface ClinicService {
  readonly title: string;
  readonly description: string;
  readonly modality: string;
  /** Mensagem pré-preenchida no WhatsApp. */
  readonly message: string;
  /** Nome acessível do CTA (inclui o serviço — critério Label in Name). */
  readonly ariaLabel: string;
  /** Caminhos (`d`) de um SVG 24×24, só traço, para dar identidade a cada card. */
  readonly icon: readonly string[];
  /** Tipo e nome usados em `availableService` no Schema.org. */
  readonly schemaType: ServiceSchemaType;
  readonly schemaName: string;
}

/** Catálogo único: alimenta os cards da seção Serviços e o JSON-LD Physician. */
export const SERVICES: readonly ClinicService[] = [
  {
    title: 'Consulta em Pneumologia',
    description:
      'Avaliação especializada da saúde respiratória — investigação dos sintomas, histórico clínico e conduta individualizada.',
    modality: 'Presencial & On-line',
    message: 'Olá! Gostaria de agendar uma Consulta em Pneumologia com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: consulta em Pneumologia',
    icon: [
      'M12 3v7',
      'M12 6.5c-1.4-1.6-3.3-2.2-4.8-1.4C5.7 5.9 5 7.7 5 10v4.4C5 16.4 6.6 18 8.6 18c1.8 0 3.4-1.2 3.4-2.9',
      'M12 6.5c1.4-1.6 3.3-2.2 4.8-1.4C18.3 5.9 19 7.7 19 10v4.4c0 2-1.6 3.6-3.6 3.6-1.8 0-3.4-1.2-3.4-2.9',
    ],
    schemaType: 'MedicalProcedure',
    schemaName: 'Consulta em Pneumologia',
  },
  {
    title: 'Avaliação de Alergias e Imunidade',
    description:
      'Investigação clínica de sintomas alérgicos recorrentes e condições relacionadas à resposta imunológica.',
    modality: 'Presencial & On-line',
    message: 'Olá! Gostaria de agendar uma Avaliação de Alergias com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: avaliação de alergias',
    icon: [
      'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
      'm9 12 2 2 4-4',
    ],
    schemaType: 'MedicalProcedure',
    schemaName: 'Avaliação de Alergias e Alterações da Imunidade',
  },
  {
    title: 'Espirometria',
    description:
      'Exame para avaliar a função pulmonar e auxiliar na investigação e acompanhamento de doenças respiratórias.',
    modality: 'Presencial',
    message: 'Olá! Gostaria de agendar uma Espirometria com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: espirometria',
    icon: [
      'M12.8 19.6A2 2 0 1 0 14 16H2',
      'M17.5 8a2.5 2.5 0 1 1 2 4H2',
      'M9.8 4.4A2 2 0 1 1 11 8H2',
    ],
    schemaType: 'MedicalTest',
    schemaName: 'Espirometria',
  },
  {
    title: 'Imunoterapia',
    description:
      'Tratamento individualizado para condições alérgicas específicas, conforme avaliação e protocolo da médica.',
    modality: 'Presencial',
    message: 'Olá! Gostaria de saber mais sobre Imunoterapia com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: saber mais sobre imunoterapia',
    icon: ['m18 2 4 4', 'm17 7 3-3', 'M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5z', 'm9 11 4 4', 'm5 19-3 3', 'm14 4 6 6'],
    schemaType: 'MedicalTherapy',
    schemaName: 'Imunoterapia',
  },
  {
    title: 'Acompanhamento Respiratório Crônico',
    description:
      'Controle e monitoramento contínuo de asma, bronquite, DPOC e outras condições que exijam acompanhamento periódico.',
    modality: 'Presencial',
    message: 'Olá! Gostaria de agendar um Acompanhamento de Doença Respiratória Crônica.',
    ariaLabel: 'Agendar no WhatsApp: acompanhamento respiratório',
    icon: ['M22 12h-4l-3 9L9 3l-3 9H2'],
    schemaType: 'MedicalProcedure',
    schemaName: 'Acompanhamento de Doenças Respiratórias Crônicas',
  },
  {
    title: 'Avaliação de Risco Cirúrgico',
    description:
      'Avaliação clínica pré-operatória das condições gerais do paciente e dos possíveis riscos relacionados à cirurgia.',
    modality: 'Presencial',
    message: 'Olá! Gostaria de agendar uma Avaliação de Risco Cirúrgico com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: avaliação de risco cirúrgico',
    icon: [
      'M9 2h6a1 1 0 0 1 1 1v2H8V3a1 1 0 0 1 1-1z',
      'M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2',
      'm9 13 2 2 4-4',
    ],
    schemaType: 'MedicalProcedure',
    schemaName: 'Avaliação de Risco Cirúrgico',
  },
  {
    title: 'Polissonografia',
    description:
      'Exame para avaliar a qualidade do sono e investigar alterações respiratórias ou distúrbios do sono.',
    modality: 'Presencial',
    message: 'Olá! Gostaria de agendar uma Polissonografia com a Dra. Anne Valéria.',
    ariaLabel: 'Agendar no WhatsApp: polissonografia',
    icon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
    schemaType: 'MedicalTest',
    schemaName: 'Polissonografia',
  },
];
