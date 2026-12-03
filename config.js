// Conexión con Supabase para sincronizar el progreso de la familia.
// Estos dos datos son públicos por diseño (van dentro de la app web). La privacidad
// depende del "código de familia", que NO se guarda aquí ni en GitHub.
// Si se dejan vacíos, la app funciona igual pero sin sincronizar.
// ¡Nunca pongas aquí la clave "service_role" ni la contraseña de la base de datos!
const SYNC_URL = "https://lzaslcwvrxdvxbntgiua.supabase.co";
const SYNC_KEY = "sb_publishable_4oU9rHkISFrnmC4WB361MQ_VP-U8c7-";
