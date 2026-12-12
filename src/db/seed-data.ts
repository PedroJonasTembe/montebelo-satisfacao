import type { ChoiceOption } from "./schema";

type Q = {
  key: string;
  type: "RATING" | "NPS" | "TEXT" | "CHOICE";
  pt: string;
  en: string;
  required?: boolean;
  isOverall?: boolean;
  options?: ChoiceOption[];
};

type AreaSeed = {
  slug: string;
  namePt: string;
  nameEn: string;
  descPt: string;
  descEn: string;
  icon: string;
  questions: Q[];
};

const rating = (key: string, pt: string, en: string, extra: Partial<Q> = {}): Q => ({
  key,
  type: "RATING",
  pt,
  en,
  ...extra,
});

const common: Q[] = [
  {
    key: "recomendacao",
    type: "NPS",
    pt: "Recomendaria o Montebelo Indy a um amigo ou colega?",
    en: "How likely are you to recommend Montebelo Indy to a friend or colleague?",
  },
  {
    key: "motivo",
    type: "CHOICE",
    pt: "Qual o motivo da sua visita?",
    en: "What was the reason for your visit?",
    required: false,
    options: [
      { value: "lazer", pt: "Lazer", en: "Leisure" },
      { value: "negocios", pt: "Negócios", en: "Business" },
      { value: "evento", pt: "Evento", en: "Event" },
      { value: "outro", pt: "Outro", en: "Other" },
    ],
  },
  {
    key: "comentario",
    type: "TEXT",
    pt: "O que mais gostou e o que podemos melhorar?",
    en: "What did you like most and what can we improve?",
    required: false,
  },
];

export const AREAS: AreaSeed[] = [
  {
    slug: "hotel",
    namePt: "Hotel em geral",
    nameEn: "Hotel overall",
    descPt: "Estadia, quarto ou villa, recepção e espaços",
    descEn: "Your stay, room or villa, reception and grounds",
    icon: "hotel",
    questions: [
      {
        key: "alojamento",
        type: "CHOICE",
        pt: "Onde ficou alojado?",
        en: "Where did you stay?",
        options: [
          { value: "quarto", pt: "Quarto", en: "Room" },
          { value: "villa", pt: "Villa", en: "Villa" },
        ],
      },
      rating("rececao", "Recepção (check-in e check-out)", "Reception (check-in and check-out)"),
      rating("conforto", "Conforto do quarto ou villa", "Comfort of your room or villa"),
      rating("limpeza", "Limpeza", "Cleanliness"),
      rating("equipa", "Simpatia e profissionalismo da equipa", "Friendliness and professionalism of the staff"),
      rating("piscinas", "Piscinas e espaços exteriores", "Pools and outdoor areas", { required: false }),
      rating("qualidade_preco", "Relação qualidade/preço", "Value for money"),
      rating("geral", "Satisfação geral com a estadia", "Overall satisfaction with your stay", { isOverall: true }),
      ...common,
    ],
  },
  {
    slug: "restaurante",
    namePt: "Restaurante Forno do Indy",
    nameEn: "Forno do Indy Restaurant",
    descPt: "Refeições, Lobby Bar, bar da piscina e serviço de quartos",
    descEn: "Meals, Lobby Bar, pool bar and room service",
    icon: "restaurant",
    questions: [
      {
        key: "servico_rest",
        type: "CHOICE",
        pt: "Que serviço utilizou?",
        en: "Which service did you use?",
        options: [
          { value: "pequeno_almoco", pt: "Pequeno-almoço", en: "Breakfast" },
          { value: "almoco", pt: "Almoço", en: "Lunch" },
          { value: "jantar", pt: "Jantar", en: "Dinner" },
          { value: "buffet_domingo", pt: "Buffet de domingo", en: "Sunday buffet" },
          { value: "lobby_bar", pt: "Lobby Bar", en: "Lobby Bar" },
          { value: "bar_piscina", pt: "Bar da piscina", en: "Pool bar" },
          { value: "room_service", pt: "Serviço de quartos", en: "Room service" },
        ],
      },
      rating("qualidade_pratos", "Qualidade dos pratos", "Quality of the food"),
      rating("variedade", "Variedade da carta ou do buffet", "Variety of the menu or buffet"),
      rating("rapidez", "Rapidez do serviço", "Speed of service"),
      rating("atendimento", "Atendimento", "Service and attention"),
      rating("ambiente", "Ambiente", "Atmosphere"),
      rating("qualidade_preco", "Relação qualidade/preço", "Value for money"),
      rating("geral", "Satisfação geral com a refeição", "Overall satisfaction with your meal", { isOverall: true }),
      ...common,
    ],
  },
  {
    slug: "eventos",
    namePt: "Eventos",
    nameEn: "Events",
    descPt: "Conferências, reuniões, casamentos e festas",
    descEn: "Conferences, meetings, weddings and parties",
    icon: "events",
    questions: [
      {
        key: "tipo_evento",
        type: "CHOICE",
        pt: "Que tipo de evento?",
        en: "What type of event?",
        options: [
          { value: "conferencia", pt: "Conferência ou congresso", en: "Conference or congress" },
          { value: "reuniao", pt: "Reunião", en: "Meeting" },
          { value: "casamento", pt: "Casamento", en: "Wedding" },
          { value: "festa", pt: "Festa", en: "Party" },
          { value: "outro", pt: "Outro", en: "Other" },
        ],
      },
      rating("organizacao", "Organização e cumprimento do programa", "Organisation and keeping to the programme"),
      rating("salas", "Salas e equipamento audiovisual", "Rooms and audiovisual equipment"),
      rating("catering", "Catering e coffee breaks", "Catering and coffee breaks"),
      rating("apoio", "Apoio da equipa de eventos", "Support from the events team"),
      rating("geral", "Satisfação geral com o evento", "Overall satisfaction with the event", { isOverall: true }),
      ...common,
    ],
  },
  {
    slug: "spa",
    namePt: "Montebelo Health Club & Spa",
    nameEn: "Montebelo Health Club & Spa",
    descPt: "Ginásio, aulas, tratamentos, sauna e ténis",
    descEn: "Gym, classes, treatments, sauna and tennis",
    icon: "spa",
    questions: [
      {
        key: "servico_spa",
        type: "CHOICE",
        pt: "Que serviço utilizou?",
        en: "Which service did you use?",
        options: [
          { value: "ginasio", pt: "Ginásio", en: "Gym" },
          { value: "aulas", pt: "Aulas de grupo", en: "Group classes" },
          { value: "tratamento", pt: "Massagem ou tratamento", en: "Massage or treatment" },
          { value: "sauna", pt: "Sauna e banho turco", en: "Sauna and Turkish bath" },
          { value: "tenis", pt: "Ténis", en: "Tennis" },
          { value: "cabeleireiro", pt: "Cabeleireiro", en: "Hairdresser" },
        ],
      },
      rating("instalacoes", "Instalações e equipamentos", "Facilities and equipment"),
      rating("limpeza", "Limpeza", "Cleanliness"),
      rating("tratamentos", "Tratamentos e serviços", "Treatments and services"),
      rating("profissionais", "Atendimento dos profissionais", "Attention from the professionals"),
      rating("ambiente", "Ambiente e tranquilidade", "Atmosphere and tranquillity"),
      rating("geral", "Satisfação geral", "Overall satisfaction", { isOverall: true }),
      ...common,
    ],
  },
];

export const TOUCHPOINTS = [
  { code: "rec", name: "Recepção" },
  { code: "quarto", name: "Quartos" },
  { code: "villa", name: "Villas" },
  { code: "forno", name: "Forno do Indy" },
  { code: "lobby", name: "Lobby Bar" },
  { code: "piscina", name: "Bar da piscina" },
  { code: "congresso", name: "Centro de congressos" },
  { code: "spa", name: "Health Club & Spa" },
];

export const DEFAULT_SETTINGS = {
  traffic_light: { green: 85, yellow: 70, minResponses: 10 },
  review_links: { google: "", tripadvisor: "" },
};
