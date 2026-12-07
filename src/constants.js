export const MAX_FAMILY_BABIES = 5;
export const HISTORICAL_MODE_THRESHOLD_MONTHS = 36;
export const DEFAULT_COMMENT_PREVIEW_LIMIT = 2;

export const DONATION_CATEGORIES = [
  'Todo',
  'Pañales',
  'Ropa',
  'Juguetes',
  'Cuna/Carritos',
  'Otros',
];

export const DONATION_PUBLISH_CATEGORIES = [
  'Pañales',
  'Ropa',
  'Juguetes',
  'Cuna/Carritos',
  'Otros',
];

export const FORUM_CATEGORIES = [
  {
    id: 'RECETAS',
    emoji: '🍲',
    title: 'Recetas y Alimentación',
    description: 'Papillas, BLW y nutrición para bebés de 0 a 3 años.',
  },
  {
    id: 'SUENO',
    emoji: '🌙',
    title: 'Rutinas de Sueño',
    description: 'Consejos para mejorar el descanso y lidiar con regresiones.',
  },
  {
    id: 'ESTIMULACION',
    emoji: '🧸',
    title: 'Estimulación Temprana',
    description: 'Juegos para el desarrollo motriz y cognitivo.',
  },
  {
    id: 'SALUD',
    emoji: '🩺',
    title: 'Salud y Primeros Auxilios',
    description: 'Fiebre, atragantamiento, golpes y señales de alerta.',
  },
];

export const COMMENT_SORT_MODES = [
  {
    id: 'MOST_RELEVANT',
    label: 'Más relevantes',
    description: 'Se muestran primero los comentarios con más apoyo y reacciones.',
  },
  {
    id: 'MOST_RECENT',
    label: 'Más recientes',
    description: 'Los comentarios más recientes aparecerán en primer lugar.',
  },
  {
    id: 'ALL_COMMENTS',
    label: 'Todos los comentarios',
    description: 'Se muestran todos los comentarios de la conversación.',
  },
];

export const COMMUNITY_RULES = [
  {
    icon: 'child_care',
    title: '1. Padre, madre o apoderado responsable',
    description:
      'Declaras ser padre, madre o apoderado legal y registrar información real sobre tu ciudad y la edad de tus bebés.',
  },
  {
    icon: 'volunteer_activism',
    title: '2. Donaciones 100 % gratuitas y solidarias',
    description:
      'Queda estrictamente prohibida la venta, permuta comercial o cobro por artículos, envíos o reservas.',
  },
  {
    icon: 'security',
    title: '3. Uso correcto, respeto y privacidad',
    description:
      'Mantén un trato respetuoso en Comunidad, Foros y Chats. No compartas direcciones exactas ni fotos de menores sin consentimiento.',
  },
  {
    icon: 'calendar_month',
    title: '4. Regla solidaria de 0 a 36 meses y entregas seguras',
    description:
      'Las familias con bebés de 0 a 36 meses acceden a solicitar donaciones; desde los 36 meses pasan a Modo Histórico para donar y acompañar. Coordina entregas en lugares públicos y seguros.',
  },
];

export const FORUM_DRAWABLES = {
  'drawable://forum_recetas_tortitas': './assets/forum_recetas_tortitas.jpg',
  'drawable://forum_recetas_crema': './assets/forum_recetas_crema.jpg',
  'drawable://forum_recetas_muffins': './assets/forum_recetas_muffins.jpg',
  'drawable://forum_recetas_porridge': './assets/forum_recetas_porridge.jpg',
  'drawable://forum_recetas_palitos': './assets/forum_recetas_palitos.jpg',
  'drawable://forum_sueno_rutina': './assets/forum_sueno_rutina.jpg',
  'drawable://forum_sueno_regresion': './assets/forum_sueno_regresion.jpg',
  'drawable://forum_sueno_siestas': './assets/forum_sueno_siestas.jpg',
  'drawable://forum_sueno_ambiente': './assets/forum_sueno_ambiente.jpg',
  'drawable://forum_sueno_despertares': './assets/forum_sueno_despertares.jpg',
  'drawable://forum_estim_tummy_time': './assets/forum_estim_tummy_time.jpg',
  'drawable://forum_estim_cesta': './assets/forum_estim_cesta.jpg',
  'drawable://forum_estim_cuentos': './assets/forum_estim_cuentos.jpg',
  'drawable://forum_estim_bloques': './assets/forum_estim_bloques.jpg',
  'drawable://forum_estim_agua': './assets/forum_estim_agua.jpg',
  'drawable://forum_salud_atragantamiento': './assets/forum_salud_atragantamiento.jpg',
  'drawable://forum_salud_fiebre': './assets/forum_salud_fiebre.jpg',
  'drawable://forum_salud_golpes': './assets/forum_salud_golpes.jpg',
  'drawable://forum_salud_respiracion': './assets/forum_salud_respiracion.jpg',
  'drawable://forum_salud_botiquin': './assets/forum_salud_botiquin.jpg',
};

export function resolveDonationImage(imageUrl, category, title = '') {
  if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'))) {
    return imageUrl;
  }
  const lower = `${title} ${category}`.toLowerCase();
  if (lower.includes('pañal') || category === 'Pañales') return './assets/donation_panales.jpg';
  if (lower.includes('juguete') || category === 'Juguetes') return './assets/donation_juguetes.jpg';
  if (lower.includes('carrito') || lower.includes('silla')) return './assets/donation_carrito.jpg';
  if (lower.includes('cuna') || category === 'Cuna/Carritos') return './assets/donation_cuna.jpg';
  if (lower.includes('abrigo') || lower.includes('saco')) return './assets/donation_abrigo.jpg';
  return './assets/donation_ropa.jpg';
}

export function resolveForumImage(imageUrl) {
  if (!imageUrl) return null;
  const trimmed = imageUrl.trim();
  if (FORUM_DRAWABLES[trimmed]) return FORUM_DRAWABLES[trimmed];
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return null;
}

export const CURATED_CITIES = [
  'Majadahonda, Madrid', 'Centro, Madrid', 'Chamberí, Madrid', 'Retiro, Madrid',
  'Arganzuela, Madrid', 'Salamanca, Madrid', 'Chamartín, Madrid', 'Tetuán, Madrid',
  'Moncloa-Aravaca, Madrid', 'Fuencarral-El Pardo, Madrid', 'Latina, Madrid',
  'Carabanchel, Madrid', 'Usera, Madrid', 'Puente de Vallecas, Madrid',
  'Moratalaz, Madrid', 'Ciudad Lineal, Madrid', 'Hortaleza, Madrid',
  'Villaverde, Madrid', 'Villa de Vallecas, Madrid', 'Vicálvaro, Madrid',
  'San Blas-Canillejas, Madrid', 'Barajas, Madrid', 'Pozuelo de Alarcón, Madrid',
  'Las Rozas de Madrid, Madrid', 'Alcobendas, Madrid', 'San Sebastián de los Reyes, Madrid',
  'Boadilla del Monte, Madrid', 'Tres Cantos, Madrid', 'Villaviciosa de Odón, Madrid',
  'Villanueva de la Cañada, Madrid', 'Villanueva del Pardillo, Madrid',
  'Torrelodones, Madrid', 'Galapagar, Madrid', 'Collado Villalba, Madrid',
  'San Lorenzo de El Escorial, Madrid', 'Alcorcón, Madrid', 'Móstoles, Madrid',
  'Leganés, Madrid', 'Getafe, Madrid', 'Fuenlabrada, Madrid', 'Parla, Madrid',
  'Pinto, Madrid', 'Valdemoro, Madrid', 'Aranjuez, Madrid', 'Rivas-Vaciamadrid, Madrid',
  'Arganda del Rey, Madrid', 'Coslada, Madrid', 'San Fernando de Henares, Madrid',
  'Torrejón de Ardoz, Madrid', 'Alcalá de Henares, Madrid', 'Colmenar Viejo, Madrid',
  'Navalcarnero, Madrid', 'Madrid, España',
  'Barcelona, España', 'Hospitalet de Llobregat, Barcelona', 'Badalona, Barcelona',
  'Sabadell, Barcelona', 'Terrassa, Barcelona', 'Sant Cugat del Vallès, Barcelona',
  'Mataró, Barcelona', 'Sitges, Barcelona', 'Girona, España', 'Tarragona, España',
  'Reus, Tarragona', 'Lleida, España', 'Valencia, España', 'Torrent, Valencia',
  'Paterna, Valencia', 'Gandía, Valencia', 'Alicante, España', 'Elche, Alicante',
  'Benidorm, Alicante', 'Torrevieja, Alicante', 'Castellón de la Plana, España',
  'Sevilla, España', 'Dos Hermanas, Sevilla', 'Mairena del Aljarafe, Sevilla',
  'Málaga, España', 'Marbella, Málaga', 'Fuengirola, Málaga', 'Torremolinos, Málaga',
  'Benalmádena, Málaga', 'Estepona, Málaga', 'Vélez-Málaga, Málaga',
  'Granada, España', 'Córdoba, España', 'Cádiz, España', 'Jerez de la Frontera, Cádiz',
  'Algeciras, Cádiz', 'El Puerto de Santa María, Cádiz', 'Huelva, España',
  'Jaén, España', 'Almería, España', 'Roquetas de Mar, Almería', 'Zaragoza, España',
  'Huesca, España', 'Teruel, España', 'Bilbao, España', 'Barakaldo, Bizkaia',
  'Getxo, Bizkaia', 'San Sebastián (Donostia), España', 'Irún, Gipuzkoa',
  'Vitoria-Gasteiz, España', 'Pamplona, España', 'Logroño, España', 'Santander, España',
  'Torrelavega, Cantabria', 'Oviedo, España', 'Gijón, Asturias', 'Avilés, Asturias',
  'A Coruña, España', 'Santiago de Compostela, A Coruña', 'Ferrol, A Coruña',
  'Vigo, Pontevedra', 'Pontevedra, España', 'Lugo, España', 'Ourense, España',
  'Murcia, España', 'Cartagena, Murcia', 'Lorca, Murcia', 'Valladolid, España',
  'Salamanca, España', 'Burgos, España', 'León, España', 'Ponferrada, León',
  'Palencia, España', 'Zamora, España', 'Ávila, España', 'Segovia, España',
  'Soria, España', 'Toledo, España', 'Talavera de la Reina, Toledo', 'Albacete, España',
  'Ciudad Real, España', 'Guadalajara, España', 'Cuenca, España', 'Cáceres, España',
  'Badajoz, España', 'Mérida, Badajoz', 'Palma de Mallorca, España', 'Ibiza, Islas Baleares',
  'Mahón, Menorca', 'Las Palmas de Gran Canaria, España', 'Santa Cruz de Tenerife, España',
  'San Cristóbal de La Laguna, Tenerife', 'Arrecife, Lanzarote', 'Ceuta, España', 'Melilla, España',
  'Ciudad de México, México', 'Guadalajara, México', 'Monterrey, México', 'Puebla, México',
  'Querétaro, México', 'Mérida, México', 'Tijuana, México', 'Cancún, México',
  'Buenos Aires, Argentina', 'Palermo, Buenos Aires', 'Belgrano, Buenos Aires',
  'Recoleta, Buenos Aires', 'Córdoba, Argentina', 'Rosario, Argentina', 'Mendoza, Argentina',
  'La Plata, Argentina', 'Mar del Plata, Argentina',
  'Bogotá, Colombia', 'Chapinero, Bogotá', 'Medellín, Colombia', 'Cali, Colombia',
  'Barranquilla, Colombia', 'Cartagena de Indias, Colombia',
  'Santiago, Chile', 'Providencia, Santiago', 'Las Condes, Santiago', 'Viña del Mar, Chile',
  'Valparaíso, Chile', 'Concepción, Chile',
  'Lima, Perú', 'Miraflores, Lima', 'San Isidro, Lima', 'Santiago de Surco, Lima',
  'Barranco, Lima', 'San Borja, Lima', 'La Molina, Lima', 'San Miguel, Lima',
  'Magdalena del Mar, Lima', 'Jesús María, Lima', 'Lince, Lima', 'Pueblo Libre, Lima',
  'Arequipa, Perú', 'Trujillo, Perú', 'Cusco, Perú', 'Chiclayo, Perú', 'Piura, Perú',
  'Quito, Ecuador', 'Guayaquil, Ecuador', 'Cuenca, Ecuador',
  'Caracas, Venezuela', 'Valencia, Venezuela', 'Maracaibo, Venezuela',
  'Montevideo, Uruguay', 'Asunción, Paraguay', 'La Paz, Bolivia', 'Santa Cruz de la Sierra, Bolivia',
  'San José, Costa Rica', 'Ciudad de Panamá, Panamá', 'Santo Domingo, República Dominicana',
  'San Juan, Puerto Rico', 'Ciudad de Guatemala, Guatemala', 'San Salvador, El Salvador',
  'Tegucigalpa, Honduras', 'Managua, Nicaragua',
  'São Paulo, Brasil', 'Río de Janeiro, Brasil', 'Brasilia, Brasil',
  'Lisboa, Portugal', 'Oporto, Portugal', 'París, Francia', 'Lyon, Francia',
  'Londres, Reino Unido', 'Mánchester, Reino Unido', 'Dublín, Irlanda',
  'Roma, Italia', 'Milán, Italia', 'Berlín, Alemania', 'Múnich, Alemania',
  'Ámsterdam, Países Bajos', 'Bruselas, Bélgica', 'Zúrich, Suiza', 'Ginebra, Suiza',
  'Viena, Austria', 'Estocolmo, Suecia', 'Oslo, Noruega', 'Copenhague, Dinamarca',
  'Nueva York, Estados Unidos', 'Miami, Estados Unidos', 'Los Ángeles, Estados Unidos',
  'San Francisco, Estados Unidos', 'Chicago, Estados Unidos', 'Toronto, Canadá',
  'Tokio, Japón', 'Sídney, Australia', 'Casablanca, Marruecos',
];
