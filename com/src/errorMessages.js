export const ERROR_MESSAGES = {
  AUTH: {
    MISSING_FIELDS: '🙏🏻 Por favor, completa todos los campos obligatorios del formulario 🫶🏻',
    
    INVALID_NAME: '❌ Introduce tu nombre y apellido válidos (solo letras, mínimo dos palabras) 🙏🏻',
    INVALID_EMAIL: '❌ Introduce un correo electrónico válido 🙏🏻',
    INVALID_PHONE: '❌ Introduce un número de teléfono válido, 9 dígitos sin guiones ni letras 🙏🏻',
    INVALID_PASSWORD: '❌ La contraseña debe tener al menos 6 caracteres 🙏🏻',
    
    EMAIL_ALREADY_EXISTS: '⚠️ Ya existe una cuenta con ese correo electrónico 🥲',
    PHONE_ALREADY_EXISTS: '⚠️ Ya existe una cuenta registrada con ese número de teléfono 🥲',

    USER_NOT_FOUND: '⁉️ No existe ningún usuario registrado con esos datos 🥲',    
    INVALID_CREDENTIALS: '❌ Credenciales inválidas 😵',

    NOT_AUTHORIZED: '⛔️ No autorizado, se requiere autenticación ❌',
    NOT_AUTHORIZED_TOKEN: '⛔️ Token inválido o caducado 💥',
  },
  TRIP: {
    MISSING_FIELDS: '🙏🏻 Por favor, completa todos los campos obligatorios del viaje 🫶🏻',
    
    TITLE_REQUIRED: '🗺️ El título del viaje es obligatorio 😅',
    DESTINATION_REQUIRED: '📍 El destino del viaje es obligatorio 🛫',
    INVALID_BUDGET: '💶 El presupuesto debe ser un número entero mayor a 0 🤑',
    INVALID_DATES: '📅 La fecha de fin no puede ser anterior a la fecha de inicio ⁉️',
    INVALID_DESCRIPTION: '⚠️ La descripción debe ser un texto o dejarse vacía ⚠️',

    FORBIDDEN_ACCESS: '⛔️ No tienes acceso a este viaje 🚫',
    FORBIDDEN_MANAGE_MEMBERS: '⛔️ Solo el creador del viaje puede gestionar participantes 🚫',
    FORBIDDEN_EDIT: '⛔️ No tienes permisos para editar este viaje (solo el creador) 🚫',
    FORBIDDEN_DELETE: '⛔️ No tienes permisos para eliminar este viaje (solo el creador) 🚫',
    FORBIDDEN_REMOVE_OWNER: '⛔️ No puedes eliminar al creador del viaje 🚫',
    NOT_MEMBER: '🚫 El usuario no forma parte de este viaje ⁉️',
    PENDING_SETTLEMENTS: '⚠️ No se puede expulsar a este participante porque tiene gastos o deudas registradas en el viaje 🤑',

    INVALID_ID: '❌ ID de viaje no válido ⁉️',
    NOT_FOUND: '⁉️ Viaje no encontrado ❌',
    NOT_MATCHING_NAME: '⁉️ El nombre introducido no coincide con el título del viaje ⁉️',
  },
  INVITATION: {
    MEMBER_PHONE_REQUIRED: '📱 Debes indicar el teléfono del participante',
    USER_NOT_REGISTERED: '🙈 No existe ningún usuario registrado con ese número de teléfono',
    CANNOT_INVITE_SELF: '⚠️ No puedes invitarte a ti mismo al viaje',
    ALREADY_MEMBER: '‼️ El usuario ya forma parte de este viaje',
    PENDING_INVITATION: '📬 El usuario ya tiene una invitación pendiente de aceptar',
    NOT_FOUND: '📭 No se ha encontrado ninguna invitación pendiente',
    FORBIDDEN_ACTION: '⛔️ No tienes permiso para responder o cancelar esta invitación',
  },
  EXPENSE: {
    MISSING_FIELDS: '🙏🏻 Por favor, completa todos los campos obligatorios',
    INVALID_AMOUNT: '💶 Debes indicar un importe válido superior a 0',
    INVALID_TITLE: '❌ El concepto del gasto no puede estar vacío',
    INVALID_CATEGORY: '⚠️ Debes indicar una categoría válida',
    INVALID_EXPENSE_TYPE: '⚠️ El tipo de gasto debe ser personal o compartido',
    INVALID_DATE: '📅 Debes indicar una fecha válida',
    INVALID_PAID_BY: '⚠️ Debes indicar un usuario válido',
    SPLIT_MISMATCH: '⁉️ La suma de las partes no coincide con el importe total del gasto',
    NOT_FOUND: '💸 Gasto no encontrado',
    FORBIDDEN_ACTION: '⛔️ No tienes permiso para modificar o eliminar este gasto',
  },
  SETTLEMENT: {
    MISSING_PAYER: '👤 Selecciona quién realiza el pago 💸', 
    MISSING_RECIPIENT: '👤 Selecciona quién recibe el pago 💸',
    INVALID_AMOUNT: '💶 El importe de la liquidación debe ser superior a 0 🤑',
    SAME_USER: '❌ El pagador y el receptor no pueden ser la misma persona ⁉️',
    
    NOT_FOUND: '⚠️ Liquidación no encontrada ⁉️',
    FORBIDDEN_ACTION: '⛔️ No tienes permiso para registrar o revertir esta liquidación⛔️',
  },
  COMMON: {
    ROUTE_NOT_FOUND: '⛔️ Ruta no encontrada',
    INVALID_ID: '❌ Identificador no válido',
    INTERNAL_SERVER_ERROR: '💥 Error interno del servidor',
  },
};