/**
 * Textos da interface em português (Brasil). Variáveis, rotas e schema do banco permanecem em inglês no código.
 */
export const pt = {
  common: {
    loading: "Carregando…",
  },

  meta: {
    title: "Fortim",
    description: "Reservas da casa de férias da família",
  },

  nav: {
    brand: "Fortim",
    dashboard: "Painel",
    calendar: "Calendário",
    rooms: "Quartos",
    myBookings: "Minhas reservas",
    rules: "Regras",
    admin: "Administração",
    access: "Acessos",
    roomsAdmin: "Quartos (admin)",
    signOut: "Sair",
    requestAccess: "Solicitar acesso",
    signIn: "Entrar",
  },

  home: {
    title: "Bem-vindo ao Fortim",
    subtitle:
      "Este aplicativo ajuda a família a combinar estadias no Fortim com um calendário claro e reservas simples.",
    signIn: "Entrar",
  },

  login: {
    title: "Entrar",
    subtitle: "Use sua conta familiar convidada.",
    email: "E-mail",
    password: "Senha",
    submit: "Continuar",
    needAccount: "Precisa de uma conta?",
    requestAccess: "Solicitar acesso",
    forgotPassword: "Esqueci minha senha",
    /** Shown after successful password reset (`?message=`). */
    passwordUpdatedMessage: "Senha atualizada",
  },

  forgotPassword: {
    title: "Recuperar senha",
    subtitle:
      "Informe seu e-mail. Se existir uma conta, enviaremos um link para redefinir a senha.",
    submit: "Enviar link",
    backToLogin: "Voltar para entrar",
    success:
      "Se o e-mail estiver cadastrado, você receberá um link em instantes. Verifique a caixa de spam.",
  },

  resetPassword: {
    pageTitle: "Nova senha",
    pageSubtitle: "Defina uma nova senha para sua conta.",
    checking: "Verificando o link…",
    invalidLinkTitle: "Este link é inválido ou expirou.",
    invalidLinkHelp: "Solicite um novo link em",
    forgotPasswordLink: "Recuperar senha",
    invalidLinkRest: "ou entre com sua conta.",
    signInLink: "Entrar",
    noSessionTitle: "Não foi possível confirmar sua sessão.",
    noSessionBody: "Abra o link do e-mail novamente ou solicite um novo link de recuperação.",
    goToSignIn: "Ir para entrar",
    newPassword: "Nova senha",
    confirmPassword: "Confirmar senha",
    saving: "Salvando…",
    submit: "Salvar nova senha",
  },

  requestAccessPage: {
    title: "Solicitar acesso",
    subtitle:
      "Peça um convite para o app de reservas da família. Um administrador vai analisar e enviar o link por e-mail se aprovado.",
    success:
      "Obrigado — sua solicitação foi enviada. Fique de olho na caixa de entrada para o convite após a aprovação.",
    duplicate:
      "Este e-mail já tem uma solicitação registrada. Se você foi aprovado, confira o convite no e-mail ou tente entrar.",
    fullName: "Nome completo",
    email: "E-mail",
    messageOptional: "Mensagem (opcional)",
    messagePlaceholder: "Algo que os administradores devam saber",
    submit: "Enviar solicitação",
    alreadyHaveAccount: "Já tem uma conta?",
    signIn: "Entrar",
  },

  setPassword: {
    pageTitle: "Definir sua senha",
    pageSubtitle: "Escolha uma senha para sua conta. Você a usará para entrar daqui em diante.",
    checking: "Verificando seu link de convite…",
    invalidLinkTitle: "Este link é inválido ou expirou.",
    invalidLinkHelp: "Peça um novo convite a um administrador, ou",
    signInLink: "entre",
    invalidLinkRest: "se já concluiu o cadastro.",
    noSessionTitle: "Nenhuma sessão ativa a partir do seu convite.",
    noSessionBody:
      "Abra o link do e-mail novamente. Se continuar falhando, peça para reenviarem o convite.",
    goToSignIn: "Ir para entrar",
    newPassword: "Nova senha",
    confirmPassword: "Confirmar senha",
    saving: "Salvando…",
    submit: "Salvar senha e continuar",
  },

  dashboard: {
    title: "Painel",
    quickActions: "Ações rápidas",
    viewCalendar: "Ver calendário",
    browseRooms: "Ver quartos",
    bookStay: "Reservar estadia",
    myBookings: "Minhas reservas",
    upcomingTitle: "Próximas reservas",
    noUpcoming: "Nenhuma reserva futura ainda.",
    room: "Quarto",
    unknownRoom: "Quarto desconhecido",
    noNotes: "Sem observações",
  },

  calendarPage: {
    title: "Calendário compartilhado",
    subtitle:
      "A disponibilidade é mostrada por quarto. Dias em vermelho estão indisponíveis; em verde, disponíveis.",
    noProperty: "Nenhuma propriedade configurada.",
    familyBooking: "Reserva familiar",
    unavailable: "Indisponível",
  },

  calendarBlockReason: {
    booked: (label: string) => `Reservado: ${label}`,
    blackout: (label: string) => `Bloqueio: ${label}`,
  },

  calendarUi: {
    previous: "Anterior",
    next: "Próximo",
    bookThisRoom: "Reservar este quarto",
    available: "Disponível",
    startDateBlocked: "Data de entrada indisponível:",
    endDateBlocked: "Data de saída indisponível:",
    continueBooking: "Continuar para a reserva",
  },

  calendarReserve: {
    exitMode: "Sair do modo reserva",
    enterMode: "Reservar",
    clearAll: "Limpar tudo",
    clearRoom: "Limpar este quarto",
    switchRoomTitle: "Selecionar neste quarto?",
    switchRoomBody:
      "Você já tem dias selecionados em outro(s) quarto(s). Para selecionar aqui, limpe as outras seleções ou cancele.",
    switchRoomConfirm: "Limpar outros e selecionar aqui",
    switchRoomCancel: "Cancelar",
    summaryHint:
      "Selecione dias disponíveis; arraste para intervalos contínuos. Vários quartos e vários intervalos por quarto são permitidos.",
    confirmBooking: "Confirmar reserva",
    dragHint: "Segure e arraste em células livres do mesmo quarto para selecionar um intervalo.",
    unavailableDay: "Este dia está indisponível para reserva.",
    contiguousRequired: "A seleção deve ser um intervalo contínuo apenas com dias disponíveis.",
    noSelection: "Nenhuma reserva selecionada.",
    validationPending: "Corrija os problemas acima antes de confirmar.",
    summaryNights: (n: number) => `${n} noite(s)`,
    summaryRange: (start: string, endExclusive: string) => `${start} até ${endExclusive}`,
  },

  roomsPage: {
    title: "Quartos",
    browseSubtitle: (propertyName: string) =>
      `Veja os quartos em ${propertyName}. Escolha um quarto para iniciar uma reserva.`,
    noProperty: "Nenhuma propriedade configurada. Execute as migrações e o seed do Supabase.",
    noRooms: "Nenhum quarto ativo ainda. Peça a um administrador para cadastrar quartos.",
  },

  roomCard: {
    noPhoto: "Sem foto ainda",
    sleeps: (n: string | number) => `Capacidade: ${n}`,
    capacityAtMost: (n: number) => `Até ${n} pessoas`,
    capacityUnknown: "Capacidade não informada",
    emDash: "—",
    noDescription: "Sem descrição ainda.",
    bookRoom: "Reservar este quarto",
  },

  bookingsPage: {
    title: "Minhas reservas",
    noBookings: "Nenhuma reserva ainda.",
    statusUpcoming: "Futura",
    statusPast: "Concluída",
    guests: (n: string | number) => `Hóspedes: ${n}`,
    guestsNA: "Hóspedes: —",
    unknownRoom: "Quarto desconhecido",
    noNotes: "Sem observações",
  },

  cancelBooking: {
    button: "Cancelar reserva",
    pending: "Cancelando…",
    confirm: "Cancelar esta reserva? Isso não pode ser desfeito.",
  },

  bookingsNewPage: {
    title: "Reservar estadia",
    subtitle: "Selecione um quarto e escolha as datas de entrada e saída.",
    noProperty: "Nenhuma propriedade configurada. Execute o seed SQL primeiro.",
    noRooms: "Nenhum quarto ativo. Peça a um administrador para configurar os quartos.",
  },

  bookingForm: {
    room: "Quarto",
    selectRoom: "Selecione um quarto",
    sleepsSuffix: (n: number) => ` (${n} hóspedes)`,
    checkIn: "Entrada",
    checkout: "Saída",
    guestCount: "Número de hóspedes (opcional)",
    notes: "Observações (opcional)",
    notesPlaceholder: "Observações sobre a estadia",
    submit: "Confirmar reserva",
  },

  rulesPage: {
    title: "Regras da casa e da reserva",
    bookingConstraints: "Limites de reserva",
    minNights: "Noites mínimas",
    maxNights: "Noites máximas",
    maxNightsNone: "Sem máximo",
    turnoverDays: "Dias de folga (limpeza)",
    houseRules: "Regras da casa",
    noHouseRules: "Ainda não há regras da casa.",
  },

  adminPage: {
    title: "Administração",
    noProperty: "Nenhuma propriedade encontrada. Execute o seed primeiro.",
    blackoutTitle: "Criar bloqueio no calendário",
    blackoutStartDate: "Data inicial",
    blackoutEndDate: "Data final",
    blackoutSave: "Salvar bloqueio",
    reasonPlaceholder: "Motivo (opcional)",
    bookingRulesTitle: "Regras de reserva",
    minNights: "Noites mínimas",
    maxNights: "Noites máximas (opcional)",
    turnoverDays: "Dias de folga",
    updateRules: "Atualizar regras",
    accessRequestsTitle: "Solicitações de acesso",
    accessRequestsHint: "Analise pedidos de cadastro, envie convites por e-mail ou recuse.",
    openAccessQueue: "Abrir fila de acessos →",
    roomsTitle: "Quartos",
    roomsHint: "Crie quartos, envie fotos e defina disponibilidade.",
    manageRooms: "Gerenciar quartos →",
    houseRulesContent: "Texto das regras da casa",
    saveHouseRules: "Salvar regras da casa",
    membersTitle: "Membros e papéis",
    save: "Salvar",
    allBookings: "Todas as reservas",
    unknownMember: "Membro desconhecido",
    roleMember: "Membro",
    roleAdmin: "Administrador",
  },

  adminAccessPage: {
    title: "Solicitações de acesso",
    subtitle:
      "Ao aprovar, enviamos o convite por e-mail do Supabase (exige chave service role no servidor). Ao recusar, o pedido é encerrado sem convite.",
    sectionPending: "Pendentes",
    sectionApproved: "Aprovadas",
    sectionRejected: "Recusadas",
    noRequests: "Nenhuma solicitação ainda.",
    approveInvite: "Aprovar e convidar",
    reject: "Recusar",
    requestedPrefix: "Solicitado em",
    emptyName: "—",
  },

  adminRoomsPage: {
    title: "Gerenciar quartos",
    back: "Voltar à administração",
    addTitle: "Adicionar quarto",
    addHint:
      "O slug aparece nas URLs e deve ser único (minúsculas, hífens). Fotos: JPEG, PNG, WebP ou GIF, máx. 2 MB.",
    name: "Nome",
    slug: "Slug",
    sleeps: "Capacidade",
    status: "Status",
    active: "Ativo",
    inactive: "Inativo",
    description: "Descrição",
    descPlaceholder: "Breve descrição para os hóspedes",
    photoOptional: "Foto (opcional)",
    create: "Criar quarto",
    existing: "Quartos existentes",
    noneYet: "Nenhum quarto ainda. Crie um acima.",
    noPhoto: "Sem foto",
    newPhotoOptional: "Nova foto (opcional)",
    removePhoto: "Remover foto atual",
    saveChanges: "Salvar alterações",
    noProperty: "Nenhuma propriedade encontrada. Execute o seed primeiro.",
    placeholderName: "Quarto Azul",
    placeholderSlug: "quarto-azul",
    placeholderSleeps: "Opcional",
  },

  validations: {
    passwordMin: "Use pelo menos 8 caracteres.",
    passwordsMismatch: "As senhas não coincidem.",
    fullName: "Digite seu nome.",
    email: "Digite um e-mail válido.",
    slugRequired: "O slug é obrigatório.",
    slugFormat: "Use apenas letras minúsculas, números e hífens simples.",
    invalidProperty: "Propriedade inválida.",
    invalidRoom: "Quarto inválido.",
    roomIdUuid: "O identificador do quarto deve ser um UUID válido.",
    checkoutAfterCheckin: "A saída deve ser depois da entrada.",
    roomName: "Informe o nome do quarto.",
  },

  errors: {
    invalidRequest: "Solicitação inválida.",
    requestNotFound: "Solicitação não encontrada.",
    alreadyHandled: "Esta solicitação já foi tratada.",
    invitesNeedServiceRole: "Convites exigem SUPABASE_SERVICE_ROLE_KEY no servidor.",
    duplicateEmail:
      "Esse e-mail já possui uma conta. A pessoa pode usar “Esqueci a senha” no Supabase ou entrar se já souber a senha.",
    roomNotFound: "Quarto não encontrado.",
    invalidRoomData: "Dados do quarto inválidos.",
    slugExists: "Já existe um quarto com este slug. Escolha outro.",
    slugExistsShort: "Já existe um quarto com este slug.",
    couldNotCreateRoom: "Não foi possível criar o quarto.",
    invalidBooking: "Reserva inválida.",
    invalidBookingDetails: "Detalhes da reserva inválidos.",
    bookingCancelFailed:
      "Não foi possível cancelar esta reserva (não encontrada, estadia passada ou já iniciada).",
  },

  flash: {
    inviteApproved: "Convite enviado e solicitação aprovada.",
    requestRejected: "Solicitação recusada.",
    bookingCreated: "Reserva criada.",
    bookingCancelled: "Reserva cancelada.",
    blackoutSaved: "Bloqueio salvo.",
    bookingRulesUpdated: "Regras de reserva atualizadas.",
    houseRulesUpdated: "Regras da casa atualizadas.",
    memberRoleUpdated: "Papel do membro atualizado.",
    roomCreated: "Quarto criado.",
    roomUpdated: "Quarto atualizado.",
  },

  bookingRulesValidation: {
    minNights: (n: number) => `Este quarto exige pelo menos ${n} noite(s).`,
    maxNights: (n: number) => `Este quarto permite no máximo ${n} noite(s).`,
  },

  booking: {
    selectActiveRoom: "Selecione um quarto ativo.",
    turnoverViolation: (n: number) =>
      `Esta estadia viola ${n} dia(s) de folga entre reservas.`,
    blackoutOverlap: "As datas selecionadas coincidem com um período de bloqueio.",
    overlapBooked: "Essas datas já estão reservadas.",
    uuidSubmitError:
      "Falha na reserva: foi enviado um identificador inválido (propriedade, quarto ou usuário).",
  },

  photos: {
    tooLarge: "A foto deve ter no máximo 2 MB.",
    invalidType: "A foto deve ser JPEG, PNG, WebP ou GIF.",
  },

  signupStatusLabel: {
    pending: "Pendente",
    approved: "Aprovada",
    rejected: "Recusada",
  },
} as const;
