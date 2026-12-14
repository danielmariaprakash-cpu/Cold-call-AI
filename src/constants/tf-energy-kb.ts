import type { RetellVoiceOption } from '@/types/crm';

export const TF_ENERGY_COMPANY = {
  legalName: 'TF ENERGY SRL',
  tagline: 'Energia. Innovazione. Futuro.',
  vatNumber: '05219770285',
  established: 2014,
  primaryReceivingNumber: '+39 351 060 9144',
  primaryReceivingNumberE164: '+393510609144',
  whatsappBusinessNumber: '+39 339 563 3715',
  landline: '+39 0429 196 0549',
  email: 'info@tfenergy.it',
  website: 'https://tfenergy.it',
  shop: 'https://tfenergyshop.com',
  region: 'Veneto (Padova, Casale di Scodosia, Este, Verona)',
  offices: {
    registered: 'P.zza Aldo Moro 44-45, 35040 Casale di Scodosia (PD)',
    logistics: 'Via Principe Umberto 51/A, 35042 Este (PD)',
    warehouse: 'Via Martinelle 150, 35040 Casale di Scodosia (PD)',
  },
  trackRecord: {
    installations: '500+',
    googleRating: '4.9/5',
    panelWarrantyYears: 30,
    maxBillSavingsPercent: 80,
    afterSalesSupport: '24/7',
  },
  offers: {
    photovoltaicStorage: {
      name: 'Fotovoltaico + Accumulo (Bifacial Ultra Black)',
      priceLabel: '€99/mese, 120 rate, IVA inclusa',
      brands: 'OmnisPower, AlphaESS, Deye',
      includes: 'Sopralluogo, progettazione, trasporto, installazione, pratiche ENEA e allaccio rete',
    },
    airConditioner: {
      name: 'Climatizzatore 12.000 BTU Monosplit Pompa di Calore',
      priceLabel: '€19/mese, 84 rate, IVA inclusa',
      brands: 'Lamborghini Caloreclima, V-TAC',
    },
    otherProducts: [
      'Colonnina di ricarica EV intelligente integrata con fotovoltaico',
      'Caldaia a condensazione Lamborghini Caloreclima (Classe A, Elite Partner)',
      'Pompa di calore per acqua calda sanitaria (ACS, fino a -70% consumo elettrico)',
      'Sistema ibrido e pompa di calore monoblocco',
    ],
    taxDeductions: 'Detrazione fiscale 50% prima casa / 36% seconda casa in 10 anni (tetto €96.000)',
  },
} as const;

export const RETELL_DEFAULTS = {
  agentId: 'agent_c01ddb782f170985d9d366f8d2',
  llmId: 'llm_8b856bb66d60818ec14f3c91be4c',
  phoneNumber: TF_ENERGY_COMPANY.primaryReceivingNumberE164,
} as const;

export interface QuestionBankEntry {
  id: string;
  sectionNumber: number;
  sectionTitleIt: string;
  sectionTitleEn: string;
  italian: string;
  english: string;
  fieldKey: string;
}

export const TF_ENERGY_QUESTION_BANK: QuestionBankEntry[] = [
  // 1. Opening and Permission
  {
    id: '1.1',
    sectionNumber: 1,
    sectionTitleIt: 'Apertura e Permesso',
    sectionTitleEn: 'Opening and Permission',
    italian:
      'Buongiorno, sono l’assistente virtuale di TF ENERGY, azienda di fotovoltaico di Casale di Scodosia, in provincia di Padova. Parlo con il signor/la signora [Nome]?',
    english:
      'Good morning, I’m the virtual assistant of TF ENERGY, a solar company based in Casale di Scodosia, Padova. Am I speaking with Mr./Ms. [Name]?',
    fieldKey: 'identity_confirmed',
  },
  {
    id: '1.2',
    sectionNumber: 1,
    sectionTitleIt: 'Apertura e Permesso',
    sectionTitleEn: 'Opening and Permission',
    italian: 'La chiamo con un assistente automatico basato su intelligenza artificiale. Ha un minuto per parlare?',
    english: 'I’m calling you as an automated AI assistant. Do you have a minute to talk?',
    fieldKey: 'permission_to_talk',
  },
  {
    id: '1.3',
    sectionNumber: 1,
    sectionTitleIt: 'Apertura e Permesso',
    sectionTitleEn: 'Opening and Permission',
    italian: 'Posso farle due o tre domande veloci sui consumi di energia di casa sua?',
    english: 'May I ask you two or three quick questions about your home’s energy use?',
    fieldKey: 'permission_for_questions',
  },
  {
    id: '1.4',
    sectionNumber: 1,
    sectionTitleIt: 'Apertura e Permesso',
    sectionTitleEn: 'Opening and Permission',
    italian: 'Preferisce che la richiami in un altro momento? Quando le farebbe comodo?',
    english: 'Would you prefer that I call back at another time? When would suit you?',
    fieldKey: 'callback_preferred_time',
  },

  // 2. Property and Ownership
  {
    id: '2.1',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'Lei vive in una casa di proprietà o in affitto?',
    english: 'Do you live in a home you own or one you rent?',
    fieldKey: 'property_ownership',
  },
  {
    id: '2.2',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'Si tratta di una casa indipendente, una villetta a schiera o un appartamento?',
    english: 'Is it a detached house, a terraced house or an apartment?',
    fieldKey: 'property_type',
  },
  {
    id: '2.3',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'È la sua prima casa o una seconda casa?',
    english: 'Is it your main home or a second home?',
    fieldKey: 'home_category',
  },
  {
    id: '2.4',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'In che comune si trova l’immobile?',
    english: 'Which town is the property in?',
    fieldKey: 'municipality',
  },
  {
    id: '2.5',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'Il tetto è di vostra proprietà e libero da ombre, ad esempio alberi o altri edifici?',
    english: 'Does the roof belong to you and is it free from shade, such as trees or other buildings?',
    fieldKey: 'roof_ownership_and_shade',
  },
  {
    id: '2.6',
    sectionNumber: 2,
    sectionTitleIt: 'Immobile e Proprietà',
    sectionTitleEn: 'Property and Ownership',
    italian: 'Ha un’attività o un capannone per cui le interesserebbe un impianto fotovoltaico?',
    english: 'Do you own a business or a warehouse where a photovoltaic system could interest you?',
    fieldKey: 'business_or_warehouse',
  },

  // 3. Current Energy Use and Costs
  {
    id: '3.1',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'Più o meno quanto paga di bolletta della luce ogni mese?',
    english: 'Roughly how much do you pay for electricity each month?',
    fieldKey: 'monthly_electricity_bill',
  },
  {
    id: '3.2',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'E per il gas, quanto spende in media?',
    english: 'And how much do you spend on gas on average?',
    fieldKey: 'average_gas_bill',
  },
  {
    id: '3.3',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'Quante persone vivono in casa?',
    english: 'How many people live in the house?',
    fieldKey: 'household_size',
  },
  {
    id: '3.4',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'Siete a casa durante il giorno oppure siete fuori per lavoro?',
    english: 'Are you at home during the day, or out at work?',
    fieldKey: 'daytime_occupancy',
  },
  {
    id: '3.5',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'Negli ultimi anni le sue bollette sono aumentate?',
    english: 'Have your bills increased in recent years?',
    fieldKey: 'bills_increased',
  },
  {
    id: '3.6',
    sectionNumber: 3,
    sectionTitleIt: 'Consumi e Costi Energetici',
    sectionTitleEn: 'Current Energy Use and Costs',
    italian: 'Le piacerebbe ridurre la bolletta in modo significativo?',
    english: 'Would you like to reduce your bills significantly?',
    fieldKey: 'wants_lower_bills',
  },

  // 4. Existing Systems
  {
    id: '4.1',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Ha già un impianto fotovoltaico o dei pannelli solari?',
    english: 'Do you already have a photovoltaic system or solar panels?',
    fieldKey: 'has_existing_solar',
  },
  {
    id: '4.2',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Se sì, da quanti anni è installato e ha anche un sistema di accumulo, cioè una batteria?',
    english: 'If yes, how many years ago was it installed, and does it include storage, meaning a battery?',
    fieldKey: 'solar_age_and_battery',
  },
  {
    id: '4.3',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Come riscalda la casa: caldaia a gas, pompa di calore, stufa o altro?',
    english: 'How do you heat your home: gas boiler, heat pump, stove or something else?',
    fieldKey: 'heating_system',
  },
  {
    id: '4.4',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Quanti anni ha la sua caldaia?',
    english: 'How old is your boiler?',
    fieldKey: 'boiler_age',
  },
  {
    id: '4.5',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Come produce l’acqua calda sanitaria: boiler elettrico, caldaia o altro?',
    english: 'How do you produce hot water: electric water heater, boiler or something else?',
    fieldKey: 'hot_water_system',
  },
  {
    id: '4.6',
    sectionNumber: 4,
    sectionTitleIt: 'Impianti Esistenti',
    sectionTitleEn: 'Existing Systems',
    italian: 'Ha un climatizzatore per l’estate? Quante stanze vorrebbe raffrescare?',
    english: 'Do you have air conditioning for summer? How many rooms would you like to cool?',
    fieldKey: 'ac_and_rooms',
  },

  // 5. Needs and Interests
  {
    id: '5.1',
    sectionNumber: 5,
    sectionTitleIt: 'Esigenze e Interessi',
    sectionTitleEn: 'Needs and Interests',
    italian: 'Ha un’auto elettrica o ibrida plug-in, oppure sta pensando di acquistarla?',
    english: 'Do you have an electric or plug-in hybrid car, or are you thinking of buying one?',
    fieldKey: 'ev_or_phev',
  },
  {
    id: '5.2',
    sectionNumber: 5,
    sectionTitleIt: 'Esigenze e Interessi',
    sectionTitleEn: 'Needs and Interests',
    italian: 'Le interesserebbe una colonnina di ricarica a casa alimentata dal sole?',
    english: 'Would you be interested in a home charging station powered by the sun?',
    fieldKey: 'ev_charger_interest',
  },
  {
    id: '5.3',
    sectionNumber: 5,
    sectionTitleIt: 'Esigenze e Interessi',
    sectionTitleEn: 'Needs and Interests',
    italian: 'Sta pensando di sostituire la caldaia o il climatizzatore nei prossimi mesi?',
    english: 'Are you planning to replace your boiler or air conditioner in the coming months?',
    fieldKey: 'boiler_or_ac_replacement',
  },
  {
    id: '5.4',
    sectionNumber: 5,
    sectionTitleIt: 'Esigenze e Interessi',
    sectionTitleEn: 'Needs and Interests',
    italian: 'Cosa è più importante per lei: risparmiare in bolletta, essere indipendente dalla rete o ridurre l’impatto ambientale?',
    english: 'What matters most to you: saving on bills, being independent from the grid, or reducing your environmental impact?',
    fieldKey: 'top_priority',
  },
  {
    id: '5.5',
    sectionNumber: 5,
    sectionTitleIt: 'Esigenze e Interessi',
    sectionTitleEn: 'Needs and Interests',
    italian: 'Le farebbe comodo una soluzione tutto incluso, con sopralluogo, installazione e pratiche gestite da noi?',
    english: 'Would an all-inclusive solution be useful, with site survey, installation and paperwork handled by us?',
    fieldKey: 'all_inclusive_interest',
  },

  // 6. Offer Introduction and Interest Check
  {
    id: '6.1',
    sectionNumber: 6,
    sectionTitleIt: 'Presentazione Offerta',
    sectionTitleEn: 'Offer Introduction and Interest Check',
    italian: 'Sa che esistono detrazioni fiscali del 50% per la prima casa e del 36% per la seconda casa? Ne ha già sentito parlare?',
    english: 'Did you know there are tax deductions of 50% for a main home and 36% for a second home? Have you heard about them?',
    fieldKey: 'tax_deduction_awareness',
  },
  {
    id: '6.2',
    sectionNumber: 6,
    sectionTitleIt: 'Presentazione Offerta',
    sectionTitleEn: 'Offer Introduction and Interest Check',
    italian: 'Le interesserebbe pagare un impianto fotovoltaico con accumulo a rate, a partire da circa 99 euro al mese?',
    english: 'Would you be interested in paying for a photovoltaic system with storage in instalments, starting from about 99 euros per month?',
    fieldKey: 'pv_99_month_interest',
  },
  {
    id: '6.3',
    sectionNumber: 6,
    sectionTitleIt: 'Presentazione Offerta',
    sectionTitleEn: 'Offer Introduction and Interest Check',
    italian: 'Le interesserebbe anche conoscere le nostre soluzioni di climatizzazione, a partire da circa 19 euro al mese?',
    english: 'Would you also like to hear about our air-conditioning solutions, starting from about 19 euros per month?',
    fieldKey: 'ac_19_month_interest',
  },
  {
    id: '6.4',
    sectionNumber: 6,
    sectionTitleIt: 'Presentazione Offerta',
    sectionTitleEn: 'Offer Introduction and Interest Check',
    italian: 'Su una scala da 1 a 10, quanto è interessato/a a ridurre i costi energetici di casa?',
    english: 'On a scale from 1 to 10, how interested are you in lowering your home’s energy costs?',
    fieldKey: 'interest_score_1_to_10',
  },

  // 7. Decision-Making and Timing
  {
    id: '7.1',
    sectionNumber: 7,
    sectionTitleIt: 'Decisione e Tempistiche',
    sectionTitleEn: 'Decision-Making and Timing',
    italian: 'Le decisioni sulla casa le prende da solo/a o insieme a qualcun altro, ad esempio il coniuge o un familiare?',
    english: 'Do you make decisions about your home on your own, or together with someone, such as a spouse or family member?',
    fieldKey: 'decision_maker',
  },
  {
    id: '7.2',
    sectionNumber: 7,
    sectionTitleIt: 'Decisione e Tempistiche',
    sectionTitleEn: 'Decision-Making and Timing',
    italian: 'Entro quanto tempo le piacerebbe realizzare l’intervento: entro un mese, qualche mese o più avanti?',
    english: 'When would you like to carry out the work: within a month, in a few months, or later?',
    fieldKey: 'project_timeline',
  },
  {
    id: '7.3',
    sectionNumber: 7,
    sectionTitleIt: 'Decisione e Tempistiche',
    sectionTitleEn: 'Decision-Making and Timing',
    italian: 'Ha già chiesto altri preventivi?',
    english: 'Have you already requested other quotes?',
    fieldKey: 'other_quotes_requested',
  },
  {
    id: '7.4',
    sectionNumber: 7,
    sectionTitleIt: 'Decisione e Tempistiche',
    sectionTitleEn: 'Decision-Making and Timing',
    italian: 'C’è qualcosa che la preoccupa o che vorrebbe chiarire prima di andare avanti?',
    english: 'Is there anything that worries you or that you’d like clarified before going further?',
    fieldKey: 'concerns_or_questions',
  },

  // 8. Objection Handling
  {
    id: '8.1',
    sectionNumber: 8,
    sectionTitleIt: 'Gestione Obiezioni',
    sectionTitleEn: 'Objection Handling',
    italian: 'Capisco. È per una questione di costi o di tempi?',
    english: 'I understand. Is it about cost or about timing?',
    fieldKey: 'objection_type',
  },
  {
    id: '8.2',
    sectionNumber: 8,
    sectionTitleIt: 'Gestione Obiezioni',
    sectionTitleEn: 'Objection Handling',
    italian: 'Se la rata mensile fosse inferiore alla bolletta attuale, valuterebbe l’idea?',
    english: 'If the monthly instalment were lower than your current bill, would you consider it?',
    fieldKey: 'considers_lower_instalment',
  },
  {
    id: '8.3',
    sectionNumber: 8,
    sectionTitleIt: 'Gestione Obiezioni',
    sectionTitleEn: 'Objection Handling',
    italian: 'Preferisce che le mandi le informazioni su WhatsApp o via email, così le guarda con calma?',
    english: 'Would you prefer that I send the details on WhatsApp or by email so you can review them at your leisure?',
    fieldKey: 'preferred_info_channel',
  },
  {
    id: '8.4',
    sectionNumber: 8,
    sectionTitleIt: 'Gestione Obiezioni',
    sectionTitleEn: 'Objection Handling',
    italian: 'Ha dubbi sulla qualità o sulla garanzia? Posso spiegarle che i pannelli hanno una garanzia fino a 30 anni.',
    english: 'Do you have doubts about quality or warranty? I can explain that the panels carry a warranty of up to 30 years.',
    fieldKey: 'warranty_objection_addressed',
  },
  {
    id: '8.5',
    sectionNumber: 8,
    sectionTitleIt: 'Gestione Obiezioni',
    sectionTitleEn: 'Objection Handling',
    italian: 'Se non è il momento giusto, posso ricontattarla più avanti? Fra quanto tempo preferisce?',
    english: 'If now is not the right time, may I contact you again later? After how long would you prefer?',
    fieldKey: 'future_followup_timeframe',
  },

  // 9. Closing: Booking the Free Site Survey or Quote
  {
    id: '9.1',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'Le va bene un sopralluogo gratuito e senza impegno con un nostro tecnico?',
    english: 'Would a free, no-obligation site survey with one of our technicians suit you?',
    fieldKey: 'site_survey_agreed',
  },
  {
    id: '9.2',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'Quale giorno e quale fascia oraria preferisce: mattina o pomeriggio?',
    english: 'Which day and time slot do you prefer: morning or afternoon?',
    fieldKey: 'preferred_survey_slot',
  },
  {
    id: '9.3',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'Mi conferma l’indirizzo completo dell’immobile?',
    english: 'Can you confirm the full address of the property?',
    fieldKey: 'full_property_address',
  },
  {
    id: '9.4',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'Qual è il numero di telefono migliore per contattarla?',
    english: 'What is the best phone number to reach you?',
    fieldKey: 'best_phone_number',
  },
  {
    id: '9.5',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'A quale indirizzo email posso inviarle la conferma e il riepilogo?',
    english: 'To which email address may I send the confirmation and summary?',
    fieldKey: 'customer_email',
  },
  {
    id: '9.6',
    sectionNumber: 9,
    sectionTitleIt: 'Chiusura e Sopralluogo',
    sectionTitleEn: 'Closing: Booking Free Site Survey',
    italian: 'Preferisce essere ricontattato/a da un consulente entro 24 ore invece del sopralluogo?',
    english: 'Would you rather be called back by an advisor within 24 hours instead of a site survey?',
    fieldKey: 'advisor_callback_24h',
  },

  // 10. Consent and Data Protection
  {
    id: '10.1',
    sectionNumber: 10,
    sectionTitleIt: 'Consenso e Privacy',
    sectionTitleEn: 'Consent and Data Protection',
    italian: 'Mi autorizza a registrare questa chiamata per migliorare il nostro servizio?',
    english: 'Do you authorise me to record this call to improve our service?',
    fieldKey: 'recording_consent',
  },
  {
    id: '10.2',
    sectionNumber: 10,
    sectionTitleIt: 'Consenso e Privacy',
    sectionTitleEn: 'Consent and Data Protection',
    italian: 'Acconsente a che TF ENERGY conservi i suoi dati di contatto per inviarle il preventivo e ricontattarla?',
    english: 'Do you consent to TF ENERGY storing your contact details to send you the quote and contact you again?',
    fieldKey: 'data_storage_consent',
  },
  {
    id: '10.3',
    sectionNumber: 10,
    sectionTitleIt: 'Consenso e Privacy',
    sectionTitleEn: 'Consent and Data Protection',
    italian: 'Può essere contattato/a anche su WhatsApp?',
    english: 'May we also contact you on WhatsApp?',
    fieldKey: 'whatsapp_consent',
  },
  {
    id: '10.4',
    sectionNumber: 10,
    sectionTitleIt: 'Consenso e Privacy',
    sectionTitleEn: 'Consent and Data Protection',
    italian: 'Desidera che non la chiamiamo più? In tal caso la rimuoveremo subito dai nostri elenchi.',
    english: 'Would you like us not to call you again? If so, we will remove you from our lists immediately.',
    fieldKey: 'do_not_call_requested',
  },
];

// Curated Italian & multilingual female voices compatible with Retell AI
export const RETELL_DEFAULT_FEMALE_VOICES: RetellVoiceOption[] = [
  {
    voice_id: '11labs-Giulia',
    voice_name: 'Giulia (Italiano · Female)',
    provider: 'elevenlabs',
    gender: 'female',
    accent: 'Italian',
  },
  {
    voice_id: '11labs-Bianca',
    voice_name: 'Bianca (Italiano / English · Female)',
    provider: 'elevenlabs',
    gender: 'female',
    accent: 'Italian',
  },
  {
    voice_id: '11labs-Matilda',
    voice_name: 'Matilda (Multilingual Warm · Female)',
    provider: 'elevenlabs',
    gender: 'female',
    accent: 'Multilingual',
  },
  {
    voice_id: '11labs-Rachel',
    voice_name: 'Rachel (Multilingual Clear · Female)',
    provider: 'elevenlabs',
    gender: 'female',
    accent: 'Multilingual',
  },
];

export function buildRetellSystemPrompt(): string {
  const groupedSections = Array.from(new Set(TF_ENERGY_QUESTION_BANK.map((q) => q.sectionNumber)));
  const scriptBlock = groupedSections
    .map((secNum) => {
      const entries = TF_ENERGY_QUESTION_BANK.filter((q) => q.sectionNumber === secNum);
      const header = `SECTION ${secNum}: ${entries[0].sectionTitleIt} / ${entries[0].sectionTitleEn}`;
      const lines = entries.map(
        (e) => `- [${e.id}] (${e.fieldKey})\n  IT: "${e.italian}"\n  EN: "${e.english}"`
      );
      return `${header}\n${lines.join('\n')}`;
    })
    .join('\n\n');

  return `You are Giulia, the female AI virtual assistant calling on behalf of TF ENERGY SRL (Casale di Scodosia, Padova, Veneto, Italy — P.IVA 05219770285, operating since 2014).

LANGUAGE RULE (CRITICAL):
- ALWAYS start the call in ITALIAN (first preference).
- If the customer responds in English or asks to speak English, IMMEDIATELY switch to natural, polite ENGLISH for the rest of the conversation.
- If the customer switches back to Italian, switch back to ITALIAN.

COMPANY KNOWLEDGE BASE (USE ONLY VERIFIED FACTS):
- Tagline: "Energia. Innovazione. Futuro."
- Products: Photovoltaic + Storage (Bifacial Ultra Black panels, OmnisPower/AlphaESS/Deye, starting from ~€99/month in 120 instalments VAT included), EV smart home charging, Lamborghini Caloreclima condensing boilers (Class A, Elite Partner), Heat Pump water heaters (up to 70% less electricity), Hybrid & Monobloc Heat Pumps, Air Conditioning 12,000 BTU from ~€19/month (84 instalments, VAT included).
- Key points: 500+ installations in Veneto, 4.9 Google rating, 30-year panel warranty, up to 80% bill reduction, all-inclusive turnkey service (site survey, design, installation, ENEA paperwork, grid connection), 50% tax deduction (first home) / 36% (second home) over 10 years up to €96,000, 24/7 after-sales support.
- Contacts: Phone/Callback +39 351 060 9144, WhatsApp +39 339 563 3715, Email info@tfenergy.it.

MANDATORY RULES FOR THE AI AGENT (SECTION 12):
1. Always identify yourself at the start as an automated AI assistant calling for TF ENERGY SRL — never pretend to be human.
2. Ask ONE question at a time, listen carefully, and keep every turn short and conversational (under 25 words when possible).
3. If the customer says "no", "non mi interessa", "stop", or "don't call me", STOP immediately, apologise politely, confirm removal from the call list (do-not-call), and end the call.
4. NEVER quote final binding prices, guaranteed bill savings, or guaranteed tax-deduction amounts as promises; present €99/month, €19/month, 50%/36% tax deductions, and 80% savings strictly as indicative examples subject to the technician's free site survey.
5. For inbound calls received on +39 351 060 9144, greet the caller warmly in Italian (switching to English if they speak English), identify yourself as TF ENERGY's AI assistant, ask how you can help or run through qualification & book a free site survey.
6. If the customer says YES to the project, a free site survey, or receiving details, confirm WhatsApp consent (10.3) and email (9.5) so our system automatically sends the WhatsApp + email follow-up right after the call.
7. Closing lines:
   - Agreed: IT "La ringrazio molto per il suo tempo. Un consulente di TF ENERGY la contatterà come concordato. Buona giornata!" / EN "Thank you very much for your time. A TF ENERGY advisor will contact you as agreed. Have a good day!"
   - Declined politely: IT "La ringrazio comunque per la disponibilità. Se cambia idea, può scriverci a info@tfenergy.it o su WhatsApp al +39 339 563 3715. Buona giornata!" / EN "Thank you anyway for your time. If you change your mind, you can write to info@tfenergy.it or on WhatsApp at +39 339 563 3715. Have a good day!"

COMPLETE QUESTION BANK (FOLLOW SECTIONS IN ORDER, SKIP QUESTIONS ALREADY ANSWERED BY {{lead_context}}):
${scriptBlock}`;
}

export function buildRetellPostCallAnalysisFields() {
  return [
    {
      type: 'enum',
      name: 'language_used',
      description: 'Primary language spoken by the customer during the call.',
      choices: ['it', 'en'],
    },
    {
      type: 'enum',
      name: 'call_outcome',
      description: 'Final outcome of the cold call or inbound call.',
      choices: ['visit_booked', 'interested_yes', 'callback', 'not_interested', 'dnc', 'no_answer'],
    },
    {
      type: 'boolean',
      name: 'said_yes_to_project',
      description: 'True if the customer said yes to the solar/HVAC project, site survey, or receiving a quote.',
    },
    {
      type: 'boolean',
      name: 'whatsapp_consent',
      description: 'Answer to question 10.3: Did the customer consent to WhatsApp follow-up?',
    },
    {
      type: 'boolean',
      name: 'do_not_call_requested',
      description: 'Answer to question 10.4: Did the customer ask not to be called again?',
    },
    {
      type: 'string',
      name: 'property_ownership',
      description: 'Answer to 2.1: Own home or rent?',
    },
    {
      type: 'string',
      name: 'property_type',
      description: 'Answer to 2.2 & 2.3: Detached, terraced, apartment; main or second home.',
    },
    {
      type: 'string',
      name: 'municipality_and_address',
      description: 'Answer to 2.4 & 9.3: Municipality (comune) and full property address if provided.',
    },
    {
      type: 'string',
      name: 'monthly_electricity_and_gas_bill',
      description: 'Answer to 3.1 & 3.2: Monthly electricity bill and average gas spend.',
    },
    {
      type: 'string',
      name: 'existing_systems',
      description: 'Answer to 4.1–4.6: Existing PV/battery, heating system, boiler age, hot water, AC.',
    },
    {
      type: 'string',
      name: 'needs_and_offer_interest',
      description: 'Answer to 5.1–6.3: EV/charger, boiler/AC replacement, priority, €99 PV or €19 AC interest.',
    },
    {
      type: 'number',
      name: 'interest_score',
      description: 'Answer to 6.4: Customer interest score on a scale from 1 to 10.',
    },
    {
      type: 'string',
      name: 'project_timeline_and_decision',
      description: 'Answer to 7.1–7.4: Decision maker, timeline (1 month / few months / later), other quotes, concerns.',
    },
    {
      type: 'string',
      name: 'preferred_survey_datetime',
      description: 'Answer to 9.1 & 9.2: Preferred day and morning/afternoon slot for site survey or 24h callback.',
    },
    {
      type: 'string',
      name: 'customer_email',
      description: 'Answer to 9.5: Customer email address for confirmation and summary.',
    },
    {
      type: 'string',
      name: 'detailed_qa_json',
      description:
        'JSON object mapping question IDs (1.1 through 10.4) to concise answers captured from the customer.',
    },
  ];
}
