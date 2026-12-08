const embeddings = require('../src/services/agents/embeddings');

const cases = [
  ['Una oferta se publica después de declarar cantidad, unidad y descripción del material.', ['¿Qué datos van antes de publicar una oferta?', '¿Debo indicar la unidad de la oferta?', 'How do I publish a material offer?', 'Requisitos para anunciar materiales', 'Cantidad y descripción de la publicación']],
  ['La recepción de una entrega se confirma por ambas empresas; el aprovechamiento requiere uso confirmado.', ['¿Cuándo se cuenta el aprovechamiento?', '¿Quién confirma la recepción de una entrega?', 'When is material reuse counted?', 'Confirmación bilateral de la entrega', '¿Basta registrar el envío para contar impacto?']],
  ['Las invitaciones del equipo tienen vencimiento, se aceptan una vez y pueden revocarse.', ['¿Caduca una invitación?', '¿Puedo revocar la invitación de un integrante?', 'Can an invitation be used twice?', 'Acceso de un nuevo miembro al equipo', '¿Qué pasa si expira el enlace de invitación?']],
  ['Las notificaciones privadas y los avisos generales se consultan desde la campanita de la cabecera.', ['¿Dónde aparecen los avisos generales?', '¿Cómo consulto mis notificaciones?', 'Where is the notification bell?', 'Campanita de mensajes del sistema', '¿Hay un módulo de avisos?']],
  ['La contraseña se recupera mediante un enlace de uso único enviado al correo de la cuenta.', ['Olvidé mi contraseña, ¿cómo la cambio?', '¿El enlace de recuperación se puede usar dos veces?', 'Password recovery by email', 'Recuperar acceso a mi cuenta', '¿Dónde llega el enlace para renovar contraseña?']],
  ['Una necesidad pertenece a su empresa y describe el material requerido, cantidad y unidad.', ['¿Cómo registro una necesidad?', '¿La necesidad es de mi empresa?', 'What is needed to create a material request?', 'Necesito un material específico', '¿La necesidad incluye cantidad y unidad?']],
  ['Los mensajes comerciales se muestran como chat por solicitud y no aceptan acuerdos automáticamente.', ['¿Dónde hablo con la otra empresa sobre un pedido?', '¿Un mensaje acepta el acuerdo?', 'Chat for a material request', 'Conversación asociada a una solicitud', '¿El chat confirma condiciones por sí solo?']],
  ['La documentación privada de cada empresa solo puede ser aprobada por su administración; la plataforma gestiona sus documentos globales.', ['¿Quién aprueba los documentos de mi empresa?', '¿Puede otra empresa ver mi archivo privado?', 'Who manages platform documents?', 'Documentos globales y documentos empresariales', '¿La plataforma modifica mi guía privada?']],
];

async function main() {
  const docs = [];
  for (const [text] of cases) docs.push(await embeddings.embed(text, 'passage'));
  const misses = [];
  const missesTop5 = [];
  let total = 0;
  for (let i = 0; i < cases.length; i++) for (const question of cases[i][1]) {
    total++;
    const q = await embeddings.embed(question, 'query');
    const scores = docs.map(d => embeddings.cosine(q,d));
    const found = scores.indexOf(Math.max(...scores));
    if (found !== i) misses.push({ caso: total, esperado: i+1, obtenido: found+1 });
    const ranked = scores.map((score, index) => ({ score, index })).sort((a,b)=>b.score-a.score).slice(0,5);
    if (!ranked.some(x=>x.index===i)) missesTop5.push(total);
  }
  console.log(JSON.stringify({ modelo: embeddings.MODEL, revision: embeddings.REVISION, corpus: cases.length, consultas_ficticias: total, aciertos_top1: total-misses.length, aciertos_top5: total-missesTop5.length, errores_top1: misses, errores_top5: missesTop5, limitacion: 'Prueba sintética de recuperación; no acredita respuestas Groq ni corpus real.' }, null, 2));
  if (total - missesTop5.length < 36) process.exitCode = 1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
